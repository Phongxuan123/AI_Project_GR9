// Prisma reads and writes these amounts through its signed 32-bit Int type.
export const MAX_STORED_VND = 2_147_483_647;
export const CONTRACT_TOTAL_ERROR = "Contract value is outside the supported VND range";

export function contractTotalVnd(quantity: number, pricePerUnit: number): number {
  return Math.round(quantity * pricePerUnit);
}

export function canStoreContractTotal(amount: number): boolean {
  return Number.isSafeInteger(amount) && amount > 0 && amount <= MAX_STORED_VND;
}
