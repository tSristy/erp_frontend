import { api } from "@/utils/api.service";
import type { InventorySelectOption } from "@/types/inventory/inventory";
import type {
  TerritoryFormData,
  TerritoryListResponse,
  TerritoryPayload,
  TerritoryRecord,
} from "@/types/organizations/territory";

type UnknownRecord = Record<string, unknown>;

type FetchTerritoryParams = {
  page?: number;
  limit?: number;
  search?: string;
};

const BASE_PATH = "/api/v1/organization/territories";
const SEARCH_PATH = "/api/v1/organization/territories/search";

export const emptyTerritoryFormData: TerritoryFormData = {
  code: "",
  name: "",
  salesType: "",
  territoryManagerId: "",
  areaId: "",
  active: true,
};

function toApiPage(page: number | undefined) {
  return Math.max(0, (page ?? 1) - 1);
}

function getObject(value: unknown): UnknownRecord | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as UnknownRecord)
    : null;
}

function toStringValue(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;
  return String(value);
}

function toBooleanValue(value: unknown, fallback = true) {
  if (value === null || value === undefined || value === "") return fallback;
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  const normalized = String(value).trim().toLowerCase();
  if (["true", "1", "yes", "y", "active"].includes(normalized)) return true;
  if (["false", "0", "no", "n", "inactive"].includes(normalized)) return false;
  return fallback;
}

function toNullablePositiveId(
  value: string | number | null | undefined,
  fieldName: string,
) {
  if (value === null || value === undefined || String(value).trim() === "") return null;
  const numericValue = Number(value);
  if (!Number.isInteger(numericValue) || numericValue <= 0) {
    throw new Error(`${fieldName} must be a valid positive ID.`);
  }
  return numericValue;
}

function readRelationId(directValue: unknown, nestedValue: unknown) {
  if (directValue !== null && directValue !== undefined && directValue !== "") {
    return directValue as string | number;
  }
  const nested = getObject(nestedValue);
  const nestedId = nested?.id;
  return nestedId !== null && nestedId !== undefined && nestedId !== ""
    ? (nestedId as string | number)
    : null;
}

function readRelationName(value: unknown) {
  const record = getObject(value);
  return toStringValue(record?.fullName ?? record?.name ?? record?.employeeName);
}

function normalizeTerritoryListResponse(data: unknown): { data: unknown[]; total: number } {
  if (Array.isArray(data)) return { data, total: data.length };
  const root = getObject(data) ?? {};
  const nestedData = getObject(root.data);
  const payload = nestedData ?? root;
  const records =
    (Array.isArray(payload.content) && payload.content) ||
    (Array.isArray(payload.records) && payload.records) ||
    (Array.isArray(payload.items) && payload.items) ||
    (Array.isArray(payload.results) && payload.results) ||
    (Array.isArray(payload.data) && payload.data) ||
    [];
  const rawTotal =
    payload.totalElements ??
    payload.totalRecords ??
    payload.totalItems ??
    payload.total ??
    root.totalElements ??
    root.totalRecords ??
    root.totalItems ??
    root.total ??
    records.length;
  const total = Number(rawTotal);
  return { data: records, total: Number.isFinite(total) ? total : records.length };
}

function formatApiError(
  result: { status?: number; message?: string; error?: unknown },
  fallback: string,
) {
  if (typeof result.error === "string" && result.error.trim()) return `${fallback}: ${result.error}`;
  if (result.error && typeof result.error === "object") {
    const errorRecord = result.error as UnknownRecord;
    const details = errorRecord.message ?? errorRecord.error ?? errorRecord.detail ?? errorRecord.path;
    if (details) return `${fallback}: ${String(details)}`;
    return `${fallback}: ${JSON.stringify(result.error)}`;
  }
  return result.message || fallback;
}

function getTerritoryEndpoint(id: string | number) {
  const normalizedId = String(id).trim();
  if (!normalizedId) throw new Error("Territory ID is required.");
  return `${BASE_PATH}/${encodeURIComponent(normalizedId)}`;
}

export function mapTerritoryRecord(record: unknown): TerritoryRecord {
  const item = getObject(record) ?? {};
  const territoryManagerId = readRelationId(item.territoryManagerId, item.territoryManager);
  const areaId = readRelationId(item.areaId, item.area);
  const area = getObject(item.area);

  return {
    id: toStringValue(item.id),
    code: toStringValue(item.code),
    name: toStringValue(item.name),
    salesType: toStringValue(item.salesType),
    territoryManagerId,
    territoryManagerName: readRelationName(item.territoryManager),
    areaId,
    areaName: toStringValue(area?.name ?? area?.code),
    active: toBooleanValue(item.active, true),
  };
}

export function mapTerritoryToFormData(record: unknown): TerritoryFormData {
  const item = mapTerritoryRecord(record);
  return {
    code: item.code,
    name: item.name,
    salesType: item.salesType,
    territoryManagerId:
      item.territoryManagerId === null ? "" : String(item.territoryManagerId),
    areaId: item.areaId === null ? "" : String(item.areaId),
    active: item.active,
  };
}

export function buildTerritoryPayload(formData: TerritoryFormData): TerritoryPayload {
  const code = formData.code.trim();
  const name = formData.name.trim();
  if (!code) throw new Error("Territory code is required.");
  if (!name) throw new Error("Territory name is required.");

  return {
    code,
    name,
    salesType: formData.salesType.trim() || null,
    territoryManagerId: toNullablePositiveId(
      formData.territoryManagerId,
      "Territory manager ID",
    ),
    areaId: toNullablePositiveId(formData.areaId, "Area ID"),
    active: Boolean(formData.active),
  };
}

export async function fetchTerritories(
  params: FetchTerritoryParams = {},
): Promise<TerritoryListResponse> {
  const pageSize = Math.max(1, params.limit ?? 10);
  const search = params.search?.trim() ?? "";
  const endpoint = search ? SEARCH_PATH : BASE_PATH;
  
  const result = await api.get(endpoint, {
    params: {
      page: toApiPage(params.page),
      size: pageSize,
      limit: pageSize,
      ...(search ? { query: search } : {}),
    },
  });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch territories"));
  const response = normalizeTerritoryListResponse(result.data);
  return { data: response.data.map(mapTerritoryRecord), total: response.total };
}

export async function fetchTerritoryOptions(): Promise<InventorySelectOption[]> {
  const result = await fetchTerritories({ page: 1, limit: 500 });
  return result.data.map((territory) => ({
    value: String(territory.id),
    label: territory.name || territory.code || String(territory.id),
    meta: [
      territory.code,
      territory.areaName || (territory.areaId ? `Area #${territory.areaId}` : ""),
      territory.active ? "Active" : "Inactive",
    ]
      .filter(Boolean)
      .join(" · "),
  }));
}

export async function getTerritoryById(id: string | number): Promise<TerritoryFormData> {
  const result = await api.get(getTerritoryEndpoint(id));
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch territory"));
  return mapTerritoryToFormData(result.data);
}

export async function createTerritory(data: TerritoryPayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to create territory"));
  return result.data;
}

export async function updateTerritory(id: string | number, data: TerritoryPayload) {
  const result = await api.put(getTerritoryEndpoint(id), data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to update territory"));
  return result.data;
}

export async function deleteTerritory(id: string | number) {
  const result = await api.delete(getTerritoryEndpoint(id));
  if (!result.success) throw new Error(formatApiError(result, "Failed to delete territory"));
  return result.data;
}
