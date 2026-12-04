import { CONTRACT_STATUSES } from "../api/contracts";
import type { ContractStatus } from "../api/contracts";

export type StatusFilter = "all" | ContractStatus;

export function FilterBar({ value, onChange }: { value: StatusFilter; onChange: (value: StatusFilter) => void }) {
  return (
    <label className="filter-control">
      <span>Filter by status</span>
      <select value={value} onChange={(event) => onChange(event.target.value as StatusFilter)}>
        <option value="all">All statuses</option>
        {CONTRACT_STATUSES.map((status) => <option value={status} key={status}>{status}</option>)}
      </select>
    </label>
  );
}
