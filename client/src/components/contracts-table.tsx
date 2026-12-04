import { Fragment } from "react";
import { NEXT_STATUSES } from "../api/contracts";
import type { Contract, ContractStatus } from "../api/contracts";
import { PAYMENT_TERMS_LABELS } from "./contract-form";
import type { DisputeState } from "./dispute-form";
import { vnd } from "./format-contract";
import { MilestonePanel } from "./milestone-panel";
import type { MilestoneActions } from "./milestone-panel";
import { StatusBadge } from "./status-badge";

const columns = ["Product and parties", "Contract value", "Delivery and terms", "Status", "Actions"];

interface ContractsTableProps {
  contracts: Contract[];
  depositInputs: Record<number, string>;
  dispute: DisputeState | null;
  milestones: MilestoneActions;
  onEdit: (contract: Contract) => void;
  onDelete: (contract: Contract) => void;
  onStatus: (contract: Contract, status: ContractStatus) => void;
}

export function ContractsTable({ contracts, depositInputs, dispute, milestones, onEdit, onDelete, onStatus }: ContractsTableProps) {
  return (
    <table className="contracts-table" role="table" aria-labelledby="contracts-list-title">
      <thead role="rowgroup">
        <tr role="row">
          {columns.map((column) => <th key={column} role="columnheader" scope="col">{column}</th>)}
        </tr>
      </thead>
      <tbody role="rowgroup">
        {contracts.map((contract) => (
          <Fragment key={contract.id}>
            <tr className="contract-row" role="row">
              <td className="product-cell" role="cell">
                <p className="font-semibold">{contract.productName}</p>
                <p className="text-muted">{contract.farmerName} · {contract.enterpriseName}</p>
              </td>
              <td className="value-cell" role="cell">
                <p className="font-semibold">{vnd.format(contract.totalValue)} VND</p>
                <p className="text-muted">{vnd.format(contract.quantity)} {contract.unit} × {vnd.format(contract.pricePerUnit)} VND</p>
              </td>
              <td className="delivery-cell" role="cell">
                <time dateTime={contract.deliveryDate}>{contract.deliveryDate}</time>
                <p className="text-muted">{PAYMENT_TERMS_LABELS[contract.paymentTerms]}</p>
              </td>
              <td className="status-cell" role="cell"><StatusBadge status={contract.status} /></td>
              <td className="actions-cell" role="cell">
                <div className="row-actions">
                  {NEXT_STATUSES[contract.status as ContractStatus]?.map((next) => (
                    <button type="button" key={next} className={next === "cancelled" ? "danger-outline" : undefined}
                      onClick={() => onStatus(contract, next)}>Mark {next}</button>
                  ))}
                  {contract.status === "draft" && (
                    <>
                      <button type="button" className="secondary" onClick={() => onEdit(contract)}>Edit</button>
                      <button type="button" className="danger-outline" onClick={() => onDelete(contract)}>Delete</button>
                    </>
                  )}
                </div>
              </td>
            </tr>
            {contract.milestones.length > 0 && (
              <tr className="detail-row" role="row">
                <td colSpan={columns.length} role="cell">
                  <MilestonePanel {...milestones} contract={contract} deposit={depositInputs[contract.id] ?? ""} dispute={dispute} />
                </td>
              </tr>
            )}
          </Fragment>
        ))}
      </tbody>
    </table>
  );
}
