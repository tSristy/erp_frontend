import { api } from "@/utils/api.service";
import type { InventoryListResponse } from "@/types/inventory/inventory";
import type { PurchaseInvoiceFormData, PurchaseInvoicePayload, PurchaseInvoiceRecord } from "@/types/inventory/purchase-invoice";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/inventory/purchase-invoices";

type FetchPurchaseInvoiceParams = { page?: number; limit?: number; search?: string };

type UnknownRecord = Record<string, unknown>;

function normalizeListResponse<T>(data: unknown): InventoryListResponse<T> {
  const payload = data as {
    content?: T[];
    records?: T[];
    items?: T[];
    results?: T[];
    data?: T[];
    totalElements?: number;
    totalRecords?: number;
    totalItems?: number;
    total?: number;
    length?: number;
  };

  const records =
    payload?.content ||
    payload?.records ||
    payload?.items ||
    payload?.results ||
    payload?.data ||
    (Array.isArray(data) ? data : []);

  return {
    data: records as T[],
    total:
      payload?.totalElements ||
      payload?.totalRecords ||
      payload?.totalItems ||
      payload?.total ||
      records.length ||
      0,
  };
}

function formatApiError(result: { status?: number; message?: string; error?: unknown }, fallback: string) {
  if (typeof result.error === "string" && result.error.trim()) {
    return `${fallback}: ${result.error}`;
  }

  if (result.error && typeof result.error === "object") {
    const errorRecord = result.error as UnknownRecord;
    const details = errorRecord.message || errorRecord.error || errorRecord.detail || errorRecord.path;

    if (details) {
      return `${fallback}: ${String(details)}`;
    }

    return `${fallback}: ${JSON.stringify(result.error)}`;
  }

  return result.message || fallback;
}

function toStringValue(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;
  return String(value);
}

function toNumberValue(value: unknown, fallback = 0) {
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : fallback;
}

function toNullableNumber(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return undefined;
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : undefined;
}

function toNullableString(value: string | number | null | undefined) {
  if (value === null || value === undefined) return undefined;
  const trimmedValue = String(value).trim();
  return trimmedValue ? trimmedValue : undefined;
}

function readEntityValue(value: unknown, keys: string[] = ["id", "code", "name"]) {
  if (value === null || value === undefined) return "";

  if (typeof value === "object") {
    const record = value as UnknownRecord;
    for (const key of keys) {
      if (record[key] !== null && record[key] !== undefined) {
        return String(record[key]);
      }
    }
    return "";
  }

  return String(value);
}

function readEntityLabel(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "object") {
    const record = value as UnknownRecord;
    return toStringValue(record.name ?? record.title ?? record.code ?? record.id, fallback);
  }
  return String(value);
}

function toEntityReference(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return undefined;
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return undefined;
  return { id: numericValue };
}

function cleanPayload<T extends Record<string, unknown>>(payload: T): T {
  return Object.fromEntries(
    Object.entries(payload).filter(([, value]) => value !== undefined && value !== ""),
  ) as T;
}


export const emptyPurchaseInvoiceFormData: PurchaseInvoiceFormData = {
  invoiceNo: "",
  invoiceDate: new Date().toISOString().split("T")[0],
  vendorId: "",
  purchaseOrderId: "",
  goodsReceiptId: "",
  totalAmount: "0",
  taxAmount: "0",
  discountAmount: "0",
  status: "DRAFT",
  remarks: "",
  details: [],
};

export const purchaseInvoiceStatusOptions = [
  { value: "DRAFT", label: "Draft" },
  { value: "POSTED", label: "Posted" },
  { value: "PAID", label: "Paid" },
  { value: "CANCELLED", label: "Cancelled" },
];

export function createPurchaseInvoiceDetail(id: string | number) {
  return {
    id,
    product: "",
    variant: "",
    variantId: "",
    quantity: "",
    unitPrice: "",
    lineTotal: "",
  };
}

export function mapPurchaseInvoiceRecord(record: unknown, index = 0): PurchaseInvoiceRecord {
  const item = (record || {}) as UnknownRecord;
  const vendor = item.vendor ?? item.businessPartner ?? item.supplier;
  return {
    id: toStringValue(item.id, `purchase-invoice-${index + 1}`),
    invoiceNo: toStringValue(item.invoiceNo ?? item.billNo ?? item.code),
    invoiceDate: toStringValue(item.invoiceDate ?? item.billDate ?? item.postingDate),
    vendor: readEntityLabel(vendor),
    vendorId: readEntityValue(vendor, ["id"]),
    totalAmount: toNumberValue(item.totalAmount ?? item.netAmount ?? item.amount),
    status: toStringValue(item.status, "DRAFT"),
  };
}

export function mapPurchaseInvoiceToFormData(record: unknown): PurchaseInvoiceFormData {
  const item = (record || {}) as UnknownRecord;
  const vendor = item.vendor ?? item.businessPartner ?? item.supplier;
  const grn = item.goodsReceipt as any;
  const po = item.purchaseOrder ?? grn?.purchaseOrder;
  const details = Array.isArray(item.details) ? item.details : [];
  
  return {
    invoiceNo: toStringValue(item.invoiceNo ?? item.billNo ?? item.code),
    invoiceDate: toStringValue(item.invoiceDate ?? item.billDate ?? item.postingDate, new Date().toISOString().split("T")[0]),
    vendorId: readEntityValue(vendor, ["id"]),
    purchaseOrderId: readEntityValue(po, ["id"]),
    goodsReceiptId: readEntityValue(grn, ["id"]),
    totalAmount: toStringValue(item.totalAmount ?? item.netAmount ?? item.amount, "0"),
    taxAmount: toStringValue(item.taxAmount, "0"),
    discountAmount: toStringValue(item.discountAmount, "0"),
    status: toStringValue(item.status, "DRAFT"),
    remarks: toStringValue(item.remarks ?? item.description),
    details: details.map((d: any) => ({
      id: d.id,
      product: readEntityValue(d.product, ["id"]),
      variant: d.variant?.sku ? `${d.variant.sku} - ${d.variant.attributesJson}` : "",
      variantId: readEntityValue(d.variant, ["id"]),
      quantity: toStringValue(d.quantity, "0"),
      unitPrice: toStringValue(d.unitPrice, "0"),
      lineTotal: toStringValue(d.lineTotal, "0"),
    })),
  };
}

export function buildPurchaseInvoicePayload(formData: PurchaseInvoiceFormData): PurchaseInvoicePayload {
  return cleanPayload({
    invoiceNo: toNullableString(formData.invoiceNo),
    invoiceDate: toNullableString(formData.invoiceDate),
    vendorId: toNullableNumber(formData.vendorId),
    vendor: toEntityReference(formData.vendorId),
    purchaseOrderId: toNullableNumber(formData.purchaseOrderId),
    purchaseOrder: toEntityReference(formData.purchaseOrderId),
    goodsReceiptId: toNullableNumber(formData.goodsReceiptId),
    goodsReceipt: toEntityReference(formData.goodsReceiptId),
    totalAmount: toNullableNumber(formData.totalAmount),
    taxAmount: toNullableNumber(formData.taxAmount),
    discountAmount: toNullableNumber(formData.discountAmount),
    status: toNullableString(formData.status),
    remarks: toNullableString(formData.remarks),
    details: formData.details.map((detail) => ({
      product: toEntityReference(detail.product),
      variant: toEntityReference(detail.variantId),
      quantity: toNullableNumber(detail.quantity),
      unitPrice: toNullableNumber(detail.unitPrice),
      lineTotal: toNullableNumber(detail.lineTotal),
    })),
  });
}

export async function fetchPurchaseInvoices(params: FetchPurchaseInvoiceParams = {}): Promise<InventoryListResponse<PurchaseInvoiceRecord>> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    params.page ?? 1,
  );
  const result = await api.get(request.endpoint, { params: request.params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch purchase invoices"));
  const response = normalizeListResponse<unknown>(result.data);
  return { data: response.data.map(mapPurchaseInvoiceRecord), total: response.total };
}

export async function getPurchaseInvoiceById(id: string | number): Promise<PurchaseInvoiceFormData> {
  const result = await api.get(`${BASE_PATH}/${id}`);
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch purchase invoice"));
  return mapPurchaseInvoiceToFormData(result.data);
}

export async function createPurchaseInvoice(data: PurchaseInvoicePayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to create purchase invoice"));
  return result.data;
}

export async function updatePurchaseInvoiceStatus(id: string | number, status: string) {
  const result = await api.put(`${BASE_PATH}/${id}/status?status=${encodeURIComponent(status)}`);
  if (!result.success) throw new Error(formatApiError(result, "Failed to update purchase invoice status"));
  return result.data;
}

export async function postPurchaseInvoice(id: string | number) {
  const result = await api.post(`${BASE_PATH}/${encodeURIComponent(String(id))}/post`, {});
  if (!result.success) throw new Error(formatApiError(result, "Failed to post purchase invoice"));
  return result.data;
}

export async function fetchPurchaseInvoiceOptions(): Promise<InventorySelectOption[]> {
  const result = await fetchPurchaseInvoices({ page: 1, limit: 500 });
  
  return result.data.map((invoice) => ({
    value: String(invoice.id),
    label: invoice.invoiceNo || String(invoice.id),
    meta: [invoice.vendor, invoice.status].filter(Boolean).join(" · "),
  }));
}

export async function getUnpaidPurchaseInvoices(vendorId: string | number) {
  const result = await api.get(`${BASE_PATH}/unpaid?vendorId=${vendorId}`);
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch unpaid purchase invoices"));
  return result.data;
}
