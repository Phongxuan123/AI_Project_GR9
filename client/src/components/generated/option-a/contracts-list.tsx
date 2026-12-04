import type { ReactNode } from "react";

interface ContractsListProps {
  busy?: boolean;
  toolbar: ReactNode;
  children: ReactNode;
}

export function ContractsList({ busy = false, toolbar, children }: ContractsListProps) {
  return (
    <section className="contracts-list rounded-panel bg-paper" aria-labelledby="contracts-list-title" aria-busy={busy}>
      <div className="list-toolbar">
        <h2 id="contracts-list-title" className="text-subheading font-semibold">Contracts</h2>
        {toolbar}
      </div>
      {children}
    </section>
  );
}
