import { api } from "@/utils/api.service";
import type {
  EmployeeRosterData,
  EmployeeRosterFormData,
  EmployeeRosterListResponse,
  EmployeeRosterPayload,
  FetchEmployeeRosterParams,
} from "@/types/hr/employee-roster";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

type UnknownRecord = Record<string, unknown>;
const BASE_PATH = "/api/v1/hr/employee-rosters";

export const emptyEmployeeRosterFormData: EmployeeRosterFormData = {
  employeeId: "",
  dutyDate: "",
  shiftId: "",
  holiday: false,
  weeklyOff: false,
};

function getObject(value: unknown): UnknownRecord | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as UnknownRecord) : null;
}
function toStringValue(value: unknown, fallback = "") { if (value === null || value === undefined) return fallback; return String(value); }
function toBooleanValue(value: unknown, fallback = false) {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (["true", "1", "yes"].includes(normalized)) return true;
    if (["false", "0", "no"].includes(normalized)) return false;
  }
  return fallback;
}
function toApiPage(page: number | undefined) { return Math.max(0, (page ?? 1) - 1); }
function readEntityId(value: unknown): string | number | null {
  const nested = getObject(value); const candidate = nested?.id ?? nested?.value ?? value;
  if (candidate === null || candidate === undefined || String(candidate).trim() === "") return null;
  return typeof candidate === "number" ? candidate : String(candidate);
}
function readEntityLabel(value: unknown): string {
  const nested = getObject(value);
  if (nested) return toStringValue(nested.fullName ?? nested.name ?? nested.employeeCode ?? nested.code ?? nested.label);
  return typeof value === "string" ? value : "";
}
function normalizeListResponse(data: unknown): { records: unknown[]; total: number } {
  if (Array.isArray(data)) return { records: data, total: data.length };
  const root = getObject(data) ?? {}; const payload = getObject(root.data) ?? root;
  const records = (Array.isArray(payload.content) && payload.content) || (Array.isArray(payload.records) && payload.records) || (Array.isArray(payload.items) && payload.items) || (Array.isArray(payload.data) && payload.data) || [];
  const rawTotal = payload.totalElements ?? payload.totalItems ?? payload.total ?? root.totalElements ?? root.totalItems ?? root.total ?? records.length;
  const total = Number(rawTotal); return { records, total: Number.isFinite(total) ? total : records.length };
}
function formatApiError(result: { message?: string; error?: unknown }, fallback: string) {
  if (typeof result.error === "string" && result.error.trim()) return `${fallback}: ${result.error}`;
  if (result.error && typeof result.error === "object") { const error = result.error as UnknownRecord; const detail = error.message ?? error.error ?? error.detail; if (detail) return `${fallback}: ${String(detail)}`; }
  return result.message || fallback;
}
function getEndpoint(id: string | number) { const value = String(id).trim(); if (!value) throw new Error("Employee roster ID is required."); return `${BASE_PATH}/${encodeURIComponent(value)}`; }

export function mapEmployeeRosterRecord(record: unknown): EmployeeRosterData {
  const item = getObject(record) ?? {};
  const employeeValue = item.employee ?? item.employeeId;
  const shiftValue = item.shift ?? item.shiftId;
  return {
    id: toStringValue(item.id),
    employeeId: readEntityId(item.employeeId ?? employeeValue),
    employee: readEntityLabel(item.employee ?? item.employeeName ?? item.employeeCode),
    dutyDate: toStringValue(item.dutyDate ?? item.rosterDate ?? item.date),
    shiftId: readEntityId(item.shiftId ?? shiftValue),
    shift: readEntityLabel(item.shift ?? item.shiftName ?? item.shiftCode),
    holiday: toBooleanValue(item.holiday ?? item.isHoliday, false),
    weeklyOff: toBooleanValue(item.weeklyOff ?? item.isWeeklyOff, false),
  };
}
export function mapEmployeeRosterToFormData(record: unknown): EmployeeRosterFormData {
  const item = mapEmployeeRosterRecord(record);
  return {
    employeeId: item.employeeId ? String(item.employeeId) : "",
    dutyDate: item.dutyDate,
    shiftId: item.shiftId ? String(item.shiftId) : "",
    holiday: item.holiday,
    weeklyOff: item.weeklyOff,
  };
}
export function buildEmployeeRosterPayload(formData: EmployeeRosterFormData): EmployeeRosterPayload {
  const employeeId = Number(formData.employeeId);
  const shiftId = Number(formData.shiftId);
  const dutyDate = formData.dutyDate.trim();
  if (!Number.isInteger(employeeId) || employeeId <= 0) throw new Error("Employee is required.");
  if (!dutyDate) throw new Error("Duty date is required.");
  if (!Number.isInteger(shiftId) || shiftId <= 0) throw new Error("Shift is required.");
  return { employeeId, dutyDate, shiftId, holiday: formData.holiday, weeklyOff: formData.weeklyOff };
}
export async function fetchEmployeeRosters(params: FetchEmployeeRosterParams = {}): Promise<EmployeeRosterListResponse> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );
  const result = await api.get(request.endpoint, { params: request.params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch employee rosters"));
  const response = normalizeListResponse(result.data);
  return { data: response.records.map(mapEmployeeRosterRecord), total: response.total };
}
export async function getEmployeeRosterById(id: string | number): Promise<EmployeeRosterFormData> { const result = await api.get(getEndpoint(id)); if (!result.success) throw new Error(formatApiError(result, "Failed to fetch employee roster")); return mapEmployeeRosterToFormData(result.data); }
export async function createEmployeeRoster(data: EmployeeRosterPayload) { const result = await api.post(BASE_PATH, data); if (!result.success) throw new Error(formatApiError(result, "Failed to create employee roster")); return result.data; }
export async function updateEmployeeRoster(id: string | number, data: EmployeeRosterPayload) { const result = await api.put(getEndpoint(id), data); if (!result.success) throw new Error(formatApiError(result, "Failed to update employee roster")); return result.data; }
export async function deleteEmployeeRoster(id: string | number) { const result = await api.delete(getEndpoint(id)); if (!result.success) throw new Error(formatApiError(result, "Failed to delete employee roster")); return result.data; }
