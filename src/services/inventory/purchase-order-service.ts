import { api } from "@/utils/api.service";
import type { BulkUploadResult, InventoryListResponse, InventorySelectOption, PurchaseOrderDetailFormData } from "@/types/inventory/inventory";
import type { PurchaseOrderFormDataExtended } from "@/services/inventory/inventory-service";
import type { PurchaseOrderPayload, PurchaseOrderRecord } from "@/types/inventory/purchase-order";
import type {
  CostAccountingTreatment,
  CostCalculationBasis,
  PurchaseCostFormData,
} from "@/utils/purchase-costs";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/inventory/purchase-orders";

type FetchPurchaseOrderParams = { page?: number; limit?: number; search?: string };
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

function getPurchaseOrderNumber(item: UnknownRecord) {
  return item.poNo ?? item.purchaseOrderNo ?? item.orderNo ?? item.code ?? item.documentNo;
}

function getPurchaseOrderDate(item: UnknownRecord) {
  return item.poDate ?? item.purchaseOrderDate ?? item.orderDate ?? item.postingDate ?? item.date;
}

export function mapPurchaseOrderRecord(record: unknown, index = 0): PurchaseOrderRecord {
  const item = (record || {}) as UnknownRecord;
  const vendor = item.vendor ?? item.businessPartner ?? item.supplier;
  const warehouse = item.warehouse;

  return {
    id: toNumberValue(item.id, index + 1),
    poNo: toStringValue(getPurchaseOrderNumber(item)),
    poDate: toStringValue(getPurchaseOrderDate(item)),
    vendor: readEntityLabel(vendor ?? item.vendorName ?? item.supplierName),
    vendorId: readEntityValue(vendor ?? item.vendorId ?? item.businessPartnerId ?? item.supplierId, ["id"]),
    warehouse: readEntityLabel(warehouse ?? item.warehouseName),
    warehouseId: readEntityValue(warehouse ?? item.warehouseId, ["id"]),
    status: toStringValue(item.status, "DRAFT"),
    orderType: toStringValue(item.orderType),
    expectedDeliveryDate: toStringValue(item.expectedDeliveryDate),
    workflowInstanceId: toNullableNumber(item.workflowInstanceId as string | number | null | undefined),
    totalAmount: toNumberValue(item.totalAmount, 0),
    taxAmount: toNumberValue(item.taxAmount, 0),
    discountAmount: toNumberValue(item.discountAmount, 0),
    currency: toStringValue(item.currency),
  };
}

function mapPurchaseOrderDetail(detail: unknown, index: number): PurchaseOrderDetailFormData {
  const item = (detail || {}) as UnknownRecord;
  const product = item.product;
  const costs = Array.isArray(item.costs) ? item.costs : Array.isArray(item.costDetails) ? item.costDetails : [];

  return {
    id: toNumberValue(item.id, index + 1),
    product: readEntityValue(product ?? item.productId, ["id"]),
    variant: readEntityValue(item.variant ?? item.variantId, ["id"]),
    variantId: readEntityValue(item.variant ?? item.variantId, ["id"]),
    orderedQty: toStringValue(item.orderedQty ?? item.quantity ?? item.qty, "0"),
    receivedQty: toStringValue(item.receivedQty, "0"),
    returnedQty: toStringValue(item.returnedQty, "0"),
    unitPrice: toStringValue(item.unitPrice ?? item.price, "0"),
    discountAmount: toStringValue(item.discountAmount, "0"),
    totalPrice: toStringValue(item.totalPrice ?? item.lineTotal ?? item.amount, "0"),
    costs: costs.map((cost, costIndex) => {
      const costRecord = (cost || {}) as UnknownRecord;
      return {
        id: toNumberValue(costRecord.id, costIndex + 1),
        costHead: readEntityValue(costRecord.costHead, ["id"]),
        amount: toStringValue(costRecord.amount, "0"),
        includedInInventoryCost: Boolean(costRecord.includedInInventoryCost ?? true),
      };
    }),
  };
}

export function mapPurchaseOrderToFormData(record: unknown): PurchaseOrderFormDataExtended {
  const item = (record || {}) as UnknownRecord;
  const vendor = item.vendor ?? item.businessPartner ?? item.supplier;
  const warehouse = item.warehouse;
  const letterOfCredit = item.letterOfCredit;
  const details = Array.isArray(item.details) ? item.details : Array.isArray(item.items) ? item.items : [];
  const rawCosts = Array.isArray(item.costs) ? item.costs : [];

  const mappedDetails = details.length ? details.map(mapPurchaseOrderDetail) : [mapPurchaseOrderDetail({}, 0)];
  const mappedCosts: PurchaseCostFormData[] = rawCosts.map((cost, idx) => {
    const c = (cost || {}) as UnknownRecord;
    const linkedDetailId = readEntityValue(c.purchaseOrderDetail ?? c.purchaseOrderDetailId, ["id"]);
    const matchedLineIdx = linkedDetailId
      ? mappedDetails.findIndex((d) => String(d.id) === String(linkedDetailId))
      : -1;
    return {
      id: toNumberValue(c.id, idx + 1),
      costHead: readEntityValue(c.costHead ?? c.costHeadId, ["id"]),
      detailLineIndex: matchedLineIdx >= 0 ? String(matchedLineIdx) : "",
      accountingTreatment: (c.accountingTreatment as CostAccountingTreatment) || "INVENTORY_COST",
      calculationBasis: (c.calculationBasis as CostCalculationBasis) || "FIXED_AMOUNT",
      rate: toStringValue(c.rate, ""),
      amount: toStringValue(c.amount, "0"),
      isVatInclusive: Boolean(c.isVatInclusive),
      includedInInventoryCost:
        c.includedInInventoryCost !== undefined ? Boolean(c.includedInInventoryCost) : true,
      payableToVendor:
        c.payableToVendor !== undefined ? Boolean(c.payableToVendor) : true,
      costVendor: readEntityValue(c.costVendor ?? c.costVendorId, ["id"]),
      remarks: toStringValue(c.remarks),
    };
  });

  return {
    poNo: toStringValue(getPurchaseOrderNumber(item)),
    poDate: toStringValue(getPurchaseOrderDate(item)),
    vendor: readEntityValue(vendor ?? item.vendorId ?? item.businessPartnerId ?? item.supplierId, ["id"]),
    warehouse: readEntityValue(warehouse ?? item.warehouseId, ["id"]),
    status: toStringValue(item.status, "DRAFT"),
    orderType: toStringValue(item.orderType),
    expectedDeliveryDate: toStringValue(item.expectedDeliveryDate),
    workflowInstanceId: toStringValue(item.workflowInstanceId, "0"),
    subTotal: toStringValue(item.subTotal, toStringValue(item.totalAmount, "0")),
    totalAmount: toStringValue(item.totalAmount, "0"),
    taxAmount: toStringValue(item.taxAmount, "0"),
    discountAmount: toStringValue(item.discountAmount, "0"),
    netPayableAmount: toStringValue(item.netPayableAmount, toStringValue(item.totalAmount, "0")),
    remarks: toStringValue(item.remarks ?? item.note ?? item.description),
    currency: toStringValue(item.currency, "BDT"),
    exchangeRate: toStringValue(item.exchangeRate, "1.0"),
    letterOfCredit: readEntityValue(letterOfCredit ?? item.letterOfCreditId, ["id", "lcNo", "code", "name"]),
    details: mappedDetails,
    costs: mappedCosts,
  };
}

export function buildPurchaseOrderPayload(formData: PurchaseOrderFormDataExtended): PurchaseOrderPayload {
  return cleanPayload({
    poNo: toNullableString(formData.poNo),
    poDate: toNullableString(formData.poDate),
    vendorId: toNullableNumber(formData.vendor),
    warehouseId: toNullableNumber(formData.warehouse),
    status: toNullableString(formData.status),
    orderType: toNullableString(formData.orderType),
    expectedDeliveryDate: toNullableString(formData.expectedDeliveryDate),
    workflowInstanceId: toNullableNumber(formData.workflowInstanceId),
    totalAmount: toNullableNumber(formData.totalAmount),
    taxAmount: toNullableNumber(formData.taxAmount),
    discountAmount: toNullableNumber(formData.discountAmount),
    remarks: toNullableString(formData.remarks),
    currency: toNullableString(formData.currency),
    exchangeRate: toNullableNumber(formData.exchangeRate),
    letterOfCreditId: toNullableNumber(formData.letterOfCredit ?? ""),
    details: formData.details.map((detail) => cleanPayload({
      productId: toNullableNumber(detail.product),
      variantId: toNullableNumber(detail.variant || detail.variantId),
      qty: toNullableNumber(detail.orderedQty),
      unitPrice: toNullableNumber(detail.unitPrice),
      discountAmount: toNullableNumber(detail.discountAmount) ?? 0,
      totalPrice: toNullableNumber(detail.totalPrice),
      receivedQty: toNullableNumber(detail.receivedQty),
      returnedQty: toNullableNumber(detail.returnedQty),
      costs: (detail.costs || []).map((cost) => cleanPayload({
        costHeadId: toNullableNumber(cost.costHead),
        amount: toNullableNumber(cost.amount),
        includedInInventoryCost: Boolean(cost.includedInInventoryCost),
      })),
    })),
    costs: (formData.costs || [])
      .filter((c) => Boolean(toNullableNumber(c.costHead)))
      .map((cost) => cleanPayload({
        costHeadId: toNullableNumber(cost.costHead),
        detailLineIndex: cost.detailLineIndex !== "" ? toNullableNumber(cost.detailLineIndex) : undefined,
        accountingTreatment: cost.accountingTreatment,
        calculationBasis: cost.calculationBasis,
        rate: toNullableNumber(cost.rate) ?? 0,
        amount: toNullableNumber(cost.amount) ?? 0,
        isVatInclusive: Boolean(cost.isVatInclusive),
        includedInInventoryCost: Boolean(cost.includedInInventoryCost),
        payableToVendor: Boolean(cost.payableToVendor),
        costVendorId: cost.payableToVendor ? toNullableNumber(cost.costVendor) : undefined,
        remarks: toNullableString(cost.remarks),
      })),
  });
}

export async function fetchPurchaseOrders(params: FetchPurchaseOrderParams = {}): Promise<InventoryListResponse<PurchaseOrderRecord>> {
  const normalPage = Math.max(0, (params.page ?? 1) - 1);
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    normalPage,
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch purchase orders"));

  const response = normalizeListResponse<unknown>(result.data);
  return { data: response.data.map(mapPurchaseOrderRecord), total: response.total };
}

export async function getPurchaseOrderById(id: string | number): Promise<PurchaseOrderFormDataExtended> {
  const directResult = await api.get(`${BASE_PATH}/${id}`);

  if (directResult.success) {
    return mapPurchaseOrderToFormData(directResult.data);
  }

  const fallbackRequest = buildDedicatedSearchRequest(BASE_PATH, { page: 1, limit: 500 }, 0);
  const listResult = await api.get(fallbackRequest.endpoint, { params: fallbackRequest.params });

  if (!listResult.success) {
    throw new Error(formatApiError(directResult, "Failed to load purchase order"));
  }

  const response = normalizeListResponse<unknown>(listResult.data);
  const record = response.data.find((item) => String((item as UnknownRecord).id) === String(id));

  if (!record) {
    throw new Error(formatApiError(directResult, "Failed to load purchase order"));
  }

  return mapPurchaseOrderToFormData(record);
}

export async function createPurchaseOrder(data: PurchaseOrderPayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to create purchase order"));
  return result.data;
}

export async function updatePurchaseOrder(id: string | number, data: PurchaseOrderPayload) {
  const result = await api.put(`${BASE_PATH}/${id}`, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to update purchase order"));
  return result.data;
}

export async function deletePurchaseOrder(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${id}`);
  if (!result.success) throw new Error(formatApiError(result, "Failed to delete purchase order"));
  return result.data;
}

export async function submitPurchaseOrderToWorkflow(id: string | number): Promise<PurchaseOrderRecord> {
  const result = await api.post(`${BASE_PATH}/${id}/submit`, {});
  if (!result.success) throw new Error(formatApiError(result, "Failed to submit purchase order to workflow"));
  return mapPurchaseOrderRecord(result.data);
}

export async function approvePurchaseOrder(id: string | number): Promise<PurchaseOrderRecord> {
  const result = await api.post(`${BASE_PATH}/${id}/approve`, {});
  if (!result.success) throw new Error(formatApiError(result, "Failed to approve purchase order"));
  return mapPurchaseOrderRecord(result.data);
}

export async function fetchPurchaseOrderOptions(options: { receivableOnly?: boolean; excludeDraft?: boolean } = {}): Promise<InventorySelectOption[]> {
  const request = buildDedicatedSearchRequest(BASE_PATH, { page: 1, limit: 500 }, 0);
  const [poResult, grnResult] = await Promise.allSettled([
    api.get(request.endpoint, { params: request.params }),
    options.receivableOnly
      ? api.get("/api/v1/inventory/goods-receipts", { params: { page: 0, size: 500, limit: 500 } })
      : Promise.resolve({ success: true, data: [] }),
  ]);

  if (poResult.status !== "fulfilled" || !poResult.value.success) {
    throw new Error(
      poResult.status === "fulfilled"
        ? formatApiError(poResult.value, "Failed to fetch purchase orders")
        : "Failed to fetch purchase orders",
    );
  }

  const rawPoRecords = normalizeListResponse<UnknownRecord>(poResult.value.data).data;

  // Build a map of quantities already received in Goods Receipts per PO and product
  const grnReceivedByPoProduct = new Map<string, number>();
  if (options.receivableOnly && grnResult.status === "fulfilled" && grnResult.value.success) {
    const rawGrns = normalizeListResponse<UnknownRecord>(grnResult.value.data).data;
    for (const grn of rawGrns) {
      const receiptType = toStringValue(grn.receiptType, "INBOUND_RECEIPT").toUpperCase();
      if (receiptType === "OUTBOUND_RETURN") continue;
      const poId = readEntityValue(grn.purchaseOrder ?? grn.purchaseOrderId, ["id"]);
      if (!poId) continue;
      const grnDetails = Array.isArray(grn.details) ? (grn.details as UnknownRecord[]) : [];
      for (const d of grnDetails) {
        const prodId = readEntityValue(d.product ?? d.productId, ["id"]);
        const qty = toNumberValue(d.quantity, 0) - toNumberValue(d.returnedQuantity, 0);
        if (prodId && qty > 0) {
          const key = `${poId}:${prodId}`;
          grnReceivedByPoProduct.set(key, (grnReceivedByPoProduct.get(key) || 0) + qty);
        }
      }
    }
  }

  const filteredRecords = rawPoRecords.filter((raw) => {
    const status = toStringValue(raw.status, "DRAFT").toUpperCase();

    if (options.excludeDraft) {
      if (
        status === "DRAFT" ||
        status === "PENDING_APPROVAL" ||
        status === "REJECTED" ||
        status === "CANCELLED"
      ) {
        return false;
      }
    }

    if (!options.receivableOnly) return true;

    if (status !== "APPROVED" && status !== "PARTIAL_RECEIVED") {
      return false;
    }

    const poId = toStringValue(raw.id);
    const details = Array.isArray(raw.details)
      ? (raw.details as UnknownRecord[])
      : Array.isArray(raw.items)
        ? (raw.items as UnknownRecord[])
        : [];

    if (details.length === 0) {
      return true;
    }

    const totalRemainingQty = details.reduce((sum, detail) => {
      const prodId = readEntityValue(detail.product ?? detail.productId, ["id"]);
      const orderedQty = toNumberValue(detail.orderedQty ?? detail.quantity, 0);
      const poReceivedQty =
        toNumberValue(detail.receivedQty, 0) - toNumberValue(detail.returnedQty, 0);
      const grnReceivedQty = prodId ? grnReceivedByPoProduct.get(`${poId}:${prodId}`) || 0 : 0;
      const effectiveReceived = Math.max(poReceivedQty, grnReceivedQty);
      return sum + Math.max(0, orderedQty - effectiveReceived);
    }, 0);

    return totalRemainingQty > 0;
  });

  return filteredRecords.map((raw, index) => {
    const order = mapPurchaseOrderRecord(raw, index);
    return {
      value: String(order.id),
      label: String(order.poNo || order.id),
      meta: [order.vendor, order.status].filter(Boolean).join(" · "),
      vendorId: String(order.vendorId),
    };
  });
}

export async function downloadPurchaseOrderUploadTemplate(format: "xlsx" | "csv" = "xlsx") {
  const result = await api.download(`${BASE_PATH}/bulk-upload/template`, {
    params: { format },
  });

  if (!result.success || !result.blob) {
    throw new Error(result.message || "Failed to download purchase order upload template.");
  }

  const fileName = result.fileName || `purchase_order_grn_upload_template.${format}`;
  const url = window.URL.createObjectURL(result.blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export async function uploadPurchaseOrdersWithGrnFile(file: File): Promise<BulkUploadResult> {
  const formData = new FormData();
  formData.append("file", file);

  const result = await api.upload(`${BASE_PATH}/bulk-upload`, formData);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to upload purchase orders & GRNs"));
  }

  return result.data as BulkUploadResult;
}
