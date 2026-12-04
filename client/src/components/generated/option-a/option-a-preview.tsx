import { useState } from "react";
import { ContractsList } from "./contracts-list";
import { optionAContracts } from "./mock-data";

const vnd = new Intl.NumberFormat("vi-VN");

export function OptionAPreview() {
  const [status, setStatus] = useState("all");
  const contracts = optionAContracts.filter((contract) => status === "all" || contract.status === status);

  return (
    <main className="mx-auto max-w-6xl p-4 sm:p-8">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
        <div>
          <p className="font-bold text-brand">PreOnic</p>
          <h1 className="text-heading font-semibold">Contracts workspace</h1>
        </div>
        <button className="preview-primary">New contract</button>
      </header>
      <ContractsList toolbar={
        <label className="flex flex-wrap items-center gap-2">
          Filter by status
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="all">All statuses</option>
            <option value="draft">Draft</option>
            <option value="signed">Signed</option>
          </select>
        </label>
      }>
        <ul className="divide-y divide-line">
          {contracts.map((contract) => (
            <li key={contract.id} className="grid gap-3 p-4 sm:grid-cols-4 sm:items-start">
              <div>
                <h3 className="font-semibold">{contract.product}</h3>
                <p className="text-muted">{contract.farmer} · {contract.enterprise}</p>
              </div>
              <div>
                <p className="font-semibold">{vnd.format(contract.total)} VND</p>
                <p className="text-muted">{contract.quantity} × {vnd.format(contract.price)} VND</p>
              </div>
              <div>
                <p>Delivery {contract.delivery}</p>
                <p className="text-muted">Terms {contract.terms} · First milestone {vnd.format(contract.milestone)} VND</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={contract.status === "signed" ? "rounded-panel bg-brand-light px-2 py-1" : "rounded-panel bg-highlight px-2 py-1"}>{contract.status}</span>
                <button className="preview-secondary">{contract.action}</button>
              </div>
            </li>
          ))}
        </ul>
      </ContractsList>
    </main>
  );
}
