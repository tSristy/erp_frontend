/** Quantities are sums of document line quantities, never the number of line items. */
export type QuantityField = "quantity" | "orderedQty";

export function readLineQuantity(line: unknown, key: QuantityField): number {
  if (!line || typeof line !== "object") return 0;
  const entry = line as Record<string, unknown>;
  // An ordered PO exposes orderedQty; receipt/delivery/invoice expose quantity.
  const raw = key === "orderedQty" ? entry.orderedQty ?? entry.quantity : entry.quantity;
  const number = typeof raw === "string" ? Number(raw.trim()) : Number(raw);
  return Number.isFinite(number) ? number : 0;
}

export function sumDocumentQuantity(lines: readonly unknown[] | undefined | null, key: QuantityField): number {
  return (lines || []).reduce<number>((total, line) => total + readLineQuantity(line, key), 0);
}

export function formatDocumentQty(quantity: number): string {
  return quantity.toLocaleString("en-US", { maximumFractionDigits: 3 });
}
