import { api } from "@/utils/api.service";
import type {
  InventoryListResponse,
  StockTransferDetailFormData,
  StockTransferFormData,
} from "@/types/inventory/inventory";
import type { StockTransferPayload, StockTransferRecord } from "@/types/inventory/stock-transfer";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/inventory/stock-transfers";

type FetchStockTransferParams = { page?: number; limit?: number; search?: string };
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

export function mapStockTransferRecord(record: unknown, index = 0): StockTransferRecord {
  const item = (record || {}) as UnknownRecord;
  const sourceWarehouse = item.sourceWarehouse ?? item.fromWarehouse;
  const destinationWarehouse = item.destinationWarehouse ?? item.toWarehouse ?? item.targetWarehouse;

  return {
    id: toNumberValue(item.id, index + 1),
    transferNo: toStringValue(item.transferNo ?? item.stockTransferNo ?? item.code),
    transferDate: toStringValue(item.transferDate ?? item.date ?? item.postingDate),
    sourceWarehouse: readEntityLabel(sourceWarehouse ?? item.sourceWarehouseName ?? item.fromWarehouseName),
    sourceWarehouseId: readEntityValue(sourceWarehouse ?? item.sourceWarehouseId ?? item.fromWarehouseId, ["id"]),
    destinationWarehouse: readEntityLabel(destinationWarehouse ?? item.destinationWarehouseName ?? item.toWarehouseName),
    destinationWarehouseId: readEntityValue(destinationWarehouse ?? item.destinationWarehouseId ?? item.toWarehouseId, ["id"]),
    status: toStringValue(item.status, "DRAFT"),
  };
}

export function mapStockTransferToFormData(record: unknown): StockTransferFormData {
  const item = (record || {}) as UnknownRecord;
  const sourceWarehouse = item.sourceWarehouse ?? item.fromWarehouse;
  const destinationWarehouse = item.destinationWarehouse ?? item.toWarehouse ?? item.targetWarehouse;
  const details = Array.isArray(item.details) ? item.details : [];

  return {
    transferNo: toStringValue(item.transferNo ?? item.stockTransferNo ?? item.code),
    transferDate: toStringValue(item.transferDate ?? item.date ?? item.postingDate),
    sourceWarehouse: readEntityValue(sourceWarehouse ?? item.sourceWarehouseId ?? item.fromWarehouseId, ["id"]),
    destinationWarehouse: readEntityValue(destinationWarehouse ?? item.destinationWarehouseId ?? item.toWarehouseId, ["id"]),
    status: toStringValue(item.status, "DRAFT"),
    details: details.map((detail, detailIndex) => {
      const d = (detail || {}) as UnknownRecord;
      const product = d.product;
      return {
        id: detailIndex + 1,
        product: readEntityValue(product ?? d.productId, ["id"]),
        sourceLocation: readEntityValue(d.sourceLocation ?? d.fromLocation ?? d.sourceLocationId ?? d.fromLocationId, ["id"]),
        destinationLocation: readEntityValue(d.destinationLocation ?? d.toLocation ?? d.destinationLocationId ?? d.toLocationId, ["id"]),
        quantity: toStringValue(d.quantity, "0"),
        unitCost: toStringValue(d.unitCost ?? d.cost, "0"),
        lineTotal: toStringValue(d.lineTotal ?? d.total, "0"),
      } satisfies StockTransferDetailFormData;
    }),
  };
}

export function buildStockTransferPayload(formData: StockTransferFormData): StockTransferPayload {
  return cleanPayload({
    transferNo: toNullableString(formData.transferNo),
    transferDate: toNullableString(formData.transferDate),
    sourceWarehouse: toEntityReference(formData.sourceWarehouse),
    destinationWarehouse: toEntityReference(formData.destinationWarehouse),
    status: toNullableString(formData.status),
    details: formData.details.map((detail) => cleanPayload({
      product: toEntityReference(detail.product),
      sourceLocation: toEntityReference(detail.sourceLocation),
      destinationLocation: toEntityReference(detail.destinationLocation),
      quantity: toNullableNumber(detail.quantity),
      unitCost: toNullableNumber(detail.unitCost),
      lineTotal: toNullableNumber(detail.lineTotal),
    })),
  });
}

export async function fetchStockTransfers(params: FetchStockTransferParams = {}): Promise<InventoryListResponse<StockTransferRecord>> {
  const normalPage = Math.max(0, (params.page ?? 1) - 1);
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    normalPage,
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch stock transfers"));

  const response = normalizeListResponse<unknown>(result.data);
  return { data: response.data.map(mapStockTransferRecord), total: response.total };
}

export async function getStockTransferById(id: string | number): Promise<StockTransferFormData> {
  const directResult = await api.get(`${BASE_PATH}/${id}`);

  if (directResult.success) {
    return mapStockTransferToFormData(directResult.data);
  }

  const fallbackRequest = buildDedicatedSearchRequest(BASE_PATH, { page: 1, limit: 500 }, 0);
  const listResult = await api.get(fallbackRequest.endpoint, { params: fallbackRequest.params });

  if (!listResult.success) {
    throw new Error(formatApiError(directResult, "Failed to load stock transfer"));
  }

  const response = normalizeListResponse<unknown>(listResult.data);
  const record = response.data.find((item) => String((item as UnknownRecord).id) === String(id));

  if (!record) {
    throw new Error(formatApiError(directResult, "Failed to load stock transfer"));
  }

  return mapStockTransferToFormData(record);
}

export async function createStockTransfer(data: StockTransferPayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to create stock transfer"));
  return result.data;
}

export async function updateStockTransfer(id: string | number, data: StockTransferPayload) {
  const result = await api.put(`${BASE_PATH}/${id}`, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to update stock transfer"));
  return result.data;
}

export async function deleteStockTransfer(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${id}`);
  if (!result.success) throw new Error(formatApiError(result, "Failed to delete stock transfer"));
  return result.data;
}

export async function completeStockTransfer(id: string | number) {
  const result = await api.post(`${BASE_PATH}/${id}/complete`, {});
  if (!result.success) throw new Error(formatApiError(result, "Failed to complete stock transfer"));
  return result.data;
}

export async function fetchStockBalance(itemId: string | number, warehouseId: string | number) {
  const result = await api.get("/api/v1/inventory/stock-balance", {
    params: { itemId, warehouseId },
  });
  if (!result.success) return null;
  return result.data as { averageCost?: number; quantity?: number; totalValue?: number };
}
