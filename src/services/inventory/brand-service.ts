import { api } from "@/utils/api.service";
import type { InventoryListResponse } from "@/types/inventory/inventory";
import type {
  BrandFormData,
  BrandPayload,
  BrandRecord,
} from "@/types/inventory/brand";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/inventory/brands";

export const emptyBrandFormData: BrandFormData = {
  code: "",
  name: "",
};

type FetchBrandParams = {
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

export function mapBrandRecord(record: unknown, index = 0): BrandRecord {
  const item = (record || {}) as UnknownRecord;

  return {
    id: toStringValue(item.id, `brand-${index + 1}`),
    code: toStringValue(item.code),

    name: toStringValue(item.name),
    code: toStringValue(item.code),
    active: toBooleanValue(item.active, true),
  };
}

export function mapBrandToFormData(record: unknown): BrandFormData {
  const item = (record || {}) as UnknownRecord;

  return {
    code: toStringValue(item.code),

    name: toStringValue(item.name),
  };
}

export function buildBrandPayload(formData: BrandFormData): BrandPayload {
  return {
    code: formData.code.trim(),

    name: formData.name.trim(),
  };
}

export async function fetchBrands(params: FetchBrandParams = {}): Promise<InventoryListResponse<BrandRecord>> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    params.page ?? 1,
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch brands"));
  }

  const response = normalizeListResponse<unknown>(result.data);

  return {
    data: response.data.map(mapBrandRecord),
    total: response.total,
  };
}

export async function getBrandById(id: string | number): Promise<BrandFormData> {
  const result = await api.get(`${BASE_PATH}/${id}`);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch brand"));
  }

  return mapBrandToFormData(result.data);
}

export async function createBrand(data: BrandPayload) {
  const result = await api.post(BASE_PATH, data);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to create brand"));
  }

  return result.data;
}

export async function updateBrand(id: string | number, data: BrandPayload) {
  const result = await api.put(`${BASE_PATH}/${id}`, data);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to update brand"));
  }

  return result.data;
}

export async function deleteBrand(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${id}`);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to delete brand"));
  }

  return result.data;
}
