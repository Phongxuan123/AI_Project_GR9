import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import type { Contract } from "../../../client/src/api/contracts";
import { ContractsPage } from "../../../client/src/pages/contracts-page";

const contract: Contract = {
  id: 12, productName: "Brown rice", quantity: 20, unit: "kg", pricePerUnit: 30_000,
  deliveryDate: "2027-01-12", farmerName: "Farmer A", enterpriseName: "Buyer B",
  paymentTerms: "100_delivery", status: "signed", totalValue: 600_000, depositedAmount: 600_000,
  releasedAmount: 0, createdAt: "", updatedAt: "",
  milestones: [{
    id: 23, step: 1, amount: 600_000, confirmedByFarmer: false,
    confirmedByEnterprise: false, released: false, disputed: false,
  }],
};
const reasonLabel = "Dispute reason for milestone 1";

async function fillDispute(reason: string) {
  await userEvent.click(await screen.findByRole("button", { name: "Dispute milestone 1" }));
  await userEvent.type(screen.getByLabelText(reasonLabel), reason);
  return screen.getByRole("button", { name: "Submit dispute" });
}

afterEach(() => vi.unstubAllGlobals());

it("X1: main shows a list refresh error after a successful confirmation", async () => {
  let confirmed = false;
  vi.stubGlobal("fetch", vi.fn(async (_url, options?: RequestInit) => {
    if (options?.method === "POST") {
      confirmed = true;
      return Response.json(contract);
    }
    return confirmed ? Response.json({ error: "List unavailable" }, { status: 503 }) : Response.json([contract]);
  }));
  render(<ContractsPage />);
  await userEvent.click(await screen.findByRole("button", { name: "Confirm milestone 1 as farmer" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("List unavailable");
});

it("X2: main displays the full confirmation name", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => Response.json([contract])));
  render(<ContractsPage />);
  const button = await screen.findByRole("button", { name: "Confirm milestone 1 as farmer" });
  expect(button).toHaveTextContent("Confirm milestone 1 as farmer");
});

it("X3: a normal confirmation triggers a new collection request", async () => {
  const confirmed = { ...contract, milestones: [{ ...contract.milestones[0], confirmedByFarmer: true }] };
  let row = contract;
  const requests: string[] = [];
  vi.stubGlobal("fetch", vi.fn(async (url: string, options?: RequestInit) => {
    requests.push(`${options?.method ?? "GET"} ${url}`);
    if (options?.method === "POST") {
      row = confirmed;
      return Response.json(confirmed);
    }
    return Response.json([row]);
  }));
  render(<ContractsPage />);
  await userEvent.click(await screen.findByRole("button", { name: "Confirm milestone 1 as farmer" }));
  await screen.findByText("farmer confirmed");
  expect(requests).toEqual([
    "GET /api/contracts",
    "POST /api/contracts/12/milestones/23/confirm",
    "GET /api/contracts",
  ]);
});

it("X5/C1: a rejected dispute shows an alert and discards the typed reason", async () => {
  const mockFetch = vi.fn(async (_url, options?: RequestInit) => options?.method === "POST"
    ? Response.json({ error: "Service unavailable" }, { status: 503 })
    : Response.json([contract]));
  vi.stubGlobal("fetch", mockFetch);
  render(<ContractsPage />);
  const reason = "The delivery report is incomplete.";
  await userEvent.click(await fillDispute(reason));

  expect(await screen.findByRole("alert")).toHaveTextContent("Service unavailable");
  await waitFor(() => expect(screen.queryByLabelText(reasonLabel)).not.toBeInTheDocument());
  const send = mockFetch.mock.calls.find(([, options]) => options?.method === "POST");
  expect(send?.[1]?.body).toBe(JSON.stringify({ party: "farmer", reason }));
  await userEvent.click(screen.getByRole("button", { name: "Dispute milestone 1" }));
  expect(screen.getByLabelText(reasonLabel)).toHaveValue("");
});

it("X6: Submit remains enabled while one response is pending", async () => {
  let settle: (response: Response) => void = () => {};
  const pending = new Promise<Response>((resolve) => { settle = resolve; });
  vi.stubGlobal("fetch", vi.fn(async (_url, options?: RequestInit) =>
    options?.method === "POST" ? pending : Response.json([contract])));
  render(<ContractsPage />);
  const submit = await fillDispute("The delivery report is incomplete.");
  await userEvent.click(submit);
  expect(submit).toBeEnabled();
  settle(Response.json({ error: "Service unavailable" }, { status: 503 }));
  await screen.findByRole("alert");
});

it("C8: confirmation stays visible on a disputed milestone whose release is hidden", async () => {
  const disputed = { ...contract, milestones: [{ ...contract.milestones[0], disputed: true, disputeReason: "Incomplete delivery" }] };
  vi.stubGlobal("fetch", vi.fn(async () => Response.json([disputed])));
  render(<ContractsPage />);
  expect(await screen.findByRole("button", { name: "Confirm milestone 1 as farmer" })).toBeVisible();
  expect(screen.queryByRole("button", { name: "Release milestone 1" })).not.toBeInTheDocument();
});
