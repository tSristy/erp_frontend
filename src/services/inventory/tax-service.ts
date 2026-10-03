import { api } from "@/utils/api.service";
import type { InventoryListResponse } from "@/types/inventory/inventory";
import type {
  TaxFormData,
  TaxPayload,
  TaxRecord,
} from "@/types/inventory/tax";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/inventory/taxes";

export const emptyTaxFormData: TaxFormData = {
  name: "",
  rate: "",
};

type FetchTaxParams = {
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

function toNumberValue(value: unknown) {
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : 0;
}

function toBooleanValue(value: unknown, fallback = true) {
  if (value === null || value === undefined) return fallback;
  return Boolean(value);
}

export function mapTaxRecord(record: unknown, index = 0): TaxRecord {
  const item = (record || {}) as UnknownRecord;

  return {
    id: toStringValue(item.id, `tax-${index + 1}`),
    name: toStringValue(item.name),
    rate: item.rate !== undefined && item.rate !== null ? toStringValue(item.rate) : "0",
    active: toBooleanValue(item.active, true),
  };
}

export function mapTaxToFormData(record: unknown): TaxFormData {
  const item = (record || {}) as UnknownRecord;

  return {
    name: toStringValue(item.name),
    rate: item.rate !== undefined && item.rate !== null ? toStringValue(item.rate) : "",
  };
}

export function buildTaxPayload(formData: TaxFormData): TaxPayload {
  return {
    name: formData.name.trim(),
    rate: toNumberValue(formData.rate),
  };
}

export async function fetchTaxes(params: FetchTaxParams = {}): Promise<InventoryListResponse<TaxRecord>> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    params.page ?? 1,
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch taxes"));
  }

  const response = normalizeListResponse<unknown>(result.data);

  return {
    data: response.data.map(mapTaxRecord),
    total: response.total,
  };
}

export async function getTaxById(id: string | number): Promise<TaxFormData> {
  const result = await api.get(`${BASE_PATH}/${id}`);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch tax"));
  }

  return mapTaxToFormData(result.data);
}

export async function createTax(data: TaxPayload) {
  const result = await api.post(BASE_PATH, data);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to create tax"));
  }

  return result.data;
}

export async function updateTax(id: string | number, data: TaxPayload) {
  const result = await api.put(`${BASE_PATH}/${id}`, data);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to update tax"));
  }

  return result.data;
}

export async function deleteTax(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${id}`);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to delete tax"));
  }

  return result.data;
}
