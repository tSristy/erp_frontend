/**
 * Shared utility for calculating VAT, Line Totals, and Document Totals
 * Compliant with Bangladesh VAT Act 2012 & NBR standards.
 */

export interface VatCalculationResult {
  baseAmount: number;
  vatTotal: number;
  lineTotal: number;
}

export function calculateLineVat(
  quantity: number,
  unitPrice: number,
  discountTotal: number = 0,
  vatRate: number = 0,
  isVatInclusive: boolean = false,
): VatCalculationResult {
  const qty = Number(quantity || 0);
  const price = Number(unitPrice || 0);
  const discount = Number(discountTotal || 0);
  const gross = Math.max(0, qty * price - discount);
  const rate = Math.max(0, Number(vatRate || 0));

  if (rate === 0 || gross === 0) {
    return {
      baseAmount: Number(gross.toFixed(2)),
      vatTotal: 0,
      lineTotal: Number(gross.toFixed(2)),
    };
  }

  if (isVatInclusive) {
    // VAT is already included in unit price / gross total:
    // VAT = Gross * (Rate / (100 + Rate))
    const vat = gross * (rate / (100 + rate));
    const base = gross - vat;
    return {
      baseAmount: Number(base.toFixed(2)),
      vatTotal: Number(vat.toFixed(2)),
      lineTotal: Number(gross.toFixed(2)),
    };
  } else {
    // VAT is added on top of base amount:
    // VAT = Gross * (Rate / 100)
    const vat = gross * (rate / 100);
    const total = gross + vat;
    return {
      baseAmount: Number(gross.toFixed(2)),
      vatTotal: Number(vat.toFixed(2)),
      lineTotal: Number(total.toFixed(2)),
    };
  }
}

export function calculateDocumentTotals<T extends {
  quantity?: number;
  unitPrice?: number;
  discounts?: { discountAmount?: number }[];
  vatRate?: number;
  isVatInclusive?: boolean;
  vatTotal?: number;
  lineTotal?: number;
}>(
  details: T[],
  headerDiscounts: { discountAmount?: number }[] = [],
): { subTotal: number; vatTotal: number; totalAmount: number } {
  let subTotal = 0;
  let totalVat = 0;

  for (const detail of details) {
    const qty = Number(detail.quantity || 0);
    const price = Number(detail.unitPrice || 0);
    const lineDiscount = (detail.discounts || []).reduce((s, d) => s + Number(d.discountAmount || 0), 0);
    const rate = Number(detail.vatRate || 0);
    const inclusive = Boolean(detail.isVatInclusive);

    const result = calculateLineVat(qty, price, lineDiscount, rate, inclusive);
    subTotal += result.baseAmount;
    totalVat += result.vatTotal;
  }

  const globalDiscount = headerDiscounts.reduce((s, d) => s + Number(d.discountAmount || 0), 0);
  const totalAmount = Math.max(0, subTotal + totalVat - globalDiscount);

  return {
    subTotal: Number(subTotal.toFixed(2)),
    vatTotal: Number(totalVat.toFixed(2)),
    totalAmount: Number(totalAmount.toFixed(2)),
  };
}
