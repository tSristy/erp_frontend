import { api } from "@/utils/api.service";
import type { BiometricRawLogData, BiometricRawLogListResponse, FetchBiometricRawLogParams } from "@/types/hr/biometric-raw-log";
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

function toBooleanValue(value: unknown, fallback: boolean | null = null) {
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
  if (candidate === null || candidate === undefined || String(candidate).trim() === "") return null;
  return typeof candidate === "number" ? candidate : String(candidate);
}

function readEntityLabel(value: unknown): string {
  const nested = getObject(value);
  if (nested) {
    return toStringValue(nested.fullName ?? nested.name ?? nested.employeeCode ?? nested.code ?? nested.label);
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

const BASE_PATH = "/api/v1/hr/biometric-raw-logs";

function stringifyRaw(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  try { return JSON.stringify(value); } catch { return String(value); }
}

export function mapBiometricRawLogRecord(record: unknown): BiometricRawLogData {
  const item = getObject(record) ?? {};
  const deviceValue = item.device ?? item.biometricDevice ?? item.deviceId;
  const employeeValue = item.employee ?? item.employeeId;
  return {
    id: toStringValue(item.id),
    deviceId: readEntityId(item.deviceId ?? item.biometricDeviceId ?? deviceValue),
    device: readEntityLabel(item.device ?? item.biometricDevice ?? item.deviceName ?? item.deviceCode),
    employeeId: readEntityId(item.employeeId ?? employeeValue),
    employee: readEntityLabel(item.employee ?? item.employeeName ?? item.employeeCode),
    deviceUserId: toStringValue(item.deviceUserId ?? item.userId ?? item.enrollId ?? item.pin),
    logTime: toStringValue(item.logTime ?? item.attendanceTime ?? item.punchTime ?? item.timestamp ?? item.eventTime ?? item.createdAt),
    punchType: toStringValue(item.punchType ?? item.attendanceType ?? item.eventType ?? item.type),
    verifyMode: toStringValue(item.verifyMode ?? item.verificationMode ?? item.verifyType),
    processed: toBooleanValue(item.processed ?? item.isProcessed, null),
    rawData: stringifyRaw(item.rawData ?? item.rawLog ?? item.payload ?? item.data),
  };
}

export async function fetchBiometricRawLogs(params: FetchBiometricRawLogParams = {}): Promise<BiometricRawLogListResponse> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );
  const result = await api.get(request.endpoint, { params: request.params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch biometric raw logs"));
  const response = normalizeListResponse(result.data);
  return { data: response.records.map(mapBiometricRawLogRecord), total: response.total };
}
