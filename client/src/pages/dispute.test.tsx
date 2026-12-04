import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ContractsPage } from "./contracts-page";
import type { Contract } from "../api/contracts";

const base: Contract = {
  id: 7,
  productName: "Cà phê Robusta",
  quantity: 500,
  unit: "kg",
  pricePerUnit: 60000,
  deliveryDate: "2026-12-30",
  farmerName: "Nguyễn Văn A",
  enterpriseName: "Công ty B",
  paymentTerms: "50_50",
  status: "signed",
  totalValue: 30_000_000,
  depositedAmount: 30_000_000,
  releasedAmount: 0,
  milestones: [
    { id: 1, step: 1, amount: 15_000_000, confirmedByFarmer: true, confirmedByEnterprise: true, released: false, disputed: false },
    { id: 2, step: 2, amount: 15_000_000, confirmedByFarmer: false, confirmedByEnterprise: false, released: false, disputed: false },
  ],
  createdAt: "2026-12-02T00:00:00.000Z",
  updatedAt: "2026-12-02T00:00:00.000Z",
};

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

function fakeApi(contracts: Contract[], answer: (url: string, init?: RequestInit) => Response | undefined = () => undefined) {
  const calls: { url: string; method: string; body?: string }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const method = init?.method ?? "GET";
      calls.push({ url, method, body: init?.body as string | undefined });
      return answer(url, init) ?? (method === "GET" ? json(contracts) : json({ error: "unexpected call" }, 500));
    }),
  );
  return calls;
}

afterEach(() => vi.unstubAllGlobals());

describe("US-05 dispute on the contracts page", () => {
  it("AC1: opening a dispute sends the party and reason to the API for that milestone", async () => {
    const calls = fakeApi([base], (url, init) =>
      url === "/api/contracts/7/milestones/1/dispute" && init?.method === "POST" ? json(base) : undefined,
    );
    render(<ContractsPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Dispute milestone 1" }));
    await userEvent.selectOptions(screen.getByLabelText("Dispute opened by"), "enterprise");
    await userEvent.type(screen.getByLabelText("Dispute reason for milestone 1"), "Wrong quantity delivered");
    await userEvent.click(screen.getByRole("button", { name: "Submit dispute" }));

    const posts = calls.filter((c) => c.method === "POST");
    expect(posts).toHaveLength(1);
    expect(posts[0].url).toBe("/api/contracts/7/milestones/1/dispute");
    expect(JSON.parse(posts[0].body ?? "{}")).toEqual({ party: "enterprise", reason: "Wrong quantity delivered" });
  });

  it("AC2: an empty reason shows 'Reason is required' and sends no request", async () => {
    const calls = fakeApi([base]);
    render(<ContractsPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Dispute milestone 1" }));
    await userEvent.type(screen.getByLabelText("Dispute reason for milestone 1"), "   ");
    await userEvent.click(screen.getByRole("button", { name: "Submit dispute" }));
    expect(await screen.findByText("Reason is required")).toBeInTheDocument();
    expect(calls.filter((c) => c.method !== "GET")).toHaveLength(0);
  });

  it("a disputed milestone shows who opened it and why, and has no Release button", async () => {
    const disputed: Contract = {
      ...base,
      milestones: [
        { ...base.milestones[0], disputed: true, disputeReason: "Wrong quantity delivered", disputedBy: "farmer" },
        base.milestones[1],
      ],
    };
    fakeApi([disputed]);
    render(<ContractsPage />);
    const item = (await screen.findByText(/Milestone 1:/)).closest("li") as HTMLElement;
    expect(within(item).getByText(/Wrong quantity delivered/)).toBeInTheDocument();
    expect(within(item).getByText(/disputed by farmer/i)).toBeInTheDocument();
    expect(within(item).queryByRole("button", { name: "Release milestone 1" })).not.toBeInTheDocument();
    expect(within(item).queryByRole("button", { name: "Dispute milestone 1" })).not.toBeInTheDocument();
    // the other milestone is not affected
    expect(screen.getByRole("button", { name: "Release milestone 2" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Dispute milestone 2" })).toBeInTheDocument();
  });

  it("shows the server's message when the dispute is rejected (it must stay visible)", async () => {
    fakeApi([base], (url, init) =>
      url.endsWith("/dispute") && init?.method === "POST"
        ? json({ error: "A released milestone cannot be disputed" }, 400)
        : undefined,
    );
    render(<ContractsPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Dispute milestone 1" }));
    await userEvent.type(screen.getByLabelText("Dispute reason for milestone 1"), "Changed my mind");
    await userEvent.click(screen.getByRole("button", { name: "Submit dispute" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("A released milestone cannot be disputed");
  });

  it("AC4: a released milestone cannot be disputed from the page", async () => {
    const released: Contract = { ...base, milestones: [{ ...base.milestones[0], released: true }, base.milestones[1]] };
    fakeApi([released]);
    render(<ContractsPage />);
    await screen.findByText(/Milestone 1:/);
    expect(screen.queryByRole("button", { name: "Dispute milestone 1" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Dispute milestone 2" })).toBeInTheDocument();
  });

  it("offers no dispute on a contract that is not signed", async () => {
    fakeApi([{ ...base, status: "cancelled" }]);
    render(<ContractsPage />);
    await screen.findByText(/Milestone 1:/);
    expect(screen.queryByRole("button", { name: /Dispute milestone/ })).not.toBeInTheDocument();
  });

  it("cancelling the form closes it without sending anything", async () => {
    const calls = fakeApi([base]);
    render(<ContractsPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Dispute milestone 1" }));
    await userEvent.click(screen.getByRole("button", { name: "Cancel dispute" }));
    expect(screen.queryByLabelText("Dispute reason for milestone 1")).not.toBeInTheDocument();
    expect(calls.filter((c) => c.method !== "GET")).toHaveLength(0);
  });
});
