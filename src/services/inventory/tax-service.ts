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
  code: "",
  name: "",
  taxType: "VAT",
  rate: "",
  validFrom: "",
  validTo: "",
  sroReference: "",
  description: "",
  active: true,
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
    code: toStringValue(item.code),
    name: toStringValue(item.name),
    taxType: toStringValue(item.taxType, "VAT"),
    rate: item.rate !== undefined && item.rate !== null ? toStringValue(item.rate) : "0",
    validFrom: toStringValue(item.validFrom),
    validTo: toStringValue(item.validTo),
    sroReference: toStringValue(item.sroReference),
    description: toStringValue(item.description),
    active: toBooleanValue(item.active, true),
  };
}

export function mapTaxToFormData(record: unknown): TaxFormData {
  const item = (record || {}) as UnknownRecord;

  return {
    code: toStringValue(item.code),
    name: toStringValue(item.name),
    taxType: toStringValue(item.taxType, "VAT"),
    rate: item.rate !== undefined && item.rate !== null ? toStringValue(item.rate) : "",
    validFrom: toStringValue(item.validFrom),
    validTo: toStringValue(item.validTo),
    sroReference: toStringValue(item.sroReference),
    description: toStringValue(item.description),
    active: toBooleanValue(item.active, true),
  };
}

export function buildTaxPayload(formData: TaxFormData): TaxPayload {
  return {
    code: formData.code?.trim() || undefined,
    name: formData.name.trim(),
    taxType: formData.taxType || "VAT",
    rate: toNumberValue(formData.rate),
    validFrom: formData.validFrom ? formData.validFrom : null,
    validTo: formData.validTo ? formData.validTo : null,
    sroReference: formData.sroReference?.trim() || null,
    description: formData.description?.trim() || null,
    active: formData.active !== false,
  };
}

export async function fetchActiveTaxes(taxType?: string, date?: string): Promise<TaxRecord[]> {
  const params: Record<string, string> = {};
  if (taxType) params.taxType = taxType;
  if (date) params.date = date;
  const result = await api.get(BASE_PATH, { params });
  if (!result.success) return [];
  const list = Array.isArray(result.data) ? result.data : (result.data as any)?.content || [];
  return list.map(mapTaxRecord);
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
