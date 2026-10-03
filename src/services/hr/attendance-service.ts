import { api } from "@/utils/api.service";
import type {
  AttendanceData,
  AttendanceFormData,
  AttendanceListResponse,
  AttendancePayload,
  FetchAttendanceParams,
} from "@/types/hr/attendance";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

type UnknownRecord = Record<string, unknown>;

const BASE_PATH = "/api/v1/hr/attendances";

export const emptyAttendanceFormData: AttendanceFormData = {
  employeeId: "",
  attendanceDate: "",
  inTime: "",
  outTime: "",
  shiftId: "",
  late: false,
  earlyOut: false,
  absent: false,
  workedHours: "0",
  overtimeHours: "0",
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

function getAttendanceEndpoint(id: string | number) {
  const normalizedId = String(id).trim();
  if (!normalizedId) throw new Error("Attendance ID is required.");
  return `${BASE_PATH}/${encodeURIComponent(normalizedId)}`;
}

function parseOptionalNumber(value: string, label: string): number | undefined {
  const normalized = value.trim();
  if (!normalized) return undefined;

  const parsed = Number(normalized);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new Error(`${label} must be zero or a positive number.`);
  }
  return parsed;
}

export function mapAttendanceRecord(record: unknown): AttendanceData {
  const item = getObject(record) ?? {};
  const employeeValue = item.employee ?? item.employeeId;
  const shiftValue = item.shift ?? item.shiftId;

  return {
    id: toStringValue(item.id),
    employee: readEntityLabel(item.employee ?? item.employeeName ?? item.employeeCode),
    employeeId: readEntityId(item.employeeId ?? employeeValue),
    attendanceDate: toStringValue(item.attendanceDate ?? item.date),
    inTime: toStringValue(item.inTime ?? item.checkIn ?? item.punchIn),
    outTime: toStringValue(item.outTime ?? item.checkOut ?? item.punchOut),
    shift: readEntityLabel(item.shift ?? item.shiftName ?? item.shiftCode),
    shiftId: readEntityId(item.shiftId ?? shiftValue),
    late: toBooleanValue(item.late ?? item.isLate, false),
    earlyOut: toBooleanValue(item.earlyOut ?? item.isEarlyOut, false),
    absent: toBooleanValue(item.absent ?? item.isAbsent, false),
    workedHours: toStringValue(item.workedHours ?? item.totalWorkedHours, "0"),
    overtimeHours: toStringValue(item.overtimeHours ?? item.otHours, "0"),
  };
}

export function mapAttendanceToFormData(record: unknown): AttendanceFormData {
  const attendance = mapAttendanceRecord(record);
  return {
    employeeId: attendance.employeeId ? String(attendance.employeeId) : "",
    attendanceDate: attendance.attendanceDate,
    inTime: attendance.inTime,
    outTime: attendance.outTime,
    shiftId: attendance.shiftId ? String(attendance.shiftId) : "",
    late: attendance.late,
    earlyOut: attendance.earlyOut,
    absent: attendance.absent,
    workedHours: toStringValue(attendance.workedHours, "0"),
    overtimeHours: toStringValue(attendance.overtimeHours, "0"),
  };
}

export function buildAttendancePayload(formData: AttendanceFormData): AttendancePayload {
  const employeeId = Number(formData.employeeId);
  const attendanceDate = formData.attendanceDate.trim();
  const inTime = formData.inTime.trim();
  const outTime = formData.outTime.trim();
  const shiftIdText = formData.shiftId.trim();

  if (!Number.isInteger(employeeId) || employeeId <= 0) {
    throw new Error("Employee is required.");
  }
  if (!attendanceDate) throw new Error("Attendance date is required.");

  let shiftId: number | undefined;
  if (shiftIdText) {
    const parsedShiftId = Number(shiftIdText);
    if (!Number.isInteger(parsedShiftId) || parsedShiftId <= 0) {
      throw new Error("Shift must be a valid backend record.");
    }
    shiftId = parsedShiftId;
  }

  const workedHours = parseOptionalNumber(formData.workedHours, "Worked hours");
  const overtimeHours = parseOptionalNumber(formData.overtimeHours, "Overtime hours");

  return {
    employeeId,
    attendanceDate,
    ...(inTime ? { inTime } : {}),
    ...(outTime ? { outTime } : {}),
    ...(shiftId !== undefined ? { shiftId } : {}),
    late: formData.late,
    earlyOut: formData.earlyOut,
    absent: formData.absent,
    ...(workedHours !== undefined ? { workedHours } : {}),
    ...(overtimeHours !== undefined ? { overtimeHours } : {}),
  };
}

export async function fetchAttendances(
  params: FetchAttendanceParams = {},
): Promise<AttendanceListResponse> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch attendances"));
  }

  const response = normalizeListResponse(result.data);
  return {
    data: response.records.map(mapAttendanceRecord),
    total: response.total,
  };
}

export async function getAttendanceById(id: string | number): Promise<AttendanceFormData> {
  const result = await api.get(getAttendanceEndpoint(id));
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch attendance"));
  }
  return mapAttendanceToFormData(result.data);
}

export async function createAttendance(data: AttendancePayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to create attendance"));
  }
  return result.data;
}

export async function updateAttendance(id: string | number, data: AttendancePayload) {
  const result = await api.put(getAttendanceEndpoint(id), data);
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to update attendance"));
  }
  return result.data;
}

export async function deleteAttendance(id: string | number) {
  const result = await api.delete(getAttendanceEndpoint(id));
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to delete attendance"));
  }
  return result.data;
}
