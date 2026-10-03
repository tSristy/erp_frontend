import { api } from "@/utils/api.service";
import type {
  FetchLeaveApplicationParams,
  LeaveApplicationData,
  LeaveApplicationFormData,
  LeaveApplicationListResponse,
  LeaveApplicationPayload,
} from "@/types/hr/leave-application";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

type UnknownRecord = Record<string, unknown>;
const BASE_PATH = "/api/v1/hr/leave-applications";

export const emptyLeaveApplicationFormData: LeaveApplicationFormData = {
  employeeId: "",
  leaveTypeId: "",
  fromDate: "",
  toDate: "",
  days: "0",
  reason: "",
  status: "Pending",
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

function readEntityId(value: unknown): string | number | null {
  const nested = getObject(value);
  const candidate = nested?.id ?? nested?.value ?? value;
  if (candidate === null || candidate === undefined || String(candidate).trim() === "") return null;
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
    payload.totalElements ?? payload.totalRecords ?? payload.totalItems ?? payload.total ??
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

function getEndpoint(id: string | number) {
  const value = String(id).trim();
  if (!value) throw new Error("Leave application ID is required.");
  return `${BASE_PATH}/${encodeURIComponent(value)}`;
}

function parsePositiveId(value: string, label: string) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new Error(`${label} is required.`);
  return id;
}

function parseDateOnlyUtc(value: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const timestamp = Date.UTC(year, month - 1, day);
  const date = new Date(timestamp);

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return timestamp;
}

export function calculateInclusiveLeaveDays(fromDate: string, toDate: string): number {
  const from = parseDateOnlyUtc(fromDate);
  const to = parseDateOnlyUtc(toDate);

  if (from === null || to === null || to < from) return 0;

  const millisecondsPerDay = 24 * 60 * 60 * 1000;
  return Math.floor((to - from) / millisecondsPerDay) + 1;
}

export function mapLeaveApplicationRecord(record: unknown): LeaveApplicationData {
  const item = getObject(record) ?? {};
  const employeeValue = item.employee ?? item.employeeId;
  const leaveTypeValue = item.leaveType ?? item.leaveTypeId;
  return {
    id: toStringValue(item.id),
    employeeId: readEntityId(item.employeeId ?? employeeValue),
    employee: readEntityLabel(item.employee ?? item.employeeName ?? item.employeeCode),
    leaveTypeId: readEntityId(item.leaveTypeId ?? leaveTypeValue),
    leaveType: readEntityLabel(item.leaveType ?? item.leaveTypeName ?? item.leaveTypeCode),
    fromDate: toStringValue(item.fromDate ?? item.startDate),
    toDate: toStringValue(item.toDate ?? item.endDate),
    days: toStringValue(item.days ?? item.totalDays, "0"),
    reason: toStringValue(item.reason ?? item.remarks),
    status: toStringValue(item.status, "Pending"),
  };
}

export function mapLeaveApplicationToFormData(record: unknown): LeaveApplicationFormData {
  const item = mapLeaveApplicationRecord(record);
  return {
    employeeId: item.employeeId === null ? "" : String(item.employeeId),
    leaveTypeId: item.leaveTypeId === null ? "" : String(item.leaveTypeId),
    fromDate: item.fromDate.slice(0, 10),
    toDate: item.toDate.slice(0, 10),
    days: toStringValue(item.days, "0"),
    reason: item.reason,
    status: item.status || "Pending",
  };
}

export function buildLeaveApplicationPayload(
  formData: LeaveApplicationFormData,
): LeaveApplicationPayload {
  const employeeId = parsePositiveId(formData.employeeId, "Employee");
  const leaveTypeId = parsePositiveId(formData.leaveTypeId, "Leave type");
  const fromDate = formData.fromDate.trim();
  const toDate = formData.toDate.trim();
  const status = formData.status.trim();
  const reason = formData.reason.trim();

  if (!fromDate) throw new Error("From date is required.");
  if (!toDate) throw new Error("To date is required.");
  if (toDate < fromDate) throw new Error("To date cannot be before from date.");

  const days = calculateInclusiveLeaveDays(fromDate, toDate);
  if (days <= 0) throw new Error("Please select a valid leave date range.");
  if (!status) throw new Error("Status is required.");

  return {
    employeeId,
    leaveTypeId,
    fromDate,
    toDate,
    days,
    reason: reason || null,
    status,
  };
}

export async function fetchLeaveApplications(
  params: FetchLeaveApplicationParams = {},
): Promise<LeaveApplicationListResponse> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );
  const result = await api.get(request.endpoint, { params: request.params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch leave applications"));
  const response = normalizeListResponse(result.data);
  return { data: response.records.map(mapLeaveApplicationRecord), total: response.total };
}

export async function getLeaveApplicationById(id: string | number): Promise<LeaveApplicationFormData> {
  const result = await api.get(getEndpoint(id));
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch leave application"));
  return mapLeaveApplicationToFormData(result.data);
}

export async function createLeaveApplication(data: LeaveApplicationPayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to create leave application"));
  return result.data;
}

export async function updateLeaveApplication(id: string | number, data: LeaveApplicationPayload) {
  const result = await api.put(getEndpoint(id), data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to update leave application"));
  return result.data;
}

export async function deleteLeaveApplication(id: string | number) {
  const result = await api.delete(getEndpoint(id));
  if (!result.success) throw new Error(formatApiError(result, "Failed to delete leave application"));
  return result.data;
}
