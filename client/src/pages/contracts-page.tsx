import { Fragment, useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  PAYMENT_TERMS,
  createContract,
  deleteContract,
  confirmMilestone,
  depositToContract,
  disputeMilestone,
  NEXT_STATUSES,
  listContracts,
  releaseMilestone,
  updateContract,
  updateContractStatus,
} from "../api/contracts";
import type { Contract, ContractInput, ContractStatus, Party, PaymentTerms } from "../api/contracts";

interface FormState {
  productName: string;
  quantity: string;
  unit: string;
  pricePerUnit: string;
  deliveryDate: string;
  farmerName: string;
  enterpriseName: string;
  paymentTerms: string;
}

type FieldKey = keyof FormState;

const EMPTY_FORM: FormState = {
  productName: "",
  quantity: "",
  unit: "",
  pricePerUnit: "",
  deliveryDate: "",
  farmerName: "",
  enterpriseName: "",
  paymentTerms: "",
};

const FIELD_LABELS: Record<FieldKey, string> = {
  productName: "Product name",
  quantity: "Quantity",
  unit: "Unit",
  pricePerUnit: "Price per unit",
  deliveryDate: "Delivery date",
  farmerName: "Farmer name",
  enterpriseName: "Enterprise name",
  paymentTerms: "Payment terms",
};

const FIELD_ORDER: FieldKey[] = [
  "productName",
  "quantity",
  "unit",
  "pricePerUnit",
  "deliveryDate",
  "farmerName",
  "enterpriseName",
  "paymentTerms",
];

const PAYMENT_TERMS_LABELS: Record<PaymentTerms, string> = {
  "50_50": "50% / 50%",
  "30_70": "30% / 70%",
  "100_delivery": "100% on delivery",
  "100_upfront": "100% upfront",
};

const vnd = new Intl.NumberFormat("vi-VN");

function toForm(c: Contract): FormState {
  return {
    productName: c.productName,
    quantity: String(c.quantity),
    unit: c.unit,
    pricePerUnit: String(c.pricePerUnit),
    deliveryDate: c.deliveryDate,
    farmerName: c.farmerName,
    enterpriseName: c.enterpriseName,
    paymentTerms: c.paymentTerms,
  };
}

// Client-side check for AC2 only: an empty field blocks the request.
// Value rules (quantity > 0, price > 0, ...) are enforced by the API and shown from its 400.
function validateRequired(form: FormState): Partial<Record<FieldKey, string>> {
  const errors: Partial<Record<FieldKey, string>> = {};
  for (const key of FIELD_ORDER) {
    if (form[key].trim() === "") errors[key] = `${FIELD_LABELS[key]} is required`;
  }
  return errors;
}

function toInput(form: FormState): ContractInput {
  return {
    productName: form.productName.trim(),
    quantity: Number(form.quantity),
    unit: form.unit.trim(),
    pricePerUnit: Number(form.pricePerUnit),
    deliveryDate: form.deliveryDate,
    farmerName: form.farmerName.trim(),
    enterpriseName: form.enterpriseName.trim(),
    paymentTerms: form.paymentTerms as PaymentTerms,
  };
}

export function ContractsPage() {
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [depositInputs, setDepositInputs] = useState<Record<number, string>>({});
  // US-05: the dispute form is open for one milestone at a time.
  const [dispute, setDispute] = useState<{ milestoneId: number; party: Party; reason: string; error: string | null } | null>(null);

  const load = useCallback(async () => {
    try {
      setContracts(await listContracts());
      setListError(null);
    } catch (e) {
      setListError(e instanceof Error ? e.message : "Failed to load contracts");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function setField(key: FieldKey, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
    setFieldErrors((e) => ({ ...e, [key]: undefined }));
  }

  function resetForm() {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setFieldErrors({});
    setFormError(null);
  }

  function startEdit(c: Contract) {
    setForm(toForm(c));
    setEditingId(c.id);
    setFieldErrors({});
    setFormError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const errors = validateRequired(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return; // no request is sent

    setSubmitting(true);
    try {
      const input = toInput(form);
      if (editingId === null) await createContract(input);
      else await updateContract(editingId, input);
      resetForm();
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  async function onDelete(c: Contract) {
    if (!window.confirm(`Delete contract "${c.productName}" (#${c.id})?`)) return;
    let errorMessage: string | null = null;
    try {
      await deleteContract(c.id);
      if (editingId === c.id) resetForm();
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : "Failed to delete contract";
    }
    // load() clears listError on success, so set the error AFTER it finishes.
    await load();
    setListError(errorMessage);
  }

  async function onChangeStatus(c: Contract, status: ContractStatus) {
    let errorMessage: string | null = null;
    try {
      await updateContractStatus(c.id, status);
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : "Failed to change status";
    }
    // load() clears listError on success, so set the error AFTER it finishes.
    await load();
    setListError(errorMessage);
  }

  async function onDeposit(c: Contract) {
    const amount = Number(depositInputs[c.id] ?? "");
    let errorMessage: string | null = null;
    try {
      await depositToContract(c.id, amount);
      setDepositInputs((d) => ({ ...d, [c.id]: "" }));
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : "Failed to record deposit";
    }
    // load() clears listError on success, so set the error AFTER it finishes.
    await load();
    setListError(errorMessage);
  }

  // US-04: confirm or release a milestone. Errors are set AFTER load(), which clears them on success.
  async function onMilestoneAction(action: () => Promise<unknown>, fallback: string) {
    let errorMessage: string | null = null;
    try {
      await action();
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : fallback;
    }
    await load();
    setListError(errorMessage);
  }

  async function onSubmitDispute(c: Contract) {
    if (!dispute) return;
    if (dispute.reason.trim() === "") {
      setDispute({ ...dispute, error: "Reason is required" }); // no request is sent
      return;
    }
    const { milestoneId, party, reason } = dispute;
    await onMilestoneAction(() => disputeMilestone(c.id, milestoneId, party, reason.trim()), "Failed to open dispute");
    setDispute(null);
  }

  function renderInput(key: FieldKey, type: "text" | "number" | "date", extra?: object) {
    const error = fieldErrors[key];
    return (
      <label className="field" key={key}>
        <span>{FIELD_LABELS[key]}</span>
        <input
          type={type}
          value={form[key]}
          onChange={(e) => setField(key, e.target.value)}
          aria-invalid={error ? true : undefined}
          {...extra}
        />
        {error && <span className="field-error">{error}</span>}
      </label>
    );
  }

  return (
    <main className="container">
      <h1>PreOnic – Contracts</h1>

      <section className="card">
        <h2>{editingId === null ? "New contract" : `Edit contract #${editingId}`}</h2>
        <form onSubmit={onSubmit} noValidate>
          <div className="grid">
            {renderInput("productName", "text")}
            {renderInput("quantity", "number", { step: "any" })}
            {renderInput("unit", "text")}
            {renderInput("pricePerUnit", "number", { step: 1 })}
            {renderInput("deliveryDate", "date")}
            {renderInput("farmerName", "text")}
            {renderInput("enterpriseName", "text")}
            <label className="field">
              <span>{FIELD_LABELS.paymentTerms}</span>
              <select
                value={form.paymentTerms}
                onChange={(e) => setField("paymentTerms", e.target.value)}
                aria-invalid={fieldErrors.paymentTerms ? true : undefined}
              >
                <option value="">Select…</option>
                {PAYMENT_TERMS.map((t) => (
                  <option key={t} value={t}>
                    {PAYMENT_TERMS_LABELS[t]} ({t})
                  </option>
                ))}
              </select>
              {fieldErrors.paymentTerms && (
                <span className="field-error">{fieldErrors.paymentTerms}</span>
              )}
            </label>
          </div>
          {formError && <p className="form-error" role="alert">{formError}</p>}
          <div className="actions">
            <button type="submit" disabled={submitting}>
              {editingId === null ? "Create contract" : "Save changes"}
            </button>
            {editingId !== null && (
              <button type="button" className="secondary" onClick={resetForm}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="card">
        <h2>Contracts</h2>
        {listError && <p className="form-error" role="alert">{listError}</p>}
        {loading ? (
          <p>Loading…</p>
        ) : contracts.length === 0 ? (
          <p>No contracts yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Product</th>
                  <th>Quantity</th>
                  <th>Price / unit (VND)</th>
                  <th>Total (VND)</th>
                  <th>Delivery</th>
                  <th>Farmer</th>
                  <th>Enterprise</th>
                  <th>Terms</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {contracts.map((c) => (
                  <Fragment key={c.id}>
                  <tr>
                    <td>{c.id}</td>
                    <td>{c.productName}</td>
                    <td>
                      {c.quantity} {c.unit}
                    </td>
                    <td className="num">{vnd.format(c.pricePerUnit)}</td>
                    <td className="num">{vnd.format(c.totalValue)}</td>
                    <td>{c.deliveryDate}</td>
                    <td>{c.farmerName}</td>
                    <td>{c.enterpriseName}</td>
                    <td>{c.paymentTerms}</td>
                    <td>
                      <span className={`badge badge-${c.status}`}>{c.status}</span>
                    </td>
                    <td className="row-actions">
                      {NEXT_STATUSES[c.status as ContractStatus]?.map((next) => (
                        <button
                          key={next}
                          type="button"
                          className={next === "cancelled" ? "danger" : "secondary"}
                          onClick={() => void onChangeStatus(c, next)}
                        >
                          Mark {next}
                        </button>
                      ))}
                      {c.status === "draft" && (
                        <>
                          <button type="button" className="secondary" onClick={() => startEdit(c)}>
                            Edit
                          </button>
                          <button type="button" className="danger" onClick={() => void onDelete(c)}>
                            Delete
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                  {c.milestones.length > 0 && (
                    <tr className="detail-row">
                      <td colSpan={11}>
                        <strong>Escrow:</strong> deposited {vnd.format(c.depositedAmount)} /{" "}
                        {vnd.format(c.totalValue)} VND, released {vnd.format(c.releasedAmount)}
                        <ul>
                          {c.milestones.map((m) => (
                            <li key={m.id}>
                              Milestone {m.step}: {vnd.format(m.amount)} VND
                              {m.released ? " (released)" : m.disputed ? " (disputed)" : ""}
                              {m.disputed && !m.released && (
                                <span className="dispute-note">
                                  {" "}
                                  – disputed by {m.disputedBy ?? "a party"}: {m.disputeReason}
                                </span>
                              )}
                              {c.status === "signed" && !m.released && (
                                <span className="row-actions">
                                  {(["farmer", "enterprise"] as const).map((party) => {
                                    const done = party === "farmer" ? m.confirmedByFarmer : m.confirmedByEnterprise;
                                    return done ? (
                                      <span key={party} className="badge">
                                        {party} confirmed
                                      </span>
                                    ) : (
                                      <button
                                        key={party}
                                        type="button"
                                        className="secondary"
                                        aria-label={`Confirm milestone ${m.step} as ${party}`}
                                        onClick={() =>
                                          void onMilestoneAction(
                                            () => confirmMilestone(c.id, m.id, party),
                                            "Failed to confirm milestone",
                                          )
                                        }
                                      >
                                        Confirm as {party}
                                      </button>
                                    );
                                  })}
                                  {!m.disputed && (
                                    <>
                                      <button
                                        type="button"
                                        aria-label={`Release milestone ${m.step}`}
                                        onClick={() =>
                                          void onMilestoneAction(
                                            () => releaseMilestone(c.id, m.id),
                                            "Failed to release milestone",
                                          )
                                        }
                                      >
                                        Release
                                      </button>
                                      <button
                                        type="button"
                                        className="danger"
                                        aria-label={`Dispute milestone ${m.step}`}
                                        onClick={() =>
                                          setDispute({ milestoneId: m.id, party: "farmer", reason: "", error: null })
                                        }
                                      >
                                        Dispute
                                      </button>
                                    </>
                                  )}
                                </span>
                              )}
                              {c.status === "signed" && !m.released && !m.disputed && dispute?.milestoneId === m.id && (
                                <div className="actions">
                                  <label>
                                    <span>Dispute opened by</span>
                                    <select
                                      value={dispute.party}
                                      onChange={(e) => setDispute({ ...dispute, party: e.target.value as Party })}
                                    >
                                      <option value="farmer">farmer</option>
                                      <option value="enterprise">enterprise</option>
                                    </select>
                                  </label>
                                  <label>
                                    <span>Dispute reason for milestone {m.step}</span>
                                    <input
                                      type="text"
                                      maxLength={500}
                                      value={dispute.reason}
                                      onChange={(e) => setDispute({ ...dispute, reason: e.target.value, error: null })}
                                      aria-invalid={dispute.error ? true : undefined}
                                    />
                                  </label>
                                  {dispute.error && <span className="field-error">{dispute.error}</span>}
                                  <button type="button" className="danger" onClick={() => void onSubmitDispute(c)}>
                                    Submit dispute
                                  </button>
                                  <button type="button" className="secondary" onClick={() => setDispute(null)}>
                                    Cancel dispute
                                  </button>
                                </div>
                              )}
                            </li>
                          ))}
                        </ul>
                        {c.status === "signed" && (
                          <div className="actions">
                            <input
                              type="number"
                              min={1}
                              step={1}
                              placeholder="Deposit amount (VND)"
                              value={depositInputs[c.id] ?? ""}
                              onChange={(e) =>
                                setDepositInputs((d) => ({ ...d, [c.id]: e.target.value }))
                              }
                            />
                            <button type="button" onClick={() => void onDeposit(c)}>
                              Record deposit
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
