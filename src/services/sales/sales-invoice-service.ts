import { api } from "@/utils/api.service";
import { fetchBusinessPartnerOptions } from "@/services/inventory/business-partner-service";
import { fetchProductOptions } from "@/services/inventory/product-service";
import { fetchWarehouseOptions } from "@/services/inventory/warehouse-service";
import { fetchSalesOrderOptions } from "@/services/sales/sales-order-service";
import type {
  SalesInvoiceDetailFormData,
  SalesInvoiceFormData,
  SalesInvoiceListResponse,
  SalesInvoicePayload,
  SalesInvoiceRecord,
  SalesInvoiceSelectOption,
} from "@/types/sales/sales-invoice";

const BASE_PATH = "/api/v1/sales/invoices";
const DELIVERIES_PATH = "/api/v1/sales/deliveries";

type FetchSalesInvoiceParams = {
  page?: number;
  limit?: number;
  search?: string;
};

type UnknownRecord = Record<string, unknown>;

export const emptySalesInvoiceFormData: SalesInvoiceFormData = {
  invoiceNo: "",
  invoiceDate: "",
  dueDate: "",
  status: "DRAFT",
  salesOrder: "",
  deliveryNote: "",
  deliveryNoteIds: [],
  deliveryNoteNos: [],
  customer: "",
  warehouse: "",
  totalAmount: 0,
  discounts: [],
  invoiceType: "INVOICE",
  remarks: "",
  salesChannel: "B2C",
  salesPerson: "",
  territoryManager: "",
  areaManager: "",
  regionalManager: "",
  details: [createSalesInvoiceDetail(1)],
};

export function formatInvoiceNo(invoiceNo: unknown, fallbackId?: unknown): string {
  if (typeof invoiceNo === "string" && invoiceNo.trim()) {
    const trimmed = invoiceNo.trim();
    if (!/^\d+$/.test(trimmed)) return trimmed;
    const num = Number(trimmed);
    return `INV-${String(num).padStart(5, "0")}`;
  }
  if (typeof invoiceNo === "number" && Number.isFinite(invoiceNo)) {
    return `INV-${String(invoiceNo).padStart(5, "0")}`;
  }
  const idNum = Number(fallbackId);
  if (Number.isFinite(idNum) && idNum > 0) {
    return `INV-${String(idNum).padStart(5, "0")}`;
  }
  return "";
}

export async function fetchNextInvoiceNo(): Promise<string> {
  try {
    const result = await api.get(`${BASE_PATH}/next-no`);
    if (result.success && result.data) {
      if (typeof result.data === "string") return result.data;
      if (typeof result.data === "object" && (result.data as UnknownRecord).invoiceNo) {
        return String((result.data as UnknownRecord).invoiceNo);
      }
    }
  } catch (e) {
    console.warn("Failed to fetch next invoice no:", e);
  }
  return "";
}

function toApiPage(page: number | undefined) {
  return Math.max(0, (page ?? 1) - 1);
}

function normalizeListResponse<T>(data: unknown): SalesInvoiceListResponse<T> {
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
    page?: {
      totalElements?: number;
      totalPages?: number;
      size?: number;
      number?: number;
    };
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
      payload?.totalElements ??
      payload?.page?.totalElements ??
      payload?.totalRecords ??
      payload?.totalItems ??
      payload?.total ??
      records.length ??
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

    if (details) return `${fallback}: ${String(details)}`;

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

function toNullableString(value: string | number | null | undefined) {
  if (value === null || value === undefined) return undefined;
  const trimmedValue = String(value).trim();
  return trimmedValue ? trimmedValue : undefined;
}

function toNullableNumber(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return undefined;
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : undefined;
}

function toEntityReference(value: string | number | null | undefined) {
  const id = toNullableNumber(value);
  return id ? { id } : undefined;
}

function isTemporaryUiReference(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return false;
  const normalizedValue = String(value).trim();
  return /^\d{13,}$/.test(normalizedValue) || normalizedValue.includes(":");
}

function toBackendEntityReference(value: string | number | null | undefined) {
  if (isTemporaryUiReference(value)) return undefined;
  return toEntityReference(value);
}

function readEntityValue(value: unknown, keys: string[] = ["id", "code", "name"]) {
  if (value === null || value === undefined) return "";

  if (typeof value === "object") {
    const record = value as UnknownRecord;
    for (const key of keys) {
      if (record[key] !== null && record[key] !== undefined) return String(record[key]);
    }
    return "";
  }

  return String(value);
}

function readEntityLabel(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "object") {
    const record = value as UnknownRecord;
    return toStringValue(
      record.name ?? record.title ?? record.invoiceNo ?? record.deliveryNo ?? record.code ?? record.sku ?? record.id,
      fallback,
    );
  }
  return String(value);
}

function cleanPayload<T extends Record<string, unknown>>(payload: T): T {
  return Object.fromEntries(
    Object.entries(payload).filter(([, value]) => value !== undefined && value !== ""),
  ) as T;
}

function readDetailsCollection(item: UnknownRecord, keys: string[]) {
  for (const key of keys) {
    const value = item[key];
    if (Array.isArray(value) && value.length) return value;
  }

  for (const key of keys) {
    const value = item[key];
    if (Array.isArray(value)) return value;
  }

  return [];
}

function mapDiscountsToFormData(item: UnknownRecord) {
  const discounts = readDetailsCollection(item, ["discounts", "discountDetails"]);
  return discounts.map((d, index) => {
    const record = (d || {}) as UnknownRecord;
    return {
      id: toNumberValue(record.id, Date.now() + index),
      discountName: toStringValue(record.discountName ?? record.name),
      discountAmount: toNumberValue(record.discountAmount ?? record.amount ?? record.value),
    };
  });
}

function readDeliveryNoteReference(item: UnknownRecord) {
  const directReference =
    item.deliveryNote ?? item.delivery ?? item.deliveryNoteId ?? item.deliveryId;

  if (
    directReference !== null &&
    directReference !== undefined &&
    directReference !== ""
  ) {
    return directReference;
  }

  const details = readDetailsCollection(item, [
    "details",
    "invoiceDetails",
    "salesInvoiceDetails",
    "invoiceLines",
    "lines",
    "items",
  ]);

  for (const detail of details) {
    if (!detail || typeof detail !== "object") continue;

    const detailRecord = detail as UnknownRecord;
    const sourceDetail =
      detailRecord.deliveryNoteDetail ?? detailRecord.deliveryDetail;

    if (!sourceDetail || typeof sourceDetail !== "object") continue;

    const sourceDetailRecord = sourceDetail as UnknownRecord;
    const nestedReference =
      sourceDetailRecord.deliveryNote ??
      sourceDetailRecord.delivery ??
      sourceDetailRecord.deliveryNoteId ??
      sourceDetailRecord.deliveryId;

    if (
      nestedReference !== null &&
      nestedReference !== undefined &&
      nestedReference !== ""
    ) {
      return nestedReference;
    }
  }

  return undefined;
}

function getInvoiceNumber(item: UnknownRecord) {
  return item.invoiceNo ?? item.salesInvoiceNo ?? item.siNo ?? item.documentNo ?? item.code;
}

function getInvoiceDate(item: UnknownRecord) {
  return item.invoiceDate ?? item.salesInvoiceDate ?? item.documentDate ?? item.date;
}

function getDeliveryNumber(item: UnknownRecord) {
  return item.deliveryNo ?? item.deliveryNumber ?? item.deliveryNoteNo ?? item.dnNo ?? item.documentNo ?? item.code;
}

export function createSalesInvoiceDetail(id: number): SalesInvoiceDetailFormData {
  return {
    id,
    salesOrderDetail: "",
    deliveryNoteDetail: "",
    product: "",
    quantity: 0,
    sourceQuantity: 0,
    invoicedQuantity: 0,
    availableQuantity: 0,
    discountBaseQuantity: 0,
    sourceDiscounts: [],
    unitPrice: 0,
    discounts: [],
    vatRate: 15,
    isVatInclusive: false,
    vatTotal: 0,
    lineTotal: 0,
  };
}

export function mapSalesInvoiceRecord(record: unknown, index = 0): SalesInvoiceRecord {
  const item = (record || {}) as UnknownRecord;
  const deliveryNote = readDeliveryNoteReference(item);
  const salesOrder =
    item.salesOrder ??
    item.salesOrderId ??
    (deliveryNote as UnknownRecord | undefined)?.salesOrder ??
    (deliveryNote as UnknownRecord | undefined)?.salesOrderId;
  const customer =
    item.customer ??
    item.businessPartner ??
    item.customerId ??
    (deliveryNote as UnknownRecord | undefined)?.customer;
  const warehouse =
    item.warehouse ??
    item.warehouseId ??
    (deliveryNote as UnknownRecord | undefined)?.warehouse;

  const invoiceNo = formatInvoiceNo(getInvoiceNumber(item), item.id ?? index + 1);
  const customerLabel = toStringValue(item.customerName) || readEntityLabel(customer);
  const warehouseLabel = toStringValue(item.warehouseName) || readEntityLabel(warehouse);
  const salesOrderLabel = toStringValue(item.salesOrderNo) || readEntityLabel(salesOrder);
  const deliveryNoteIds = Array.isArray(item.deliveryNoteIds)
    ? item.deliveryNoteIds.map((id) => String(id)).filter(Boolean)
    : readEntityValue(deliveryNote, ["id"])
      ? [readEntityValue(deliveryNote, ["id"])]
      : [];
  const deliveryNoteNos = Array.isArray(item.deliveryNoteNos)
    ? item.deliveryNoteNos.map((no) => String(no)).filter(Boolean)
    : [];
  const deliveryNoteLabel =
    toStringValue(item.deliveryNoteNo) ||
    (deliveryNoteNos.length > 0 ? deliveryNoteNos.join(", ") : "") ||
    readEntityLabel(deliveryNote);

  return {
    id: toNumberValue(item.id, index + 1),
    invoiceNo,
    invoiceDate: toStringValue(getInvoiceDate(item)),
    dueDate: toStringValue(item.dueDate),
    salesOrder: salesOrderLabel,
    salesOrderId: readEntityValue(salesOrder, ["id"]),
    deliveryNote: deliveryNoteLabel,
    deliveryNoteId: readEntityValue(deliveryNote, ["id"]) || deliveryNoteIds[0] || "",
    deliveryNoteIds,
    deliveryNoteNos,
    customer: customerLabel,
    customerId: readEntityValue(customer, ["id"]),
    warehouse: warehouseLabel,
    warehouseId: readEntityValue(warehouse, ["id"]),
    status: toStringValue(item.status, "DRAFT"),
    invoiceType: toStringValue(item.invoiceType ?? item.type, "INVOICE"),
    totalAmount: toNumberValue(item.totalAmount ?? item.grandTotal ?? item.netAmount),
    salesChannel: toStringValue(item.salesChannel, "B2C"),
    salesPerson: readEntityLabel(item.salesPerson),
    salesPersonId: readEntityValue(item.salesPerson, ["id"]),
    territoryManager: readEntityLabel(item.territoryManager),
    territoryManagerId: readEntityValue(item.territoryManager, ["id"]),
    areaManager: readEntityLabel(item.areaManager),
    areaManagerId: readEntityValue(item.areaManager, ["id"]),
    regionalManager: readEntityLabel(item.regionalManager),
    regionalManagerId: readEntityValue(item.regionalManager, ["id"]),
  };
}

export function mapSalesInvoiceToFormData(record: unknown): SalesInvoiceFormData {
  const item = (record || {}) as UnknownRecord;
  const deliveryNote = readDeliveryNoteReference(item);
  const salesOrder =
    item.salesOrder ??
    item.salesOrderId ??
    (deliveryNote as UnknownRecord | undefined)?.salesOrder ??
    (deliveryNote as UnknownRecord | undefined)?.salesOrderId;
  const customer =
    item.customer ??
    item.businessPartner ??
    item.customerId ??
    (deliveryNote as UnknownRecord | undefined)?.customer;
  const warehouse =
    item.warehouse ??
    item.warehouseId ??
    (deliveryNote as UnknownRecord | undefined)?.warehouse;
  const details = readDetailsCollection(item, ["details", "invoiceDetails", "salesInvoiceDetails", "salesInvoiceLines", "invoiceLines", "lines", "items"]);

  const customerLabel = toStringValue(item.customerName) || readEntityLabel(customer);
  const warehouseLabel = toStringValue(item.warehouseName) || readEntityLabel(warehouse);
  const salesOrderLabel = toStringValue(item.salesOrderNo) || readEntityLabel(salesOrder);
  const deliveryNoteIds = Array.isArray(item.deliveryNoteIds)
    ? item.deliveryNoteIds.map((id) => String(id)).filter(Boolean)
    : readEntityValue(deliveryNote, ["id"])
      ? [readEntityValue(deliveryNote, ["id"])]
      : [];
  const deliveryNoteNos = Array.isArray(item.deliveryNoteNos)
    ? item.deliveryNoteNos.map((no) => String(no)).filter(Boolean)
    : [];
  const deliveryNoteLabel =
    toStringValue(item.deliveryNoteNo) ||
    (deliveryNoteNos.length > 0 ? deliveryNoteNos.join(", ") : "") ||
    readEntityLabel(deliveryNote);

  return {
    invoiceNo: formatInvoiceNo(getInvoiceNumber(item), item.id),
    invoiceDate: toStringValue(getInvoiceDate(item)),
    dueDate: toStringValue(item.dueDate),
    status: toStringValue(item.status, "DRAFT"),
    salesOrder: readEntityValue(salesOrder, ["id"]),
    salesOrderNo: salesOrderLabel,
    deliveryNote: readEntityValue(deliveryNote, ["id"]) || (deliveryNoteIds.length === 1 ? deliveryNoteIds[0] : ""),
    deliveryNoteNo: deliveryNoteLabel,
    deliveryNoteIds,
    deliveryNoteNos,
    customer: readEntityValue(customer, ["id"]),
    customerName: customerLabel,
    customerId: readEntityValue(customer, ["id"]),
    warehouse: readEntityValue(warehouse, ["id"]),
    warehouseName: warehouseLabel,
    warehouseVatNumber: toStringValue((warehouse as UnknownRecord)?.vatNumber ?? item.warehouseVatNumber),
    warehouseAddress: toStringValue((warehouse as UnknownRecord)?.address ?? item.warehouseAddress),
    subTotal: toNumberValue(item.subTotal),
    vatTotal: toNumberValue(item.vatTotal),
    totalAmount: toNumberValue(item.totalAmount ?? item.grandTotal ?? item.netAmount),
    discounts: mapDiscountsToFormData(item),
    invoiceType: toStringValue(item.invoiceType ?? item.type, "INVOICE"),
    remarks: toStringValue(item.remarks ?? item.notes),
    salesChannel: toStringValue(item.salesChannel, "B2C"),
    salesPerson: readEntityValue(item.salesPerson, ["id"]),
    territoryManager: readEntityValue(item.territoryManager, ["id"]),
    areaManager: readEntityValue(item.areaManager, ["id"]),
    regionalManager: readEntityValue(item.regionalManager, ["id"]),
    details: details.length ? details.map((detail, index) => mapSalesInvoiceDetailToFormData(detail, index)) : [createSalesInvoiceDetail(1)],
  };
}

function mapSalesInvoiceDetailToFormData(record: unknown, index = 0): SalesInvoiceDetailFormData {
  const item = (record || {}) as UnknownRecord;
  const salesOrderDetail =
    item.salesOrderDetail ??
    item.orderDetail ??
    item.salesOrderDetailId ??
    item.orderDetailId;
  const deliveryNoteDetail =
    item.deliveryNoteDetail ??
    item.deliveryDetail ??
    item.deliveryNoteDetailId ??
    item.deliveryDetailId;
  const product = item.product ?? item.item ?? item.productId;
  const variant = item.variant ?? item.productVariant;
  const variantId = readEntityValue(variant, ["id"]) || toStringValue(item.variantId);
  const variantSku = (typeof variant === "object" && variant ? String((variant as UnknownRecord).sku ?? "") : "") || toStringValue(item.variantSku);
  const quantity = toNumberValue(item.quantity ?? item.qty ?? item.invoiceQty);
  const unitPrice = toNumberValue(item.unitPrice ?? item.price);
  const discounts = mapDiscountsToFormData(item);
  const totalDiscount = discounts.reduce((sum, d) => sum + d.discountAmount, 0);
  const rawVatRate = item.vatRate ?? item.taxRate ?? item.vat_rate ?? item.tax_rate;
  const vatRate =
    rawVatRate !== null && rawVatRate !== undefined && rawVatRate !== ""
      ? toNumberValue(rawVatRate)
      : undefined;
  const isVatInclusive = Boolean(
    item.isVatInclusive ??
    item.vatInclusive ??
    item.is_vat_inclusive ??
    item.vat_inclusive ??
    item.isVatIncluded ??
    item.vatIncluded
  );
  const vatTotal = toNumberValue(item.vatTotal ?? item.taxTotal ?? item.vatAmount ?? item.vat_total, 0);
  const lineTotal = toNumberValue(item.lineTotal ?? item.totalPrice ?? item.amount, (quantity * unitPrice) - totalDiscount);

  return {
    id: toNumberValue(item.id, index + 1),
    apiId: toStringValue(item.id),
    salesOrderDetail: readEntityValue(salesOrderDetail, ["id"]),
    deliveryNoteDetail: readEntityValue(deliveryNoteDetail, ["id"]),
    product: readEntityValue(product, ["id"]),
    productName: readEntityLabel(product),
    variant: variantId,
    variantId,
    variantSku,
    quantity,
    sourceQuantity: toNumberValue(item.sourceQuantity ?? item.deliveredQuantity ?? item.orderQuantity ?? item.orderedQuantity),
    invoicedQuantity: toNumberValue(item.invoicedQuantity ?? item.invoicedQty),
    availableQuantity: toNumberValue(item.availableQuantity ?? item.availableQty ?? item.remainingQuantity ?? item.remainingQty),
    discountBaseQuantity: toNumberValue(item.discountBaseQuantity ?? item.orderQuantity ?? item.orderedQuantity ?? item.sourceQuantity),
    sourceDiscounts: discounts.map((discount) => ({ ...discount })),
    unitPrice,
    discounts,
    vatRate,
    isVatInclusive,
    vatTotal,
    lineTotal,
  };
}

export function buildSalesInvoicePayload(formData: SalesInvoiceFormData): SalesInvoicePayload {
  const isCreditMemo = String(formData.invoiceType).toUpperCase() === "CREDIT_MEMO";
  const salesOrderReference = toEntityReference(formData.salesOrder);
  const rawDeliveryNoteIds = Array.from(
    new Set(
      [
        ...(Array.isArray(formData.deliveryNoteIds) ? formData.deliveryNoteIds : []),
        ...(formData.deliveryNote ? [formData.deliveryNote] : []),
      ]
        .map((id) => toNullableNumber(id))
        .filter((id): id is number => id !== undefined),
    ),
  );
  const singleDeliveryId = rawDeliveryNoteIds.length === 1 ? rawDeliveryNoteIds[0] : undefined;
  const deliveryNoteReference = singleDeliveryId !== undefined ? { id: singleDeliveryId } : undefined;
  const customerReference = toEntityReference(formData.customer);
  const warehouseReference = toEntityReference(formData.warehouse);

  const buildDiscountsPayload = (discounts: { discountName: string; discountAmount: number }[]) => 
    discounts
      .filter((d) => String(d.discountName).trim() && d.discountAmount > 0)
      .map((d) => ({
        discountName: String(d.discountName).trim(),
        discountAmount: toNullableNumber(d.discountAmount),
      }));

  if (!isCreditMemo) {
    for (const [index, detail] of formData.details.entries()) {
      const quantity = Number(detail.quantity ?? 0);
      if (detail.availableQuantity !== undefined && detail.salesOrderDetail && quantity > Number(detail.availableQuantity) + 1e-9) {
        throw new Error(
          `Line #${index + 1} invoice quantity (${quantity}) cannot exceed available quantity (${Number(detail.availableQuantity)}).`,
        );
      }
    }
  }

  const sourceDetails = isCreditMemo
    ? formData.details.filter(
        (detail) => Boolean(detail.product) && Number(detail.quantity ?? 0) > 0,
      )
    : formData.details;

  const details = sourceDetails
    .map((detail) => {
      const salesOrderDetailReference = toBackendEntityReference(detail.salesOrderDetail);
      const deliveryNoteDetailReference = toBackendEntityReference(detail.deliveryNoteDetail);
      const productReference = toEntityReference(detail.product);
      const variantReference = toBackendEntityReference(detail.variantId || detail.variant);

      return cleanPayload({
        id: detail.apiId,
        salesOrderDetail: salesOrderDetailReference,
        salesOrderDetailId: salesOrderDetailReference?.id,
        deliveryNoteDetail: deliveryNoteDetailReference,
        deliveryNoteDetailId: deliveryNoteDetailReference?.id,
        deliveryDetail: deliveryNoteDetailReference,
        deliveryDetailId: deliveryNoteDetailReference?.id,
        product: productReference,
        productId: productReference?.id,
        variant: variantReference,
        variantId: variantReference?.id,
        variantSku: toNullableString(detail.variantSku),
        quantity: toNullableNumber(detail.quantity),
        qty: toNullableNumber(detail.quantity),
        invoiceQty: toNullableNumber(detail.quantity),
        unitPrice: toNullableNumber(detail.unitPrice),
        price: toNullableNumber(detail.unitPrice),
        discounts: buildDiscountsPayload(detail.discounts),
        vatRate: toNullableNumber(detail.vatRate),
        isVatInclusive: Boolean(detail.isVatInclusive),
        vatTotal: toNullableNumber(detail.vatTotal),
        lineTotal: toNullableNumber(detail.lineTotal),
        totalPrice: toNullableNumber(detail.lineTotal),
        amount: toNullableNumber(detail.lineTotal),
      });
    })
    .filter((detail) => detail.product || detail.productId || detail.quantity || detail.qty || detail.unitPrice);

  return cleanPayload({
    invoiceNo: toNullableString(formData.invoiceNo),
    invoiceDate: toNullableString(formData.invoiceDate),
    dueDate: toNullableString(formData.dueDate),
    status: toNullableString(formData.status),
    salesOrder: salesOrderReference,
    salesOrderId: salesOrderReference?.id,
    deliveryNote: deliveryNoteReference,
    deliveryNoteId: deliveryNoteReference?.id,
    deliveryNoteIds: rawDeliveryNoteIds.length > 0 ? rawDeliveryNoteIds : undefined,
    delivery: isCreditMemo ? undefined : deliveryNoteReference,
    deliveryId: isCreditMemo ? undefined : deliveryNoteReference?.id,
    customer: customerReference,
    customerId: customerReference?.id,
    warehouse: warehouseReference,
    warehouseId: warehouseReference?.id,
    salesChannel: toNullableString(formData.salesChannel) || "B2C",
    salesPerson: toBackendEntityReference(formData.salesPerson),
    salesPersonId: toBackendEntityReference(formData.salesPerson)?.id,
    territoryManager: toBackendEntityReference(formData.territoryManager),
    territoryManagerId: toBackendEntityReference(formData.territoryManager)?.id,
    areaManager: toBackendEntityReference(formData.areaManager),
    areaManagerId: toBackendEntityReference(formData.areaManager)?.id,
    regionalManager: toBackendEntityReference(formData.regionalManager),
    regionalManagerId: toBackendEntityReference(formData.regionalManager)?.id,
    subTotal: toNullableNumber(formData.subTotal),
    vatTotal: toNullableNumber(formData.vatTotal),
    totalAmount: toNullableNumber(formData.totalAmount),
    discounts: buildDiscountsPayload(formData.discounts),
    invoiceType: toNullableString(formData.invoiceType),
    remarks: toNullableString(formData.remarks),
    details,
  });
}

export async function fetchSalesInvoices(params: FetchSalesInvoiceParams = {}): Promise<SalesInvoiceListResponse<SalesInvoiceRecord>> {
  const page = toApiPage(params.page);
  const limit = params.limit ?? 10;
  const search = params.search ?? "";

  const result = await api.get(BASE_PATH, { params: { page, size: limit, limit, search, query: search, q: search } });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch sales invoices"));

  const response = normalizeListResponse<unknown>(result.data);
  let mapped = response.data.map(mapSalesInvoiceRecord);
  let clientFiltered = false;
  if (search.trim() && Array.isArray(result.data)) {
    const q = search.trim().toLowerCase();
    const filtered = mapped.filter((inv) =>
      inv.invoiceNo.toLowerCase().includes(q) ||
      inv.customer.toLowerCase().includes(q) ||
      inv.warehouse.toLowerCase().includes(q) ||
      inv.deliveryNote.toLowerCase().includes(q)
    );
    mapped = filtered;
    clientFiltered = true;
  }

  return {
    data: clientFiltered ? mapped.slice(page * limit, page * limit + limit) : mapped,
    total: clientFiltered ? mapped.length : response.total,
  };
}

export async function getSalesInvoice(id: string | number): Promise<SalesInvoiceFormData> {
  const result = await api.get(`${BASE_PATH}/${encodeURIComponent(String(id))}`);
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch sales invoice"));
  return mapSalesInvoiceToFormData(result.data);
}

export async function createSalesInvoice(data: SalesInvoicePayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to create sales invoice"));
  return result.data;
}

export async function updateSalesInvoice(id: string | number, data: SalesInvoicePayload) {
  const result = await api.put(`${BASE_PATH}/${encodeURIComponent(String(id))}`, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to update sales invoice"));
  return result.data;
}

export async function deleteSalesInvoice(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${encodeURIComponent(String(id))}`);
  if (!result.success) throw new Error(formatApiError(result, "Failed to delete sales invoice"));
  return result.data;
}

export async function updateSalesInvoiceStatus(id: string | number, status: string) {
  const result = await api.put(`${BASE_PATH}/${encodeURIComponent(String(id))}/status?status=${encodeURIComponent(status)}`);
  if (!result.success) throw new Error(formatApiError(result, "Failed to update sales invoice status"));
  return result.data;
}

export async function postSalesInvoice(id: string | number) {
  const result = await api.post(`${BASE_PATH}/${encodeURIComponent(String(id))}/post`, {});
  if (!result.success) throw new Error(formatApiError(result, "Failed to post sales invoice"));
  return result.data;
}

export async function createSalesInvoiceCreditMemo(id: string | number) {
  const result = await api.post(`${BASE_PATH}/${encodeURIComponent(String(id))}/create-credit-memo`, {});
  if (!result.success) throw new Error(formatApiError(result, "Failed to create credit memo"));
  return result.data as { id?: number; invoiceNo?: string };
}

export async function getUnpaidSalesInvoices(customerId: string | number) {
  const result = await api.get(`${BASE_PATH}/unpaid`, { params: { customerId } });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch unpaid sales invoices"));
  return result.data;
}

async function fetchDeliveryDependencyOptions(): Promise<{
  deliveryNotes: SalesInvoiceSelectOption[];
  inboundReturnDeliveries: SalesInvoiceSelectOption[];
  deliveryNoteDetails: SalesInvoiceSelectOption[];
}> {
  const result = await api.get(DELIVERIES_PATH, { params: { page: 0, size: 500, limit: 500, search: "" } });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch deliveries"));

  const response = normalizeListResponse<unknown>(result.data);
  const deliveryNotes: SalesInvoiceSelectOption[] = [];
  const inboundReturnDeliveries: SalesInvoiceSelectOption[] = [];
  const deliveryNoteDetails: SalesInvoiceSelectOption[] = [];

  response.data.forEach((delivery, deliveryIndex) => {
    const item = (delivery || {}) as UnknownRecord;
    const customer = item.customer ?? item.businessPartner ?? item.customerId;
    const deliveryNo = toStringValue(getDeliveryNumber(item), `Delivery #${deliveryIndex + 1}`);
    const deliveryId = item.id ?? deliveryIndex + 1;
    const deliveryType = toStringValue(item.deliveryType ?? item.type, "OUTBOUND").toUpperCase();
    const status = toStringValue(item.status, "DRAFT").toUpperCase();
    const salesOrderId = readEntityValue(item.salesOrder ?? item.salesOrderId, ["id"]);
    const option: SalesInvoiceSelectOption = {
      value: String(deliveryId),
      label: deliveryNo,
      meta: [readEntityLabel(customer), status].filter(Boolean).join(" · "),
      deliveryType,
      status,
      salesOrderId,
    };

    if (deliveryType === "INBOUND_RETURN") {
      if (["CONFIRMED", "SHIPPED"].includes(status)) {
        inboundReturnDeliveries.push(option);
      }
    } else {
      deliveryNotes.push(option);
    }

    const details = readDetailsCollection(item, [
      "details",
      "deliveryDetails",
      "deliveryNoteDetails",
      "lines",
      "items",
    ]);
    details.forEach((detail, detailIndex) => {
      const detailItem = (detail || {}) as UnknownRecord;
      const product = detailItem.product ?? detailItem.item ?? detailItem.productId;
      const detailId = detailItem.id ?? `${deliveryId}:${detailIndex}`;
      const quantity = toNumberValue(detailItem.quantity ?? detailItem.qty ?? detailItem.deliveredQty);

      deliveryNoteDetails.push({
        value: String(detailId),
        label: `${deliveryNo} / ${readEntityLabel(product, `Line ${detailIndex + 1}`)}`,
        meta: quantity ? `Qty: ${quantity}` : undefined,
        deliveryType,
        status,
      });
    });
  });

  return { deliveryNotes, inboundReturnDeliveries, deliveryNoteDetails };
}

export async function fetchSalesInvoiceDependencyOptions(): Promise<{
  customers: SalesInvoiceSelectOption[];
  warehouses: SalesInvoiceSelectOption[];
  products: SalesInvoiceSelectOption[];
  salesOrders: SalesInvoiceSelectOption[];
  deliveryNotes: SalesInvoiceSelectOption[];
  inboundReturnDeliveries: SalesInvoiceSelectOption[];
  deliveryNoteDetails: SalesInvoiceSelectOption[];
}> {
  const [customers, warehouses, products, salesOrders, deliveryDependencies] = await Promise.all([
    fetchBusinessPartnerOptions(),
    fetchWarehouseOptions(),
    fetchProductOptions(),
    fetchSalesOrderOptions({ orderType: "STANDARD" }).catch(() => []),
    fetchDeliveryDependencyOptions(),
  ]);

  return {
    customers,
    warehouses,
    products,
    salesOrders,
    deliveryNotes: deliveryDependencies.deliveryNotes,
    inboundReturnDeliveries: deliveryDependencies.inboundReturnDeliveries,
    deliveryNoteDetails: deliveryDependencies.deliveryNoteDetails,
  };
}
