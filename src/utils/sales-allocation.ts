export type AllocatableDiscount = {
  id: number;
  discountName: string;
  discountAmount: number;
};

export function roundSalesMoney(value: number): number {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function remainingQuantity(sourceQuantity: number, consumedQuantity: number): number {
  const source = Number.isFinite(Number(sourceQuantity)) ? Number(sourceQuantity) : 0;
  const consumed = Number.isFinite(Number(consumedQuantity)) ? Number(consumedQuantity) : 0;
  return Math.max(source - consumed, 0);
}

export function prorateLineDiscounts<T extends AllocatableDiscount>(
  discounts: T[],
  allocatedQuantity: number,
  baseQuantity: number,
): T[] {
  const base = Number(baseQuantity);
  if (!Number.isFinite(base) || base <= 0) {
    return discounts.map((discount) => ({ ...discount }));
  }

  const allocated = Math.max(0, Math.min(Number(allocatedQuantity) || 0, base));
  const ratio = allocated / base;

  return discounts.map((discount) => ({
    ...discount,
    discountAmount: roundSalesMoney(Number(discount.discountAmount || 0) * ratio),
  }));
}
