import { api } from "@/utils/api.service";
import type { HrSelectOption } from "@/types/hr/hr";
import type { FetchShiftParams, ShiftData, ShiftFormData, ShiftListResponse, ShiftPayload } from "@/types/hr/shift";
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
    (Array.isArray(payload.data) && payload.data) || [];
  const rawTotal = payload.totalElements ?? payload.totalRecords ?? payload.totalItems ?? payload.total ??
    root.totalElements ?? root.totalRecords ?? root.totalItems ?? root.total ?? records.length;
  const total = Number(rawTotal);
  return { records, total: Number.isFinite(total) ? total : records.length };
}

function formatApiError(result: { status?: number; message?: string; error?: unknown }, fallback: string) {
  if (typeof result.error === "string" && result.error.trim()) return `${fallback}: ${result.error}`;
  if (result.error && typeof result.error === "object") {
    const error = result.error as UnknownRecord;
    const detail = error.message ?? error.error ?? error.detail;
    if (detail) return `${fallback}: ${String(detail)}`;
  }
  return result.message || fallback;
}

const BASE_PATH = "/api/v1/hr/shifts";

export const emptyShiftFormData: ShiftFormData = { code: "", name: "", inTime: "", outTime: "", graceMinutes: "0" };

function getEndpoint(id: string | number) {
  const value = String(id).trim();
  if (!value) throw new Error("Shift ID is required.");
  return `${BASE_PATH}/${encodeURIComponent(value)}`;
}

export function mapShiftRecord(record: unknown): ShiftData {
  const item = getObject(record) ?? {};
  return {
    id: toStringValue(item.id),
    code: toStringValue(item.code ?? item.shiftCode),
    name: toStringValue(item.name ?? item.shiftName),
    inTime: toStringValue(item.inTime ?? item.startTime),
    outTime: toStringValue(item.outTime ?? item.endTime),
    graceMinutes: toStringValue(item.graceMinutes ?? item.gracePeriodMinutes, "0"),
  };
}

export function mapShiftToFormData(record: unknown): ShiftFormData {
  const item = mapShiftRecord(record);
  return { code: item.code, name: item.name, inTime: item.inTime, outTime: item.outTime, graceMinutes: String(item.graceMinutes ?? "0") };
}

export function buildShiftPayload(formData: ShiftFormData): ShiftPayload {
  const code = formData.code.trim();
  const name = formData.name.trim();
  const inTime = formData.inTime.trim();
  const outTime = formData.outTime.trim();
  const graceMinutes = Number(formData.graceMinutes);
  if (!code) throw new Error("Shift code is required.");
  if (!name) throw new Error("Shift name is required.");
  if (!inTime) throw new Error("In time is required.");
  if (!outTime) throw new Error("Out time is required.");
  if (!Number.isInteger(graceMinutes) || graceMinutes < 0) throw new Error("Grace minutes must be zero or a positive whole number.");
  return { code, name, inTime, outTime, graceMinutes };
}

export async function fetchShifts(params: FetchShiftParams = {}): Promise<ShiftListResponse> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );
  const result = await api.get(request.endpoint, { params: request.params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch shifts"));
  const response = normalizeListResponse(result.data);
  return { data: response.records.map(mapShiftRecord), total: response.total };
}

export async function fetchShiftOptions(): Promise<HrSelectOption[]> {
  const result = await fetchShifts({ page: 1, limit: 500 });
  return result.data.map((shift) => ({
    value: String(shift.id),
    label: shift.name || shift.code || String(shift.id),
    meta: [shift.code, shift.inTime && shift.outTime ? `${shift.inTime} - ${shift.outTime}` : ""].filter(Boolean).join(" · ") || undefined,
  }));
}

export async function getShiftById(id: string | number): Promise<ShiftFormData> {
  const result = await api.get(getEndpoint(id));
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch shift"));
  return mapShiftToFormData(result.data);
}
export async function createShift(data: ShiftPayload) { const result = await api.post(BASE_PATH, data); if (!result.success) throw new Error(formatApiError(result, "Failed to create shift")); return result.data; }
export async function updateShift(id: string | number, data: ShiftPayload) { const result = await api.put(getEndpoint(id), data); if (!result.success) throw new Error(formatApiError(result, "Failed to update shift")); return result.data; }
export async function deleteShift(id: string | number) { const result = await api.delete(getEndpoint(id)); if (!result.success) throw new Error(formatApiError(result, "Failed to delete shift")); return result.data; }
