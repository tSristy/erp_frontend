import { api } from "@/utils/api.service";
import type { BulkUploadResult } from "@/types/inventory/inventory";
import { fetchBusinessPartnerOptions } from "@/services/inventory/business-partner-service";
import { fetchWarehouseOptions } from "@/services/inventory/warehouse-service";
import { fetchProductOptions } from "@/services/inventory/product-service";
import { fetchOpportunityOptions } from "@/services/sales-crm/opportunity-service";
import type {
  SalesOrderDetailFormData,
  SalesOrderFormData,
  SalesOrderListResponse,
  SalesOrderPayload,
  SalesOrderRecord,
  SalesOrderSelectOption,
} from "@/types/sales/sales-order";

const BASE_PATH = "/api/v1/sales/orders";
const SALES_QUOTATIONS_PATH = "/api/v1/sales/quotations";

type FetchSalesOrderParams = {
  page?: number;
  limit?: number;
  search?: string;
};

type FetchSalesOrderOptionsParams = {
  orderType?: string;
};

type UnknownRecord = Record<string, unknown>;

export const emptySalesOrderFormData: SalesOrderFormData = {
  orderNo: "",
  orderDate: "",
  status: "DRAFT",
  customer: "",
  opportunity: "",
  warehouse: "",
  salesQuotation: "",
  totalAmount: 0,
  discounts: [],
  orderType: "STANDARD",
  referenceOrder: "",
  remarks: "",
  salesChannel: "B2C",
  salesPerson: "",
  territoryManager: "",
  areaManager: "",
  regionalManager: "",
  details: [createSalesOrderDetail(1)],
};

function toApiPage(page: number | undefined) {
  return Math.max(0, (page ?? 1) - 1);
}

function normalizeListResponse<T>(data: unknown): SalesOrderListResponse<T> {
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

function toEntityReference(value: unknown) {
  if (value === null || value === undefined || value === "") return undefined;
  if (typeof value === "object") {
    const record = value as UnknownRecord;
    const id = toNullableNumber(record.id as string | number | undefined);
    return id ? { id } : undefined;
  }
  const id = toNullableNumber(value as string | number);
  return id ? { id } : undefined;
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
    return toStringValue(record.name ?? record.title ?? record.orderNo ?? record.quotationNo ?? record.code ?? record.id, fallback);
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

function getOrderNumber(item: UnknownRecord) {
  return item.orderNo ?? item.salesOrderNo ?? item.soNo ?? item.documentNo ?? item.code;
}

function getOrderDate(item: UnknownRecord) {
  return item.orderDate ?? item.salesOrderDate ?? item.soDate ?? item.documentDate ?? item.date;
}

function getQuotationNumber(item: UnknownRecord) {
  return item.quotationNo ?? item.quoteNo ?? item.salesQuotationNo ?? item.documentNo ?? item.code;
}

export function createSalesOrderDetail(id: number): SalesOrderDetailFormData {
  return {
    id,
    product: "",
    variant: "",
    variantId: "",
    variantSku: "",
    quantity: 0,
    shippedQuantity: 0,
    returnedQuantity: 0,
    unitPrice: 0,
    discounts: [],
    vatRate: 15,
    isVatInclusive: false,
    vatTotal: 0,
    lineTotal: 0,
  };
}

function readEntityName(nameVal: unknown, objVal: unknown, idVal: unknown): string {
  if (typeof nameVal === "string" && nameVal.trim()) return nameVal.trim();
  if (objVal && typeof objVal === "object") {
    const rec = objVal as UnknownRecord;
    if (typeof rec.name === "string" && rec.name.trim()) return rec.name.trim();
    if (typeof rec.title === "string" && rec.title.trim()) return rec.title.trim();
  }
  if (typeof objVal === "string" && isNaN(Number(objVal))) return objVal.trim();
  return "";
}

export function mapSalesOrderRecord(record: unknown, index = 0): SalesOrderRecord {
  const item = (record || {}) as UnknownRecord;
  const customerName = readEntityName(item.customerName, item.customer ?? item.businessPartner ?? item.client, item.customerId);
  const warehouseName = readEntityName(item.warehouseName, item.warehouse, item.warehouseId);
  const referenceOrder =
    item.referenceOrder ?? item.returnReferenceOrder ?? item.originalOrder ?? item.referenceOrderId;
  const salesQuotation =
    item.salesQuotation ?? item.quotation ?? item.quote ?? item.salesQuotationId ?? item.quotationId;

  return {
    id: toNumberValue(item.id, index + 1),
    orderNo: toStringValue(getOrderNumber(item)),
    orderDate: toStringValue(getOrderDate(item)),
    customer: customerName || (item.customerId ? `Customer #${item.customerId}` : "—"),
    customerId: readEntityValue(item.customer ?? item.customerId, ["id"]),
    warehouse: warehouseName || (item.warehouseId ? `Warehouse #${item.warehouseId}` : "—"),
    warehouseId: readEntityValue(item.warehouse ?? item.warehouseId, ["id"]),
    status: toStringValue(item.status, "DRAFT"),
    workflowInstanceId: toNullableNumber(item.workflowInstanceId as string | number | null | undefined),
    orderType: toStringValue(item.orderType ?? item.type, "STANDARD"),
    referenceOrder: readEntityLabel(referenceOrder),
    referenceOrderId: readEntityValue(referenceOrder, ["id"]),
    salesQuotation: readEntityLabel(salesQuotation),
    salesQuotationId: readEntityValue(salesQuotation, ["id"]),
    totalAmount: toNumberValue(item.totalAmount ?? item.grandTotal ?? item.netAmount),
  };
}

export function mapSalesOrderToFormData(record: unknown): SalesOrderFormData {
  const item = (record || {}) as UnknownRecord;
  const customer = item.customer ?? item.businessPartner ?? item.client ?? item.customerId;
  const warehouse = item.warehouse ?? item.warehouseId;
  const referenceOrder =
    item.referenceOrder ?? item.returnReferenceOrder ?? item.originalOrder ?? item.referenceOrderId;
  const salesQuotation =
    item.salesQuotation ?? item.quotation ?? item.quote ?? item.salesQuotationId ?? item.quotationId;
  const opportunity = item.opportunity ?? item.opportunityId;
  const details = readDetailsCollection(item, ["details", "salesOrderDetails", "orderDetails", "salesOrderLines", "lines", "items"]);

  return {
    orderNo: toStringValue(getOrderNumber(item)),
    orderDate: toStringValue(getOrderDate(item)),
    status: toStringValue(item.status, "DRAFT"),
    workflowInstanceId: toNullableNumber(item.workflowInstanceId as string | number | null | undefined),
    customer: readEntityValue(customer, ["id"]),
    opportunity: readEntityValue(opportunity, ["id"]),
    warehouse: readEntityValue(warehouse, ["id"]),
    salesQuotation: readEntityValue(salesQuotation, ["id"]),
    subTotal: toNumberValue(item.subTotal),
    vatTotal: toNumberValue(item.vatTotal),
    totalAmount: toNumberValue(item.totalAmount ?? item.grandTotal ?? item.netAmount),
    discounts: mapDiscountsToFormData(item),
    orderType: toStringValue(item.orderType ?? item.type, "STANDARD"),
    referenceOrder: readEntityValue(referenceOrder, ["id"]),
    remarks: toStringValue(item.remarks ?? item.notes),
    salesChannel: toStringValue(item.salesChannel, "B2C"),
    salesPerson: readEntityValue(item.salesPerson, ["id"]),
    territoryManager: readEntityValue(item.territoryManager, ["id"]),
    areaManager: readEntityValue(item.areaManager, ["id"]),
    regionalManager: readEntityValue(item.regionalManager, ["id"]),
    details: details.length ? details.map((detail, index) => mapSalesOrderDetailToFormData(detail, index)) : [createSalesOrderDetail(1)],
  };
}

function isProductSerialTracked(product: unknown) {
  if (!product || typeof product !== "object") return false;

  const record = product as Record<string, unknown>;

  const serialTracked =
    record.serialTracked ??
    record.isSerialManaged ??
    record.serialManaged;

  return serialTracked === true || String(serialTracked).toLowerCase() === "true";
}

function mapSalesOrderDetailToFormData(record: unknown, index = 0): SalesOrderDetailFormData {
  const item = (record || {}) as UnknownRecord;
  const product = item.product ?? item.item ?? item.productId;
  const quantity = toNumberValue(item.quantity ?? item.qty ?? item.orderedQty ?? item.orderQty);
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
  const variant = item.variant ?? item.variantId;
  const variantId = readEntityValue(variant, ["id"]) || (item.variantId ? String(item.variantId) : "");
  const variantSku = toStringValue(
    item.variantSku ?? (variant && typeof variant === "object" ? (variant as UnknownRecord).sku : ""),
  );

  return {
    id: toNumberValue(item.id, index + 1),
    apiId: toStringValue(item.id),
    product: readEntityValue(product, ["id"]),
    productName: readEntityLabel(product),
    variant: variantId,
    variantId: variantId,
    variantSku,
    productSerialTracked: isProductSerialTracked(product),
    quotationQuantity: item.quotationQuantity !== undefined && item.quotationQuantity !== null ? toNumberValue(item.quotationQuantity) : undefined,
    quotationOrderedQuantity: item.quotationOrderedQuantity !== undefined && item.quotationOrderedQuantity !== null ? toNumberValue(item.quotationOrderedQuantity) : undefined,
    quotationAvailableQuantity: item.quotationAvailableQuantity !== undefined && item.quotationAvailableQuantity !== null ? toNumberValue(item.quotationAvailableQuantity) : undefined,
    quantity,
    shippedQuantity: toNumberValue(item.shippedQuantity ?? item.shippedQty ?? item.deliveredQty),
    invoicedQuantity: toNumberValue(item.invoicedQuantity ?? item.invoicedQty),
    returnedQuantity: toNumberValue(item.returnedQuantity ?? item.returnedQty),
    unitPrice,
    discounts,
    vatRate,
    isVatInclusive,
    vatTotal,
    lineTotal,
  };
}

export function buildSalesOrderPayload(formData: SalesOrderFormData): SalesOrderPayload {
  const isReturnOrder = String(formData.orderType).toUpperCase() === "RETURN";
  const customerReference = toEntityReference(formData.customer);
  const opportunityReference = toEntityReference(formData.opportunity);
  const warehouseReference = toEntityReference(formData.warehouse);
  const salesQuotationReference = toEntityReference(formData.salesQuotation);
  const referenceOrderReference = toEntityReference(formData.referenceOrder);

  const buildDiscountsPayload = (discounts: { discountName: string; discountAmount: number }[]) => 
    discounts
      .filter((d) => String(d.discountName).trim() && d.discountAmount > 0)
      .map((d) => ({
        discountName: String(d.discountName).trim(),
        discountAmount: toNullableNumber(d.discountAmount),
      }));

  if (!isReturnOrder && formData.salesQuotation) {
    for (const [index, detail] of formData.details.entries()) {
      const quantity = Number(detail.quantity ?? 0);
      if (detail.quotationAvailableQuantity !== undefined && quantity > Number(detail.quotationAvailableQuantity) + 1e-9) {
        throw new Error(
          `Line #${index + 1} order quantity (${quantity}) cannot exceed available quotation quantity (${Number(detail.quotationAvailableQuantity)}).`,
        );
      }
    }
  }

  const details = formData.details
    .filter((detail) => Boolean(detail.product) && Number(detail.quantity ?? 0) > 0)
    .map((detail) => {
      const productReference = toEntityReference(detail.product);
      const variantId = toNullableNumber(detail.variantId || detail.variant);
      const variantReference = toEntityReference(variantId);

      return cleanPayload({
        id: detail.apiId,
        product: productReference,
        productId: productReference?.id,
        variant: variantReference,
        variantId: variantId,
        quantity: toNullableNumber(detail.quantity),
        qty: toNullableNumber(detail.quantity),
        orderedQty: toNullableNumber(detail.quantity),
        shippedQuantity: isReturnOrder ? undefined : toNullableNumber(detail.shippedQuantity),
        shippedQty: isReturnOrder ? undefined : toNullableNumber(detail.shippedQuantity),
        returnedQuantity: isReturnOrder ? undefined : toNullableNumber(detail.returnedQuantity),
        returnedQty: isReturnOrder ? undefined : toNullableNumber(detail.returnedQuantity),
        unitPrice: toNullableNumber(detail.unitPrice),
        discounts: buildDiscountsPayload(detail.discounts),
        vatRate: toNullableNumber(detail.vatRate),
        isVatInclusive: Boolean(detail.isVatInclusive),
        vatTotal: toNullableNumber(detail.vatTotal),
        lineTotal: toNullableNumber(detail.lineTotal),
        totalPrice: toNullableNumber(detail.lineTotal),
      });
    });

  return cleanPayload({
    orderNo: toNullableString(formData.orderNo),
    orderDate: toNullableString(formData.orderDate),
    status: toNullableString(formData.status),
    customer: customerReference,
    customerId: customerReference?.id,
    warehouse: warehouseReference,
    warehouseId: warehouseReference?.id,
    salesQuotation: salesQuotationReference,
    quotation: salesQuotationReference,
    salesQuotationId: salesQuotationReference?.id,
    quotationId: salesQuotationReference?.id,
    opportunity: opportunityReference,
    opportunityId: opportunityReference?.id,
    subTotal: toNullableNumber(formData.subTotal),
    vatTotal: toNullableNumber(formData.vatTotal),
    totalAmount: toNullableNumber(formData.totalAmount),
    discounts: buildDiscountsPayload(formData.discounts),
    orderType: toNullableString(formData.orderType),
    referenceOrder: isReturnOrder ? referenceOrderReference : undefined,
    referenceOrderId: isReturnOrder ? referenceOrderReference?.id : undefined,
    remarks: toNullableString(formData.remarks),
    salesChannel: toNullableString(formData.salesChannel),
    details,
  });
}

export async function fetchNextOrderNo(): Promise<string> {
  const result = await api.get(`${BASE_PATH}/next-no`);
  if (!result.success) return "";
  const data = result.data as { orderNo?: string };
  return data?.orderNo || "";
}

export async function fetchSalesOrders(params: FetchSalesOrderParams = {}): Promise<SalesOrderListResponse<SalesOrderRecord>> {
  const page = toApiPage(params.page);
  const limit = params.limit ?? 10;
  const search = params.search ?? "";

  const result = await api.get(BASE_PATH, { params: { page, size: limit, limit, search } });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch sales orders"));

  const response = normalizeListResponse<unknown>(result.data);
  return {
    data: response.data.map(mapSalesOrderRecord),
    total: response.total,
  };
}

export async function getSalesOrder(id: string | number): Promise<SalesOrderFormData> {
  const result = await api.get(`${BASE_PATH}/${encodeURIComponent(String(id))}`);
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch sales order"));
  return mapSalesOrderToFormData(result.data);
}

export async function createSalesOrder(data: SalesOrderPayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to create sales order"));
  return result.data;
}

export async function updateSalesOrder(id: string | number, data: SalesOrderPayload) {
  const result = await api.put(`${BASE_PATH}/${encodeURIComponent(String(id))}`, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to update sales order"));
  return result.data;
}

export async function deleteSalesOrder(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${encodeURIComponent(String(id))}`);
  if (!result.success) throw new Error(formatApiError(result, "Failed to delete sales order"));
  return result.data;
}

export async function submitSalesOrderToWorkflow(id: string | number): Promise<SalesOrderRecord> {
  const result = await api.post(`${BASE_PATH}/${encodeURIComponent(String(id))}/submit`, {});
  if (!result.success) throw new Error(formatApiError(result, "Failed to submit sales order to workflow"));
  return mapSalesOrderRecord(result.data);
}

export async function confirmSalesOrder(id: string | number) {
  const result = await api.post(`${BASE_PATH}/${encodeURIComponent(String(id))}/confirm`, {});
  if (!result.success) throw new Error(formatApiError(result, "Failed to confirm sales order"));
  return result.data;
}

export async function fetchSalesOrderOptions(
  params: FetchSalesOrderOptionsParams = {},
): Promise<SalesOrderSelectOption[]> {
  const result = await fetchSalesOrders({ page: 1, limit: 500 });
  const requestedType = params.orderType?.trim().toUpperCase();
  const orders = requestedType
    ? result.data.filter((order) => String(order.orderType).toUpperCase() === requestedType)
    : result.data;

  return orders.map((order) => ({
    value: String(order.id),
    label: order.orderNo || String(order.id),
    meta: [order.customer, order.status].filter(Boolean).join(" · "),
  }));
}

async function fetchSalesQuotationOptions(): Promise<SalesOrderSelectOption[]> {
  const result = await api.get(SALES_QUOTATIONS_PATH, { params: { page: 0, size: 500, limit: 500, search: "" } });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch sales quotations"));

  const response = normalizeListResponse<unknown>(result.data);
  return response.data.map((quotation, index) => {
    const item = (quotation || {}) as UnknownRecord;
    const customer = item.customer ?? item.businessPartner ?? item.client;
    const quotationNo = toStringValue(getQuotationNumber(item), `Quotation #${index + 1}`);

    return {
      value: String(item.id ?? index + 1),
      label: quotationNo,
      meta: readEntityLabel(customer) || toStringValue(item.status),
    };
  });
}

export async function fetchSalesOrderDependencyOptions(): Promise<{
  customers: SalesOrderSelectOption[];
  opportunities: SalesOrderSelectOption[];
  warehouses: SalesOrderSelectOption[];
  products: SalesOrderSelectOption[];
  referenceOrders: SalesOrderSelectOption[];
  salesQuotations: SalesOrderSelectOption[];
}> {
  const [customers, opportunities, warehouses, products, referenceOrders, salesQuotations] = await Promise.all([
    fetchBusinessPartnerOptions(),
    fetchOpportunityOptions().catch(() => []),
    fetchWarehouseOptions(),
    fetchProductOptions(),
    fetchSalesOrderOptions({ orderType: "STANDARD" }),
    fetchSalesQuotationOptions(),
  ]);

  return { customers, opportunities, warehouses, products, referenceOrders, salesQuotations };
}

export async function downloadSalesOrderUploadTemplate(format: "xlsx" | "csv" = "xlsx") {
  const result = await api.download(`${BASE_PATH}/bulk-upload/template`, {
    params: { format },
  });

  if (!result.success || !result.blob) {
    throw new Error(result.message || "Failed to download sales order upload template.");
  }

  const fileName = result.fileName || `sales_order_upload_template.${format}`;
  const url = window.URL.createObjectURL(result.blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export async function uploadSalesOrdersFile(file: File): Promise<BulkUploadResult> {
  const formData = new FormData();
  formData.append("file", file);

  const result = await api.upload(`${BASE_PATH}/bulk-upload`, formData);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to upload sales orders"));
  }

  return result.data as BulkUploadResult;
}
