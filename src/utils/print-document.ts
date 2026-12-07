/** Print-only display helpers. These functions never change transaction DTOs. */
export type PrintRecord = Record<string, unknown>;

export function asPrintRecord(value: unknown): PrintRecord {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as PrintRecord
    : {};
}

export function referenceId(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "object") return referenceId(asPrintRecord(value).id);
  const text = String(value).trim();
  return /^\d+$/.test(text) && Number(text) > 0 ? text : "";
}

export function displayText(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "object") {
    const obj = asPrintRecord(value);
    return displayText(obj.name ?? obj.productName ?? obj.title ?? obj.displayName ?? "");
  }
  const text = String(value).trim();
  return text && !/^(nan|null|undefined|unknown(?: product| vendor| customer)?|n\/a|—|-)$/i.test(text)
    ? text : "";
}

function readableName(value: unknown): string {
  const text = displayText(value);
  return text && !/^\d+$/.test(text) && !/^(?:product|vendor|customer|warehouse)\s*#\d+$/i.test(text)
    ? text : "";
}

export function printNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "object") return null;
  const parsed = Number(typeof value === "string" ? value.replace(/,/g, "").trim() : value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function printMoney(value: unknown): string {
  const amount = printNumber(value);
  return amount === null ? "—" : amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function printQuantity(value: unknown): string {
  const amount = printNumber(value);
  return amount === null ? "—" : amount.toLocaleString("en-US", { maximumFractionDigits: 3 });
}

export function printLineAmount(line: unknown, qtyFields: string[] = ["quantity", "orderedQty", "qty"]): string {
  const row = asPrintRecord(line);
  for (const key of ["lineTotal", "totalPrice", "totalAmount", "amount"]) {
    const value = printNumber(row[key]);
    if (value !== null) return printMoney(value);
  }
  const qty = qtyFields.map(key => printNumber(row[key])).find(value => value !== null);
  const unit = printNumber(row.unitPrice ?? row.price ?? row.unitCost);
  return qty === undefined || qty === null || unit === null ? "—" : printMoney(qty * unit);
}

export function printDate(value: unknown): string {
  const dateText = displayText(value);
  if (!dateText) return "—";
  const parsed = new Date(dateText);
  return Number.isNaN(parsed.getTime()) ? dateText : parsed.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
}

export type PrintLookups = {
  products: Record<string, string>;
  productSkus: Record<string, string>;
  partners: Record<string, string>;
  partnerDetails: Record<string, { vatNumber: string; address: string }>;
  warehouses: Record<string, string>;
  accounts: Record<string, string>;
  costCenters: Record<string, string>;
};
export const emptyPrintLookups: PrintLookups = { products: {}, productSkus: {}, partners: {}, partnerDetails: {}, warehouses: {}, accounts: {}, costCenters: {} };

const productKeys = ["productId", "product", "productName"];
const partnerKeys = ["customerId", "customer", "vendorId", "vendor", "businessPartnerId", "businessPartner", "supplierId", "supplier", "payerId", "payer", "payeeId", "payee"];
const warehouseKeys = ["warehouseId", "warehouse", "sourceWarehouseId", "sourceWarehouse", "destinationWarehouseId", "destinationWarehouse", "fromWarehouseId", "toWarehouseId"];

function locateName(row: PrintRecord, nameKeys: string[], refKeys: string[], lookup: Record<string, string>, fallback: string): string {
  for (const key of nameKeys) {
    const existingName = readableName(row[key]);
    if (existingName) return existingName;
  }
  for (const key of refKeys) {
    const id = referenceId(row[key]);
    if (id && lookup[id]) return lookup[id];
    const explicitName = readableName(row[key]);
    if (explicitName) return explicitName;
  }
  const unresolved = refKeys.map(key => referenceId(row[key])).find(Boolean)
    || nameKeys.map(key => referenceId(row[key])).find(Boolean);
  return unresolved ? `${fallback} (ID ${unresolved}, name unavailable)` : `${fallback} unavailable`;
}

export function printProductName(row: unknown, lookups: PrintLookups): string {
  return locateName(asPrintRecord(row), ["productName"], productKeys, lookups.products, "Product");
}

export function printPartyName(row: unknown, kind: "customer" | "vendor" | "payer" | "payee" | "partner", lookups: PrintLookups): string {
  const record = asPrintRecord(row);
  const names = kind === "vendor"
    ? ["vendorName", "supplierName", "businessPartnerName"]
    : kind === "customer"
      ? ["customerName", "businessPartnerName", "clientName", "walkInCustomerName"]
      : kind === "payer"
        ? ["payerName", "customerName", "businessPartnerName", "walkInCustomerName"]
        : kind === "payee"
          ? ["payeeName", "vendorName", "supplierName", "businessPartnerName"]
          : ["businessPartnerName", "customerName", "vendorName"];
  const refs = kind === "vendor" ? ["vendorId", "vendor", "supplierId", "supplier", "businessPartnerId", "businessPartner"]
    : kind === "customer" ? ["customerId", "customer", "businessPartnerId", "businessPartner", "client"]
    : kind === "payer" ? ["payerId", "payer", "customerId", "customer", "businessPartnerId", "businessPartner"]
    : kind === "payee" ? ["payeeId", "payee", "vendorId", "vendor", "businessPartnerId", "businessPartner"]
    : partnerKeys;
  return locateName(record, names, refs, lookups.partners, kind === "partner" ? "Business partner" : kind[0].toUpperCase() + kind.slice(1));
}

export function printWarehouseName(row: unknown, side: "warehouse" | "source" | "destination", lookups: PrintLookups): string {
  const names = side === "source" ? ["sourceWarehouseName", "fromWarehouseName"]
    : side === "destination" ? ["destinationWarehouseName", "toWarehouseName"]
    : ["warehouseName"];
  const fields = side === "source" ? ["sourceWarehouse", "sourceWarehouseId", "fromWarehouse", "fromWarehouseId"]
    : side === "destination" ? ["destinationWarehouse", "destinationWarehouseId", "toWarehouse", "toWarehouseId"]
    : ["warehouseId", "warehouse"];
  return locateName(asPrintRecord(row), names, fields, lookups.warehouses, "Warehouse");
}

export function printFinanceName(row: unknown, kind: "account" | "costCenter", lookups: PrintLookups): string {
  const record = asPrintRecord(row);
  if (kind === "costCenter" && !record.costCenter && !record.costCenterId && !record.costCenterName) return "—";
  return kind === "account"
    ? locateName(record, ["accountName"], ["account", "accountId"], lookups.accounts, "Account")
    : locateName(record, ["costCenterName"], ["costCenter", "costCenterId"], lookups.costCenters, "Cost center");
}

export const printReferenceFields = { productKeys, partnerKeys, warehouseKeys };
