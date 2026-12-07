export type CostAccountingTreatment =
  | "INVENTORY_COST"
  | "DIRECT_EXPENSE"
  | "RECOVERABLE_VAT"
  | "NON_RECOVERABLE_TAX"
  | "WITHHOLDING_DEDUCTION";

export type CostCalculationBasis =
  | "FIXED_AMOUNT"
  | "PCT_OF_SUBTOTAL"
  | "PCT_OF_VAT";

export interface PurchaseCostFormData {
  id: string | number;
  costHead: string;
  detailLineIndex: string; // "" = All Lines, "0", "1", ... = specific line index
  accountingTreatment: CostAccountingTreatment;
  calculationBasis: CostCalculationBasis;
  rate: string;
  amount: string;
  isVatInclusive: boolean;
  includedInInventoryCost: boolean;
  payableToVendor: boolean;
  costVendor?: string; // "" = Same as Main Vendor, otherwise BusinessPartner ID
  remarks: string;
}

export interface CostHeadOptionMeta {
  value: string;
  label: string;
  meta?: string;
  defaultTreatment?: CostAccountingTreatment;
  defaultCalculationBasis?: CostCalculationBasis;
  defaultIncludedInInventoryCost?: boolean;
  defaultPayableToVendor?: boolean;
  accountId?: string;
  accountName?: string;
}

export interface PurchaseCostSummary {
  goodsGrossSubtotal: number;
  goodsVatExclusiveBase: number;
  totalVat: number;
  recoverableVat: number;
  nonRecoverableTax: number;
  inventoryCostTotal: number;
  directExpenseTotal: number;
  withholdingTotal: number;
  vdsAmount: number;
  tdsAmount: number;
  vendorPayableAdditions: number;
  otherVendorPayableTotal: number;
  thirdPartyPayableTotal: number;
  totalAmount: number;
  netPayableAmount: number;
  computedCosts: PurchaseCostFormData[];
}

export const COST_TREATMENT_OPTIONS: Array<{ value: CostAccountingTreatment; label: string }> = [
  { value: "INVENTORY_COST", label: "Inventory Cost" },
  { value: "DIRECT_EXPENSE", label: "Direct Expense" },
  { value: "RECOVERABLE_VAT", label: "Recoverable VAT" },
  { value: "NON_RECOVERABLE_TAX", label: "Non-recoverable Tax" },
  { value: "WITHHOLDING_DEDUCTION", label: "Withholding Deduction (VDS / TDS)" },
];

export const COST_BASIS_OPTIONS: Array<{ value: CostCalculationBasis; label: string }> = [
  { value: "FIXED_AMOUNT", label: "Fixed Amount" },
  { value: "PCT_OF_SUBTOTAL", label: "% of Net Base" },
  { value: "PCT_OF_VAT", label: "% of VAT (VDS)" },
];

export function createPurchaseCostRow(id: string | number = Date.now()): PurchaseCostFormData {
  return {
    id,
    costHead: "",
    detailLineIndex: "",
    accountingTreatment: "INVENTORY_COST",
    calculationBasis: "FIXED_AMOUNT",
    rate: "",
    amount: "0",
    isVatInclusive: false,
    includedInInventoryCost: true,
    payableToVendor: true,
    costVendor: "",
    remarks: "",
  };
}

export function inferDefaultsForCostHead(option?: CostHeadOptionMeta): {
  accountingTreatment: CostAccountingTreatment;
  calculationBasis: CostCalculationBasis;
  includedInInventoryCost: boolean;
  payableToVendor: boolean;
} {
  if (!option) {
    return {
      accountingTreatment: "INVENTORY_COST",
      calculationBasis: "FIXED_AMOUNT",
      includedInInventoryCost: true,
      payableToVendor: true,
    };
  }

  const text = `${option.label || ""} ${option.meta || ""}`.toUpperCase();

  // Respect explicitly configured backend defaults first, unless name strongly indicates VAT/VDS/TDS on legacy unconfigured heads
  let treatment: CostAccountingTreatment = option.defaultTreatment || "INVENTORY_COST";
  let basis: CostCalculationBasis = option.defaultCalculationBasis || "FIXED_AMOUNT";
  let includedInInventoryCost =
    option.defaultIncludedInInventoryCost !== undefined
      ? Boolean(option.defaultIncludedInInventoryCost)
      : treatment === "INVENTORY_COST";
  let payableToVendor =
    option.defaultPayableToVendor !== undefined
      ? Boolean(option.defaultPayableToVendor)
      : treatment !== "WITHHOLDING_DEDUCTION";

  // Smart fallback for legacy CostHeads that still have default INVENTORY_COST + FIXED_AMOUNT
  if (!option.defaultTreatment || (option.defaultTreatment === "INVENTORY_COST" && option.defaultCalculationBasis === "FIXED_AMOUNT")) {
    if (text.includes("VDS")) {
      treatment = "WITHHOLDING_DEDUCTION";
      basis = "PCT_OF_VAT";
      includedInInventoryCost = false;
      payableToVendor = false;
    } else if (text.includes("TDS")) {
      treatment = "WITHHOLDING_DEDUCTION";
      basis = "PCT_OF_SUBTOTAL";
      includedInInventoryCost = false;
      payableToVendor = false;
    } else if (text.includes("VAT") || text.includes("MUSHAK")) {
      treatment = "RECOVERABLE_VAT";
      basis = "PCT_OF_SUBTOTAL";
      includedInInventoryCost = false;
      payableToVendor = true;
    }
  }

  if (treatment === "WITHHOLDING_DEDUCTION") {
    includedInInventoryCost = false;
    payableToVendor = false;
  } else if (treatment === "INVENTORY_COST") {
    includedInInventoryCost = true;
  } else if (treatment === "DIRECT_EXPENSE" || treatment === "RECOVERABLE_VAT") {
    includedInInventoryCost = false;
  }

  return {
    accountingTreatment: treatment,
    calculationBasis: basis,
    includedInInventoryCost,
    payableToVendor,
  };
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function isTaxTreatment(t: CostAccountingTreatment): boolean {
  return t === "RECOVERABLE_VAT" || t === "NON_RECOVERABLE_TAX";
}

function isVatNamed(costHeadId: string, costHeadMap: Map<string, CostHeadOptionMeta>): boolean {
  const head = costHeadMap.get(String(costHeadId));
  if (!head) return false;
  const text = `${head.label || ""} ${head.meta || ""}`.toUpperCase();
  return text.includes("VAT") || text.includes("MUSHAK");
}

function isVdsRow(row: PurchaseCostFormData, costHeadMap: Map<string, CostHeadOptionMeta>): boolean {
  if (row.calculationBasis === "PCT_OF_VAT") return true;
  const head = costHeadMap.get(String(row.costHead));
  if (!head) return false;
  const text = `${head.label || ""} ${head.meta || ""}`.toUpperCase();
  return text.includes("VDS");
}

function parseLineIdx(raw: string, lineCount: number): number | null {
  if (raw === "" || raw === null || raw === undefined) return null;
  const parsed = Number.parseInt(String(raw), 10);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed >= lineCount) return null;
  return parsed;
}

export function calculatePurchaseDocumentTotals(
  lineNetTotals: number[],
  headerDiscount: number,
  costs: PurchaseCostFormData[],
  costHeads: CostHeadOptionMeta[] = [],
  mainVendorId?: string,
): PurchaseCostSummary {
  const safeHeaderDiscount = Math.max(0, Number.isFinite(headerDiscount) ? headerDiscount : 0);
  const lineGross = lineNetTotals.map((v) => Math.max(0, Number.isFinite(v) ? v : 0));
  const sumLineGross = lineGross.reduce((a, b) => a + b, 0);
  const docGross = Math.max(0, sumLineGross - safeHeaderDiscount);
  const lineCount = lineGross.length;

  const costHeadMap = new Map<string, CostHeadOptionMeta>();
  costHeads.forEach((h) => costHeadMap.set(String(h.value), h));

  const workingCosts = costs.map((c) => ({ ...c }));
  const lineInclusiveVat = new Array<number>(lineCount).fill(0);

  let totalInclusiveVat = 0;
  let vatBasisForVds = 0;

  // Pass 1: Inclusive VAT / Tax rows
  workingCosts.forEach((row) => {
    if (isTaxTreatment(row.accountingTreatment) && row.isVatInclusive) {
      const idx = parseLineIdx(row.detailLineIndex, lineCount);
      const scopeGross = idx !== null ? lineGross[idx] : docGross;
      let amt = Math.max(0, Number.parseFloat(row.amount || "0") || 0);

      if (row.calculationBasis === "PCT_OF_SUBTOTAL") {
        const rate = Math.max(0, Number.parseFloat(row.rate || "0") || 0);
        amt = rate > 0 ? round2((scopeGross * rate) / (100 + rate)) : 0;
        row.amount = amt.toFixed(2);
      }

      totalInclusiveVat += amt;
      if (idx !== null) {
        lineInclusiveVat[idx] += amt;
      }
      if (row.accountingTreatment === "RECOVERABLE_VAT" || isVatNamed(row.costHead, costHeadMap)) {
        vatBasisForVds += amt;
      }
    }
  });

  const docBase = Math.max(0, round2(docGross - totalInclusiveVat));
  const docLevelInclRatio = docGross > 0 ? docBase / docGross : 1;
  const lineBase = lineGross.map((g, i) =>
    lineInclusiveVat[i] > 0
      ? Math.max(0, round2(g - lineInclusiveVat[i]))
      : round2(g * docLevelInclRatio),
  );

  // Pass 2: Exclusive VAT/Tax & all other non-PCT_OF_VAT rows
  workingCosts.forEach((row) => {
    if (isTaxTreatment(row.accountingTreatment) && row.isVatInclusive) return;
    if (row.calculationBasis === "PCT_OF_VAT") return;

    const idx = parseLineIdx(row.detailLineIndex, lineCount);
    const scopeBase = idx !== null ? lineBase[idx] : docBase;
    let amt = Math.max(0, Number.parseFloat(row.amount || "0") || 0);

    if (row.calculationBasis === "PCT_OF_SUBTOTAL") {
      const rate = Math.max(0, Number.parseFloat(row.rate || "0") || 0);
      amt = round2((scopeBase * rate) / 100);
      row.amount = amt.toFixed(2);
    }

    if (row.accountingTreatment === "RECOVERABLE_VAT" || (row.accountingTreatment === "NON_RECOVERABLE_TAX" && isVatNamed(row.costHead, costHeadMap))) {
      vatBasisForVds += amt;
    }
  });

  // Fallback for VDS when only Non-Recoverable Tax exists without "VAT" in name
  if (vatBasisForVds === 0) {
    workingCosts.forEach((row) => {
      if (row.accountingTreatment === "NON_RECOVERABLE_TAX") {
        vatBasisForVds += Math.max(0, Number.parseFloat(row.amount || "0") || 0);
      }
    });
  }

  // Pass 3: PCT_OF_VAT rows (VDS)
  workingCosts.forEach((row) => {
    if (row.calculationBasis !== "PCT_OF_VAT") return;
    const rate = Math.max(0, Number.parseFloat(row.rate || "0") || 0);
    const amt = round2((vatBasisForVds * rate) / 100);
    row.amount = amt.toFixed(2);
  });

  let totalVat = 0;
  let recoverableVat = 0;
  let nonRecoverableTax = 0;
  let inventoryCostTotal = 0;
  let directExpenseTotal = 0;
  let withholdingTotal = 0;
  let vdsAmount = 0;
  let tdsAmount = 0;
  let vendorPayableAdditions = 0;
  let otherVendorPayableTotal = 0;
  let thirdPartyPayableTotal = 0;

  workingCosts.forEach((row) => {
    const amt = Math.max(0, Number.parseFloat(row.amount || "0") || 0);
    switch (row.accountingTreatment) {
      case "INVENTORY_COST":
        inventoryCostTotal += amt;
        break;
      case "DIRECT_EXPENSE":
        directExpenseTotal += amt;
        break;
      case "RECOVERABLE_VAT":
        recoverableVat += amt;
        totalVat += amt;
        break;
      case "NON_RECOVERABLE_TAX":
        nonRecoverableTax += amt;
        if (row.includedInInventoryCost) {
          inventoryCostTotal += amt;
        }
        if (isVatNamed(row.costHead, costHeadMap)) {
          totalVat += amt;
        }
        break;
      case "WITHHOLDING_DEDUCTION":
        withholdingTotal += amt;
        if (isVdsRow(row, costHeadMap)) {
          vdsAmount += amt;
        } else {
          tdsAmount += amt;
        }
        break;
    }

    if (row.accountingTreatment !== "WITHHOLDING_DEDUCTION") {
      if (row.payableToVendor) {
        const costVendorStr = String(row.costVendor || "").trim();
        const mainVendorStr = String(mainVendorId || "").trim();
        const isOtherVendor = Boolean(costVendorStr) && costVendorStr !== mainVendorStr;
        if (isOtherVendor) {
          otherVendorPayableTotal += amt;
        } else {
          vendorPayableAdditions += amt;
        }
      } else {
        thirdPartyPayableTotal += amt;
      }
    }
  });

  const totalAmount = round2(docBase + vendorPayableAdditions);
  const netPayableAmount = Math.max(0, round2(totalAmount - withholdingTotal));

  return {
    goodsGrossSubtotal: round2(docGross),
    goodsVatExclusiveBase: docBase,
    totalVat: round2(totalVat),
    recoverableVat: round2(recoverableVat),
    nonRecoverableTax: round2(nonRecoverableTax),
    inventoryCostTotal: round2(inventoryCostTotal),
    directExpenseTotal: round2(directExpenseTotal),
    withholdingTotal: round2(withholdingTotal),
    vdsAmount: round2(vdsAmount),
    tdsAmount: round2(tdsAmount),
    vendorPayableAdditions: round2(vendorPayableAdditions),
    otherVendorPayableTotal: round2(otherVendorPayableTotal),
    thirdPartyPayableTotal: round2(thirdPartyPayableTotal),
    totalAmount,
    netPayableAmount,
    computedCosts: workingCosts,
  };
}

/**
 * Mirrors backend resolveNetGrnUnitCostFromPo:
 * Uses PO net unit price after line discount, and excludes Recoverable VAT if VAT-inclusive.
 */
export function resolveNetGrnUnitCostFromPo(
  poDetails: Array<{ orderedQty?: string | number; unitPrice?: string | number; discountAmount?: string | number; totalPrice?: string | number }>,
  poCosts: PurchaseCostFormData[] | undefined,
  detailIndex: number,
): number {
  const detail = poDetails[detailIndex];
  if (!detail) return 0;

  const qty = Number(detail.orderedQty || 0);
  const unitPrice = Number(detail.unitPrice || 0);
  const disc = Math.max(0, Number(detail.discountAmount || 0));
  const netLineTotal = Math.max(0, qty * unitPrice - disc);

  let netUnitCost = qty > 0 ? netLineTotal / qty : unitPrice;

  if (!poCosts || poCosts.length === 0) {
    return round2(netUnitCost);
  }

  const totalPoNetGoods = poDetails.reduce((sum, d) => {
    const q = Number(d.orderedQty || 0);
    const p = Number(d.unitPrice || 0);
    const ld = Math.max(0, Number(d.discountAmount || 0));
    return sum + Math.max(0, q * p - ld);
  }, 0);

  let inclusiveRecoverableVatPct = 0;
  let inclusiveRecoverableVatFixedPerUnit = 0;

  for (const cost of poCosts) {
    if (cost.accountingTreatment !== "RECOVERABLE_VAT" || !cost.isVatInclusive) continue;
    const targetIdx = parseLineIdx(cost.detailLineIndex, poDetails.length);
    if (targetIdx !== null && targetIdx !== detailIndex) continue;

    const rate = Number(cost.rate || 0);
    const amt = Number(cost.amount || 0);

    if (cost.calculationBasis === "PCT_OF_SUBTOTAL" && rate > 0) {
      inclusiveRecoverableVatPct += rate;
    } else if (amt > 0 && qty > 0) {
      if (targetIdx !== null) {
        inclusiveRecoverableVatFixedPerUnit += amt / qty;
      } else if (totalPoNetGoods > 0) {
        const share = (amt * netLineTotal) / totalPoNetGoods;
        inclusiveRecoverableVatFixedPerUnit += share / qty;
      }
    }
  }

  if (inclusiveRecoverableVatPct > 0) {
    netUnitCost = (netUnitCost * 100) / (100 + inclusiveRecoverableVatPct);
  }
  if (inclusiveRecoverableVatFixedPerUnit > 0) {
    netUnitCost = Math.max(0, netUnitCost - inclusiveRecoverableVatFixedPerUnit);
  }

  return round2(netUnitCost);
}
