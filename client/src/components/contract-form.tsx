import { useId } from "react";
import type { ChangeEvent, FormEventHandler, Ref } from "react";
import { PAYMENT_TERMS } from "../api/contracts";
import type { Contract, ContractInput, PaymentTerms } from "../api/contracts";

const fields = [
  { key: "productName", label: "Product name", type: "text" },
  { key: "quantity", label: "Quantity", type: "number", step: "any" },
  { key: "unit", label: "Unit", type: "text" },
  { key: "pricePerUnit", label: "Price per unit", type: "number", step: 1 },
  { key: "deliveryDate", label: "Delivery date", type: "date" },
  { key: "farmerName", label: "Farmer name", type: "text" },
  { key: "enterpriseName", label: "Enterprise name", type: "text" },
  { key: "paymentTerms", label: "Payment terms", type: "select" },
] as const;

export type FieldKey = (typeof fields)[number]["key"];
export type FormState = Record<FieldKey, string>;
export type FieldErrors = Partial<FormState>;

export const EMPTY_FORM: FormState = {
  productName: "", quantity: "", unit: "", pricePerUnit: "", deliveryDate: "",
  farmerName: "", enterpriseName: "", paymentTerms: "",
};

export const PAYMENT_TERMS_LABELS: Record<PaymentTerms, string> = {
  "50_50": "50% / 50%",
  "30_70": "30% / 70%",
  "100_delivery": "100% on delivery",
  "100_upfront": "100% upfront",
};

export function toForm(contract: Contract): FormState {
  return {
    productName: contract.productName,
    quantity: String(contract.quantity),
    unit: contract.unit,
    pricePerUnit: String(contract.pricePerUnit),
    deliveryDate: contract.deliveryDate,
    farmerName: contract.farmerName,
    enterpriseName: contract.enterpriseName,
    paymentTerms: contract.paymentTerms,
  };
}

export function validateRequired(form: FormState): FieldErrors {
  const errors: FieldErrors = {};
  for (const { key, label } of fields) {
    if (!form[key].trim()) errors[key] = `${label} is required`;
  }
  return errors;
}

export function toInput(form: FormState): ContractInput {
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

interface ContractFormProps {
  form: FormState;
  editingId: number | null;
  fieldErrors: FieldErrors;
  error: string | null;
  submitting: boolean;
  productRef: Ref<HTMLInputElement>;
  onFieldChange: (key: FieldKey, value: string) => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
  onCancel: () => void;
}

export function ContractForm({
  form, editingId, fieldErrors, error, submitting, productRef, onFieldChange, onSubmit, onCancel,
}: ContractFormProps) {
  const baseId = useId();

  return (
    <section className="form-panel rounded-panel bg-paper" aria-labelledby="contract-form-title">
      <h2 id="contract-form-title" className="text-subheading font-semibold">
        {editingId === null ? "New contract" : `Edit contract #${editingId}`}
      </h2>
      <form onSubmit={onSubmit} noValidate>
        <div className="form-grid">
          {fields.map((field) => {
            const { key, label, type } = field;
            const id = `${baseId}-${key}`;
            const fieldError = fieldErrors[key];
            const control = {
              id,
              value: form[key],
              "aria-invalid": fieldError ? true : undefined,
              "aria-describedby": fieldError ? `${id}-error` : undefined,
              onChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
                onFieldChange(key, event.target.value),
            };
            return (
              <div className="field" key={key}>
                <label htmlFor={id}>{label}</label>
                {type === "select" ? (
                  <select {...control}>
                    <option value="">Select…</option>
                    {PAYMENT_TERMS.map((term) => (
                      <option key={term} value={term}>{PAYMENT_TERMS_LABELS[term]} ({term})</option>
                    ))}
                  </select>
                ) : (
                  <input {...control} ref={key === "productName" ? productRef : undefined}
                    type={type} step={"step" in field ? field.step : undefined} />
                )}
                {fieldError && <p className="field-error" id={`${id}-error`}>{fieldError}</p>}
              </div>
            );
          })}
        </div>
        {error && <p className="field-error" role="alert">{error}</p>}
        <div className="actions">
          <button type="submit" disabled={submitting}>{editingId === null ? "Create contract" : "Save changes"}</button>
          {editingId !== null && <button type="button" className="secondary" onClick={onCancel}>Cancel</button>}
        </div>
      </form>
    </section>
  );
}
