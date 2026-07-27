import { api } from "@/utils/api.service";
import type { InventoryListResponse, InventorySelectOption } from "@/types/inventory/inventory";
import type { WarehouseRecord } from "@/types/inventory/warehouse";

const BASE_PATH = "/inventory/warehouses";

type FetchWarehouseParams = { page?: number; limit?: number; search?: string };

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


export function mapWarehouseRecord(record: unknown, index = 0): WarehouseRecord {
  const item = (record || {}) as UnknownRecord;
  return {
    id: toStringValue(item.id, `warehouse-${index + 1}`),
    code: toStringValue(item.code ?? item.warehouseCode),
    name: toStringValue(item.name ?? item.warehouseName ?? item.title),
    location: toStringValue(item.location ?? item.address ?? item.city),
    active: Boolean(item.active ?? !item.deleted),
  };
}

export async function fetchWarehouses(params: FetchWarehouseParams = {}): Promise<InventoryListResponse<WarehouseRecord>> {
  const result = await api.get(BASE_PATH, { params: { page: params.page ?? 1, limit: params.limit ?? 500, search: params.search ?? "" } });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch warehouses"));
  const response = normalizeListResponse<unknown>(result.data);
  return { data: response.data.map(mapWarehouseRecord), total: response.total };
}

export async function fetchWarehouseOptions(): Promise<InventorySelectOption[]> {
  const result = await fetchWarehouses({ page: 1, limit: 500 });
  return result.data.map((warehouse) => ({
    value: String(warehouse.id),
    label: warehouse.name || warehouse.code || String(warehouse.id),
    meta: warehouse.location || warehouse.code,
  }));
}
