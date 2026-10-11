import { api } from "@/utils/api.service";
import type { InventoryListResponse, InventorySelectOption } from "@/types/inventory/inventory";
import type {
  GoodsReceiptFormData,
  GoodsReceiptPayload,
  GoodsReceiptRecord,
} from "@/types/inventory/goods-receipt";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/inventory/goods-receipts";

type FetchGoodsReceiptParams = { page?: number; limit?: number; search?: string; uninvoiced?: boolean };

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


export const emptyGoodsReceiptFormData: GoodsReceiptFormData = {
  grnDate: new Date().toISOString().split("T")[0],
  vendorId: "",
  warehouseId: "",
  purchaseOrderId: "",
  status: "DRAFT",
  totalAmount: "0",
  grnNo: "",
  details: [],
};

export function mapGoodsReceiptRecord(record: unknown, index = 0): GoodsReceiptRecord {
  const item = (record || {}) as UnknownRecord;
  const vendor = item.vendor ?? item.businessPartner ?? item.supplier;
  const warehouse = item.warehouse;
  const purchaseOrder = item.purchaseOrder;

  return {
    id: toStringValue(item.id, `goods-receipt-${index + 1}`),
    grnNo: toStringValue(item.grnNo ?? item.receiptNo ?? item.code),
    grnDate: toStringValue(item.grnDate ?? item.receiptDate ?? item.postingDate),
    vendor: readEntityLabel(vendor ?? item.vendorName ?? item.supplierName),
    vendorId: readEntityValue(vendor ?? item.vendorId ?? item.businessPartnerId ?? item.supplierId, ["id"]),
    warehouse: readEntityLabel(warehouse ?? item.warehouseName),
    warehouseId: readEntityValue(warehouse ?? item.warehouseId, ["id"]),
    purchaseOrderId: readEntityValue(purchaseOrder ?? item.purchaseOrderId, ["id"]),
    status: toStringValue(item.status, "DRAFT"),
    totalAmount: toNumberValue(item.totalAmount ?? item.amount ?? item.netAmount),
  };
}

export function mapGoodsReceiptToFormData(record: unknown): GoodsReceiptFormData {
  const item = (record || {}) as UnknownRecord;
  const vendor = item.vendor ?? item.businessPartner ?? item.supplier;
  const warehouse = item.warehouse;
  const purchaseOrder = item.purchaseOrder;
  const details = Array.isArray(item.details) ? item.details : [];

  return {
    grnDate: toStringValue(item.grnDate ?? item.receiptDate ?? item.postingDate, new Date().toISOString().split("T")[0]),
    vendorId: readEntityValue(vendor ?? item.vendorId ?? item.businessPartnerId ?? item.supplierId, ["id"]),
    warehouseId: readEntityValue(warehouse ?? item.warehouseId, ["id"]),
    purchaseOrderId: readEntityValue(purchaseOrder ?? item.purchaseOrderId, ["id"]),
    status: toStringValue(item.status, "DRAFT"),
    grnNo: toStringValue(item.grnNo ?? item.receiptNo ?? item.code),
    totalAmount: toStringValue(item.totalAmount ?? item.amount ?? item.netAmount, "0"),
    details: details.map((detail, detailIndex) => {
      const d = (detail || {}) as UnknownRecord;
      const product = d.product;
      const variant = d.variant;
      const batch = d.batch;
      return {
        id: detailIndex + 1,
        productId: readEntityValue(product ?? d.productId, ["id"]),
        variantId: readEntityValue(variant ?? d.variantId, ["id"]),
        variant: readEntityValue(variant ?? d.variantId, ["id"]),
        productName: readEntityLabel(product ?? d.productName ?? d.productId),
        quantity: toStringValue(d.quantity, "0"),
        unitCost: toStringValue(d.unitCost ?? d.cost, "0"),
        batchNo: toStringValue((batch as UnknownRecord | undefined)?.batchNo ?? d.batchNo),
        manufactureDate: toStringValue((batch as UnknownRecord | undefined)?.manufactureDate ?? d.manufactureDate),
        expiryDate: toStringValue((batch as UnknownRecord | undefined)?.expiryDate ?? d.expiryDate),
        serialNumbers: Array.isArray(d.serialNumbers) ? d.serialNumbers.join(",") : toStringValue(d.serialNumbers),
      };
    }),
  };
}

export function buildGoodsReceiptPayload(formData: GoodsReceiptFormData): GoodsReceiptPayload {
  return cleanPayload({
    grnNo: toNullableString(formData.grnNo),
    grnDate: toNullableString(formData.grnDate),
    vendorId: toNullableNumber(formData.vendorId),
    vendor: toEntityReference(formData.vendorId),
    warehouseId: toNullableNumber(formData.warehouseId),
    warehouse: toEntityReference(formData.warehouseId),
    purchaseOrderId: toNullableNumber(formData.purchaseOrderId),
    purchaseOrder: toEntityReference(formData.purchaseOrderId),
    details: formData.details.map((detail) => cleanPayload({
      productId: toNullableNumber(detail.productId),
      product: toEntityReference(detail.productId),
      variantId: toNullableNumber(detail.variant || detail.variantId),
      variant: toEntityReference(detail.variant || detail.variantId),
      quantity: toNullableNumber(detail.quantity),
      unitCost: toNullableNumber(detail.unitCost),
      batchNo: toNullableString(detail.batchNo),
      manufactureDate: toNullableString(detail.manufactureDate),
      expiryDate: toNullableString(detail.expiryDate),
      serialNumbers: detail.serialNumbers ? detail.serialNumbers.split(",").map((value) => value.trim()).filter(Boolean) : undefined,
    })),
  });
}

export async function fetchGoodsReceipts(params: FetchGoodsReceiptParams = {}): Promise<InventoryListResponse<GoodsReceiptRecord>> {
  const normalPage = Math.max(0, (params.page ?? 1) - 1);
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    normalPage,
  );
  const result = await api.get(request.endpoint, { params: request.params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch goods receipts"));
  const response = normalizeListResponse<unknown>(result.data);
  return { data: response.data.map(mapGoodsReceiptRecord), total: response.total };
}

export async function getGoodsReceiptById(id: string | number): Promise<GoodsReceiptFormData> {
  const result = await api.get(`${BASE_PATH}/${id}`);
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch goods receipt"));
  return mapGoodsReceiptToFormData(result.data);
}

export async function createGoodsReceipt(data: GoodsReceiptPayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to create goods receipt"));
  return result.data;
}

export async function updateGoodsReceipt(id: string | number, data: GoodsReceiptPayload) {
  const result = await api.put(`${BASE_PATH}/${id}`, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to update goods receipt"));
  return result.data;
}

export async function deleteGoodsReceipt(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${id}`);
  if (!result.success) throw new Error(formatApiError(result, "Failed to delete goods receipt"));
  return result.data;
}

export async function postGoodsReceipt(id: string | number) {
  const result = await api.post(`${BASE_PATH}/${id}/post`, {});
  if (!result.success) throw new Error(formatApiError(result, "Failed to post goods receipt"));
  return result.data;
}

export async function createGoodsReceiptReturn(id: string | number) {
  const result = await api.post(`${BASE_PATH}/${id}/create-return`, {});
  if (!result.success) throw new Error(formatApiError(result, "Failed to create goods receipt return"));
  return result.data;
}


export async function fetchGoodsReceiptOptions(options: { uninvoiced?: boolean } = {}): Promise<InventorySelectOption[]> {
  const result = await fetchGoodsReceipts({
    page: 1,
    limit: 500,
    ...(options.uninvoiced ? { uninvoiced: true } : {}),
  });

  return result.data.map((receipt) => ({
    value: String(receipt.id),
    label: receipt.grnNo || String(receipt.id),
    meta: [receipt.vendor, receipt.status].filter(Boolean).join(" · "),
    vendorId: receipt.vendorId ? String(receipt.vendorId) : undefined,
    purchaseOrderId: receipt.purchaseOrderId ? String(receipt.purchaseOrderId) : undefined,
    totalAmount: String(receipt.totalAmount ?? 0),
  }));
}
