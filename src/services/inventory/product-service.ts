import { api } from "@/utils/api.service";
import { getCurrentCompanyId } from "@/utils/company-context";
import type { BulkUploadResult, InventoryListResponse, InventorySelectOption } from "@/types/inventory/inventory";
import type {
  ProductFormData,
  ProductPayload,
  ProductRecord,
} from "@/types/inventory/product";

const BASE_PATH = "/api/v1/inventory/products";
const PRODUCT_TYPES_PATH = "/api/v1/inventory/products/types";
const COSTING_METHODS_PATH = "/api/v1/inventory/products/costing-methods";

type FetchProductParams = { page?: number; limit?: number; search?: string };
type UnknownRecord = Record<string, unknown>;

const fallbackProductTypes = ["GOODS", "SERVICE", "BUNDLE", "RAW_MATERIAL", "FINISHED_GOOD", "FIXED_ASSET"];
const fallbackCostingMethods = ["AVERAGE", "FIFO", "STANDARD"];

export const emptyProductFormData: ProductFormData = {
  sku: "",
  name: "",
  productType: "",
  category: "",
  brand: "",
  baseUom: "",
  costingMethod: "",
  isBatchManaged: false,
  isSerialManaged: false,
  inventoryItem: true,
  purchasable: false,
  saleable: false,
  active: true,
  inventoryAccount: "",
  cogsAccount: "",
  salesAccount: "",

  prices: [],
  suppliers: [],
  taxes: [],
  images: [],
  attributes: [],
  variants: [],
  uomConversions: [],
  bundles: [],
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

export function extractProductPrice(product: unknown): number {
  if (!product || typeof product !== "object") return 0;
  const p = product as UnknownRecord;

  if (typeof p.price === "number" && !isNaN(p.price) && p.price > 0) {
    return p.price;
  }
  if (typeof p.price === "string" && !isNaN(parseFloat(p.price)) && parseFloat(p.price) > 0) {
    return parseFloat(p.price);
  }
  if (Array.isArray(p.prices) && p.prices.length > 0) {
    const retail = p.prices.find((pr: any) => String(pr?.priceType).toUpperCase() === "RETAIL");
    if (retail && retail.price != null && !isNaN(Number(retail.price)) && Number(retail.price) > 0) {
      return Number(retail.price);
    }
    const anyValid = p.prices.find((pr: any) => pr?.price != null && !isNaN(Number(pr.price)) && Number(pr.price) > 0);
    if (anyValid) {
      return Number(anyValid.price);
    }
  }
  if (p.retailPrice != null && !isNaN(Number(p.retailPrice)) && Number(p.retailPrice) > 0) {
    return Number(p.retailPrice);
  }
  if (p.costPrice != null && !isNaN(Number(p.costPrice)) && Number(p.costPrice) > 0) {
    return Number(p.costPrice);
  }
  return 0;
}

export function extractProductWholesalePrice(product: unknown): number {
  if (!product || typeof product !== "object") return 0;
  const p = product as UnknownRecord;

  if (p.wholesalePrice != null && !isNaN(Number(p.wholesalePrice)) && Number(p.wholesalePrice) > 0) {
    return Number(p.wholesalePrice);
  }
  if (Array.isArray(p.prices) && p.prices.length > 0) {
    const wholesaleEntry = p.prices.find(
      (pr: any) =>
        String(pr?.priceType).toUpperCase() === "WHOLESALE" &&
        pr?.price != null &&
        !isNaN(Number(pr.price)) &&
        Number(pr.price) > 0,
    );
    if (wholesaleEntry) {
      return Number(wholesaleEntry.price);
    }
  }
  return 0;
}

export function extractProductCostPrice(product: unknown): number {
  if (!product || typeof product !== "object") return 0;
  const p = product as UnknownRecord;

  if (p.costPrice != null && !isNaN(Number(p.costPrice)) && Number(p.costPrice) > 0) {
    return Number(p.costPrice);
  }
  if (Array.isArray(p.prices) && p.prices.length > 0) {
    const costEntry = p.prices.find(
      (pr: any) => String(pr?.priceType).toUpperCase() === "COST" && pr?.price != null && !isNaN(Number(pr.price)) && Number(pr.price) > 0,
    );
    if (costEntry) {
      return Number(costEntry.price);
    }
  }
  if (Array.isArray(p.suppliers) && p.suppliers.length > 0) {
    const supplierCost = p.suppliers.find(
      (s: any) => s?.costPrice != null && !isNaN(Number(s.costPrice)) && Number(s.costPrice) > 0,
    );
    if (supplierCost) {
      return Number(supplierCost.costPrice);
    }
  }
  return 0;
}

export function mapProductRecord(record: unknown, index = 0): ProductRecord {
  const item = (record || {}) as UnknownRecord;
  const resolvedPrice = extractProductPrice(item);
  const resolvedWholesalePrice = extractProductWholesalePrice(item);
  const resolvedCostPrice = extractProductCostPrice(item);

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
    isSerialManaged: toBooleanValue(item.isSerialManaged ?? item.serialManaged ?? item.serialTracked, false),
    price: toStringValue(item.price ?? (resolvedPrice > 0 ? resolvedPrice : "")),
    wholesalePrice: toStringValue(resolvedWholesalePrice > 0 ? resolvedWholesalePrice : (item.wholesalePrice ?? 0)),
    costPrice: toStringValue(resolvedCostPrice > 0 ? resolvedCostPrice : (item.costPrice ?? "")),
    vatRate: toStringValue(item.vatRate ?? ""),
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
    isBatchManaged: toBooleanValue(item.isBatchManaged ?? item.batchManaged, false),
    isSerialManaged: toBooleanValue(item.isSerialManaged ?? item.serialManaged ?? item.serialTracked, false),
    inventoryItem: toBooleanValue(item.inventoryItem, true),
    purchasable: toBooleanValue(item.purchasable, false),
    saleable: toBooleanValue(item.saleable, false),
    active: toBooleanValue(item.active, true),
    inventoryAccount: readEntityValue(item.inventoryAccount, ["id"]),
    cogsAccount: readEntityValue(item.cogsAccount, ["id"]),
    salesAccount: readEntityValue(item.salesAccount, ["id"]),

    prices: Array.isArray(item.prices)
      ? item.prices.map((p: UnknownRecord) => ({
          id: p.id as number,
          priceType: toStringValue(p.priceType),
          currency: toStringValue(p.currency, "BDT"),
          price: toStringValue(p.price, "0"),
          validFrom: toStringValue(p.validFrom),
          validTo: toStringValue(p.validTo),
          isVatInclusive: toBooleanValue(p.isVatInclusive, false),
        }))
      : [],

    suppliers: Array.isArray(item.suppliers)
      ? item.suppliers.map((s: UnknownRecord) => ({
          id: s.id as number,
          supplier: readEntityValue(s.supplier ?? s.vendor ?? s.businessPartner, ["id"]),
          supplierSku: toStringValue(s.supplierSku),
          costPrice: toStringValue(s.costPrice, "0"),
          leadTimeDays: toStringValue(s.leadTimeDays, "0"),
        }))
      : [],

    taxes: Array.isArray(item.taxes)
      ? item.taxes.map((t: UnknownRecord) => ({
          id: t.id as number,
          tax: readEntityValue(t.tax, ["id"]),
        }))
      : [],

    images: Array.isArray(item.images)
      ? item.images.map((img: UnknownRecord) => ({
          id: img.id as number,
          imageUrl: toStringValue(img.imageUrl),
          isPrimary: toBooleanValue(img.isPrimary, false),
        }))
      : [],

    attributes: Array.isArray(item.attributes)
      ? item.attributes.map((attr: UnknownRecord) => ({
          id: attr.id as number,
          attribute: readEntityValue(attr.attribute, ["id"]),
          value: toStringValue(attr.value),
        }))
      : [],

    variants: Array.isArray(item.variants)
      ? item.variants.map((v: UnknownRecord) => ({
          id: v.id as number,
          sku: toStringValue(v.sku),
          barcode: toStringValue(v.barcode),
          attributesJson: typeof v.attributesJson === "object" ? JSON.stringify(v.attributesJson) : toStringValue(v.attributesJson),
          active: toBooleanValue(v.active, true),
        }))
      : [],

    uomConversions: Array.isArray(item.uomConversions)
      ? item.uomConversions.map((uom: UnknownRecord) => ({
          id: uom.id as number,
          fromUom: readEntityValue(uom.fromUom, ["id"]),
          toUom: readEntityValue(uom.toUom, ["id"]),
          conversionFactor: toStringValue(uom.conversionFactor, "1"),
        }))
      : [],

    bundles: Array.isArray(item.bundles)
      ? item.bundles.map((b: UnknownRecord) => ({
          id: b.id as number,
          childProduct: readEntityValue(b.childProduct, ["id"]),
          quantity: toStringValue(b.quantity, "1"),
        }))
      : [],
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
    isBatchManaged: formData.isBatchManaged,
    isSerialManaged: formData.isSerialManaged,
    inventoryItem: formData.inventoryItem,
    purchasable: formData.purchasable,
    saleable: formData.saleable,
    active: formData.active,
    inventoryAccount: toEntityReference(formData.inventoryAccount),
    cogsAccount: toEntityReference(formData.cogsAccount),
    salesAccount: toEntityReference(formData.salesAccount),

    prices: formData.prices.map((p) => cleanPayload({
      id: p.id,
      priceType: toNullableString(p.priceType),
      currency: toNullableString(p.currency),
      price: toNullableNumber(p.price),
      validFrom: p.validFrom || null,
      validTo: p.validTo || null,
      isVatInclusive: Boolean(p.isVatInclusive),
    })),

    suppliers: formData.suppliers.map((s) => cleanPayload({
      id: s.id,
      supplier: toEntityReference(s.supplier),
      supplierSku: toNullableString(s.supplierSku),
      costPrice: toNullableNumber(s.costPrice),
      leadTimeDays: toNullableNumber(s.leadTimeDays),
    })),

    taxes: formData.taxes.map((t) => cleanPayload({
      id: t.id,
      tax: toEntityReference(t.tax),
    })),

    images: formData.images.map((img) => cleanPayload({
      id: img.id,
      imageUrl: toNullableString(img.imageUrl),
      isPrimary: img.isPrimary,
    })),

    attributes: formData.attributes.map((a) => cleanPayload({
      id: a.id,
      attribute: toEntityReference(a.attribute),
      value: toNullableString(a.value),
    })),

    variants: formData.variants.map((v) => cleanPayload({
      id: v.id,
      sku: toNullableString(v.sku),
      barcode: toNullableString(v.barcode),
      attributesJson: toNullableString(v.attributesJson),
      active: v.active,
    })),

    uomConversions: formData.uomConversions.map((u) => cleanPayload({
      id: u.id,
      fromUom: toEntityReference(u.fromUom),
      toUom: toEntityReference(u.toUom),
      conversionFactor: toNullableNumber(u.conversionFactor),
    })),

    bundles: formData.bundles.map((b) => cleanPayload({
      id: b.id,
      childProduct: toEntityReference(b.childProduct),
      quantity: toNullableNumber(b.quantity),
    })),
  }) as unknown as ProductPayload;
}

export async function fetchProducts(params: FetchProductParams = {}): Promise<InventoryListResponse<ProductRecord>> {
  const page = Math.max(0, (params.page ?? 1) - 1);
  const size = Math.max(1, Number(params.limit ?? 10));
  const query = String(params.search ?? "").trim();

  const result = await api.get(`${BASE_PATH}/search`, {
    params: {
      page,
      size,
      limit: size,
      companyId: getCurrentCompanyId(),
      ...(query ? { q: query, query } : {}),
    },
  });

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch products"));
  }

  const response = normalizeListResponse<unknown>(result.data);
  const mapped = response.data.map(mapProductRecord);

  // Fallback client-side slice if an unpaginated array is ever returned
  if (Array.isArray(result.data)) {
    const start = page * size;
    return {
      data: mapped.slice(start, start + size),
      total: mapped.length,
    };
  }

  return {
    data: mapped,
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

export async function downloadProductUploadTemplate(format: "xlsx" | "csv" = "xlsx") {
  const result = await api.download(`${BASE_PATH}/bulk-upload/template`, {
    params: { format },
  });

  if (!result.success || !result.blob) {
    throw new Error(result.message || "Failed to download product upload template.");
  }

  const fileName = result.fileName || `product_upload_template.${format}`;
  const url = window.URL.createObjectURL(result.blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export async function uploadProductsFile(file: File, updateExisting = true): Promise<BulkUploadResult> {
  const formData = new FormData();
  formData.append("file", file);

  const result = await api.upload(`${BASE_PATH}/bulk-upload`, formData, {
    params: { updateExisting: String(updateExisting) },
  });

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to upload products"));
  }

  return result.data as BulkUploadResult;
}
