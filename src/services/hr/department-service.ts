import { api } from "@/utils/api.service";
import type {
  DepartmentData,
  DepartmentFormData,
  DepartmentPayload,
  FetchDepartmentParams,
} from "@/types/hr/department";
import type { HrListResponse, HrSelectOption } from "@/types/hr/hr";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

type UnknownRecord = Record<string, unknown>;

const BASE_PATH = "/api/v1/hr/departments";

export const emptyDepartmentFormData: DepartmentFormData = {
  code: "",
  name: "",
  description: "",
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

function getDepartmentEndpoint(id: string | number) {
  const normalizedId = String(id).trim();
  if (!normalizedId) throw new Error("Department ID is required.");
  return `${BASE_PATH}/${encodeURIComponent(normalizedId)}`;
}

export function mapDepartmentRecord(record: unknown): DepartmentData {
  const item = getObject(record) ?? {};

  return {
    id: toStringValue(item.id),
    code: toStringValue(item.code),
    name: toStringValue(item.name),
    description: toStringValue(item.description),
  };
}

export function mapDepartmentToFormData(record: unknown): DepartmentFormData {
  const item = mapDepartmentRecord(record);
  return {
    code: item.code,
    name: item.name,
    description: item.description,
  };
}

export function buildDepartmentPayload(formData: DepartmentFormData): DepartmentPayload {
  const code = formData.code.trim();
  const name = formData.name.trim();
  const description = formData.description.trim();

  if (!code) throw new Error("Department code is required.");
  if (!name) throw new Error("Department name is required.");

  return {
    code,
    name,
    ...(description ? { description } : {}),
  };
}

export async function fetchDepartments(
  params: FetchDepartmentParams = {},
): Promise<HrListResponse<DepartmentData>> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch departments"));
  }

  const response = normalizeListResponse(result.data);
  return {
    data: response.records.map(mapDepartmentRecord),
    total: response.total,
  };
}

export async function fetchDepartmentOptions(): Promise<HrSelectOption[]> {
  const result = await fetchDepartments({ page: 1, limit: 500 });
  return result.data.map((department) => ({
    value: String(department.id),
    label: department.name || department.code || String(department.id),
    meta: department.code || undefined,
  }));
}

export async function getDepartmentById(id: string | number): Promise<DepartmentFormData> {
  const result = await api.get(getDepartmentEndpoint(id));
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch department"));
  }
  return mapDepartmentToFormData(result.data);
}

export async function createDepartment(data: DepartmentPayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to create department"));
  }
  return result.data;
}

export async function updateDepartment(id: string | number, data: DepartmentPayload) {
  const result = await api.put(getDepartmentEndpoint(id), data);
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to update department"));
  }
  return result.data;
}

export async function deleteDepartment(id: string | number) {
  const result = await api.delete(getDepartmentEndpoint(id));
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to delete department"));
  }
  return result.data;
}
