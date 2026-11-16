import { api } from "@/utils/api.service";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";
import { fetchBusinessPartnerOptions } from "@/services/inventory/business-partner-service";
import { fetchWarehouseOptions } from "@/services/inventory/warehouse-service";
import { fetchProductOptions } from "@/services/inventory/product-service";
import { fetchOpportunityOptions } from "@/services/sales-crm/opportunity-service";
import type {
  SalesQuotationDetailFormData,
  SalesQuotationFormData,
  SalesQuotationListResponse,
  SalesQuotationPayload,
  SalesQuotationRecord,
  SalesQuotationSelectOption,
} from "@/types/sales/sales-quotation";

const BASE_PATH = "/api/v1/sales/quotations";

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
  salesChannel: "B2C",
  customer: "",
  opportunity: "",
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

function isNumeric(value: unknown): boolean {
  if (value === null || value === undefined || value === "") return false;
  return !isNaN(Number(value)) && !isNaN(parseFloat(String(value)));
}

function readEntityLabel(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "object") {
    const record = value as UnknownRecord;
    const label = record.name ?? record.title ?? record.code;
    if (label !== null && label !== undefined) return toStringValue(label, fallback);
    return fallback;
  }
  const str = String(value).trim();
  if (isNumeric(str)) return fallback;
  return str || fallback;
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
  return { id, product: "", variant: "", variantId: "", quantity: 0, orderedQuantity: 0, availableQuantity: 0, unitPrice: 0, discounts: [], vatRate: 15, isVatInclusive: false, vatTotal: 0, lineTotal: 0 };
}

export function mapSalesQuotationRecord(record: unknown, index = 0): SalesQuotationRecord {
  const item = (record || {}) as UnknownRecord;
  const customerId = readEntityValue(
    item.customerId ?? item.businessPartnerId ?? item.customer ?? item.businessPartner,
    ["id"]
  );
  const warehouseId = readEntityValue(item.warehouseId ?? item.warehouse, ["id"]);

  const customerName = item.customerName ? toStringValue(item.customerName) : "";
  const warehouseName = item.warehouseName ? toStringValue(item.warehouseName) : "";

  const customerObj = (item.customer && typeof item.customer === "object") ? item.customer : undefined;
  const warehouseObj = (item.warehouse && typeof item.warehouse === "object") ? item.warehouse : undefined;

  const rawQuotationNo = getQuotationNumber(item);
  const quotationNo = rawQuotationNo
    ? toStringValue(rawQuotationNo)
    : item.id
      ? `SQ-${String(item.id).padStart(5, "0")}`
      : "";

  return {
    id: toNumberValue(item.id, index + 1),
    quotationNo,
    quotationDate: toStringValue(getQuotationDate(item)),
    validUntil: toStringValue(getValidUntil(item)),
    customer: customerName || readEntityLabel(customerObj) || readEntityLabel(item.customer),
    customerId,
    warehouse: warehouseName || readEntityLabel(warehouseObj) || readEntityLabel(item.warehouse),
    warehouseId,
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
  const opportunity = item.opportunity ?? item.opportunityId;
  const details = readDetailsCollection(item, ["details", "quotationDetails", "salesQuotationDetails", "quotationLines", "lines", "items"]);
  const rawQuotationNo = getQuotationNumber(item);
  const quotationNo = rawQuotationNo
    ? toStringValue(rawQuotationNo)
    : item.id
      ? `SQ-${String(item.id).padStart(5, "0")}`
      : "";

  return {
    quotationNo,
    quotationDate: toStringValue(getQuotationDate(item)),
    validUntil: toStringValue(getValidUntil(item)),
    status: toStringValue(item.status, "DRAFT"),
    salesChannel: toStringValue(item.salesChannel, "B2C"),
    customer: readEntityValue(customer, ["id"]),
    opportunity: readEntityValue(opportunity, ["id"]),
    warehouse: readEntityValue(warehouse, ["id"]),
    subTotal: toNumberValue(item.subTotal),
    vatTotal: toNumberValue(item.vatTotal),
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
  const variant = item.variant ?? item.variantId;
  const variantId = readEntityValue(variant, ["id"]);
  const variantSku = toStringValue(
    item.variantSku ?? (variant && typeof variant === "object" ? (variant as UnknownRecord).sku : ""),
  );
  const quantity = toNumberValue(item.quantity ?? item.qty ?? item.quotedQty);
  const orderedQuantity = toNumberValue(item.orderedQuantity ?? item.orderedQty ?? item.convertedQty);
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
    product: readEntityValue(product, ["id"]),
    productName: readEntityLabel(product),
    variant: variantId,
    variantId: variantId,
    variantSku,
    quantity,
    orderedQuantity,
    availableQuantity: Math.max(quantity - orderedQuantity, 0),
    unitPrice,
    discounts,
    vatRate,
    isVatInclusive,
    vatTotal,
    lineTotal,
  };
}

export function buildSalesQuotationPayload(formData: SalesQuotationFormData): SalesQuotationPayload {
  const customerReference = toEntityReference(formData.customer);
  const opportunityReference = toEntityReference(formData.opportunity);
  const warehouseReference = toEntityReference(formData.warehouse);

  const buildDiscountsPayload = (discounts: { discountName: string; discountAmount: number }[]) => 
    discounts
      .filter((d) => String(d.discountName).trim() && d.discountAmount > 0)
      .map((d) => ({
        discountName: String(d.discountName).trim(),
        discountAmount: toNullableNumber(d.discountAmount),
      }));

    for (const [index, detail] of formData.details.entries()) {
      const quantity = Number(detail.quantity ?? 0);
      const ordered = Number(detail.orderedQuantity ?? 0);
      if (quantity + 1e-9 < ordered) {
        throw new Error(
          `Line #${index + 1} quotation quantity (${quantity}) cannot be lower than already ordered quantity (${ordered}).`,
        );
      }
    }

    const details = formData.details
    .map((detail) => {
      const productReference = toEntityReference(detail.product);
      const variantReference = toEntityReference(detail.variantId || detail.variant);
      const variantId = variantReference?.id;

      return cleanPayload({
        id: detail.apiId,
        product: productReference,
        productId: productReference?.id,
        variant: variantReference,
        variantId: variantId,
        quantity: toNullableNumber(detail.quantity),
        qty: toNullableNumber(detail.quantity),
        quotedQty: toNullableNumber(detail.quantity),
        orderedQuantity: toNullableNumber(detail.orderedQuantity),
        orderedQty: toNullableNumber(detail.orderedQuantity),
        unitPrice: toNullableNumber(detail.unitPrice),
        discounts: buildDiscountsPayload(detail.discounts),
        vatRate: toNullableNumber(detail.vatRate),
        isVatInclusive: Boolean(detail.isVatInclusive),
        vatTotal: toNullableNumber(detail.vatTotal),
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
    salesChannel: toNullableString(formData.salesChannel),
    customer: customerReference,
    customerId: customerReference?.id,
    opportunity: opportunityReference,
    opportunityId: opportunityReference?.id,
    warehouse: warehouseReference,
    warehouseId: warehouseReference?.id,
    subTotal: toNullableNumber(formData.subTotal),
    vatTotal: toNullableNumber(formData.vatTotal),
    totalAmount: toNullableNumber(formData.totalAmount),
    discounts: buildDiscountsPayload(formData.discounts),
    remarks: toNullableString(formData.remarks),
    details,
  });
}

export async function fetchSalesQuotations(params: FetchSalesQuotationParams = {}): Promise<SalesQuotationListResponse<SalesQuotationRecord>> {
  const normalPage = Math.max(0, (params.page ?? 1) - 1);
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    normalPage,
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
  opportunities: SalesQuotationSelectOption[];
  warehouses: SalesQuotationSelectOption[];
  products: SalesQuotationSelectOption[];
}> {
  const [customers, opportunities, warehouses, products] = await Promise.all([
    fetchBusinessPartnerOptions("CUSTOMER"),
    fetchOpportunityOptions().catch(() => []),
    fetchWarehouseOptions(),
    fetchProductOptions(),
  ]);

  return { customers, opportunities, warehouses, products };
}

export async function fetchNextQuotationNo(): Promise<string> {
  try {
    const result = await api.get(`${BASE_PATH}/next-no`);
    if (result.success && result.data && typeof result.data === "object" && "quotationNo" in (result.data as Record<string, unknown>)) {
      return String((result.data as Record<string, unknown>).quotationNo || "");
    }
  } catch (err) {
    console.error("Failed to fetch next quotation no:", err);
  }
  return "";
}
