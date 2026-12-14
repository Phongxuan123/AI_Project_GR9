export type Party = "farmer" | "enterprise";

export const PAYMENT_TERMS = ["50_50", "30_70", "100_delivery", "100_upfront"] as const;
export type PaymentTerms = (typeof PAYMENT_TERMS)[number];

export interface Milestone {
  id: number;
  step: number;
  amount: number;
  confirmedByFarmer: boolean;
  confirmedByEnterprise: boolean;
  released: boolean;
  disputed: boolean;
  disputeReason?: string | null; // US-05
  disputedBy?: Party | null;
}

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
  depositedAmount: number;
  releasedAmount: number;
  milestones: Milestone[];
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

const apiUrl = (import.meta.env.VITE_API_URL ?? "").replace(/\/+$/, "");
const BASE = `${apiUrl}/api/contracts`;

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

export const CONTRACT_STATUSES = ["draft", "pending", "signed", "completed", "cancelled"] as const;
export type ContractStatus = (typeof CONTRACT_STATUSES)[number];

// Mirrors the server table (US-02); the server stays the source of truth and still validates.
export const NEXT_STATUSES: Record<ContractStatus, ContractStatus[]> = {
  draft: ["pending", "cancelled"],
  pending: ["signed", "cancelled"],
  signed: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

export const updateContractStatus = (id: number, status: ContractStatus) =>
  request<Contract>(`${BASE}/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });

export const depositToContract = (id: number, amount: number) =>
  request<Contract>(`${BASE}/${id}/deposit`, { method: "POST", body: JSON.stringify({ amount }) });

export const confirmMilestone = (contractId: number, milestoneId: number, party: Party) =>
  request<Contract>(`${BASE}/${contractId}/milestones/${milestoneId}/confirm`, {
    method: "POST",
    body: JSON.stringify({ party }),
  });

export const releaseMilestone = (contractId: number, milestoneId: number) =>
  request<Contract>(`${BASE}/${contractId}/milestones/${milestoneId}/release`, { method: "POST" });

export const disputeMilestone = (contractId: number, milestoneId: number, party: Party, reason: string) =>
  request<Contract>(`${BASE}/${contractId}/milestones/${milestoneId}/dispute`, {
    method: "POST",
    body: JSON.stringify({ party, reason }),
  });
