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
  purchaseOrderNo: "",
  status: "DRAFT",
  totalAmount: "0",
  grnNo: "",
  details: [],
};

function readPurchaseOrderNo(item: UnknownRecord, purchaseOrder: unknown): string {
  if (purchaseOrder && typeof purchaseOrder === "object") {
    const poRecord = purchaseOrder as UnknownRecord;
    const fromObj = toStringValue(
      poRecord.poNo ?? poRecord.purchaseOrderNo ?? poRecord.orderNo ?? poRecord.code ?? poRecord.documentNo,
    );
    if (fromObj) return fromObj;
  }
  return toStringValue(item.purchaseOrderNo ?? item.poNo ?? item.orderNo);
}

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
    purchaseOrderNo: readPurchaseOrderNo(item, purchaseOrder),
    receiptType: toStringValue(item.receiptType, "INBOUND_RECEIPT"),
    status: toStringValue(item.status, "DRAFT"),
    totalAmount: toNumberValue(item.totalAmount ?? item.amount ?? item.netAmount),
  };
}

function toDateInputValue(value: unknown, fallback = "") {
  if (value === null || value === undefined || value === "") return fallback;
  if (Array.isArray(value) && value.length >= 3) {
    const [year, month, day] = value;
    return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }
  const str = String(value).trim();
  if (!str) return fallback;
  return str.includes("T") ? str.split("T")[0] : str;
}

export function mapGoodsReceiptToFormData(record: unknown): GoodsReceiptFormData {
  const item = (record || {}) as UnknownRecord;
  const vendor = item.vendor ?? item.businessPartner ?? item.supplier;
  const warehouse = item.warehouse;
  const purchaseOrder = item.purchaseOrder;
  const details = Array.isArray(item.details) ? item.details : [];

  return {
    grnDate: toDateInputValue(item.grnDate ?? item.receiptDate ?? item.postingDate, new Date().toISOString().split("T")[0]),
    vendorId: readEntityValue(vendor ?? item.vendorId ?? item.businessPartnerId ?? item.supplierId, ["id"]),
    warehouseId: readEntityValue(warehouse ?? item.warehouseId, ["id"]),
    purchaseOrderId: readEntityValue(purchaseOrder ?? item.purchaseOrderId, ["id"]),
    purchaseOrderNo: readPurchaseOrderNo(item, purchaseOrder),
    status: toStringValue(item.status, "DRAFT"),
    grnNo: toStringValue(item.grnNo ?? item.receiptNo ?? item.code),
    totalAmount: toStringValue(item.totalAmount ?? item.amount ?? item.netAmount, "0"),
    details: details.map((detail, detailIndex) => {
      const d = (detail || {}) as UnknownRecord;
      const product = d.product;
      const variant = d.variant;
      const location = d.location && typeof d.location === "object" ? (d.location as UnknownRecord) : undefined;
      const batch = d.batch && typeof d.batch === "object" ? (d.batch as UnknownRecord) : undefined;
      return {
        id: detailIndex + 1,
        productId: readEntityValue(product ?? d.productId, ["id"]),
        variantId: readEntityValue(variant ?? d.variantId, ["id"]),
        variant: readEntityValue(variant ?? d.variantId, ["id"]),
        productName: readEntityLabel(product ?? d.productName ?? d.productId),
        quantity: toStringValue(d.quantity, "0"),
        unitCost: toStringValue(d.unitCost ?? d.cost, "0"),
        locationId: readEntityValue(location ?? d.locationId, ["id"]),
        batchId: readEntityValue(batch ?? d.batchId, ["id"]),
        batchNo: toStringValue(d.batchNo ?? batch?.batchNo),
        manufactureDate: toDateInputValue(d.manufactureDate ?? batch?.manufactureDate),
        expiryDate: toDateInputValue(d.expiryDate ?? batch?.expiryDate),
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
      locationId: toNullableNumber(detail.locationId),
      location: toEntityReference(detail.locationId),
      batchId: toNullableNumber(detail.batchId),
      batch: toEntityReference(detail.batchId),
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

  let receipts = result.data;

  if (options.uninvoiced) {
    // 1. Only POSTED GRNs should be visible
    receipts = receipts.filter(
      (receipt) => String(receipt.status || "").toUpperCase() === "POSTED",
    );

    // 2. Also cross-check against existing non-cancelled Purchase Invoices on the client
    // so already-invoiced GRNs are always excluded even if the backend query was not yet reloaded
    try {
      const { fetchPurchaseInvoices } = await import("@/services/inventory/purchase-invoice-service");
      const invoicesRes = await fetchPurchaseInvoices({ page: 1, limit: 500 });
      const invoicedGrnIds = new Set<string>();
      const invoicedGrnNos = new Set<string>();

      for (const inv of invoicesRes.data) {
        if (String(inv.status || "").toUpperCase() === "CANCELLED") continue;
        if (inv.goodsReceiptId) invoicedGrnIds.add(String(inv.goodsReceiptId));
        if (Array.isArray(inv.goodsReceiptIds)) {
          inv.goodsReceiptIds.forEach((id) => {
            if (id) invoicedGrnIds.add(String(id));
          });
        }
        if (inv.grnNo) {
          inv.grnNo
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
            .forEach((no) => invoicedGrnNos.add(no));
        }
      }

      receipts = receipts.filter(
        (receipt) =>
          !invoicedGrnIds.has(String(receipt.id)) &&
          !(receipt.grnNo && invoicedGrnNos.has(String(receipt.grnNo).trim())),
      );
    } catch (error) {
      console.warn("Failed to cross-check uninvoiced goods receipts:", error);
    }
  }

  return receipts.map((receipt) => ({
    value: String(receipt.id),
    label: receipt.grnNo || String(receipt.id),
    meta: [receipt.vendor, receipt.status].filter(Boolean).join(" · "),
    vendorId: receipt.vendorId ? String(receipt.vendorId) : undefined,
    purchaseOrderId: receipt.purchaseOrderId ? String(receipt.purchaseOrderId) : undefined,
    totalAmount: String(receipt.totalAmount ?? 0),
  }));
}
