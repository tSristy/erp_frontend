import { api } from "@/utils/api.service";
import type {
  FetchLeaveTypeParams,
  LeaveTypeData,
  LeaveTypeFormData,
  LeaveTypeListResponse,
  LeaveTypePayload,
} from "@/types/hr/leave-type";
import type { HrSelectOption } from "@/types/hr/hr";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

type UnknownRecord = Record<string, unknown>;
const BASE_PATH = "/api/v1/hr/leave-types";

export const emptyLeaveTypeFormData: LeaveTypeFormData = {
  name: "",
  description: "",
  days: "0",
  type: "",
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
    payload.totalElements ?? payload.totalRecords ?? payload.totalItems ?? payload.total ??
    root.totalElements ?? root.totalRecords ?? root.totalItems ?? root.total ?? records.length;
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

function getEndpoint(id: string | number) {
  const value = String(id).trim();
  if (!value) throw new Error("Leave type ID is required.");
  return `${BASE_PATH}/${encodeURIComponent(value)}`;
}

export function mapLeaveTypeRecord(record: unknown): LeaveTypeData {
  const item = getObject(record) ?? {};
  return {
    id: toStringValue(item.id),
    name: toStringValue(item.name ?? item.leaveTypeName),
    description: toStringValue(item.description),
    days: toStringValue(item.days ?? item.totalDays ?? item.allocatedDays, "0"),
    type: toStringValue(item.type ?? item.category),
  };
}

export function mapLeaveTypeToFormData(record: unknown): LeaveTypeFormData {
  const item = mapLeaveTypeRecord(record);
  return {
    name: item.name,
    description: item.description,
    days: toStringValue(item.days, "0"),
    type: item.type,
  };
}

export function buildLeaveTypePayload(formData: LeaveTypeFormData): LeaveTypePayload {
  const name = formData.name.trim();
  const type = formData.type.trim();
  const description = formData.description.trim();
  const days = Number(formData.days);

  if (!name) throw new Error("Leave type name is required.");
  if (!type) throw new Error("Leave type category is required.");
  if (!Number.isFinite(days) || days < 0) throw new Error("Days must be zero or greater.");

  return { name, description: description || null, days, type };
}

export async function fetchLeaveTypes(
  params: FetchLeaveTypeParams = {},
): Promise<LeaveTypeListResponse> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );
  const result = await api.get(request.endpoint, { params: request.params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch leave types"));
  const response = normalizeListResponse(result.data);
  return { data: response.records.map(mapLeaveTypeRecord), total: response.total };
}

export async function fetchLeaveTypeOptions(): Promise<HrSelectOption[]> {
  const result = await fetchLeaveTypes({ page: 1, limit: 500 });
  return result.data.map((item) => ({
    value: String(item.id),
    label: item.name || String(item.id),
    meta: [item.type, `${item.days} days`].filter(Boolean).join(" · ") || undefined,
  }));
}

export async function getLeaveTypeById(id: string | number): Promise<LeaveTypeFormData> {
  const result = await api.get(getEndpoint(id));
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch leave type"));
  return mapLeaveTypeToFormData(result.data);
}

export async function createLeaveType(data: LeaveTypePayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to create leave type"));
  return result.data;
}

export async function updateLeaveType(id: string | number, data: LeaveTypePayload) {
  const result = await api.put(getEndpoint(id), data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to update leave type"));
  return result.data;
}

export async function deleteLeaveType(id: string | number) {
  const result = await api.delete(getEndpoint(id));
  if (!result.success) throw new Error(formatApiError(result, "Failed to delete leave type"));
  return result.data;
}
