import { api } from "@/utils/api.service";
import { fetchBusinessPartnerOptions } from "@/services/inventory/business-partner-service";
import { fetchWarehouseOptions } from "@/services/inventory/warehouse-service";
import { fetchProductOptions } from "@/services/inventory/product-service";
import type {
  SalesQuotationDetailFormData,
  SalesQuotationFormData,
  SalesQuotationListResponse,
  SalesQuotationPayload,
  SalesQuotationRecord,
  SalesQuotationSelectOption,
} from "@/types/sales/sales-quotation";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/sales-quotations";

type FetchSalesQuotationParams = {
  page?: number;
  limit?: number;
  search?: string;
};

type UnknownRecord = Record<string, unknown>;

export const emptySalesQuotationFormData: SalesQuotationFormData = {
  quotationNo: "",
  quotationDate: "",
  validUntil: "",
  status: "DRAFT",
  customer: "",
  warehouse: "",
  totalAmount: 0,
  discounts: [],
  remarks: "",
  details: [createSalesQuotationDetail(1)],
};

function toApiPage(page: number | undefined) {
  return Math.max(0, (page ?? 1) - 1);
}

function normalizeListResponse<T>(data: unknown): SalesQuotationListResponse<T> {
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
    return toStringValue(record.name ?? record.title ?? record.code ?? record.id, fallback);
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

function getQuotationNumber(item: UnknownRecord) {
  return item.quotationNo ?? item.quoteNo ?? item.salesQuotationNo ?? item.documentNo ?? item.code;
}

function getQuotationDate(item: UnknownRecord) {
  return item.quotationDate ?? item.quoteDate ?? item.salesQuotationDate ?? item.documentDate ?? item.date;
}

function getValidUntil(item: UnknownRecord) {
  return item.validUntil ?? item.validTill ?? item.expiryDate ?? item.validTo;
}

export function createSalesQuotationDetail(id: number): SalesQuotationDetailFormData {
  return { id, product: "", quantity: 0, orderedQuantity: 0, unitPrice: 0, discounts: [], lineTotal: 0 };
}

export function mapSalesQuotationRecord(record: unknown, index = 0): SalesQuotationRecord {
  const item = (record || {}) as UnknownRecord;
  const customer =
    item.customer ??
    item.businessPartner ??
    item.client ??
    item.customerId ??
    item.businessPartnerId ??
    item.clientId;
  const warehouse = item.warehouse ?? item.warehouseId;

  return {
    id: toNumberValue(item.id, index + 1),
    quotationNo: toStringValue(getQuotationNumber(item)),
    quotationDate: toStringValue(getQuotationDate(item)),
    validUntil: toStringValue(getValidUntil(item)),
    customer: readEntityLabel(customer),
    customerId: readEntityValue(customer, ["id"]),
    warehouse: readEntityLabel(warehouse),
    warehouseId: readEntityValue(warehouse, ["id"]),
    status: toStringValue(item.status, "DRAFT"),
    totalAmount: toNumberValue(item.totalAmount ?? item.grandTotal ?? item.netAmount),
  };
}

export function mapSalesQuotationToFormData(record: unknown): SalesQuotationFormData {
  const item = (record || {}) as UnknownRecord;
  const customer =
    item.customer ??
    item.businessPartner ??
    item.client ??
    item.customerId ??
    item.businessPartnerId ??
    item.clientId;
  const warehouse = item.warehouse ?? item.warehouseId;
  const details = readDetailsCollection(item, ["details", "quotationDetails", "salesQuotationDetails", "quotationLines", "lines", "items"]);

  return {
    quotationNo: toStringValue(getQuotationNumber(item)),
    quotationDate: toStringValue(getQuotationDate(item)),
    validUntil: toStringValue(getValidUntil(item)),
    status: toStringValue(item.status, "DRAFT"),
    customer: readEntityValue(customer, ["id"]),
    warehouse: readEntityValue(warehouse, ["id"]),
    totalAmount: toNumberValue(item.totalAmount ?? item.grandTotal ?? item.netAmount),
    discounts: mapDiscountsToFormData(item),
    remarks: toStringValue(item.remarks ?? item.notes),
    details: details.length
      ? details.map((detail, index) => mapSalesQuotationDetailToFormData(detail, index))
      : [createSalesQuotationDetail(1)],
  };
}

function mapSalesQuotationDetailToFormData(record: unknown, index = 0): SalesQuotationDetailFormData {
  const item = (record || {}) as UnknownRecord;
  const product = item.product ?? item.item ?? item.productId ?? item.itemId;
  const quantity = toNumberValue(item.quantity ?? item.qty ?? item.quotedQty);
  const unitPrice = toNumberValue(item.unitPrice ?? item.price);
  const discounts = mapDiscountsToFormData(item);
  const totalDiscount = discounts.reduce((sum, d) => sum + d.discountAmount, 0);
  const lineTotal = toNumberValue(item.lineTotal ?? item.totalPrice ?? item.amount, (quantity * unitPrice) - totalDiscount);

  return {
    id: toNumberValue(item.id, index + 1),
    apiId: toStringValue(item.id),
    product: readEntityValue(product, ["id"]),
    productName: readEntityLabel(product),
    quantity,
    orderedQuantity: toNumberValue(item.orderedQuantity ?? item.orderedQty ?? item.convertedQty),
    unitPrice,
    discounts,
    lineTotal,
  };
}

export function buildSalesQuotationPayload(formData: SalesQuotationFormData): SalesQuotationPayload {
  const customerReference = toEntityReference(formData.customer);
  const warehouseReference = toEntityReference(formData.warehouse);

  const buildDiscountsPayload = (discounts: { discountName: string; discountAmount: number }[]) => 
    discounts
      .filter((d) => String(d.discountName).trim() && d.discountAmount > 0)
      .map((d) => ({
        discountName: String(d.discountName).trim(),
        discountAmount: toNullableNumber(d.discountAmount),
      }));

  const details = formData.details
    .map((detail) => {
      const productReference = toEntityReference(detail.product);

      return cleanPayload({
        id: detail.apiId,
        product: productReference,
        productId: productReference?.id,
        quantity: toNullableNumber(detail.quantity),
        qty: toNullableNumber(detail.quantity),
        quotedQty: toNullableNumber(detail.quantity),
        orderedQuantity: toNullableNumber(detail.orderedQuantity),
        orderedQty: toNullableNumber(detail.orderedQuantity),
        unitPrice: toNullableNumber(detail.unitPrice),
        discounts: buildDiscountsPayload(detail.discounts),
        lineTotal: toNullableNumber(detail.lineTotal),
        totalPrice: toNullableNumber(detail.lineTotal),
      });
    })
    .filter((detail) => detail.product || detail.productId || detail.quantity || detail.qty || detail.unitPrice);

  return cleanPayload({
    quotationNo: toNullableString(formData.quotationNo),
    quotationDate: toNullableString(formData.quotationDate),
    validUntil: toNullableString(formData.validUntil),
    status: toNullableString(formData.status),
    customer: customerReference,
    customerId: customerReference?.id,
    warehouse: warehouseReference,
    warehouseId: warehouseReference?.id,
    totalAmount: toNullableNumber(formData.totalAmount),
    discounts: buildDiscountsPayload(formData.discounts),
    remarks: toNullableString(formData.remarks),
    details,
  });
}

export async function fetchSalesQuotations(params: FetchSalesQuotationParams = {}): Promise<SalesQuotationListResponse<SalesQuotationRecord>> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );
  const result = await api.get(request.endpoint, { params: request.params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch sales quotations"));

  const response = normalizeListResponse<unknown>(result.data);
  return {
    data: response.data.map(mapSalesQuotationRecord),
    total: response.total,
  };
}

export async function getSalesQuotation(id: string | number): Promise<SalesQuotationFormData> {
  const result = await api.get(`${BASE_PATH}/${encodeURIComponent(String(id))}`);
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch sales quotation"));
  return mapSalesQuotationToFormData(result.data);
}

export async function createSalesQuotation(data: SalesQuotationPayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to create sales quotation"));
  return result.data;
}

export async function updateSalesQuotation(id: string | number, data: SalesQuotationPayload) {
  const result = await api.put(`${BASE_PATH}/${encodeURIComponent(String(id))}`, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to update sales quotation"));
  return result.data;
}

export async function deleteSalesQuotation(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${encodeURIComponent(String(id))}`);
  if (!result.success) throw new Error(formatApiError(result, "Failed to delete sales quotation"));
  return result.data;
}

export async function fetchSalesQuotationDependencyOptions(): Promise<{
  customers: SalesQuotationSelectOption[];
  warehouses: SalesQuotationSelectOption[];
  products: SalesQuotationSelectOption[];
}> {
  const [customers, warehouses, products] = await Promise.all([
    fetchBusinessPartnerOptions(),
    fetchWarehouseOptions(),
    fetchProductOptions(),
  ]);

  return { customers, warehouses, products };
}
