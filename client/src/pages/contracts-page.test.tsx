import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ContractsPage } from "./contracts-page";
import type { Contract } from "../api/contracts";

const signedContract: Contract = {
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
  depositedAmount: 0,
  releasedAmount: 0,
  milestones: [
    { id: 1, step: 1, amount: 15_000_000, confirmedByFarmer: false, confirmedByEnterprise: false, released: false, disputed: false },
    { id: 2, step: 2, amount: 15_000_000, confirmedByFarmer: false, confirmedByEnterprise: false, released: false, disputed: false },
  ],
  createdAt: "2026-12-02T00:00:00.000Z",
  updatedAt: "2026-12-02T00:00:00.000Z",
};

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

/** A tiny fake API: the list always returns `contracts`; other requests get the answer from `answer`. */
function fakeApi(contracts: Contract[], answer: (url: string, init?: RequestInit) => Response | undefined = () => undefined) {
  const calls: { url: string; method: string }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const method = init?.method ?? "GET";
      calls.push({ url, method });
      return answer(url, init) ?? (method === "GET" ? json(contracts) : json({ error: "unexpected call" }, 500));
    }),
  );
  return calls;
}

afterEach(() => vi.unstubAllGlobals());

describe("ContractsPage", () => {
  it("AC2: submitting an empty form shows 'Product name is required' and sends no request", async () => {
    const calls = fakeApi([]);
    render(<ContractsPage />);
    await screen.findByText("No contracts yet.");
    await userEvent.click(screen.getByRole("button", { name: "Create contract" }));
    expect(await screen.findByText("Product name is required")).toBeInTheDocument();
    expect(calls.filter((c) => c.method !== "GET")).toHaveLength(0);
  });

  it("shows the server's message when a status change is rejected (it must stay visible)", async () => {
    fakeApi([signedContract], (url, init) =>
      url.endsWith("/status") && init?.method === "PATCH"
        ? json({ error: "Cannot complete: every milestone must be released first" }, 400)
        : undefined,
    );
    render(<ContractsPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Mark completed" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Cannot complete: every milestone must be released first");
  });

  it("shows the server's message when a deposit is rejected", async () => {
    fakeApi([signedContract], (url, init) =>
      url.endsWith("/deposit") && init?.method === "POST"
        ? json({ error: "Deposit would exceed the total value (30000000)" }, 400)
        : undefined,
    );
    render(<ContractsPage />);
    await userEvent.type(await screen.findByPlaceholderText("Deposit amount (VND)"), "40000000");
    await userEvent.click(screen.getByRole("button", { name: "Record deposit" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Deposit would exceed the total value");
  });

  it("shows the server's message when a release is rejected", async () => {
    fakeApi([signedContract], (url, init) =>
      url.endsWith("/release") && init?.method === "POST"
        ? json({ error: "Both parties must confirm the milestone before it can be released" }, 400)
        : undefined,
    );
    render(<ContractsPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Release milestone 1" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Both parties must confirm"));
  });

  it("offers Confirm and Release only on unreleased milestones of a signed contract", async () => {
    const released = { ...signedContract, milestones: [{ ...signedContract.milestones[0], released: true }, signedContract.milestones[1]] };
    fakeApi([released]);
    render(<ContractsPage />);
    await screen.findByText(/Milestone 1:/);
    expect(screen.queryByRole("button", { name: "Release milestone 1" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Release milestone 2" })).toBeInTheDocument();
  });

  it("hides Edit and Delete for a contract that is not a draft", async () => {
    fakeApi([signedContract]);
    render(<ContractsPage />);
    await screen.findByText("Cà phê Robusta");
    expect(screen.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
  });
});
