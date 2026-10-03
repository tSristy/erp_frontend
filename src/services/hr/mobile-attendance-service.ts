import { api } from "@/utils/api.service";
import type {
  FetchMobileAttendanceParams,
  MobileAttendanceData,
  MobileAttendanceFormData,
  MobileAttendanceListResponse,
  MobileAttendancePayload,
} from "@/types/hr/mobile-attendance";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

type UnknownRecord = Record<string, unknown>;
const BASE_PATH = "/api/v1/hr/mobile-attendances";

export const emptyMobileAttendanceFormData: MobileAttendanceFormData = {
  employeeId: "",
  attendanceTime: "",
  latitude: "",
  longitude: "",
  attendanceType: "",
};

function getObject(value: unknown): UnknownRecord | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as UnknownRecord) : null;
}
function toStringValue(value: unknown, fallback = "") { if (value === null || value === undefined) return fallback; return String(value); }
function toApiPage(page: number | undefined) { return Math.max(0, (page ?? 1) - 1); }
function readEntityId(value: unknown): string | number | null {
  const nested = getObject(value);
  const candidate = nested?.id ?? nested?.value ?? value;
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
function getEndpoint(id: string | number) { const value = String(id).trim(); if (!value) throw new Error("Mobile attendance ID is required."); return `${BASE_PATH}/${encodeURIComponent(value)}`; }
function normalizeDateTimeForInput(value: string) { return value.length >= 19 && value.endsWith(":00") ? value.slice(0, 16) : value; }
function normalizeDateTimeForApi(value: string) { const trimmed = value.trim(); return trimmed.length === 16 ? `${trimmed}:00` : trimmed; }

export function mapMobileAttendanceRecord(record: unknown): MobileAttendanceData {
  const item = getObject(record) ?? {};
  const employeeValue = item.employee ?? item.employeeId;
  return {
    id: toStringValue(item.id),
    employeeId: readEntityId(item.employeeId ?? employeeValue),
    employee: readEntityLabel(item.employee ?? item.employeeName ?? item.employeeCode),
    attendanceTime: toStringValue(item.attendanceTime ?? item.punchTime ?? item.timestamp),
    latitude: toStringValue(item.latitude ?? item.lat),
    longitude: toStringValue(item.longitude ?? item.lng ?? item.lon),
    attendanceType: toStringValue(item.attendanceType ?? item.type ?? item.punchType),
  };
}
export function mapMobileAttendanceToFormData(record: unknown): MobileAttendanceFormData {
  const item = mapMobileAttendanceRecord(record);
  return {
    employeeId: item.employeeId ? String(item.employeeId) : "",
    attendanceTime: normalizeDateTimeForInput(item.attendanceTime),
    latitude: toStringValue(item.latitude),
    longitude: toStringValue(item.longitude),
    attendanceType: item.attendanceType,
  };
}
export function buildMobileAttendancePayload(formData: MobileAttendanceFormData): MobileAttendancePayload {
  const employeeId = Number(formData.employeeId);
  const attendanceTime = normalizeDateTimeForApi(formData.attendanceTime);
  const latitude = Number(formData.latitude);
  const longitude = Number(formData.longitude);
  const attendanceType = formData.attendanceType.trim();
  if (!Number.isInteger(employeeId) || employeeId <= 0) throw new Error("Employee is required.");
  if (!attendanceTime) throw new Error("Attendance time is required.");
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) throw new Error("Latitude must be between -90 and 90.");
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) throw new Error("Longitude must be between -180 and 180.");
  if (!attendanceType) throw new Error("Attendance type is required.");
  return { employeeId, attendanceTime, latitude, longitude, attendanceType };
}
export async function fetchMobileAttendances(params: FetchMobileAttendanceParams = {}): Promise<MobileAttendanceListResponse> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );
  const result = await api.get(request.endpoint, { params: request.params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch mobile attendances"));
  const response = normalizeListResponse(result.data);
  return { data: response.records.map(mapMobileAttendanceRecord), total: response.total };
}
export async function getMobileAttendanceById(id: string | number): Promise<MobileAttendanceFormData> { const result = await api.get(getEndpoint(id)); if (!result.success) throw new Error(formatApiError(result, "Failed to fetch mobile attendance")); return mapMobileAttendanceToFormData(result.data); }
export async function createMobileAttendance(data: MobileAttendancePayload) { const result = await api.post(BASE_PATH, data); if (!result.success) throw new Error(formatApiError(result, "Failed to create mobile attendance")); return result.data; }
export async function updateMobileAttendance(id: string | number, data: MobileAttendancePayload) { const result = await api.put(getEndpoint(id), data); if (!result.success) throw new Error(formatApiError(result, "Failed to update mobile attendance")); return result.data; }
export async function deleteMobileAttendance(id: string | number) { const result = await api.delete(getEndpoint(id)); if (!result.success) throw new Error(formatApiError(result, "Failed to delete mobile attendance")); return result.data; }
