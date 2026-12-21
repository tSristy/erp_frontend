import { api } from "@/utils/api.service";
import { fetchBusinessPartnerOptions } from "@/services/inventory/business-partner-service";
import { fetchWarehouseOptions } from "@/services/inventory/warehouse-service";
import { fetchLocationOptions } from "@/services/organizations/location-service";
import type {
  DeliveryDetailFormData,
  DeliveryFormData,
  DeliveryListResponse,
  DeliveryPayload,
  DeliveryRecord,
  DeliverySelectOption,
} from "@/types/sales/delivery";

const BASE_PATH = "/api/v1/sales/deliveries";
const SALES_ORDERS_PATH = "/api/v1/sales/orders";
const BATCHES_PATH = "/api/v1/inventory/batches";
const PRODUCTS_PATH = "/api/v1/inventory/products";

type FetchDeliveryParams = {
  page?: number;
  limit?: number;
  search?: string;
};

type UnknownRecord = Record<string, unknown>;

export const emptyDeliveryFormData: DeliveryFormData = {
  deliveryNo: "",
  deliveryDate: "",
  status: "DRAFT",
  salesOrder: "",
  customer: "",
  warehouse: "",
  salesChannel: "B2C",
  deliveryType: "OUTBOUND",
  remarks: "",
  details: [createDeliveryDetail(1)],
};

function toApiPage(page: number | undefined) {
  return Math.max(0, (page ?? 1) - 1);
}

function normalizeListResponse<T>(data: unknown): DeliveryListResponse<T> {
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

function toBooleanValue(value: unknown, fallback = false) {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  const normalized = String(value).trim().toLowerCase();
  if (["true", "1", "yes", "y"].includes(normalized)) return true;
  if (["false", "0", "no", "n"].includes(normalized)) return false;
  return fallback;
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
      record.name ?? record.title ?? record.deliveryNo ?? record.orderNo ?? record.batchNo ?? record.code ?? record.sku ?? record.id,
      fallback,
    );
  }
  return String(value);
}

function isProductSerialTracked(product: unknown) {
  if (!product || typeof product !== "object") return false;
  const record = product as UnknownRecord;
  return toBooleanValue(record.serialTracked ?? record.isSerialManaged ?? record.serialManaged, false);
}

function isProductBatchTracked(product: unknown) {
  if (!product || typeof product !== "object") return false;
  const record = product as UnknownRecord;
  return toBooleanValue(record.batchTracked ?? record.isBatchManaged ?? record.batchManaged, false);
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

function readSalesOrderReference(item: UnknownRecord) {
  const directReference =
    item.salesOrder ?? item.order ?? item.salesOrderId ?? item.orderId;

  if (
    directReference !== null &&
    directReference !== undefined &&
    directReference !== ""
  ) {
    return directReference;
  }

  const details = readDetailsCollection(item, [
    "details",
    "deliveryDetails",
    "deliveryNoteDetails",
    "deliveryLines",
    "lines",
    "items",
  ]);

  for (const detail of details) {
    if (!detail || typeof detail !== "object") continue;

    const detailRecord = detail as UnknownRecord;
    const sourceDetail =
      detailRecord.salesOrderDetail ?? detailRecord.orderDetail;

    if (!sourceDetail || typeof sourceDetail !== "object") continue;

    const sourceDetailRecord = sourceDetail as UnknownRecord;
    const nestedReference =
      sourceDetailRecord.salesOrder ??
      sourceDetailRecord.order ??
      sourceDetailRecord.salesOrderId ??
      sourceDetailRecord.orderId;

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

function getDeliveryNumber(item: UnknownRecord) {
  return item.deliveryNo ?? item.deliveryNumber ?? item.deliveryNoteNo ?? item.dnNo ?? item.documentNo ?? item.code;
}

function getDeliveryDate(item: UnknownRecord) {
  return item.deliveryDate ?? item.deliveryNoteDate ?? item.shipmentDate ?? item.documentDate ?? item.date;
}

function getSalesOrderNumber(item: UnknownRecord) {
  return item.orderNo ?? item.salesOrderNo ?? item.soNo ?? item.documentNo ?? item.code;
}

function uniqueSerialNumbers(serials: string[] = []) {
  const seen = new Set<string>();
  const unique: string[] = [];

  serials.forEach((serial) => {
    const trimmed = String(serial).trim();
    const key = trimmed.toLowerCase();
    if (!trimmed || seen.has(key)) return;
    seen.add(key);
    unique.push(trimmed);
  });

  return unique;
}

export function createDeliveryDetail(id: number): DeliveryDetailFormData {
  return {
    id,
    salesOrderDetail: "",
    product: "",
    productName: "",
    variant: "",
    variantId: "",
    variantSku: "",
    productSerialTracked: false,
    sourceQuantity: 0,
    previouslyDeliveredQuantity: 0,
    remainingQuantity: 0,
    quantity: 0,
    invoicedQuantity: 0,
    unitCost: 0,
    batch: "",
    location: "",
    serialNumbers: [],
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

export function formatDeliveryNo(deliveryNo: string | undefined, id: number): string {
  if (deliveryNo && deliveryNo.trim() && !/^\d+$/.test(deliveryNo.trim())) {
    return deliveryNo.trim();
  }
  const numericId = deliveryNo && /^\d+$/.test(deliveryNo.trim()) ? Number(deliveryNo.trim()) : id;
  return `DN-${String(numericId).padStart(5, "0")}`;
}

export function mapDeliveryRecord(record: unknown, index = 0): DeliveryRecord {
  const item = (record || {}) as UnknownRecord;
  const idNum = toNumberValue(item.id, index + 1);
  const salesOrder = readSalesOrderReference(item);
  const salesOrderNumber = toStringValue(
    item.salesOrderNo ??
      item.salesOrderNumber ??
      item.orderNo ??
      (salesOrder as UnknownRecord | undefined)?.orderNo ??
      (salesOrder as UnknownRecord | undefined)?.orderNumber ??
      readEntityLabel(salesOrder),
  );

  const customerName = readEntityName(
    item.customerName,
    item.customer ?? item.businessPartner ?? item.client ?? (salesOrder as UnknownRecord | undefined)?.customer,
    item.customerId,
  );
  const warehouseName = readEntityName(
    item.warehouseName,
    item.warehouse ?? (salesOrder as UnknownRecord | undefined)?.warehouse,
    item.warehouseId,
  );

  const rawDeliveryNo = toStringValue(getDeliveryNumber(item));

  return {
    id: idNum,
    deliveryNo: formatDeliveryNo(rawDeliveryNo, idNum),
    deliveryDate: toStringValue(getDeliveryDate(item)),
    salesOrder: salesOrderNumber || (item.salesOrderId ? `Order #${item.salesOrderId}` : "—"),
    salesOrderId: readEntityValue(salesOrder, ["id"]) || toStringValue(item.salesOrderId),
    customer: customerName || (item.customerId ? `Customer #${item.customerId}` : "—"),
    customerId: readEntityValue(item.customer ?? item.customerId, ["id"]),
    warehouse: warehouseName || (item.warehouseId ? `Warehouse #${item.warehouseId}` : "—"),
    warehouseId: readEntityValue(item.warehouse ?? item.warehouseId, ["id"]),
    salesChannel: toStringValue(item.salesChannel, "B2C"),
    status: toStringValue(item.status, "DRAFT"),
    deliveryType: toStringValue(item.deliveryType ?? item.type, "OUTBOUND"),
  };
}

export function mapDeliveryToFormData(record: unknown): DeliveryFormData {
  const item = (record || {}) as UnknownRecord;
  const salesOrder = readSalesOrderReference(item);
  const customer =
    item.customer ??
    item.businessPartner ??
    item.customerId ??
    (salesOrder as UnknownRecord | undefined)?.customer;
  const warehouse = item.warehouse ?? item.warehouseId ?? (salesOrder as UnknownRecord | undefined)?.warehouse;
  const details = readDetailsCollection(item, ["details", "deliveryDetails", "deliveryNoteDetails", "deliveryLines", "lines", "items"]);

  return {
    deliveryNo: toStringValue(getDeliveryNumber(item)),
    deliveryDate: toStringValue(getDeliveryDate(item)),
    status: toStringValue(item.status, "DRAFT"),
    salesOrder: readEntityValue(salesOrder, ["id"]),
    customer: readEntityValue(customer, ["id"]),
    warehouse: readEntityValue(warehouse, ["id"]),
    salesChannel: toStringValue(item.salesChannel, "B2C"),
    deliveryType: toStringValue(item.deliveryType ?? item.type, "OUTBOUND"),
    remarks: toStringValue(item.remarks ?? item.notes),
    details: details.length ? details.map((detail, index) => mapDeliveryDetailToFormData(detail, index)) : [createDeliveryDetail(1)],
  };
}

function mapDeliveryDetailToFormData(record: unknown, index = 0): DeliveryDetailFormData {
  const item = (record || {}) as UnknownRecord;
  const salesOrderDetail =
    item.salesOrderDetail ?? item.orderDetail ?? item.salesOrderDetailId ?? item.orderDetailId;
  const product = item.product ?? item.item ?? item.productId;
  const variant = item.variant ?? item.variantId;
  const variantId = readEntityValue(variant, ["id"]) || (item.variantId ? String(item.variantId) : "");
  const variantSku = toStringValue(
    item.variantSku ?? (variant && typeof variant === "object" ? (variant as UnknownRecord).sku : ""),
  );
  const batch = item.batch ?? item.batchId;
  const location = item.location ?? item.locationId;

  return {
    id: toNumberValue(item.id, index + 1),
    apiId: toStringValue(item.id),
    salesOrderDetail: readEntityValue(salesOrderDetail, ["id"]),
    product: readEntityValue(product, ["id"]),
    productName: readEntityLabel(product),
    variant: variantId,
    variantId: variantId,
    variantSku,
    productSerialTracked: isProductSerialTracked(product),
    sourceQuantity: toNumberValue(item.sourceQuantity ?? item.salesOrderQuantity ?? item.orderQuantity),
    previouslyDeliveredQuantity: toNumberValue(
      item.previouslyDeliveredQuantity ?? item.previousDeliveredQty ?? item.shippedQuantity ?? item.shippedQty,
    ),
    remainingQuantity: toNumberValue(item.remainingQuantity ?? item.remainingQty ?? item.availableQuantity ?? item.availableQty),
    quantity: toNumberValue(item.quantity ?? item.qty ?? item.deliveredQty),
    invoicedQuantity: toNumberValue(item.invoicedQuantity ?? item.invoicedQty),
    unitCost: toNumberValue(item.unitCost ?? item.unitPrice ?? item.cost),
    batch: readEntityValue(batch, ["id"]),
    location: readEntityValue(location, ["id"]),
    serialNumbers: uniqueSerialNumbers(Array.isArray(item.serialNumbers) ? item.serialNumbers.map(String) : []),
  };
}

export function buildDeliveryPayload(formData: DeliveryFormData): DeliveryPayload {
  const isInboundReturn = String(formData.deliveryType).toUpperCase() === "INBOUND_RETURN";
  const salesOrderReference = toEntityReference(formData.salesOrder);
  const customerReference = toEntityReference(formData.customer);
  const warehouseReference = toEntityReference(formData.warehouse);

  if (!isInboundReturn) {
    for (const [index, detail] of formData.details.entries()) {
      const quantity = Number(detail.quantity ?? 0);
      const remaining = detail.remainingQuantity;
      if (detail.salesOrderDetail && remaining !== undefined && quantity > Number(remaining) + 1e-9) {
        throw new Error(
          `Line #${index + 1} delivery quantity (${quantity}) cannot exceed remaining order quantity (${Number(remaining)}).`,
        );
      }
    }
  }

  const sourceDetails = isInboundReturn
    ? formData.details.filter(
        (detail) => Boolean(detail.product) && Number(detail.quantity ?? 0) > 0,
      )
    : formData.details;

  const details = sourceDetails
    .map((detail) => {
      const salesOrderDetailReference = toBackendEntityReference(detail.salesOrderDetail);
      const productReference = toEntityReference(detail.product);
      const variantId = toNullableNumber(detail.variantId || detail.variant);
      const variantReference = toEntityReference(variantId);
      const batchReference = toEntityReference(detail.batch);
      const locationReference = toEntityReference(detail.location);
      const quantity = toNullableNumber(detail.quantity);
      const unitCost = toNullableNumber(detail.unitCost);
      const serialNumbers = uniqueSerialNumbers(detail.serialNumbers);

      return cleanPayload({
        id: detail.apiId,
        salesOrderDetail: salesOrderDetailReference,
        salesOrderDetailId: salesOrderDetailReference?.id,
        orderDetail: salesOrderDetailReference,
        orderDetailId: salesOrderDetailReference?.id,
        product: productReference,
        productId: productReference?.id,
        variant: variantReference,
        variantId: variantId,
        batch: batchReference,
        batchId: batchReference?.id,
        location: locationReference,
        locationId: locationReference?.id,
        quantity,
        qty: quantity,
        deliveredQty: quantity,
        invoicedQuantity: isInboundReturn ? undefined : toNullableNumber(detail.invoicedQuantity),
        invoicedQty: isInboundReturn ? undefined : toNullableNumber(detail.invoicedQuantity),
        unitCost,
        unitPrice: unitCost,
        lineTotal: quantity !== undefined && unitCost !== undefined ? quantity * unitCost : undefined,
        serialNumbers: serialNumbers.length ? serialNumbers : undefined,
      });
    })
    .filter((detail) => detail.product || detail.productId || detail.quantity || detail.qty || detail.unitCost || detail.unitPrice);

  return cleanPayload({
    deliveryNo: toNullableString(formData.deliveryNo),
    deliveryDate: toNullableString(formData.deliveryDate),
    status: toNullableString(formData.status),
    salesOrder: salesOrderReference,
    salesOrderId: salesOrderReference?.id,
    order: isInboundReturn ? undefined : salesOrderReference,
    orderId: isInboundReturn ? undefined : salesOrderReference?.id,
    customer: customerReference,
    customerId: customerReference?.id,
    warehouse: warehouseReference,
    warehouseId: warehouseReference?.id,
    salesChannel: toNullableString(formData.salesChannel),
    deliveryType: toNullableString(formData.deliveryType),
    remarks: toNullableString(formData.remarks),
    details,
  });
}

export async function fetchDeliveries(params: FetchDeliveryParams = {}): Promise<DeliveryListResponse<DeliveryRecord>> {
  const page = toApiPage(params.page);
  const limit = params.limit ?? 10;
  const search = (params.search ?? "").trim();

  const result = await api.get(BASE_PATH, {
    params: {
      page,
      size: limit,
      limit,
      search,
      query: search,
      q: search,
    },
  });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch deliveries"));

  const response = normalizeListResponse<unknown>(result.data);
  const mappedData = response.data.map(mapDeliveryRecord);

  // If backend returned unpaginated list and search was requested, filter client-side as fallback
  if (search && Array.isArray(result.data)) {
    const searchLower = search.toLowerCase();
    const filtered = mappedData.filter((rec) =>
      rec.deliveryNo.toLowerCase().includes(searchLower) ||
      rec.customer.toLowerCase().includes(searchLower) ||
      rec.warehouse.toLowerCase().includes(searchLower) ||
      rec.salesOrder.toLowerCase().includes(searchLower) ||
      String(rec.status).toLowerCase().includes(searchLower),
    );
    const startIndex = page * limit;
    return {
      data: filtered.slice(startIndex, startIndex + limit),
      total: filtered.length,
    };
  }

  return {
    data: mappedData,
    total: response.total,
  };
}

export async function fetchNextDeliveryNo(): Promise<string> {
  const result = await api.get(`${BASE_PATH}/next-no`);
  if (!result.success) return "";
  const data = result.data as { deliveryNo?: string };
  return data?.deliveryNo || "";
}

export async function getDelivery(id: string | number): Promise<DeliveryFormData> {
  const result = await api.get(`${BASE_PATH}/${encodeURIComponent(String(id))}`);
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch delivery"));
  return mapDeliveryToFormData(result.data);
}

export async function createDelivery(data: DeliveryPayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to create delivery"));
  return result.data;
}

export async function updateDelivery(id: string | number, data: DeliveryPayload) {
  const result = await api.put(`${BASE_PATH}/${encodeURIComponent(String(id))}`, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to update delivery"));
  return result.data;
}

export async function deleteDelivery(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${encodeURIComponent(String(id))}`);
  if (!result.success) throw new Error(formatApiError(result, "Failed to delete delivery"));
  return result.data;
}

export async function confirmDelivery(id: string | number) {
  const result = await api.post(`${BASE_PATH}/${encodeURIComponent(String(id))}/confirm`, {});
  if (!result.success) throw new Error(formatApiError(result, "Failed to confirm delivery"));
  return result.data;
}

export async function createDeliveryReturn(id: string | number) {
  const result = await api.post(`${BASE_PATH}/${encodeURIComponent(String(id))}/create-return`, {});
  if (!result.success) throw new Error(formatApiError(result, "Failed to create delivery return"));
  return result.data as { id?: number; deliveryNo?: string };
}

export async function fetchDeliveryOptions(): Promise<DeliverySelectOption[]> {
  const result = await fetchDeliveries({ page: 1, limit: 500 });
  return result.data.map((delivery) => ({
    value: String(delivery.id),
    label: delivery.deliveryNo || String(delivery.id),
    meta: delivery.customer || delivery.status,
  }));
}

async function fetchSalesOrderDependencyOptions(): Promise<{
  salesOrders: DeliverySelectOption[];
  returnSalesOrders: DeliverySelectOption[];
  salesOrderDetails: DeliverySelectOption[];
}> {
  const result = await api.get(SALES_ORDERS_PATH, { params: { page: 0, size: 500, limit: 500, search: "" } });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch sales orders"));

  const response = normalizeListResponse<unknown>(result.data);
  const salesOrders: DeliverySelectOption[] = [];
  const returnSalesOrders: DeliverySelectOption[] = [];
  const salesOrderDetails: DeliverySelectOption[] = [];

  response.data.forEach((order, orderIndex) => {
    const item = (order || {}) as UnknownRecord;
    const customer = item.customer ?? item.businessPartner ?? item.client ?? item.customerId;
    const orderNo = toStringValue(getSalesOrderNumber(item), `Sales Order #${orderIndex + 1}`);
    const orderId = item.id ?? orderIndex + 1;
    const orderType = toStringValue(item.orderType ?? item.type, "STANDARD").toUpperCase();
    const status = toStringValue(item.status, "DRAFT").toUpperCase();
    const option: DeliverySelectOption = {
      value: String(orderId),
      label: orderNo,
      meta: [readEntityLabel(customer), status].filter(Boolean).join(" · "),
      orderType,
      status,
    };

    if (orderType === "RETURN") {
      if (status === "CONFIRMED") returnSalesOrders.push(option);
    } else {
      salesOrders.push(option);
    }

    const details = readDetailsCollection(item, ["details", "salesOrderDetails", "orderDetails", "salesOrderLines", "lines", "items"]);
    details.forEach((detail, detailIndex) => {
      const detailItem = (detail || {}) as UnknownRecord;
      const product = detailItem.product ?? detailItem.item ?? detailItem.productId;
      const detailId = detailItem.id ?? `${orderId}:${detailIndex}`;
      const quantity = toNumberValue(detailItem.quantity ?? detailItem.qty ?? detailItem.orderedQty);

      salesOrderDetails.push({
        value: String(detailId),
        label: `${orderNo} / ${readEntityLabel(product, `Line ${detailIndex + 1}`)}`,
        meta: quantity ? `Qty: ${quantity}` : undefined,
        orderType,
        status,
      });
    });
  });

  return { salesOrders, returnSalesOrders, salesOrderDetails };
}

async function fetchDeliveryProductOptions(): Promise<DeliverySelectOption[]> {
  const result = await api.get(`${PRODUCTS_PATH}/search`, { params: { page: 0, size: 500, limit: 500, search: "" } });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch products"));

  const response = normalizeListResponse<unknown>(result.data);
  return response.data.map((product, index) => {
    const item = (product || {}) as UnknownRecord;
    const value = String(item.id ?? index + 1);
    const label = readEntityLabel(item, `Product #${index + 1}`);
    const serialTracked = isProductSerialTracked(item);
    const batchTracked = isProductBatchTracked(item);

    return {
      value,
      label,
      meta: [toStringValue(item.sku ?? item.code), serialTracked ? "Serial tracked" : ""].filter(Boolean).join(" • "),
      serialTracked,
      batchTracked,
    };
  });
}

async function fetchBatchOptions(): Promise<DeliverySelectOption[]> {
  const result = await api.get(`${BATCHES_PATH}/search`, { params: { page: 0, size: 500, limit: 500, search: "" } });
  if (!result.success) return [];

  const response = normalizeListResponse<unknown>(result.data);
  return response.data.map((batch, index) => {
    const item = (batch || {}) as UnknownRecord;
    const product = item.product;

    return {
      value: String(item.id ?? index + 1),
      label: toStringValue(item.batchNo ?? item.batchNumber ?? item.code ?? item.id, `Batch #${index + 1}`),
      meta: readEntityLabel(product) || toStringValue(item.expiryDate),
    };
  });
}

export async function fetchDeliveryDependencyOptions(): Promise<{
  customers: DeliverySelectOption[];
  warehouses: DeliverySelectOption[];
  locations: DeliverySelectOption[];
  products: DeliverySelectOption[];
  salesOrders: DeliverySelectOption[];
  returnSalesOrders: DeliverySelectOption[];
  salesOrderDetails: DeliverySelectOption[];
  batches: DeliverySelectOption[];
}> {
  const [customers, warehouses, locations, products, salesOrderDependencies, batches] = await Promise.all([
    fetchBusinessPartnerOptions(),
    fetchWarehouseOptions(),
    fetchLocationOptions(),
    fetchDeliveryProductOptions(),
    fetchSalesOrderDependencyOptions(),
    fetchBatchOptions(),
  ]);

  return {
    customers,
    warehouses,
    locations,
    products,
    salesOrders: salesOrderDependencies.salesOrders,
    returnSalesOrders: salesOrderDependencies.returnSalesOrders,
    salesOrderDetails: salesOrderDependencies.salesOrderDetails,
    batches,
  };
}
