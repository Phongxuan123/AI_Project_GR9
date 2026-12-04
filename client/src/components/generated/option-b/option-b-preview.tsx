import { optionBContracts } from "./mock-data";

const vnd = new Intl.NumberFormat("vi-VN");

export function OptionBPreview() {
  return (
    <main className="mx-auto max-w-5xl p-4 pb-24 sm:p-8">
      <header className="mb-6 rounded-panel bg-brand-hover p-6 text-paper">
        <p className="font-bold">PreOnic</p>
        <h1 className="text-heading font-semibold">Upcoming deliveries</h1>
      </header>
      <div className="grid gap-4 sm:grid-cols-2">
        {optionBContracts.map((contract) => (
          <article key={contract.id} className="rounded-panel border border-line bg-paper p-4">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <time className="rounded-panel bg-highlight px-3 py-2 text-subheading font-semibold">{contract.delivery}</time>
              <span className="rounded-panel bg-brand-light px-2 py-1">{contract.status}</span>
            </div>
            <h2 className="text-subheading font-semibold">{contract.product}</h2>
            <p className="text-muted">{contract.farmer} · {contract.enterprise}</p>
            <dl className="my-4 grid grid-cols-2 gap-2 border-y border-line py-3">
              <div><dt className="text-muted">Quantity</dt><dd>{contract.quantity}</dd></div>
              <div><dt className="text-muted">Unit price</dt><dd>{vnd.format(contract.price)} VND</dd></div>
              <div><dt className="text-muted">Total</dt><dd className="font-semibold">{vnd.format(contract.total)} VND</dd></div>
              <div><dt className="text-muted">First milestone · {contract.terms}</dt><dd>{vnd.format(contract.milestone)} VND</dd></div>
            </dl>
            <button className="preview-secondary">{contract.action}</button>
          </article>
        ))}
      </div>
      <button className="preview-primary fixed right-4 bottom-4 sm:right-8 sm:bottom-8">New contract</button>
    </main>
  );
}
