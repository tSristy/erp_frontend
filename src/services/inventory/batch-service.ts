import { api } from "@/utils/api.service";
import type { InventoryListResponse } from "@/types/inventory/inventory";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";
import { fetchProductOptions } from "@/services/inventory/product-service";
import type {
  BatchFormData,
  BatchPayload,
  BatchRecord,
} from "@/types/inventory/batch";
const BASE_PATH = "/api/v1/inventory/batches";
export const emptyBatchFormData: BatchFormData = {
  batchNo: "",
  product: "",
  manufactureDate: "",
  expiryDate: "",
  active: true,
};

type FetchBatchParams = {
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

function readEntityValue(value: unknown) {
  if (value === null || value === undefined) return "";

  if (typeof value === "object") {
    const entity = value as UnknownRecord;
    return toStringValue(entity.id ?? entity.code ?? entity.name ?? entity.label ?? "");
  }

  return String(value);
}

function readEntityLabel(value: unknown) {
  if (value === null || value === undefined) return "";

  if (typeof value === "object") {
    const entity = value as UnknownRecord;
    return toStringValue(entity.name ?? entity.sku ?? entity.code ?? entity.label ?? entity.id ?? "");
  }

  return String(value);
}

function toProductPayload(value: string) {
  const trimmedValue = value.trim();
  if (!trimmedValue) return null;

  const numericValue = Number(trimmedValue);
  if (Number.isFinite(numericValue)) {
    return { id: numericValue };
  }

  return trimmedValue;
}

export function mapBatchRecord(record: unknown, index = 0): BatchRecord {
  const item = (record || {}) as UnknownRecord;
  const product = item.product ?? item.productId ?? item.productCode;

  return {
    id: toStringValue(item.id, `batch-${index + 1}`),
    batchNo: toStringValue(item.batchNo ?? item.batchNumber ?? item.code),
    product: readEntityLabel(item.product ?? item.productName ?? item.productCode ?? item.productId),
    productId: readEntityValue(product),
    manufactureDate: toStringValue(item.manufactureDate ?? item.mfgDate),
    expiryDate: toStringValue(item.expiryDate ?? item.expDate),
    active: toBooleanValue(item.active, true),
  };
}

export function mapBatchToFormData(record: unknown): BatchFormData {
  const item = (record || {}) as UnknownRecord;

  return {
    batchNo: toStringValue(item.batchNo ?? item.batchNumber ?? item.code),
    product: readEntityValue(item.product ?? item.productId ?? item.productCode),
    manufactureDate: toStringValue(item.manufactureDate ?? item.mfgDate),
    expiryDate: toStringValue(item.expiryDate ?? item.expDate),
    active: toBooleanValue(item.active, true),
  };
}

export function buildBatchPayload(formData: BatchFormData): BatchPayload {
  return {
    batchNo: formData.batchNo.trim(),
    product: toProductPayload(formData.product),
    manufactureDate: formData.manufactureDate || null,
    expiryDate: formData.expiryDate || null,
    active: formData.active,
  };
}

export async function fetchBatches(params: FetchBatchParams = {}): Promise<InventoryListResponse<BatchRecord>> {
  const normalPage = Math.max(0, (params.page ?? 1) - 1);
  const request = buildDedicatedSearchRequest(BASE_PATH, params, normalPage);
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch batches"));
  }

  const response = normalizeListResponse<unknown>(result.data);
  const records = response.data.map(mapBatchRecord);

  try {
    const productOptions = await fetchProductOptions();
    const productNames = new Map(productOptions.map((option) => [String(option.value), option.label]));

    return {
      data: records.map((record) => ({
        ...record,
        product: productNames.get(String(record.productId ?? "")) || record.product,
      })),
      total: response.total,
    };
  } catch (error) {
    console.warn("Failed to resolve batch product names; using API values instead.", error);
    return { data: records, total: response.total };
  }
}

export async function getBatchById(id: string | number): Promise<BatchFormData> {
  const result = await api.get(`${BASE_PATH}/${id}`);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch batch"));
  }

  return mapBatchToFormData(result.data);
}

export async function createBatch(data: BatchPayload) {
  const result = await api.post(BASE_PATH, data);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to create batch"));
  }

  return result.data;
}

export async function updateBatch(id: string | number, data: BatchPayload) {
  const result = await api.put(`${BASE_PATH}/${id}`, data);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to update batch"));
  }

  return result.data;
}

export async function deleteBatch(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${id}`);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to delete batch"));
  }

  return result.data;
}
