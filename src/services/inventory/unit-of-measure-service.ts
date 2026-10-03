import { api } from "@/utils/api.service";
import type { InventoryListResponse } from "@/types/inventory/inventory";
import type {
  UnitOfMeasureFormData,
  UnitOfMeasurePayload,
  UnitOfMeasureRecord,
} from "@/types/inventory/unit-of-measure";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/inventory/unit-of-measures";

export const emptyUnitOfMeasureFormData: UnitOfMeasureFormData = {
  code: "",
  name: "",
  active: true,
};

type FetchUnitOfMeasureParams = {
  page?: number;
  limit?: number;
  search?: string;
};

type UnknownRecord = Record<string, unknown>;

function normalizeListResponse<T>(data: unknown): InventoryListResponse<T> {
  const payload = data as {
    content?: T[];
    totalElements?: number;
    data?: T[];
    total?: number;
    length?: number;
  };

  const records = payload?.content || payload?.data || (Array.isArray(data) ? data : []);

  return {
    data: records as T[],
    total: payload?.totalElements || payload?.total || records.length || 0,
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

function toBooleanValue(value: unknown, fallback = true) {
  if (value === null || value === undefined) return fallback;
  return Boolean(value);
}

export function mapUnitOfMeasureRecord(record: unknown, index = 0): UnitOfMeasureRecord {
  const item = (record || {}) as UnknownRecord;

  return {
    id: toStringValue(item.id, `unit-of-measure-${index + 1}`),
    code: toStringValue(item.code),
    name: toStringValue(item.name),
    active: toBooleanValue(item.active, true),
  };
}

export function mapUnitOfMeasureToFormData(record: unknown): UnitOfMeasureFormData {
  const item = (record || {}) as UnknownRecord;

  return {
    code: toStringValue(item.code),
    name: toStringValue(item.name),
    active: toBooleanValue(item.active, true),
  };
}

export function buildUnitOfMeasurePayload(formData: UnitOfMeasureFormData): UnitOfMeasurePayload {
  return {
    code: formData.code.trim(),
    name: formData.name.trim(),
    active: Boolean(formData.active),
  };
}

export async function fetchUnitOfMeasures(params: FetchUnitOfMeasureParams = {}): Promise<InventoryListResponse<UnitOfMeasureRecord>> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    params.page ?? 1,
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch unit of measures"));
  }

  const response = normalizeListResponse<unknown>(result.data);

  return {
    data: response.data.map(mapUnitOfMeasureRecord),
    total: response.total,
  };
}

export async function getUnitOfMeasureById(id: string | number): Promise<UnitOfMeasureFormData> {
  const result = await api.get(`${BASE_PATH}/${id}`);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch unit of measure"));
  }

  return mapUnitOfMeasureToFormData(result.data);
}

export async function createUnitOfMeasure(data: UnitOfMeasurePayload) {
  const result = await api.post(BASE_PATH, data);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to create unit of measure"));
  }

  return result.data;
}

export async function updateUnitOfMeasure(id: string | number, data: UnitOfMeasurePayload) {
  const result = await api.put(`${BASE_PATH}/${id}`, data);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to update unit of measure"));
  }

  return result.data;
}

export async function deleteUnitOfMeasure(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${id}`);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to delete unit of measure"));
  }

  return result.data;
}
