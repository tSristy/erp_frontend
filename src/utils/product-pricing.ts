export interface ProductPriceEntry {
  priceType?: string;
  price?: number | string | null;
  validFrom?: string | null;
  validTo?: string | null;
  isVatInclusive?: boolean | null;
}

export interface PricedProductLike {
  price?: number | string | null;
  vatRate?: number | string | null;
  isVatInclusive?: boolean | null;
  prices?: ProductPriceEntry[] | null;
}

export interface ResolvedProductPricing {
  unitPrice: number;
  vatRate: number;
  isVatInclusive: boolean;
  appliedPriceType: "WHOLESALE" | "RETAIL" | "DEFAULT";
}

function normalizeDateOnly(value?: string | null): string | null {
  if (!value) return null;
  const trimmed = String(value).trim();
  if (!trimmed) return null;
  return trimmed.slice(0, 10);
}

export function getTargetPriceTypeForPriceList(
  customerPriceList?: string | null,
): "WHOLESALE" | "RETAIL" {
  const normalized = String(customerPriceList || "").trim().toUpperCase();
  if (normalized === "DISTRIBUTOR" || normalized === "WHOLESALE") {
    return "WHOLESALE";
  }
  return "RETAIL";
}

export function getPriceListDisplayLabel(customerPriceList?: string | null): string {
  const target = getTargetPriceTypeForPriceList(customerPriceList);
  if (target === "WHOLESALE") {
    return "Distributor (Wholesale Price)";
  }
  return "Standard (Retail Price)";
}

function pickBestPriceEntry(
  prices: ProductPriceEntry[],
  priceType: string,
  effectiveDate: string,
): ProductPriceEntry | null {
  const matchingType = prices.filter(
    (entry) =>
      String(entry?.priceType || "").trim().toUpperCase() === priceType &&
      entry?.price !== null &&
      entry?.price !== undefined &&
      String(entry.price).trim() !== "" &&
      Number.isFinite(Number(entry.price)),
  );

  if (matchingType.length === 0) return null;

  const dateValid = matchingType.filter((entry) => {
    const from = normalizeDateOnly(entry.validFrom);
    const to = normalizeDateOnly(entry.validTo);
    if (from && effectiveDate < from) return false;
    if (to && effectiveDate > to) return false;
    return true;
  });

  const pool = dateValid.length > 0 ? dateValid : matchingType;

  // Prefer the entry with the most recent validFrom date (open-ended or explicitly dated)
  const sorted = [...pool].sort((a, b) => {
    const aFrom = normalizeDateOnly(a.validFrom) || "";
    const bFrom = normalizeDateOnly(b.validFrom) || "";
    return bFrom.localeCompare(aFrom);
  });

  return sorted[0] || null;
}

/**
 * Resolves unit price, VAT rate, and VAT-inclusive flag for a product based on
 * the customer's configured priceList (STANDARD -> RETAIL, DISTRIBUTOR -> WHOLESALE)
 * and the document date against ProductPrice.validFrom / validTo.
 */
export function resolveProductPriceForCustomer(
  product: PricedProductLike | null | undefined,
  customerPriceList?: string | null,
  documentDate?: string | null,
): ResolvedProductPricing {
  const fallbackRate = Number(product?.vatRate ?? 0);
  const vatRate = Number.isFinite(fallbackRate) && fallbackRate >= 0 ? fallbackRate : 0;

  if (!product) {
    return {
      unitPrice: 0,
      vatRate: 0,
      isVatInclusive: false,
      appliedPriceType: "DEFAULT",
    };
  }

  const effectiveDate =
    normalizeDateOnly(documentDate) || new Date().toISOString().slice(0, 10);
  const prices = Array.isArray(product.prices) ? product.prices : [];
  const preferredType = getTargetPriceTypeForPriceList(customerPriceList);
  const fallbackType = preferredType === "WHOLESALE" ? "RETAIL" : "WHOLESALE";

  const preferredMatch = pickBestPriceEntry(prices, preferredType, effectiveDate);
  if (preferredMatch) {
    return {
      unitPrice: Number(preferredMatch.price),
      vatRate,
      isVatInclusive:
        preferredMatch.isVatInclusive !== null && preferredMatch.isVatInclusive !== undefined
          ? Boolean(preferredMatch.isVatInclusive)
          : Boolean(product.isVatInclusive),
      appliedPriceType: preferredType,
    };
  }

  const fallbackMatch = pickBestPriceEntry(prices, fallbackType, effectiveDate);
  if (fallbackMatch) {
    return {
      unitPrice: Number(fallbackMatch.price),
      vatRate,
      isVatInclusive:
        fallbackMatch.isVatInclusive !== null && fallbackMatch.isVatInclusive !== undefined
          ? Boolean(fallbackMatch.isVatInclusive)
          : Boolean(product.isVatInclusive),
      appliedPriceType: fallbackType,
    };
  }

  const anyPrice = prices.find(
    (entry) =>
      entry?.price !== null &&
      entry?.price !== undefined &&
      String(entry.price).trim() !== "" &&
      Number.isFinite(Number(entry.price)),
  );
  if (anyPrice) {
    return {
      unitPrice: Number(anyPrice.price),
      vatRate,
      isVatInclusive:
        anyPrice.isVatInclusive !== null && anyPrice.isVatInclusive !== undefined
          ? Boolean(anyPrice.isVatInclusive)
          : Boolean(product.isVatInclusive),
      appliedPriceType: "DEFAULT",
    };
  }

  const basePrice = Number(product.price ?? 0);
  return {
    unitPrice: Number.isFinite(basePrice) ? basePrice : 0,
    vatRate,
    isVatInclusive: Boolean(product.isVatInclusive),
    appliedPriceType: "DEFAULT",
  };
}
