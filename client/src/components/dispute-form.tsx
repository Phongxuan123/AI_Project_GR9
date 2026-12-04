import { useId } from "react";
import type { Party } from "../api/contracts";

export interface DisputeState {
  milestoneId: number;
  party: Party;
  reason: string;
  error: string | null;
}

interface DisputeFormProps {
  step: number;
  dispute: DisputeState;
  onChange: (dispute: DisputeState) => void;
  onSubmit: () => void;
  onCancel: () => void;
}

export function DisputeForm({ step, dispute, onChange, onSubmit, onCancel }: DisputeFormProps) {
  const reasonId = useId();
  return (
    <form className="dispute-form" onSubmit={(event) => { event.preventDefault(); onSubmit(); }}>
      <div className="form-grid">
        <label className="field">
          <span>Dispute opened by</span>
          <select value={dispute.party} onChange={(event) => onChange({ ...dispute, party: event.target.value as Party })}>
            <option value="farmer">farmer</option>
            <option value="enterprise">enterprise</option>
          </select>
        </label>
        <div className="field">
          <label htmlFor={reasonId}>Dispute reason for milestone {step}</label>
          <input id={reasonId} type="text" maxLength={500} value={dispute.reason}
            aria-invalid={dispute.error ? true : undefined}
            aria-describedby={dispute.error ? `${reasonId}-error` : undefined}
            onChange={(event) => onChange({ ...dispute, reason: event.target.value, error: null })} />
          {dispute.error && <p className="field-error" id={`${reasonId}-error`}>{dispute.error}</p>}
        </div>
      </div>
      <div className="actions">
        <button type="submit" className="danger">Submit dispute</button>
        <button type="button" className="secondary" onClick={onCancel}>Cancel dispute</button>
      </div>
    </form>
  );
}
