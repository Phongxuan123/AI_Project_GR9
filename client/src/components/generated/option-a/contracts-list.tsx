import type { ReactNode } from "react";

interface ContractsListProps {
  toolbar: ReactNode;
  children: ReactNode;
}

export function ContractsList({ toolbar, children }: ContractsListProps) {
  return (
    <section className="contracts-list rounded-panel bg-paper" aria-labelledby="contracts-list-title">
      <div className="list-toolbar">
        <h2 id="contracts-list-title" className="text-subheading font-semibold">Contracts</h2>
        {toolbar}
      </div>
      {children}
    </section>
  );
}
