import { api } from "@/utils/api.service";
import type {
  FetchLeaveBalanceParams,
  LeaveBalanceData,
  LeaveBalanceFormData,
  LeaveBalanceListResponse,
  LeaveBalancePayload,
} from "@/types/hr/leave-balance";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

type UnknownRecord = Record<string, unknown>;
const BASE_PATH = "/api/v1/hr/leave-balances";

export const emptyLeaveBalanceFormData: LeaveBalanceFormData = {
  employeeId: "",
  leaveTypeId: "",
  totalDays: "0",
  usedDays: "0",
  remainingDays: "0",
  balanceDate: "",
};

function getObject(value: unknown): UnknownRecord | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as UnknownRecord) : null;
}
function toStringValue(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;
  return String(value);
}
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
  const root = getObject(data) ?? {};
  const payload = getObject(root.data) ?? root;
  const records =
    (Array.isArray(payload.content) && payload.content) ||
    (Array.isArray(payload.records) && payload.records) ||
    (Array.isArray(payload.items) && payload.items) ||
    (Array.isArray(payload.results) && payload.results) ||
    (Array.isArray(payload.data) && payload.data) || [];
  const rawTotal = payload.totalElements ?? payload.totalRecords ?? payload.totalItems ?? payload.total ?? root.totalElements ?? root.totalRecords ?? root.totalItems ?? root.total ?? records.length;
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
  if (!value) throw new Error("Leave balance ID is required.");
  return `${BASE_PATH}/${encodeURIComponent(value)}`;
}
function parsePositiveId(value: string, label: string) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new Error(`${label} is required.`);
  return id;
}
function parseNonNegative(value: string, label: string) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) throw new Error(`${label} must be zero or greater.`);
  return number;
}

export function mapLeaveBalanceRecord(record: unknown): LeaveBalanceData {
  const item = getObject(record) ?? {};
  const employeeValue = item.employee ?? item.employeeId;
  const leaveTypeValue = item.leaveType ?? item.leaveTypeId;
  return {
    id: toStringValue(item.id),
    employeeId: readEntityId(item.employeeId ?? employeeValue),
    employee: readEntityLabel(item.employee ?? item.employeeName ?? item.employeeCode),
    leaveTypeId: readEntityId(item.leaveTypeId ?? leaveTypeValue),
    leaveType: readEntityLabel(item.leaveType ?? item.leaveTypeName ?? item.leaveTypeCode),
    totalDays: toStringValue(item.totalDays ?? item.allocatedDays, "0"),
    usedDays: toStringValue(item.usedDays ?? item.consumedDays, "0"),
    remainingDays: toStringValue(item.remainingDays ?? item.balanceDays, "0"),
    balanceDate: toStringValue(item.balanceDate ?? item.asOfDate),
  };
}

export function mapLeaveBalanceToFormData(record: unknown): LeaveBalanceFormData {
  const item = mapLeaveBalanceRecord(record);
  return {
    employeeId: item.employeeId === null ? "" : String(item.employeeId),
    leaveTypeId: item.leaveTypeId === null ? "" : String(item.leaveTypeId),
    totalDays: toStringValue(item.totalDays, "0"),
    usedDays: toStringValue(item.usedDays, "0"),
    remainingDays: toStringValue(item.remainingDays, "0"),
    balanceDate: item.balanceDate.slice(0, 10),
  };
}

export function buildLeaveBalancePayload(formData: LeaveBalanceFormData): LeaveBalancePayload {
  const employeeId = parsePositiveId(formData.employeeId, "Employee");
  const leaveTypeId = parsePositiveId(formData.leaveTypeId, "Leave type");
  const totalDays = parseNonNegative(formData.totalDays, "Total days");
  const usedDays = parseNonNegative(formData.usedDays, "Used days");
  const remainingDays = parseNonNegative(formData.remainingDays, "Remaining days");
  const balanceDate = formData.balanceDate.trim();
  if (!balanceDate) throw new Error("Balance date is required.");
  return { employeeId, leaveTypeId, totalDays, usedDays, remainingDays, balanceDate };
}

export async function fetchLeaveBalances(params: FetchLeaveBalanceParams = {}): Promise<LeaveBalanceListResponse> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );
  const result = await api.get(request.endpoint, { params: request.params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch leave balances"));
  const response = normalizeListResponse(result.data);
  return { data: response.records.map(mapLeaveBalanceRecord), total: response.total };
}
export async function getLeaveBalanceById(id: string | number): Promise<LeaveBalanceFormData> {
  const result = await api.get(getEndpoint(id));
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch leave balance"));
  return mapLeaveBalanceToFormData(result.data);
}
export async function createLeaveBalance(data: LeaveBalancePayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to create leave balance"));
  return result.data;
}
export async function updateLeaveBalance(id: string | number, data: LeaveBalancePayload) {
  const result = await api.put(getEndpoint(id), data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to update leave balance"));
  return result.data;
}
export async function deleteLeaveBalance(id: string | number) {
  const result = await api.delete(getEndpoint(id));
  if (!result.success) throw new Error(formatApiError(result, "Failed to delete leave balance"));
  return result.data;
}
