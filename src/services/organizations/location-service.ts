import { api } from "@/utils/api.service";
import type { InventoryListResponse, InventorySelectOption } from "@/types/inventory/inventory";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

type UnknownRecord = Record<string, unknown>;

type FetchParams = {
  page?: number;
  limit?: number;
  search?: string;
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
  const message = result.message || "";

  if (message.includes("Unexpected token") || message.includes("not valid JSON")) {
    return `${fallback}: Backend returned malformed JSON. Please check Location API response serialization for circular warehouse/location nesting.`;
  }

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

function getObject(value: unknown): UnknownRecord | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as UnknownRecord)
    : null;
}

function toBooleanValue(value: unknown, fallback = true) {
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

function toEntityReference(value: string | number | null | undefined) {
  const id = toNullableNumber(value);
  return id === undefined ? undefined : { id };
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

function toApiPage(page: number | undefined) {
  return Math.max(0, (page ?? 1) - 1);
}

function cleanPayload<T extends Record<string, unknown>>(payload: T): T {
  return Object.fromEntries(
    Object.entries(payload).filter(([, value]) => value !== undefined && value !== ""),
  ) as T;
}

import type { LocationFormData, LocationPayload, LocationRecord } from "@/types/organizations/location";

const BASE_PATH = "/api/v1/inventory/locations";

export const locationTypes = ["ZONE", "AISLE", "RACK", "SHELF", "BIN"];

export const emptyLocationFormData: LocationFormData = {
  code: "",
  name: "",
  type: "",
  active: true,
  pickable: true,
  receivable: true,
  dispatchable: true,
  quarantine: false,
  damageLocation: false,
  returnLocation: false,
  sequenceNo: "",
  maxWeight: "",
  maxVolume: "",
  currentCapacity: "",
  remarks: "",
  parent: "",
  warehouse: "",
};

export function mapLocationRecord(record: unknown, index = 0): LocationRecord {
  const item = getObject(record) ?? {};
  const parent = getObject(item.parent);
  const warehouse = getObject(item.warehouse);
  const parentId = item.parentId ?? parent?.id ?? null;
  const parentName = item.parentName ?? parent?.name ?? parent?.code ?? parentId ?? "";
  
  const warehouseId = item.warehouseId ?? warehouse?.id ?? null;
  const warehouseName = item.warehouseName ?? warehouse?.name ?? warehouse?.code ?? warehouseId ?? "";

  return {
    id: toStringValue(item.id, `location-${index + 1}`),
    code: toStringValue(item.code ?? item.locationCode),
    name: toStringValue(item.name ?? item.locationName),
    type: toStringValue(item.type ?? item.locationType),
    active: toBooleanValue(item.active, true),
    pickable: toBooleanValue(item.pickable, true),
    receivable: toBooleanValue(item.receivable, true),
    dispatchable: toBooleanValue(item.dispatchable, true),
    quarantine: toBooleanValue(item.quarantine ?? item.quarantineLocation, false),
    damageLocation: toBooleanValue(item.damageLocation, false),
    returnLocation: toBooleanValue(item.returnLocation, false),
    sequenceNo: toStringValue(item.sequenceNo ?? item.displayOrder),
    maxWeight: toStringValue(item.maxWeight),
    maxVolume: toStringValue(item.maxVolume),
    currentCapacity: toStringValue(item.currentCapacity),
    remarks: toStringValue(item.remarks ?? item.notes),
    parent: String(parentName),
    parentId: parentId ? String(parentId) : "",
    warehouse: String(warehouseName),
    warehouseId: warehouseId ? String(warehouseId) : "",
  };
}

export function mapLocationToFormData(record: unknown): LocationFormData {
  const item = mapLocationRecord(record);
  return {
    code: item.code,
    name: item.name,
    type: item.type,
    active: item.active,
    pickable: item.pickable,
    receivable: item.receivable,
    dispatchable: item.dispatchable,
    quarantine: item.quarantine,
    damageLocation: item.damageLocation,
    returnLocation: item.returnLocation,
    sequenceNo: item.sequenceNo,
    maxWeight: item.maxWeight,
    maxVolume: item.maxVolume,
    currentCapacity: item.currentCapacity,
    remarks: item.remarks,
    parent: item.parentId ? String(item.parentId) : item.parent,
    warehouse: item.warehouseId ? String(item.warehouseId) : item.warehouse,
  };
}

export function buildLocationPayload(formData: LocationFormData): LocationPayload {
  return cleanPayload({
    code: formData.code.trim(),
    name: formData.name.trim(),
    type: toNullableString(formData.type),
    active: Boolean(formData.active),
    pickable: Boolean(formData.pickable),
    receivable: Boolean(formData.receivable),
    dispatchable: Boolean(formData.dispatchable),
    quarantine: Boolean(formData.quarantine),
    damageLocation: Boolean(formData.damageLocation),
    returnLocation: Boolean(formData.returnLocation),
    sequenceNo: toNullableNumber(formData.sequenceNo),
    maxWeight: toNullableNumber(formData.maxWeight),
    maxVolume: toNullableNumber(formData.maxVolume),
    currentCapacity: toNullableNumber(formData.currentCapacity),
    remarks: toNullableString(formData.remarks),
    parentId: toNullableNumber(formData.parent),
    warehouseId: toNullableNumber(formData.warehouse),
  });
}

export async function fetchLocations(params: FetchParams = {}): Promise<InventoryListResponse<LocationRecord>> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch locations"));
  }

  const response = normalizeListResponse<unknown>(result.data);
  return { data: response.data.map(mapLocationRecord), total: response.total };
}

export async function fetchLocationOptions(): Promise<InventorySelectOption[]> {
  const result = await fetchLocations({ page: 1, limit: 500 });
  return result.data
    .filter((location) => location.active !== false)
    .sort((a, b) => {
      const aIsBin = String(a.type || "").toUpperCase() === "BIN" ? 0 : 1;
      const bIsBin = String(b.type || "").toUpperCase() === "BIN" ? 0 : 1;
      if (aIsBin !== bIsBin) return aIsBin - bIsBin;
      return (a.code || a.name).localeCompare(b.code || b.name);
    })
    .map((location) => ({
      value: String(location.id),
      label: location.name || location.code || String(location.id),
      meta: [location.code, location.type].filter(Boolean).join(" · "),
      warehouseId: location.warehouseId ? String(location.warehouseId) : "",
      locationType: location.type,
      active: location.active,
    }));
}

export async function getLocationById(id: string | number): Promise<LocationFormData> {
  const result = await api.get(`${BASE_PATH}/${id}`);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch location"));
  }

  return mapLocationToFormData(result.data);
}

export async function createLocation(data: LocationPayload) {
  const result = await api.post(BASE_PATH, data);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to create location"));
  }

  return result.data;
}

export async function updateLocation(id: string | number, data: LocationPayload) {
  const result = await api.put(`${BASE_PATH}/${id}`, data);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to update location"));
  }

  return result.data;
}

export async function deleteLocation(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${id}`);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to delete location"));
  }

  return result.data;
}
