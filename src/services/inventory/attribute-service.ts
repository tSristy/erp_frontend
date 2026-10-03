import { api } from "@/utils/api.service";
import type { InventoryListResponse } from "@/types/inventory/inventory";
import type {
  AttributeFormData,
  AttributePayload,
  AttributeRecord,
} from "@/types/inventory/attribute";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/inventory/attributes";

export const emptyAttributeFormData: AttributeFormData = {
  code: "",
  name: "",
};

type FetchAttributeParams = {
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

export function mapAttributeRecord(record: unknown, index = 0): AttributeRecord {
  const item = (record || {}) as UnknownRecord;

  return {
    id: toStringValue(item.id, `attribute-${index + 1}`),
    code: toStringValue(item.code),

    name: toStringValue(item.name),
  };
}

export function mapAttributeToFormData(record: unknown): AttributeFormData {
  const item = (record || {}) as UnknownRecord;

  return {
    code: toStringValue(item.code),

    name: toStringValue(item.name),
  };
}

export function buildAttributePayload(formData: AttributeFormData): AttributePayload {
  return {
    code: formData.code.trim(),

    name: formData.name.trim(),
  };
}

export async function fetchAttributes(params: FetchAttributeParams = {}): Promise<InventoryListResponse<AttributeRecord>> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    params.page ?? 1,
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch attributes"));
  }

  const response = normalizeListResponse<unknown>(result.data);

  return {
    data: response.data.map(mapAttributeRecord),
    total: response.total,
  };
}

export async function getAttributeById(id: string | number): Promise<AttributeFormData> {
  const result = await api.get(`${BASE_PATH}/${id}`);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch attribute"));
  }

  return mapAttributeToFormData(result.data);
}

export async function createAttribute(data: AttributePayload) {
  const result = await api.post(BASE_PATH, data);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to create attribute"));
  }

  return result.data;
}

export async function updateAttribute(id: string | number, data: AttributePayload) {
  const result = await api.put(`${BASE_PATH}/${id}`, data);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to update attribute"));
  }

  return result.data;
}

export async function deleteAttribute(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${id}`);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to delete attribute"));
  }

  return result.data;
}
