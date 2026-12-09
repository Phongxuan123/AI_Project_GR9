import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import type { Contract } from "../api/contracts";
import { ContractsPage } from "./contracts-page";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("returns to the create form after deleting the draft currently being edited", async () => {
  const draft: Contract = {
    id: 12, productName: "Brown rice", quantity: 20, unit: "kg", pricePerUnit: 30_000,
    deliveryDate: "2027-01-12", farmerName: "Farmer A", enterpriseName: "Buyer B",
    paymentTerms: "50_50", status: "draft", totalValue: 600_000, depositedAmount: 0,
    releasedAmount: 0, milestones: [], createdAt: "", updatedAt: "",
  };
  let rows = [draft];
  vi.spyOn(window, "confirm").mockReturnValue(true);
  vi.stubGlobal("fetch", vi.fn(async (_url, options?: RequestInit) => {
    if (options?.method === "DELETE") {
      rows = [];
      return new Response(null, { status: 204 });
    }
    return Response.json(rows);
  }));

  render(<ContractsPage />);
  await userEvent.click(await screen.findByRole("button", { name: "Edit" }));
  expect(screen.getByRole("heading", { name: "Edit contract #12" })).toBeVisible();
  await userEvent.click(screen.getByRole("button", { name: "Delete" }));
  await screen.findByText("No contracts yet.");
  expect(screen.queryByRole("button", { name: "Save changes" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Create contract" })).toBeVisible();
  expect(screen.getByLabelText("Product name")).toHaveValue("");
});
