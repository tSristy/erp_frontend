import { api } from "@/utils/api.service";
import type { InventoryListResponse, InventorySelectOption } from "@/types/inventory/inventory";
import type {
  ProductFormData,
  ProductPayload,
  ProductRecord,
} from "@/types/inventory/product";

const BASE_PATH = "/api/products";
const SEARCH_PATH = "/api/products/search";
const PRODUCT_TYPES_PATH = "/inventory/products/types";
const COSTING_METHODS_PATH = "/inventory/products/costing-methods";

type FetchProductParams = { page?: number; limit?: number; search?: string };
type UnknownRecord = Record<string, unknown>;

const fallbackProductTypes = ["GOODS", "SERVICE", "BUNDLE", "RAW_MATERIAL", "FINISHED_GOOD"];
const fallbackCostingMethods = ["AVERAGE", "FIFO", "STANDARD"];

export const emptyProductFormData: ProductFormData = {
  sku: "",
  name: "",
  productType: "",
  category: "",
  brand: "",
  baseUom: "",
  costingMethod: "",
  serialTracked: false,
  batchTracked: false,
  isBatchManaged: false,
  isSerialManaged: false,
  inventoryItem: true,
  purchasable: false,
  saleable: false,
  active: true,
  inventoryAccount: "",
  cogsAccount: "",
  salesAccount: "",
  priceType: "",
  currency: "BDT",
  price: "0",
  validFrom: "",
  validTo: "",
  supplier: "",
  supplierSku: "",
  costPrice: "0",
  leadTimeDays: "0",
  warehouse: "",
  quantity: "0",
  reservedQty: "0",
  reorderLevel: "0",
  attribute: "",
  attributeValue: "",
  batchNo: "",
  expiryDate: "",
  serialNo: "",
  imageUrl: "",
  isPrimary: false,
  tax: "",
};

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

function toBooleanValue(value: unknown, fallback = false) {
  if (value === null || value === undefined) return fallback;
  return Boolean(value);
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
    return toStringValue(record.name ?? record.title ?? record.code ?? record.sku ?? record.id, fallback);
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

function labelFromEnum(value: string) {
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

function normalizeOptions(data: unknown, fallbackValues: string[]): InventorySelectOption[] {
  const response = normalizeListResponse<unknown>(data);
  const records = response.data.length ? response.data : fallbackValues;

  return records.map((item) => {
    if (typeof item === "object" && item !== null) {
      const record = item as UnknownRecord;
      const value = toStringValue(record.value ?? record.code ?? record.name ?? record.id);
      return {
        value,
        label: toStringValue(record.label ?? record.name ?? record.description ?? labelFromEnum(value)),
        meta: toStringValue(record.meta ?? record.code ?? ""),
      };
    }

    const value = toStringValue(item);
    return { value, label: labelFromEnum(value) };
  });
}

export function mapProductRecord(record: unknown, index = 0): ProductRecord {
  const item = (record || {}) as UnknownRecord;

  return {
    id: toStringValue(item.id, `product-${index + 1}`),
    sku: toStringValue(item.sku ?? item.code ?? item.productCode),
    code: toStringValue(item.code ?? item.sku),
    name: toStringValue(item.name ?? item.productName ?? item.title),
    productType: toStringValue(item.productType ?? item.type),
    category: readEntityLabel(item.category ?? item.categoryId),
    categoryId: readEntityValue(item.category ?? item.categoryId, ["id"]),
    brand: readEntityLabel(item.brand ?? item.brandId),
    brandId: readEntityValue(item.brand ?? item.brandId, ["id"]),
    baseUom: readEntityLabel(item.baseUom ?? item.uom ?? item.unitOfMeasure ?? item.baseUomId),
    baseUomId: readEntityValue(item.baseUom ?? item.uom ?? item.unitOfMeasure ?? item.baseUomId, ["id"]),
    costingMethod: toStringValue(item.costingMethod),
    inventoryItem: toBooleanValue(item.inventoryItem, true),
    purchasable: toBooleanValue(item.purchasable, false),
    saleable: toBooleanValue(item.saleable, false),
    active: toBooleanValue(item.active, true),
    price: toStringValue(item.price),
    costPrice: toStringValue(item.costPrice),
    warehouse: readEntityLabel(item.warehouse ?? item.warehouseId),
    warehouseId: readEntityValue(item.warehouse ?? item.warehouseId, ["id"]),
  };
}

export function mapProductToFormData(record: unknown): ProductFormData {
  const item = (record || {}) as UnknownRecord;

  return {
    sku: toStringValue(item.sku ?? item.code ?? item.productCode),
    name: toStringValue(item.name ?? item.productName ?? item.title),
    productType: toStringValue(item.productType ?? item.type),
    category: readEntityValue(item.category ?? item.categoryId, ["id"]),
    brand: readEntityValue(item.brand ?? item.brandId, ["id"]),
    baseUom: readEntityValue(item.baseUom ?? item.uom ?? item.unitOfMeasure ?? item.baseUomId, ["id"]),
    costingMethod: toStringValue(item.costingMethod),
    serialTracked: toBooleanValue(item.serialTracked, false),
    batchTracked: toBooleanValue(item.batchTracked, false),
    isBatchManaged: toBooleanValue(item.isBatchManaged ?? item.batchManaged, false),
    isSerialManaged: toBooleanValue(item.isSerialManaged ?? item.serialManaged, false),
    inventoryItem: toBooleanValue(item.inventoryItem, true),
    purchasable: toBooleanValue(item.purchasable, false),
    saleable: toBooleanValue(item.saleable, false),
    active: toBooleanValue(item.active, true),
    inventoryAccount: readEntityLabel(item.inventoryAccount),
    cogsAccount: readEntityLabel(item.cogsAccount),
    salesAccount: readEntityLabel(item.salesAccount),
    priceType: toStringValue(item.priceType),
    currency: toStringValue(item.currency, "BDT"),
    price: toStringValue(item.price ?? "0"),
    validFrom: toStringValue(item.validFrom),
    validTo: toStringValue(item.validTo),
    supplier: readEntityValue(item.supplier ?? item.vendor ?? item.businessPartner ?? item.supplierId, ["id"]),
    supplierSku: toStringValue(item.supplierSku),
    costPrice: toStringValue(item.costPrice ?? "0"),
    leadTimeDays: toStringValue(item.leadTimeDays ?? "0"),
    warehouse: readEntityValue(item.warehouse ?? item.warehouseId, ["id"]),
    quantity: toStringValue(item.quantity ?? "0"),
    reservedQty: toStringValue(item.reservedQty ?? "0"),
    reorderLevel: toStringValue(item.reorderLevel ?? "0"),
    attribute: readEntityValue(item.attribute ?? item.attributeId, ["id"]),
    attributeValue: toStringValue(item.attributeValue),
    batchNo: toStringValue(item.batchNo),
    expiryDate: toStringValue(item.expiryDate),
    serialNo: toStringValue(item.serialNo),
    imageUrl: toStringValue(item.imageUrl),
    isPrimary: toBooleanValue(item.isPrimary, false),
    tax: readEntityValue(item.tax ?? item.taxId, ["id"]),
  };
}

export function buildProductPayload(formData: ProductFormData): ProductPayload {
  return cleanPayload({
    sku: formData.sku.trim(),
    code: formData.sku.trim(),
    name: formData.name.trim(),
    productType: toNullableString(formData.productType),
    category: toEntityReference(formData.category),
    brand: toEntityReference(formData.brand),
    baseUom: toEntityReference(formData.baseUom),
    costingMethod: toNullableString(formData.costingMethod),
    serialTracked: formData.serialTracked,
    batchTracked: formData.batchTracked,
    isBatchManaged: formData.isBatchManaged,
    isSerialManaged: formData.isSerialManaged,
    inventoryItem: formData.inventoryItem,
    purchasable: formData.purchasable,
    saleable: formData.saleable,
    active: formData.active,
    inventoryAccount: toNullableString(formData.inventoryAccount),
    cogsAccount: toNullableString(formData.cogsAccount),
    salesAccount: toNullableString(formData.salesAccount),
    priceType: toNullableString(formData.priceType),
    currency: toNullableString(formData.currency),
    price: toNullableNumber(formData.price),
    validFrom: formData.validFrom || null,
    validTo: formData.validTo || null,
    supplier: toEntityReference(formData.supplier),
    supplierSku: toNullableString(formData.supplierSku),
    costPrice: toNullableNumber(formData.costPrice),
    leadTimeDays: toNullableNumber(formData.leadTimeDays),
    warehouse: toEntityReference(formData.warehouse),
    quantity: toNullableNumber(formData.quantity),
    reservedQty: toNullableNumber(formData.reservedQty),
    reorderLevel: toNullableNumber(formData.reorderLevel),
    attribute: toEntityReference(formData.attribute),
    attributeValue: toNullableString(formData.attributeValue),
    batchNo: toNullableString(formData.batchNo),
    expiryDate: formData.expiryDate || null,
    serialNo: toNullableString(formData.serialNo),
    imageUrl: toNullableString(formData.imageUrl),
    isPrimary: formData.isPrimary,
    tax: toEntityReference(formData.tax),
  });
}

export async function fetchProducts(params: FetchProductParams = {}): Promise<InventoryListResponse<ProductRecord>> {
  const page = params.page ?? 1;
  const limit = params.limit ?? 10;
  const search = params.search ?? "";
  const endpoint = search ? SEARCH_PATH : BASE_PATH;

  const result = await api.get(endpoint, { params: { page, limit, search } });

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch products"));
  }

  const response = normalizeListResponse<unknown>(result.data);

  return {
    data: response.data.map(mapProductRecord),
    total: response.total,
  };
}

export async function getProductById(id: string | number): Promise<ProductFormData> {
  const result = await api.get(`${BASE_PATH}/${id}`);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch product"));
  }

  return mapProductToFormData(result.data);
}

export async function createProduct(data: ProductPayload) {
  const result = await api.post(BASE_PATH, data);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to create product"));
  }

  return result.data;
}

export async function updateProduct(id: string | number, data: ProductPayload) {
  const result = await api.put(`${BASE_PATH}/${id}`, data);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to update product"));
  }

  return result.data;
}

export async function deleteProduct(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${id}`);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to delete product"));
  }

  return result.data;
}

export async function fetchProductOptions(): Promise<InventorySelectOption[]> {
  const result = await fetchProducts({ page: 1, limit: 500 });
  return result.data.map((product) => ({
    value: String(product.id),
    label: product.name || product.sku || String(product.id),
    meta: product.sku || product.productType,
  }));
}

export async function fetchProductTypeOptions(): Promise<InventorySelectOption[]> {
  const result = await api.get(PRODUCT_TYPES_PATH);
  if (!result.success) return normalizeOptions(fallbackProductTypes, fallbackProductTypes);
  return normalizeOptions(result.data, fallbackProductTypes);
}

export async function fetchCostingMethodOptions(): Promise<InventorySelectOption[]> {
  const result = await api.get(COSTING_METHODS_PATH);
  if (!result.success) return normalizeOptions(fallbackCostingMethods, fallbackCostingMethods);
  return normalizeOptions(result.data, fallbackCostingMethods);
}
