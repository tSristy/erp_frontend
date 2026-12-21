import { getProductById } from "@/services/inventory/product-service";
import { readLineQuantity, type QuantityField } from "@/utils/transactions/document-quantities";

type ListPage<T> = { data: T[]; total: number };
type Row = Record<string, unknown>;
const EXPORT_PAGE_SIZE = 100;
const MAX_DOCUMENTS = 5000;

export function csvEscape(value: unknown): string {
  if (value === undefined || value === null) return "";
  const raw = typeof value === "object" ? JSON.stringify(value) : String(value);
  // Defend spreadsheet applications from formula execution even when the CSV is opened directly.
  const safe = typeof value !== "number" && /^[\s\r\n]*[=+\-@]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function csvText(headers: string[], rows: Row[]): string {
  return "\ufeff" + [headers.map(csvEscape).join(","), ...rows.map((row) => headers.map((header) => csvEscape(row[header])).join(","))].join("\r\n");
}

export function saveCsv(filename: string, headers: string[], rows: Row[]) {
  if (!rows.length) throw new Error("No matching records found for download.");
  const blob = new Blob([csvText(headers, rows)], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.replace(/[^\w.\-]+/g, "_");
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Respect server-side search and pagination. Never silently truncate or export only visible page. */
export async function fetchAllPages<T extends { id: string | number }>(
  fetchPage: (page: number, limit: number) => Promise<ListPage<T>>,
): Promise<T[]> {
  const records: T[] = [];
  const ids = new Set<string>();
  let expectedTotal: number | null = null;
  for (let page = 1; ; page++) {
    const result = await fetchPage(page, EXPORT_PAGE_SIZE);
    if (!Array.isArray(result.data)) throw new Error("Invalid report response (missing records).");
    if (expectedTotal === null) {
      expectedTotal = Number(result.total);
      if (!Number.isFinite(expectedTotal) || expectedTotal < 0) throw new Error("Invalid report total.");
      if (expectedTotal > MAX_DOCUMENTS) throw new Error(`More than ${MAX_DOCUMENTS} records. Narrow the search before export.`);
    }
    if (result.data.length === 0) {
      if (records.length < expectedTotal) throw new Error(`Incomplete API pagination: expected ${expectedTotal}, got ${records.length}.`);
      break;
    }
    let added = 0;
    for (const item of result.data) {
      const id = String(item.id);
      if (ids.has(id)) continue;
      ids.add(id);
      records.push(item);
      added++;
    }
    if (records.length >= expectedTotal) break;
    if (!added || page > MAX_DOCUMENTS) throw new Error("API pagination repeated a page; export stopped to avoid missing/duplicate records.");
    if (records.length > MAX_DOCUMENTS) throw new Error("Too many records. Narrow your search.");
  }
  return records;
}

async function mapBatched<T, R>(values: T[], mapper: (value: T) => Promise<R>, batchSize = 5): Promise<R[]> {
  const results: R[] = [];
  for (let offset = 0; offset < values.length; offset += batchSize) {
    results.push(...await Promise.all(values.slice(offset, offset + batchSize).map(mapper)));
  }
  return results;
}

export const DOCUMENT_CSV_HEADERS = [
  "Document ID", "Document No", "Date", "Party", "Warehouse", "Reference", "Status", "Document Amount",
  "Document Total Qty", "Line #", "Product ID", "Product Name", "SKU", "Variant", "Line Qty", "Unit Price/Cost", "Line Amount", "Serial Numbers",
];

function stringifyReference(reference: unknown): string {
  if (reference === null || reference === undefined) return "";
  if (typeof reference !== "object") return String(reference);
  const item = reference as Row;
  return String(item.id ?? item.code ?? item.name ?? "");
}

export async function downloadDocumentLinesCsv<T extends { id: string | number }>(options: {
  filename: string;
  fetchPage: (page: number, limit: number) => Promise<ListPage<T>>;
  fetchDetail: (id: string | number) => Promise<{ details: unknown[] }>;
  quantityField: QuantityField;
  getDocumentInfo: (record: T, detailForm: { details: unknown[] }) => { number: unknown; date: unknown; party: unknown; warehouse?: unknown; reference?: unknown; status: unknown; amount?: unknown };
  matches?: (record: T) => boolean;
}) {
  const allRecords = await fetchAllPages(options.fetchPage);
  const records = options.matches ? allRecords.filter(options.matches) : allRecords;
  if (!records.length) throw new Error("No matching records found for download.");
  const resolved = await mapBatched(records, async (record) => {
    // Fail the whole export if any detail request fails: don't create a misleading partial CSV.
    const form = await options.fetchDetail(record.id);
    if (!form || !Array.isArray(form.details)) throw new Error(`Missing detail lines for document ${record.id}`);
    return { record, detailForm: form, details: form.details as Row[] };
  });
  const productIds = [...new Set(resolved.flatMap(({ details }) => details.map((detail) => stringifyReference(detail.productId ?? detail.product)).filter((v) => /^\d+$/.test(v))))];
  const productNames = new Map<string, { name: string; sku: string }>();
  await mapBatched(productIds, async (id) => {
    try {
      const product = await getProductById(id);
      productNames.set(id, { name: product.name || "", sku: product.sku || "" });
    } catch { /* Export still includes the Product ID and any name already present in document detail. */ }
    return id;
  }, 6);
  const lines: Row[] = [];
  for (const { record, details, detailForm } of resolved) {
    const header = options.getDocumentInfo(record, detailForm);
    const documentQty = details.reduce((total, detail) => total + readLineQuantity(detail, options.quantityField), 0);
    // For empty documents, include one explicitly blank line instead of dropping the document entirely.
    for (const [index, detail] of (details.length ? details : [{}]).entries()) {
      const productId = stringifyReference(detail.productId ?? detail.product);
      const product = productNames.get(productId);
      const serials = Array.isArray(detail.serialNumbers) ? detail.serialNumbers.join("; ") : String(detail.serialNumbers ?? "");
      lines.push({
        "Document ID": record.id,
        "Document No": header.number,
        Date: header.date,
        Party: header.party,
        Warehouse: header.warehouse,
        Reference: header.reference,
        Status: header.status,
        "Document Amount": header.amount,
        "Document Total Qty": documentQty,
        "Line #": details.length ? index + 1 : "",
        "Product ID": productId,
        "Product Name": detail.productName || product?.name || (productId ? `Product #${productId}` : ""),
        SKU: product?.sku || detail.variantSku || "",
        Variant: detail.variantSku || stringifyReference(detail.variantId ?? detail.variant),
        "Line Qty": details.length ? readLineQuantity(detail, options.quantityField) : "",
        "Unit Price/Cost": detail.unitPrice ?? detail.unitCost ?? "",
        "Line Amount": detail.lineTotal ?? detail.totalPrice ?? ((detail.unitCost !== undefined || detail.unitPrice !== undefined)
          ? readLineQuantity(detail, options.quantityField) * Number(detail.unitCost ?? detail.unitPrice ?? 0) : ""),
        "Serial Numbers": serials,
      });
    }
  }
  saveCsv(options.filename, DOCUMENT_CSV_HEADERS, lines);
  return { documents: records.length, lines: lines.length };
}

export async function downloadProductsCsv(options: {
  filename: string;
  fetchPage: (page: number, limit: number) => Promise<ListPage<{ id: string | number }>>;
  matches?: (record: Row) => boolean;
}) {
  const all = await fetchAllPages(options.fetchPage);
  const filtered = options.matches ? all.filter((row) => options.matches!(row as Row)) : all;
  const headers = ["ID", "SKU", "Code", "Product Name", "Product Type", "Category", "Brand", "Base UOM", "Costing Method", "Cost Price", "Wholesale Price", "VAT Rate", "Inventory Item", "Purchasable", "Saleable", "Serial Managed", "Status"];
  const rows = filtered.map((record) => {
    const row = record as Row;
    return {
      ID: row.id, SKU: row.sku, Code: row.code, "Product Name": row.name, "Product Type": row.productType,
      Category: row.category, Brand: row.brand, "Base UOM": row.baseUom, "Costing Method": row.costingMethod,
      "Cost Price": row.costPrice, "Wholesale Price": row.wholesalePrice, "VAT Rate": row.vatRate,
      "Inventory Item": row.inventoryItem, Purchasable: row.purchasable, Saleable: row.saleable,
      "Serial Managed": row.isSerialManaged, Status: row.active === true ? "Active" : "Inactive",
    };
  });
  saveCsv(options.filename, headers, rows);
  return { products: rows.length };
}
