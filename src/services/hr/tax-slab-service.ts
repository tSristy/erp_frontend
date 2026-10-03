import { api } from "@/utils/api.service";
import type {
  FetchTaxSlabParams,
  TaxSlabData,
  TaxSlabFormData,
  TaxSlabListResponse,
  TaxSlabPayload,
} from "@/types/hr/tax-slab";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

type UnknownRecord = Record<string, unknown>;

function getObject(value: unknown): UnknownRecord | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as UnknownRecord)
    : null;
}

function toStringValue(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;
  return String(value);
}

function toApiPage(page: number | undefined) {
  return Math.max(0, (page ?? 1) - 1);
}

function readEntityId(value: unknown): string | number | null {
  const nested = getObject(value);
  const candidate = nested?.id ?? nested?.value ?? value;
  if (candidate === null || candidate === undefined || String(candidate).trim() === "") {
    return null;
  }
  return typeof candidate === "number" ? candidate : String(candidate);
}

function readEntityLabel(value: unknown): string {
  const nested = getObject(value);
  if (nested) {
    return toStringValue(
      nested.fullName ?? nested.name ?? nested.employeeCode ?? nested.code ?? nested.label,
    );
  }
  return typeof value === "string" ? value : "";
}

function normalizeListResponse(data: unknown): { records: unknown[]; total: number } {
  if (Array.isArray(data)) return { records: data, total: data.length };

  const root = getObject(data) ?? {};
  const payload = getObject(root.data) ?? root;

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
  return { records, total: Number.isFinite(total) ? total : records.length };
}

function formatApiError(
  result: { status?: number; message?: string; error?: unknown },
  fallback: string,
) {
  if (typeof result.error === "string" && result.error.trim()) {
    return `${fallback}: ${result.error}`;
  }

  if (result.error && typeof result.error === "object") {
    const error = result.error as UnknownRecord;
    const detail = error.message ?? error.error ?? error.detail;
    if (detail) return `${fallback}: ${String(detail)}`;
  }

  return result.message || fallback;
}

const BASE_PATH = "/api/v1/hr/tax-slabs";

export const emptyTaxSlabFormData: TaxSlabFormData = {
  fromAmount: "0",
  toAmount: "0",
  percentage: "0",
};

function getEndpoint(id: string | number) {
  const value = String(id).trim();
  if (!value) throw new Error("Tax slab ID is required.");
  return `${BASE_PATH}/${encodeURIComponent(value)}`;
}

export function mapTaxSlabRecord(record: unknown): TaxSlabData {
  const item = getObject(record) ?? {};
  return {
    id: toStringValue(item.id),
    fromAmount: toStringValue(item.fromAmount ?? item.minimumAmount ?? item.minAmount, "0"),
    toAmount: toStringValue(item.toAmount ?? item.maximumAmount ?? item.maxAmount, "0"),
    percentage: toStringValue(item.percentage ?? item.rate ?? item.taxRate, "0"),
  };
}

export function mapTaxSlabToFormData(record: unknown): TaxSlabFormData {
  const item = mapTaxSlabRecord(record);
  return {
    fromAmount: toStringValue(item.fromAmount, "0"),
    toAmount: toStringValue(item.toAmount, "0"),
    percentage: toStringValue(item.percentage, "0"),
  };
}

export function buildTaxSlabPayload(formData: TaxSlabFormData): TaxSlabPayload {
  const fromAmount = Number(formData.fromAmount);
  const toAmount = Number(formData.toAmount);
  const percentage = Number(formData.percentage);

  if (!Number.isFinite(fromAmount) || fromAmount < 0) {
    throw new Error("From amount must be zero or greater.");
  }
  if (!Number.isFinite(toAmount) || toAmount < fromAmount) {
    throw new Error("To amount must be greater than or equal to from amount.");
  }
  if (!Number.isFinite(percentage) || percentage < 0 || percentage > 100) {
    throw new Error("Percentage must be between 0 and 100.");
  }

  return { fromAmount, toAmount, percentage };
}

export async function fetchTaxSlabs(
  params: FetchTaxSlabParams = {},
): Promise<TaxSlabListResponse> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );
  const result = await api.get(request.endpoint, { params: request.params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch tax slabs"));
  const response = normalizeListResponse(result.data);
  return { data: response.records.map(mapTaxSlabRecord), total: response.total };
}

export async function getTaxSlabById(id: string | number): Promise<TaxSlabFormData> {
  const result = await api.get(getEndpoint(id));
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch tax slab"));
  return mapTaxSlabToFormData(result.data);
}

export async function createTaxSlab(data: TaxSlabPayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to create tax slab"));
  return result.data;
}

export async function updateTaxSlab(id: string | number, data: TaxSlabPayload) {
  const result = await api.put(getEndpoint(id), data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to update tax slab"));
  return result.data;
}

export async function deleteTaxSlab(id: string | number) {
  const result = await api.delete(getEndpoint(id));
  if (!result.success) throw new Error(formatApiError(result, "Failed to delete tax slab"));
  return result.data;
}
