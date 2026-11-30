export const PAYMENT_TERMS = ["50_50", "30_70", "100_delivery", "100_upfront"] as const;
export type PaymentTerms = (typeof PAYMENT_TERMS)[number];

export interface Contract {
  id: number;
  productName: string;
  quantity: number;
  unit: string;
  pricePerUnit: number;
  deliveryDate: string; // YYYY-MM-DD
  farmerName: string;
  enterpriseName: string;
  paymentTerms: PaymentTerms;
  status: string;
  totalValue: number;
  createdAt: string;
  updatedAt: string;
}

export interface ContractInput {
  productName: string;
  quantity: number;
  unit: string;
  pricePerUnit: number;
  deliveryDate: string;
  farmerName: string;
  enterpriseName: string;
  paymentTerms: PaymentTerms;
}

const BASE = "/api/contracts";

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: init?.body ? { "Content-Type": "application/json" } : undefined,
    });
  } catch {
    throw new Error("Cannot reach the server");
  }
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // response had no JSON body; keep the generic message
    }
    throw new Error(message);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const listContracts = () => request<Contract[]>(BASE);

export const createContract = (input: ContractInput) =>
  request<Contract>(BASE, { method: "POST", body: JSON.stringify(input) });

export const updateContract = (id: number, input: ContractInput) =>
  request<Contract>(`${BASE}/${id}`, { method: "PUT", body: JSON.stringify(input) });

export const deleteContract = (id: number) => request<void>(`${BASE}/${id}`, { method: "DELETE" });
