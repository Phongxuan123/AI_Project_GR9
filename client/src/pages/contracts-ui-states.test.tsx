import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Contract } from "../api/contracts";
import { ContractsPage } from "./contracts-page";

const signed: Contract = {
  id: 17,
  productName: "Cà phê Robusta nhân xanh",
  quantity: 500,
  unit: "kg",
  pricePerUnit: 60_000,
  deliveryDate: "2026-12-30",
  farmerName: "Nguyễn Văn A",
  enterpriseName: "Công ty TNHH Nông sản Tây Nguyên",
  paymentTerms: "50_50",
  status: "signed",
  totalValue: 30_000_000,
  depositedAmount: 0,
  releasedAmount: 0,
  milestones: [{
    id: 10, step: 1, amount: 15_000_000, confirmedByFarmer: false,
    confirmedByEnterprise: false, released: false, disputed: false,
  }],
  createdAt: "2026-12-04T00:00:00.000Z",
  updatedAt: "2026-12-04T00:00:00.000Z",
};
const draft: Contract = { ...signed, id: 18, productName: "Thanh long ruột đỏ", status: "draft", milestones: [] };

afterEach(() => vi.unstubAllGlobals());

describe("Contracts list states and controls", () => {
  it("announces loading while the list is busy", async () => {
    let respond: (response: Response) => void = () => {};
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>((resolve) => { respond = resolve; })));
    render(<ContractsPage />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading");
    expect(screen.getByRole("region", { name: "Contracts" })).toHaveAttribute("aria-busy", "true");
    respond(Response.json([]));
    expect(await screen.findByText("No contracts yet.")).toBeInTheDocument();
  });

  it("shows a friendly load error and Retry recovers the list", async () => {
    const fetchContracts = vi.fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(Response.json([draft]));
    vi.stubGlobal("fetch", fetchContracts);
    render(<ContractsPage />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't load contracts");
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText(draft.productName)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(fetchContracts).toHaveBeenCalledTimes(2);
  });

  it("shows the empty-list message after a successful response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json([])));
    render(<ContractsPage />);
    expect(await screen.findByText("No contracts yet.")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("filters the displayed rows by status and clears the filter", async () => {
    const fetchContracts = vi.fn().mockResolvedValue(Response.json([signed, draft]));
    vi.stubGlobal("fetch", fetchContracts);
    render(<ContractsPage />);
    await screen.findByText(signed.productName);
    const filter = screen.getByRole("combobox", { name: "Filter by status" });
    await userEvent.selectOptions(filter, "draft");
    expect(screen.getByText(draft.productName)).toBeInTheDocument();
    expect(screen.queryByText(signed.productName)).not.toBeInTheDocument();
    await userEvent.selectOptions(filter, "cancelled");
    expect(screen.getByText("No contracts match this status.")).toBeInTheDocument();
    await userEvent.selectOptions(filter, "all");
    expect(screen.getByText(signed.productName)).toBeInTheDocument();
    expect(fetchContracts).toHaveBeenCalledTimes(1);
  });

  it("gives every rendered input and select a visible label and an accessible name", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json([signed])));
    const { container } = render(<ContractsPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Dispute milestone 1" }));
    for (const control of container.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input, select")) {
      expect(control).toHaveAccessibleName();
      expect(control.labels?.[0]).toBeVisible();
    }
  });

  it("gives each action button an accessible name, including milestone controls", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json([signed])));
    render(<ContractsPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Dispute milestone 1" }));
    expect(screen.getByRole("button", { name: "Confirm milestone 1 as farmer" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Record deposit" })).toBeInTheDocument();
    for (const button of screen.getAllByRole("button")) expect(button).toHaveAccessibleName();
  });
});
