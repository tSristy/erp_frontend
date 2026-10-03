import { api } from "@/utils/api.service";
import type { InventorySelectOption } from "@/types/inventory/inventory";
import type {
  ZoneFormData,
  ZoneListResponse,
  ZonePayload,
  ZoneRecord,
} from "@/types/organizations/zone";

type UnknownRecord = Record<string, unknown>;

type FetchZoneParams = {
  page?: number;
  limit?: number;
  search?: string;
};

const BASE_PATH = "/api/v1/organization/zones";
const SEARCH_PATH = "/api/v1/organization/zones/search";

export const emptyZoneFormData: ZoneFormData = {
  code: "",
  name: "",
  regionalManagerId: "",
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

function toNullablePositiveId(value: string | number | null | undefined, fieldName: string) {
  if (value === null || value === undefined || String(value).trim() === "") return null;
  const numericValue = Number(value);
  if (!Number.isInteger(numericValue) || numericValue <= 0) {
    throw new Error(`${fieldName} must be a valid positive employee ID.`);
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

function normalizeZoneListResponse(data: unknown): { data: unknown[]; total: number } {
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
  if (typeof result.error === "string" && result.error.trim()) {
    return `${fallback}: ${result.error}`;
  }
  if (result.error && typeof result.error === "object") {
    const errorRecord = result.error as UnknownRecord;
    const details = errorRecord.message ?? errorRecord.error ?? errorRecord.detail ?? errorRecord.path;
    if (details) return `${fallback}: ${String(details)}`;
    return `${fallback}: ${JSON.stringify(result.error)}`;
  }
  return result.message || fallback;
}

function getZoneEndpoint(id: string | number) {
  const normalizedId = String(id).trim();
  if (!normalizedId) throw new Error("Zone ID is required.");
  return `${BASE_PATH}/${encodeURIComponent(normalizedId)}`;
}

export function mapZoneRecord(record: unknown): ZoneRecord {
  const item = getObject(record) ?? {};
  const regionalManagerId = readRelationId(item.regionalManagerId, item.regionalManager);

  return {
    id: toStringValue(item.id),
    code: toStringValue(item.code),
    name: toStringValue(item.name),
    regionalManagerId,
    regionalManagerName: readRelationName(item.regionalManager),
    active: toBooleanValue(item.active, true),
  };
}

export function mapZoneToFormData(record: unknown): ZoneFormData {
  const item = mapZoneRecord(record);
  return {
    code: item.code,
    name: item.name,
    regionalManagerId: item.regionalManagerId === null ? "" : String(item.regionalManagerId),
    active: item.active,
  };
}

export function buildZonePayload(formData: ZoneFormData): ZonePayload {
  const code = formData.code.trim();
  const name = formData.name.trim();
  if (!code) throw new Error("Zone code is required.");
  if (!name) throw new Error("Zone name is required.");

  return {
    code,
    name,
    regionalManagerId: toNullablePositiveId(formData.regionalManagerId, "Regional manager ID"),
    active: Boolean(formData.active),
  };
}

export async function fetchZones(params: FetchZoneParams = {}): Promise<ZoneListResponse> {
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

  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch zones"));
  const response = normalizeZoneListResponse(result.data);
  return { data: response.data.map(mapZoneRecord), total: response.total };
}

export async function fetchZoneOptions(): Promise<InventorySelectOption[]> {
  const result = await fetchZones({ page: 1, limit: 500 });
  return result.data.map((zone) => ({
    value: String(zone.id),
    label: zone.name || zone.code || String(zone.id),
    meta: [zone.code, zone.active ? "Active" : "Inactive"].filter(Boolean).join(" · "),
  }));
}

export async function getZoneById(id: string | number): Promise<ZoneFormData> {
  const result = await api.get(getZoneEndpoint(id));
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch zone"));
  return mapZoneToFormData(result.data);
}

export async function createZone(data: ZonePayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to create zone"));
  return result.data;
}

export async function updateZone(id: string | number, data: ZonePayload) {
  const result = await api.put(getZoneEndpoint(id), data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to update zone"));
  return result.data;
}

export async function deleteZone(id: string | number) {
  const result = await api.delete(getZoneEndpoint(id));
  if (!result.success) throw new Error(formatApiError(result, "Failed to delete zone"));
  return result.data;
}
