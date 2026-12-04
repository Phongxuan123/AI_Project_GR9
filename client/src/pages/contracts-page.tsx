import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  confirmMilestone, createContract, deleteContract, depositToContract, disputeMilestone, listContracts,
  releaseMilestone, updateContract, updateContractStatus,
} from "../api/contracts";
import type { Contract, ContractStatus } from "../api/contracts";
import { ContractForm, EMPTY_FORM, toForm, toInput, validateRequired } from "../components/contract-form";
import type { FieldErrors, FieldKey, FormState } from "../components/contract-form";
import { ContractsTable } from "../components/contracts-table";
import type { DisputeState } from "../components/dispute-form";
import { FilterBar } from "../components/filter-bar";
import type { StatusFilter } from "../components/filter-bar";
import { ContractsList } from "../components/generated/option-a/contracts-list";
import type { MilestoneActions } from "../components/milestone-panel";

function messageFor(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export function ContractsPage() {
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [filter, setFilter] = useState<StatusFilter>("all");
  const requestId = useRef(0);
  const productInput = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [depositInputs, setDepositInputs] = useState<Record<number, string>>({});
  const [dispute, setDispute] = useState<DisputeState | null>(null);

  const load = useCallback(async (showLoading = false) => {
    const id = ++requestId.current;
    if (showLoading) {
      setLoading(true);
      setLoadError(null);
    }
    try {
      const result = await listContracts();
      if (id !== requestId.current) return;
      setContracts(result);
      setLoadError(null);
    } catch (error) {
      if (id === requestId.current) setLoadError(messageFor(error, "Failed to load contracts"));
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(true);
    return () => { requestId.current += 1; };
  }, [load]);

  function setField(key: FieldKey, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => ({ ...current, [key]: undefined }));
  }

  function resetForm() {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setFieldErrors({});
    setFormError(null);
  }

  function startEdit(contract: Contract) {
    setForm(toForm(contract));
    setEditingId(contract.id);
    setFieldErrors({});
    setFormError(null);
    productInput.current?.focus();
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const errors = validateRequired(form);
    setFieldErrors(errors);
    const firstInvalid = Object.keys(errors)[0];
    if (firstInvalid) {
      event.currentTarget.querySelector<HTMLElement>(`[id$="-${firstInvalid}"]`)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const input = toInput(form);
      if (editingId === null) await createContract(input);
      else await updateContract(editingId, input);
      resetForm();
      setActionError(null);
      await load();
    } catch (error) {
      setFormError(messageFor(error, "Something went wrong"));
    } finally {
      setSubmitting(false);
    }
  }

  async function changeContract(action: () => Promise<unknown>, fallback: string) {
    let failure: string | null = null;
    try {
      await action();
    } catch (error) {
      failure = messageFor(error, fallback);
    }
    await load();
    setActionError(failure);
  }

  function onDelete(contract: Contract) {
    if (!window.confirm(`Delete contract "${contract.productName}" (#${contract.id})?`)) return;
    void changeContract(async () => {
      await deleteContract(contract.id);
      if (editingId === contract.id) resetForm();
    }, "Failed to delete contract");
  }

  async function onSubmitDispute(contract: Contract) {
    if (!dispute) return;
    const { milestoneId, party, reason } = dispute;
    if (!reason.trim()) {
      setDispute({ ...dispute, error: "Reason is required" });
      return;
    }
    await changeContract(() => disputeMilestone(contract.id, milestoneId, party, reason.trim()), "Failed to open dispute");
    setDispute((current) => current?.milestoneId === milestoneId ? null : current);
  }

  const milestones: MilestoneActions = {
    onDeposit: (contract) => void changeContract(async () => {
      const amount = Number(depositInputs[contract.id] ?? "");
      await depositToContract(contract.id, amount);
      setDepositInputs((current) => ({ ...current, [contract.id]: "" }));
    }, "Failed to record deposit"),
    onDepositChange: (id, value) => setDepositInputs((current) => ({ ...current, [id]: value })),
    onConfirm: (contract, milestone, party) => void changeContract(
      () => confirmMilestone(contract.id, milestone.id, party), "Failed to confirm milestone",
    ),
    onRelease: (contract, milestone) => void changeContract(
      () => releaseMilestone(contract.id, milestone.id), "Failed to release milestone",
    ),
    onDisputeChange: setDispute,
    onDisputeSubmit: (contract) => void onSubmitDispute(contract),
  };

  const visibleContracts = filter === "all" ? contracts : contracts.filter((contract) => contract.status === filter);

  return (
    <main className="workspace">
      <header className="workspace-header rounded-panel bg-brand-hover text-paper">
        <h1 className="text-heading font-semibold">PreOnic – Contracts</h1>
        <button type="button" className="header-action" onClick={() => { resetForm(); productInput.current?.focus(); }}>
          New contract
        </button>
      </header>

      <ContractsList busy={loading} toolbar={<FilterBar value={filter} onChange={setFilter} />}>
        {actionError && !loadError && <p className="list-message field-error" role="alert">{actionError}</p>}
        {loading ? (
          <p className="list-message text-muted" role="status">Loading…</p>
        ) : loadError ? (
          <div className="list-message">
            <div role="alert">
              <p className="font-semibold">Couldn't load contracts</p>
              <p>Check that the server is running, then try again.</p>
              <p className="text-muted">{loadError}</p>
            </div>
            <div className="actions">
              <button type="button" onClick={() => void load(true)}>Retry</button>
            </div>
          </div>
        ) : visibleContracts.length === 0 ? (
          <p className="list-message text-muted">
            {contracts.length === 0 ? "No contracts yet." : "No contracts match this status."}
          </p>
        ) : (
          <ContractsTable contracts={visibleContracts} depositInputs={depositInputs} dispute={dispute}
            milestones={milestones} onEdit={startEdit} onDelete={onDelete}
            onStatus={(contract, status) => void changeContract(
              () => updateContractStatus(contract.id, status), "Failed to change status",
            )} />
        )}
      </ContractsList>

      <ContractForm form={form} editingId={editingId} fieldErrors={fieldErrors} error={formError}
        submitting={submitting} productRef={productInput} onFieldChange={setField}
        onSubmit={onSubmit} onCancel={resetForm} />
    </main>
  );
}
