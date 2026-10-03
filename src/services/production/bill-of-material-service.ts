import { api } from "@/utils/api.service";
import { fetchProducts } from "@/services/inventory/product-service";
import type {
  BillOfMaterialFormData,
  BillOfMaterialListResponse,
  BillOfMaterialOption,
  BillOfMaterialPayload,
  BillOfMaterialRecord,
  BomItemFormData,
} from "@/types/production/bill-of-material";

const BASE_PATH = "/api/v1/production/bill-of-materials";
const PRODUCT_PAGE_LIMIT = 500;

type FetchBillOfMaterialParams = {
  page?: number;
  limit?: number;
  search?: string;
};

type UnknownRecord = Record<string, unknown>;

let nextClientLineKey = 1;

export function createEmptyBomItem(): BomItemFormData {
  return {
    clientKey: `bom-line-${nextClientLineKey++}`,
    rawMaterialId: "",
    quantity: "1",
  };
}

export const emptyBillOfMaterialFormData: BillOfMaterialFormData = {
  finishedGoodId: "",
  baseQuantity: "1",
  active: true,
  items: [createEmptyBomItem()],
};

function normalizeListResponse<T>(data: unknown): { data: T[]; total: number } {
  const payload = (data || {}) as {
    content?: T[];
    records?: T[];
    items?: T[];
    results?: T[];
    data?: T[];
    totalElements?: number;
    totalRecords?: number;
    totalItems?: number;
    total?: number;
  };

  const records =
    payload.content ||
    payload.records ||
    payload.items ||
    payload.results ||
    payload.data ||
    (Array.isArray(data) ? data : []);

  return {
    data: records as T[],
    total:
      payload.totalElements ??
      payload.totalRecords ??
      payload.totalItems ??
      payload.total ??
      records.length,
  };
}

function formatApiError(
  result: { status?: number; message?: string; error?: unknown },
  fallback: string,
) {
  if (typeof result.error === "string" && result.error.trim()) {
    return `${fallback}: ${result.error}`;
  }

  if (result.error && typeof result.error === "object") {
    const errorRecord = result.error as UnknownRecord;
    const details =
      errorRecord.message ||
      errorRecord.error ||
      errorRecord.detail ||
      errorRecord.path;

    if (details) return `${fallback}: ${String(details)}`;

    try {
      return `${fallback}: ${JSON.stringify(result.error)}`;
    } catch {
      return fallback;
    }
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

function toBooleanValue(value: unknown, fallback = true) {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;

  const normalized = String(value).trim().toLowerCase();
  if (["true", "1", "yes", "y"].includes(normalized)) return true;
  if (["false", "0", "no", "n"].includes(normalized)) return false;
  return fallback;
}

function readEntityValue(value: unknown, keys: string[] = ["id", "code", "sku", "name"]) {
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
    return toStringValue(
      record.name ?? record.productName ?? record.title ?? record.sku ?? record.code ?? record.id,
      fallback,
    );
  }

  return String(value);
}

function readEntitySku(value: unknown) {
  if (!value || typeof value !== "object") return "";
  const record = value as UnknownRecord;
  return toStringValue(record.sku ?? record.code ?? record.productCode);
}

function readItems(item: UnknownRecord) {
  const possibleCollections = [
    item.items,
    item.details,
    item.components,
    item.bomItems,
    item.billOfMaterialItems,
  ];

  const populatedCollection = possibleCollections.find(
    (collection) => Array.isArray(collection) && collection.length > 0,
  );

  if (Array.isArray(populatedCollection)) return populatedCollection;

  const emptyCollection = possibleCollections.find(Array.isArray);
  return Array.isArray(emptyCollection) ? emptyCollection : [];
}

function hasItemsCollection(item: UnknownRecord) {
  return [
    item.items,
    item.details,
    item.components,
    item.bomItems,
    item.billOfMaterialItems,
  ].some(Array.isArray);
}

function normalizeProductType(value: string) {
  return value.trim().toUpperCase().replace(/[\s-]+/g, "_");
}

function productTypeMatches(actualType: string, requestedType: "FINISHED_GOOD" | "RAW_MATERIAL") {
  const normalized = normalizeProductType(actualType);

  if (requestedType === "FINISHED_GOOD") {
    return ["FINISHED_GOOD", "FINISHED_GOODS"].includes(normalized);
  }

  return ["RAW_MATERIAL", "RAW_MATERIALS"].includes(normalized);
}

function requireNumericId(value: string | number | null | undefined, fieldName: string) {
  const numericValue = Number(value);

  if (!Number.isInteger(numericValue) || numericValue <= 0) {
    throw new Error(`${fieldName} must reference a valid backend ID.`);
  }

  return numericValue;
}

function validatePositiveNumber(value: string | number, fieldName: string) {
  const numericValue = Number(value);

  if (!Number.isFinite(numericValue) || numericValue <= 0) {
    throw new Error(`${fieldName} must be greater than zero.`);
  }

  return numericValue;
}

export function getBillOfMaterialDisplayName(
  record: Pick<
    BillOfMaterialRecord,
    "id" | "bomName" | "bomCode" | "finishedGoodName" | "finishedGoodSku"
  >,
) {
  const persistedName = record.bomName.trim();
  if (persistedName) return persistedName;

  const finishedGoodLabel =
    record.finishedGoodName.trim() || record.finishedGoodSku.trim();
  if (finishedGoodLabel) return `${finishedGoodLabel} BOM`;

  const persistedCode = record.bomCode.trim();
  if (persistedCode) return persistedCode;

  return "Bill of Materials";
}

export function mapBillOfMaterialRecord(record: unknown): BillOfMaterialRecord {
  const item = (record || {}) as UnknownRecord;
  const id = item.id ?? item.bomId;

  if (id === null || id === undefined || String(id).trim() === "") {
    throw new Error("BOM API returned a record without an ID.");
  }

  const finishedGood = item.finishedGood ?? item.finishedProduct ?? item.product;
  const finishedGoodId = readEntityValue(
    finishedGood ?? item.finishedGoodId ?? item.finishedProductId ?? item.productId,
    ["id"],
  );
  const items = readItems(item);
  const baseQuantityValue = item.baseQuantity ?? item.outputQuantity ?? item.quantity;
  const bomName = toStringValue(
    item.name ?? item.bomName ?? item.billOfMaterialName ?? item.title,
  );
  const bomCode = toStringValue(
    item.code ?? item.bomCode ?? item.bomNo ?? item.billOfMaterialCode,
  );
  const finishedGoodName = readEntityLabel(
    finishedGood,
    toStringValue(item.finishedGoodName ?? item.productName),
  );
  const finishedGoodSku =
    readEntitySku(finishedGood) || toStringValue(item.finishedGoodSku ?? item.sku);
  const mappedRecord: BillOfMaterialRecord = {
    id: id as string | number,
    bomName,
    bomCode,
    displayName: "",
    finishedGoodId,
    finishedGoodName,
    finishedGoodSku,
    baseQuantity:
      baseQuantityValue === null || baseQuantityValue === undefined
        ? null
        : toNumberValue(baseQuantityValue, 0),
    active: toBooleanValue(item.active ?? item.isActive, true),
    itemCount: hasItemsCollection(item) ? items.length : null,
  };

  return {
    ...mappedRecord,
    displayName: getBillOfMaterialDisplayName(mappedRecord),
  };
}

export function mapBillOfMaterialToFormData(record: unknown): BillOfMaterialFormData {
  const item = (record || {}) as UnknownRecord;
  const finishedGood = item.finishedGood ?? item.finishedProduct ?? item.product;
  const rawItems = readItems(item);

  return {
    id: (item.id ?? item.bomId) as string | number | undefined,
    finishedGoodId: readEntityValue(
      finishedGood ?? item.finishedGoodId ?? item.finishedProductId ?? item.productId,
      ["id"],
    ),
    finishedGoodName: readEntityLabel(
      finishedGood,
      toStringValue(item.finishedGoodName ?? item.productName),
    ),
    finishedGoodSku: readEntitySku(finishedGood) || toStringValue(item.finishedGoodSku ?? item.sku),
    baseQuantity: toStringValue(item.baseQuantity ?? item.outputQuantity ?? item.quantity),
    active: toBooleanValue(item.active ?? item.isActive, true),
    routingId: toStringValue(item.routingId) || "",
    items: rawItems.map((rawItem, index) => {
      const detail = (rawItem || {}) as UnknownRecord;
      const rawMaterial = detail.rawMaterial ?? detail.material ?? detail.component ?? detail.product;
      const detailId = detail.id ?? detail.bomItemId ?? detail.detailId;

      return {
        id: detailId as string | number | undefined,
        clientKey: detailId ? `bom-line-existing-${String(detailId)}` : `bom-line-loaded-${index + 1}`,
        rawMaterialId: readEntityValue(
          rawMaterial ?? detail.rawMaterialId ?? detail.materialId ?? detail.componentId ?? detail.productId,
          ["id"],
        ),
        rawMaterialName: readEntityLabel(
          rawMaterial,
          toStringValue(detail.rawMaterialName ?? detail.materialName ?? detail.productName),
        ),
        rawMaterialSku: readEntitySku(rawMaterial) || toStringValue(detail.rawMaterialSku ?? detail.sku),
        quantity: toStringValue(detail.quantity ?? detail.requiredQuantity ?? detail.qty, "1"),
      };
    }),
  };
}

export function buildBillOfMaterialPayload(formData: BillOfMaterialFormData): BillOfMaterialPayload {
  const finishedGoodId = requireNumericId(formData.finishedGoodId, "Finished Good");
  const baseQuantity = validatePositiveNumber(formData.baseQuantity, "Base Quantity");

  if (!formData.items.length) {
    throw new Error("At least one raw material/component is required.");
  }

  const usedRawMaterialIds = new Set<number>();

  const items = formData.items.map((item, index) => {
    const lineNumber = index + 1;
    const rawMaterialId = requireNumericId(item.rawMaterialId, `Component ${lineNumber}`);
    const quantity = validatePositiveNumber(item.quantity, `Component ${lineNumber} quantity`);

    if (rawMaterialId === finishedGoodId) {
      throw new Error(`Component ${lineNumber} cannot be the same product as the finished good.`);
    }

    if (usedRawMaterialIds.has(rawMaterialId)) {
      throw new Error(`Component ${lineNumber} is duplicated. Each raw material can be added only once.`);
    }

    usedRawMaterialIds.add(rawMaterialId);

    const itemId = Number(item.id);

    return {
      ...(Number.isInteger(itemId) && itemId > 0 ? { id: itemId } : {}),
      rawMaterialId,
      quantity,
    };
  });

  const routingId = formData.routingId ? Number(formData.routingId) : undefined;

  return {
    finishedGoodId,
    baseQuantity,
    active: Boolean(formData.active),
    ...(routingId && !isNaN(routingId) ? { routingId } : {}),
    items,
  };
}

function isMissingEntityName(name: string, id: string) {
  const normalizedName = name.trim().toLowerCase();
  const normalizedId = id.trim().toLowerCase();

  return (
    !normalizedName ||
    normalizedName === normalizedId ||
    normalizedName === `product #${normalizedId}`
  );
}

function enrichBillOfMaterialRecords(
  records: BillOfMaterialRecord[],
  products: Awaited<ReturnType<typeof fetchProducts>>["data"],
) {
  const productById = new Map(products.map((product) => [String(product.id), product]));

  return records.map((record) => {
    const product = productById.get(String(record.finishedGoodId));
    const enrichedRecord: BillOfMaterialRecord = {
      ...record,
      finishedGoodName:
        product && isMissingEntityName(record.finishedGoodName, record.finishedGoodId)
          ? product.name || product.sku || ""
          : record.finishedGoodName,
      finishedGoodSku:
        record.finishedGoodSku || product?.sku || product?.code || "",
    };

    return {
      ...enrichedRecord,
      displayName: getBillOfMaterialDisplayName(enrichedRecord),
    };
  });
}

export async function fetchBillOfMaterials(
  params: FetchBillOfMaterialParams = {},
): Promise<BillOfMaterialListResponse> {
  const [result, productResult] = await Promise.all([
    api.get((params.search ?? "").trim() ? `${BASE_PATH}/search` : BASE_PATH, {
      params: {
        page: Math.max(0, (params.page ?? 1) - 1),
        size: params.limit ?? 10,
        limit: params.limit ?? 10,
        ...((params.search ?? "").trim() ? { q: (params.search ?? "").trim() } : {}),
      },
    }),
    fetchProducts({ page: 1, limit: PRODUCT_PAGE_LIMIT }),
  ]);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch Bill of Materials"));
  }

  const response = normalizeListResponse<unknown>(result.data);
  const mappedRecords = response.data.map(mapBillOfMaterialRecord);

  return {
    data: enrichBillOfMaterialRecords(mappedRecords, productResult.data),
    total: response.total,
  };
}

export async function getBillOfMaterialById(
  id: string | number,
): Promise<BillOfMaterialFormData> {
  const result = await api.get(`${BASE_PATH}/${id}`);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch Bill of Material"));
  }

  return mapBillOfMaterialToFormData(result.data);
}

export async function createBillOfMaterial(payload: BillOfMaterialPayload) {
  const result = await api.post(BASE_PATH, payload);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to create Bill of Material"));
  }

  return result.data;
}

export async function updateBillOfMaterial(
  id: string | number,
  payload: BillOfMaterialPayload,
) {
  const result = await api.put(`${BASE_PATH}/${id}`, payload);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to update Bill of Material"));
  }

  return result.data;
}

export async function deleteBillOfMaterial(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${id}`);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to delete Bill of Material"));
  }

  return result.data;
}

async function fetchProductOptionsByType(
  productType: "FINISHED_GOOD" | "RAW_MATERIAL",
): Promise<BillOfMaterialOption[]> {
  const result = await fetchProducts({ page: 1, limit: PRODUCT_PAGE_LIMIT });
  const products = result.data.filter((product) => productTypeMatches(product.productType, productType));

  const invalidProducts = products.filter((product) => {
    const numericId = Number(product.id);
    return !Number.isInteger(numericId) || numericId <= 0;
  });

  if (invalidProducts.length) {
    throw new Error(
      `Product API returned ${productType} record(s) without valid backend IDs. BOM cannot use SKU/name as a relation ID.`,
    );
  }

  return products.map((product) => ({
    value: String(product.id),
    label: product.name || product.sku || `Product #${product.id}`,
    meta: [product.sku, product.productType].filter(Boolean).join(" · "),
  }));
}

export function fetchFinishedGoodOptions() {
  return fetchProductOptionsByType("FINISHED_GOOD");
}

export function fetchRawMaterialOptions() {
  return fetchProductOptionsByType("RAW_MATERIAL");
}

export async function fetchBillOfMaterialOptions(): Promise<BillOfMaterialOption[]> {
  const result = await fetchBillOfMaterials({ page: 1, limit: PRODUCT_PAGE_LIMIT });

  return result.data.map((bom) => ({
    value: String(bom.id),
    label: bom.displayName,
    meta: [
      bom.bomCode || `BOM ID ${bom.id}`,
      bom.finishedGoodSku,
      bom.active ? "Active" : "Inactive",
    ]
      .filter(Boolean)
      .join(" · "),
  }));
}
