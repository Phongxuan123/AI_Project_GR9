import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { ContractsPage } from "./contracts-page";

afterEach(() => vi.unstubAllGlobals());

it("labels the 30_70 selection with the first installment first", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => Response.json([])));
  render(<ContractsPage />);
  await screen.findByText("No contracts yet.");

  const terms = screen.getByLabelText("Payment terms");
  await userEvent.selectOptions(terms, "30_70");
  expect(terms).toHaveValue("30_70");
  expect(terms).toHaveDisplayValue("30% / 70% (30_70)");
});
