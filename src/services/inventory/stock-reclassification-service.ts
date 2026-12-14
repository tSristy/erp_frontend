import { api } from "@/utils/api.service";
import type {
  InventoryListResponse,
  StockReclassificationDetailFormData,
  StockReclassificationFormData,
} from "@/types/inventory/inventory";
import type {
  StockReclassificationPayload,
  StockReclassificationRecord,
} from "@/types/inventory/stock-reclassification";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/inventory/stock-reclassifications";

type FetchStockReclassificationParams = { page?: number; limit?: number; search?: string };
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

export function mapStockReclassificationRecord(record: unknown, index = 0): StockReclassificationRecord {
  const item = (record || {}) as UnknownRecord;
  const warehouse = item.warehouse;

  return {
    id: toNumberValue(item.id, index + 1),
    reclassNo: toStringValue(item.reclassNo ?? item.reclassificationNo ?? item.code),
    reclassDate: toStringValue(item.reclassDate ?? item.reclassificationDate ?? item.date ?? item.postingDate),
    warehouse: readEntityLabel(warehouse ?? item.warehouseName),
    warehouseId: readEntityValue(warehouse ?? item.warehouseId, ["id"]),
    status: toStringValue(item.status, "DRAFT"),
  };
}

export function mapStockReclassificationToFormData(record: unknown): StockReclassificationFormData {
  const item = (record || {}) as UnknownRecord;
  const warehouse = item.warehouse;
  const details = Array.isArray(item.details) ? item.details : [];

  return {
    reclassNo: toStringValue(item.reclassNo ?? item.reclassificationNo ?? item.code),
    reclassDate: toStringValue(item.reclassDate ?? item.reclassificationDate ?? item.date ?? item.postingDate),
    warehouse: readEntityValue(warehouse ?? item.warehouseId, ["id"]),
    status: toStringValue(item.status, "DRAFT"),
    details: details.map((detail, detailIndex) => {
      const d = (detail || {}) as UnknownRecord;
      const sourceProduct = d.sourceProduct ?? d.fromProduct;
      const destinationProduct = d.destinationProduct ?? d.toProduct ?? d.targetProduct;

      return {
        id: detailIndex + 1,
        sourceProduct: readEntityValue(sourceProduct ?? d.sourceProductId ?? d.fromProductId, ["id"]),
        destinationProduct: readEntityValue(destinationProduct ?? d.destinationProductId ?? d.toProductId ?? d.targetProductId, ["id"]),
        sourceLocation: readEntityValue(d.sourceLocation ?? d.sourceLocationId, ["id"]),
        destinationLocation: readEntityValue(d.destinationLocation ?? d.destinationLocationId, ["id"]),
        sourceQuantity: toStringValue(d.sourceQuantity ?? d.fromQuantity, "0"),
        destinationQuantity: toStringValue(d.destinationQuantity ?? d.toQuantity, "0"),
        unitCost: toStringValue(d.unitCost ?? d.cost, "0"),
        lineTotal: toStringValue(d.lineTotal ?? d.total, "0"),
      } satisfies StockReclassificationDetailFormData;
    }),
  };
}

export function buildStockReclassificationPayload(formData: StockReclassificationFormData): StockReclassificationPayload {
  return cleanPayload({
    reclassNo: toNullableString(formData.reclassNo),
    reclassDate: toNullableString(formData.reclassDate),
    warehouse: toEntityReference(formData.warehouse),
    status: toNullableString(formData.status),
    details: formData.details.map((detail) => cleanPayload({
      sourceProduct: toEntityReference(detail.sourceProduct),
      destinationProduct: toEntityReference(detail.destinationProduct),
      sourceLocation: toEntityReference(detail.sourceLocation),
      destinationLocation: toEntityReference(detail.destinationLocation || detail.sourceLocation),
      sourceQuantity: toNullableNumber(detail.sourceQuantity),
      destinationQuantity: toNullableNumber(detail.destinationQuantity),
      unitCost: toNullableNumber(detail.unitCost),
      lineTotal: toNullableNumber(detail.lineTotal),
    })),
  });
}

export async function fetchStockReclassifications(params: FetchStockReclassificationParams = {}): Promise<InventoryListResponse<StockReclassificationRecord>> {
  const normalPage = Math.max(0, (params.page ?? 1) - 1);
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    normalPage,
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch stock reclassifications"));

  const response = normalizeListResponse<unknown>(result.data);
  return { data: response.data.map(mapStockReclassificationRecord), total: response.total };
}

export async function getStockReclassificationById(id: string | number): Promise<StockReclassificationFormData> {
  const directResult = await api.get(`${BASE_PATH}/${id}`);

  if (directResult.success) {
    return mapStockReclassificationToFormData(directResult.data);
  }

  const fallbackRequest = buildDedicatedSearchRequest(BASE_PATH, { page: 1, limit: 500 }, 0);
  const listResult = await api.get(fallbackRequest.endpoint, { params: fallbackRequest.params });

  if (!listResult.success) {
    throw new Error(formatApiError(directResult, "Failed to load stock reclassification"));
  }

  const response = normalizeListResponse<unknown>(listResult.data);
  const record = response.data.find((item) => String((item as UnknownRecord).id) === String(id));

  if (!record) {
    throw new Error(formatApiError(directResult, "Failed to load stock reclassification"));
  }

  return mapStockReclassificationToFormData(record);
}

export async function createStockReclassification(data: StockReclassificationPayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to create stock reclassification"));
  return result.data;
}

export async function updateStockReclassification(id: string | number, data: StockReclassificationPayload) {
  const result = await api.put(`${BASE_PATH}/${id}`, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to update stock reclassification"));
  return result.data;
}

export async function deleteStockReclassification(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${id}`);
  if (!result.success) throw new Error(formatApiError(result, "Failed to delete stock reclassification"));
  return result.data;
}

export async function completeStockReclassification(id: string | number) {
  const result = await api.post(`${BASE_PATH}/${id}/complete`, {});
  if (!result.success) throw new Error(formatApiError(result, "Failed to complete stock reclassification"));
  return result.data;
}

export async function fetchStockBalance(itemId: string | number, warehouseId: string | number) {
  const result = await api.get("/api/v1/inventory/stock-balance", {
    params: { itemId, warehouseId },
  });
  if (!result.success) return null;
  return result.data as { averageCost?: number; quantity?: number; totalValue?: number };
}
