import { api } from "@/utils/api.service";
import { getCurrentCompanyId } from "@/utils/company-context";
import type { InventoryListResponse, InventorySelectOption } from "@/types/inventory/inventory";
import type { WarehouseRecord } from "@/types/inventory/warehouse";

const BASE_PATH = "/api/v1/inventory/warehouses";
const SEARCH_PATH = "/api/v1/inventory/warehouses/search";

type FetchWarehouseParams = { page?: number; limit?: number; search?: string };
type UnknownRecord = Record<string, unknown>;

function toApiPage(page: number | undefined) {
  return Math.max(0, (page ?? 1) - 1);
}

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

function readEntityLabel(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "object") {
    const record = value as UnknownRecord;
    return toStringValue(record.name ?? record.title ?? record.code ?? record.id, fallback);
  }
  return String(value);
}

export function mapWarehouseRecord(record: unknown, index = 0): WarehouseRecord {
  const item = (record || {}) as UnknownRecord;
  const location = item.location ?? item.address ?? item.city ?? item.branch;

  return {
    id: toStringValue(item.id, `warehouse-${index + 1}`),
    code: toStringValue(item.code ?? item.warehouseCode),
    name: toStringValue(item.name ?? item.warehouseName ?? item.title),
    location: readEntityLabel(location),
    type: toStringValue(item.type ?? item.warehouseType),
    warehouseCategory: toStringValue(item.warehouseCategory ?? item.category),
    binManaged: Boolean(item.binManaged ?? item.isBinManaged ?? false),
    active: Boolean(item.active ?? !item.deleted),
  };
}

export async function fetchWarehouses(params: FetchWarehouseParams = {}): Promise<InventoryListResponse<WarehouseRecord>> {
  const page = toApiPage(params.page);
  const limit = params.limit ?? 500;
  const search = params.search?.trim() ?? "";
  const endpoint = search ? SEARCH_PATH : BASE_PATH;
  const companyId = getCurrentCompanyId();

  const result = await api.get(endpoint, {
    params: {
      page,
      size: limit,
      limit,
      companyId,
      ...(search ? { query: search } : {}),
    },
  });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch warehouses"));

  const response = normalizeListResponse<unknown>(result.data);
  return { data: response.data.map(mapWarehouseRecord), total: response.total };
}

export async function fetchWarehouseOptions(): Promise<InventorySelectOption[]> {
  const result = await fetchWarehouses({ page: 1, limit: 500 });
  return result.data.map((warehouse) => ({
    value: String(warehouse.id),
    label: warehouse.name || warehouse.code || String(warehouse.id),
    meta: [warehouse.location || warehouse.code, warehouse.binManaged ? "Bin Managed" : ""].filter(Boolean).join(" · "),
    binManaged: Boolean(warehouse.binManaged),
  }));
}
