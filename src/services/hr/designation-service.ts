import { api } from "@/utils/api.service";
import type {
  DesignationData,
  DesignationFormData,
  DesignationPayload,
  FetchDesignationParams,
} from "@/types/hr/designation";
import type { HrListResponse, HrSelectOption } from "@/types/hr/hr";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

type UnknownRecord = Record<string, unknown>;

const BASE_PATH = "/api/v1/hr/designations";

export const emptyDesignationFormData: DesignationFormData = {
  code: "",
  name: "",
  grade: "",
};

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

function normalizeListResponse(data: unknown): { records: unknown[]; total: number } {
  if (Array.isArray(data)) return { records: data, total: data.length };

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

function getDesignationEndpoint(id: string | number) {
  const normalizedId = String(id).trim();
  if (!normalizedId) throw new Error("Designation ID is required.");
  return `${BASE_PATH}/${encodeURIComponent(normalizedId)}`;
}

export function mapDesignationRecord(record: unknown): DesignationData {
  const item = getObject(record) ?? {};

  return {
    id: toStringValue(item.id),
    code: toStringValue(item.code),
    name: toStringValue(item.name),
    grade: toStringValue(item.grade),
  };
}

export function mapDesignationToFormData(record: unknown): DesignationFormData {
  const item = mapDesignationRecord(record);
  return {
    code: item.code,
    name: item.name,
    grade: item.grade,
  };
}

export function buildDesignationPayload(formData: DesignationFormData): DesignationPayload {
  const code = formData.code.trim();
  const name = formData.name.trim();
  const grade = formData.grade.trim();

  if (!code) throw new Error("Designation code is required.");
  if (!name) throw new Error("Designation name is required.");

  return {
    code,
    name,
    ...(grade ? { grade } : {}),
  };
}

export async function fetchDesignations(
  params: FetchDesignationParams = {},
): Promise<HrListResponse<DesignationData>> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch designations"));
  }

  const response = normalizeListResponse(result.data);
  return {
    data: response.records.map(mapDesignationRecord),
    total: response.total,
  };
}

export async function fetchDesignationOptions(): Promise<HrSelectOption[]> {
  const result = await fetchDesignations({ page: 1, limit: 500 });
  return result.data.map((designation) => ({
    value: String(designation.id),
    label: designation.name || designation.code || String(designation.id),
    meta: [designation.code, designation.grade].filter(Boolean).join(" · ") || undefined,
  }));
}

export async function getDesignationById(id: string | number): Promise<DesignationFormData> {
  const result = await api.get(getDesignationEndpoint(id));
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch designation"));
  }
  return mapDesignationToFormData(result.data);
}

export async function createDesignation(data: DesignationPayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to create designation"));
  }
  return result.data;
}

export async function updateDesignation(id: string | number, data: DesignationPayload) {
  const result = await api.put(getDesignationEndpoint(id), data);
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to update designation"));
  }
  return result.data;
}

export async function deleteDesignation(id: string | number) {
  const result = await api.delete(getDesignationEndpoint(id));
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to delete designation"));
  }
  return result.data;
}
