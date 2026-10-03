import { api } from "@/utils/api.service";
import type { InventorySelectOption } from "@/types/inventory/inventory";
import type {
  AreaFormData,
  AreaListResponse,
  AreaPayload,
  AreaRecord,
} from "@/types/organizations/area";

type UnknownRecord = Record<string, unknown>;

type FetchAreaParams = {
  page?: number;
  limit?: number;
  search?: string;
};

const BASE_PATH = "/api/v1/organization/areas";
const SEARCH_PATH = "/api/v1/organization/areas/search";

export const emptyAreaFormData: AreaFormData = {
  code: "",
  name: "",
  areaManagerId: "",
  zoneId: "",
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

function normalizeAreaListResponse(data: unknown): { data: unknown[]; total: number } {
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

function getAreaEndpoint(id: string | number) {
  const normalizedId = String(id).trim();
  if (!normalizedId) throw new Error("Area ID is required.");
  return `${BASE_PATH}/${encodeURIComponent(normalizedId)}`;
}

export function mapAreaRecord(record: unknown): AreaRecord {
  const item = getObject(record) ?? {};
  const areaManagerId = readRelationId(item.areaManagerId, item.areaManager);
  const zoneId = readRelationId(item.zoneId, item.zone);
  const zone = getObject(item.zone);

  return {
    id: toStringValue(item.id),
    code: toStringValue(item.code),
    name: toStringValue(item.name),
    areaManagerId,
    areaManagerName: readRelationName(item.areaManager),
    zoneId,
    zoneName: toStringValue(zone?.name ?? zone?.code),
    active: toBooleanValue(item.active, true),
  };
}

export function mapAreaToFormData(record: unknown): AreaFormData {
  const item = mapAreaRecord(record);
  return {
    code: item.code,
    name: item.name,
    areaManagerId: item.areaManagerId === null ? "" : String(item.areaManagerId),
    zoneId: item.zoneId === null ? "" : String(item.zoneId),
    active: item.active,
  };
}

export function buildAreaPayload(formData: AreaFormData): AreaPayload {
  const code = formData.code.trim();
  const name = formData.name.trim();
  if (!code) throw new Error("Area code is required.");
  if (!name) throw new Error("Area name is required.");

  return {
    code,
    name,
    areaManagerId: toNullablePositiveId(formData.areaManagerId, "Area manager ID"),
    zoneId: toNullablePositiveId(formData.zoneId, "Zone ID"),
    active: Boolean(formData.active),
  };
}

export async function fetchAreas(params: FetchAreaParams = {}): Promise<AreaListResponse> {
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
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch areas"));
  const response = normalizeAreaListResponse(result.data);
  return { data: response.data.map(mapAreaRecord), total: response.total };
}

export async function fetchAreaOptions(): Promise<InventorySelectOption[]> {
  const result = await fetchAreas({ page: 1, limit: 500 });
  return result.data.map((area) => ({
    value: String(area.id),
    label: area.name || area.code || String(area.id),
    meta: [
      area.code,
      area.zoneName || (area.zoneId ? `Zone #${area.zoneId}` : ""),
      area.active ? "Active" : "Inactive",
    ]
      .filter(Boolean)
      .join(" · "),
  }));
}

export async function getAreaById(id: string | number): Promise<AreaFormData> {
  const result = await api.get(getAreaEndpoint(id));
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch area"));
  return mapAreaToFormData(result.data);
}

export async function createArea(data: AreaPayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to create area"));
  return result.data;
}

export async function updateArea(id: string | number, data: AreaPayload) {
  const result = await api.put(getAreaEndpoint(id), data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to update area"));
  return result.data;
}

export async function deleteArea(id: string | number) {
  const result = await api.delete(getAreaEndpoint(id));
  if (!result.success) throw new Error(formatApiError(result, "Failed to delete area"));
  return result.data;
}
