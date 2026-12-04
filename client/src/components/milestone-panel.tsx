import { useId } from "react";
import type { Contract, Milestone, Party } from "../api/contracts";
import { DisputeForm } from "./dispute-form";
import type { DisputeState } from "./dispute-form";
import { vnd } from "./format-contract";

export interface MilestoneActions {
  onDeposit: (contract: Contract) => void;
  onDepositChange: (id: number, value: string) => void;
  onConfirm: (contract: Contract, milestone: Milestone, party: Party) => void;
  onRelease: (contract: Contract, milestone: Milestone) => void;
  onDisputeChange: (dispute: DisputeState | null) => void;
  onDisputeSubmit: (contract: Contract) => void;
}

interface MilestonePanelProps extends MilestoneActions {
  contract: Contract;
  deposit: string;
  dispute: DisputeState | null;
}

export function MilestonePanel({
  contract, deposit, dispute, onDeposit, onDepositChange, onConfirm, onRelease, onDisputeChange, onDisputeSubmit,
}: MilestonePanelProps) {
  const depositId = useId();
  const signed = contract.status === "signed";

  return (
    <div className="escrow-panel">
      <p className="escrow-summary">
        <strong>Escrow:</strong> deposited {vnd.format(contract.depositedAmount)} /{" "}
        {vnd.format(contract.totalValue)} VND, released {vnd.format(contract.releasedAmount)}
      </p>
      {signed && (
        <form className="deposit-form" onSubmit={(event) => { event.preventDefault(); onDeposit(contract); }} noValidate>
          <div className="field">
            <label htmlFor={depositId}>Deposit amount (VND)</label>
            <input id={depositId} type="number" min={1} step={1} placeholder="Deposit amount (VND)" value={deposit}
              onChange={(event) => onDepositChange(contract.id, event.target.value)} />
          </div>
          <button type="submit">Record deposit</button>
        </form>
      )}
      <ul className="milestone-list">
        {contract.milestones.map((milestone) => {
          const { step, released, disputed } = milestone;
          return (
            <li className="milestone-card" key={milestone.id}>
              <p className="font-semibold">
                Milestone {step}: {vnd.format(milestone.amount)} VND{released ? " (released)" : disputed ? " (disputed)" : ""}
              </p>
              {disputed && !released && (
                <p className="field-error">disputed by {milestone.disputedBy ?? "a party"}: {milestone.disputeReason}</p>
              )}
              {signed && !released && (
                <div className="actions">
                  {(["farmer", "enterprise"] as const).map((party) => {
                    const done = party === "farmer" ? milestone.confirmedByFarmer : milestone.confirmedByEnterprise;
                    return done ? (
                      <span key={party} className="status-badge status-completed">{party} confirmed</span>
                    ) : (
                      <button key={party} type="button" className="secondary"
                        aria-label={`Confirm milestone ${step} as ${party}`}
                        onClick={() => onConfirm(contract, milestone, party)}>
                        Confirm as {party}
                      </button>
                    );
                  })}
                  {!disputed && (
                    <>
                      <button type="button" aria-label={`Release milestone ${step}`}
                        onClick={() => onRelease(contract, milestone)}>Release</button>
                      <button type="button" className="danger" aria-label={`Dispute milestone ${step}`}
                        onClick={() => onDisputeChange({ milestoneId: milestone.id, party: "farmer", reason: "", error: null })}>
                        Dispute
                      </button>
                    </>
                  )}
                </div>
              )}
              {signed && !released && !disputed && dispute?.milestoneId === milestone.id && (
                <DisputeForm step={step} dispute={dispute} onChange={onDisputeChange}
                  onSubmit={() => onDisputeSubmit(contract)} onCancel={() => onDisputeChange(null)} />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
