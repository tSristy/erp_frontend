import { api } from "@/utils/api.service";
import type { InventoryListResponse } from "@/types/inventory/inventory";
import type {
  CategoryFormData,
  CategoryPayload,
  CategoryRecord,
} from "@/types/inventory/category";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/inventory/categories";

export const emptyCategoryFormData: CategoryFormData = {
  code: "",
  name: "",
  parent: "",
};

type FetchCategoryParams = {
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

function toNullableNumber(value: unknown) {
  if (value === "" || value === null || value === undefined) return null;
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : null;
}

function readEntityLabel(value: unknown) {
  if (value === null || value === undefined) return "";

  if (typeof value === "object") {
    const entity = value as UnknownRecord;
    return toStringValue(entity.name ?? entity.code ?? entity.id ?? "");
  }

  return String(value);
}

function readEntityId(value: unknown) {
  if (value === null || value === undefined) return "";

  if (typeof value === "object") {
    const entity = value as UnknownRecord;
    return toStringValue(entity.id ?? "");
  }

  return String(value);
}

export function mapCategoryRecord(record: unknown, index = 0): CategoryRecord {
  const item = (record || {}) as UnknownRecord;
  const parent = item.parent ?? item.parentCategory;

  return {
    id: toStringValue(item.id, `category-${index + 1}`),
    code: toStringValue(item.code),

    name: toStringValue(item.name),
    parent: readEntityLabel(parent ?? item.parentName),
    parentId: readEntityId(parent ?? item.parentId) || null,
    active: toBooleanValue(item.active, true),
  };
}

export function mapCategoryToFormData(record: unknown): CategoryFormData {
  const item = (record || {}) as UnknownRecord;

  return {
    code: toStringValue(item.code),

    name: toStringValue(item.name),
    parent: readEntityId(item.parent ?? item.parentCategory ?? item.parentId),
  };
}

export function buildCategoryPayload(formData: CategoryFormData): CategoryPayload {
  const parentId = toNullableNumber(formData.parent);

  return {
    code: formData.code.trim(),

    name: formData.name.trim(),
    parent: parentId ? { id: parentId } : null,
  };
}

export async function fetchCategories(params: FetchCategoryParams = {}): Promise<InventoryListResponse<CategoryRecord>> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    params.page ?? 1,
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch categories"));
  }

  const response = normalizeListResponse<unknown>(result.data);

  return {
    data: response.data.map(mapCategoryRecord),
    total: response.total,
  };
}

export async function getCategoryById(id: string | number): Promise<CategoryFormData> {
  const result = await api.get(`${BASE_PATH}/${id}`);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch category"));
  }

  return mapCategoryToFormData(result.data);
}

export async function createCategory(data: CategoryPayload) {
  const result = await api.post(BASE_PATH, data);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to create category"));
  }

  return result.data;
}

export async function updateCategory(id: string | number, data: CategoryPayload) {
  const result = await api.put(`${BASE_PATH}/${id}`, data);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to update category"));
  }

  return result.data;
}

export async function deleteCategory(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${id}`);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to delete category"));
  }

  return result.data;
}
