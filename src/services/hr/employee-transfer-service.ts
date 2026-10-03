import { api } from "@/utils/api.service";
import type {
  EmployeeTransferData,
  EmployeeTransferFormData,
  EmployeeTransferListResponse,
  EmployeeTransferPayload,
  FetchEmployeeTransferParams,
} from "@/types/hr/employee-transfer";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

type UnknownRecord = Record<string, unknown>;
const BASE_PATH = "/api/v1/hr/employee-transfers";

export const emptyEmployeeTransferFormData: EmployeeTransferFormData = {
  employeeId: "",
  previousBranchId: "",
  newBranchId: "",
  previousDepartmentId: "",
  newDepartmentId: "",
  transferDate: "",
  remarks: "",
};

function getObject(value: unknown): UnknownRecord | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as UnknownRecord) : null;
}
function toStringValue(value: unknown, fallback = "") { if (value === null || value === undefined) return fallback; return String(value); }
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
function getEndpoint(id: string | number) { const value = String(id).trim(); if (!value) throw new Error("Employee transfer ID is required."); return `${BASE_PATH}/${encodeURIComponent(value)}`; }
function parseRequiredId(value: string, label: string) { const id = Number(value); if (!Number.isInteger(id) || id <= 0) throw new Error(`${label} is required.`); return id; }

export function mapEmployeeTransferRecord(record: unknown): EmployeeTransferData {
  const item = getObject(record) ?? {};
  const employeeValue = item.employee ?? item.employeeId;
  const previousBranchValue = item.previousBranch ?? item.previousBranchId;
  const newBranchValue = item.newBranch ?? item.newBranchId;
  const previousDepartmentValue = item.previousDepartment ?? item.previousDepartmentId;
  const newDepartmentValue = item.newDepartment ?? item.newDepartmentId;
  return {
    id: toStringValue(item.id),
    employeeId: readEntityId(item.employeeId ?? employeeValue),
    employee: readEntityLabel(item.employee ?? item.employeeName ?? item.employeeCode),
    previousBranchId: readEntityId(item.previousBranchId ?? previousBranchValue),
    previousBranch: readEntityLabel(item.previousBranch ?? item.previousBranchName ?? item.previousBranchCode),
    newBranchId: readEntityId(item.newBranchId ?? newBranchValue),
    newBranch: readEntityLabel(item.newBranch ?? item.newBranchName ?? item.newBranchCode),
    previousDepartmentId: readEntityId(item.previousDepartmentId ?? previousDepartmentValue),
    previousDepartment: readEntityLabel(item.previousDepartment ?? item.previousDepartmentName ?? item.previousDepartmentCode),
    newDepartmentId: readEntityId(item.newDepartmentId ?? newDepartmentValue),
    newDepartment: readEntityLabel(item.newDepartment ?? item.newDepartmentName ?? item.newDepartmentCode),
    transferDate: toStringValue(item.transferDate ?? item.date),
    remarks: toStringValue(item.remarks ?? item.remark),
  };
}
export function mapEmployeeTransferToFormData(record: unknown): EmployeeTransferFormData {
  const item = mapEmployeeTransferRecord(record);
  return {
    employeeId: item.employeeId ? String(item.employeeId) : "",
    previousBranchId: item.previousBranchId ? String(item.previousBranchId) : "",
    newBranchId: item.newBranchId ? String(item.newBranchId) : "",
    previousDepartmentId: item.previousDepartmentId ? String(item.previousDepartmentId) : "",
    newDepartmentId: item.newDepartmentId ? String(item.newDepartmentId) : "",
    transferDate: item.transferDate,
    remarks: item.remarks,
  };
}
export function buildEmployeeTransferPayload(formData: EmployeeTransferFormData): EmployeeTransferPayload {
  const employeeId = parseRequiredId(formData.employeeId, "Employee");
  const previousBranchId = parseRequiredId(formData.previousBranchId, "Previous branch");
  const newBranchId = parseRequiredId(formData.newBranchId, "New branch");
  const previousDepartmentId = parseRequiredId(formData.previousDepartmentId, "Previous department");
  const newDepartmentId = parseRequiredId(formData.newDepartmentId, "New department");
  const transferDate = formData.transferDate.trim();
  const remarks = formData.remarks.trim();
  if (previousBranchId === newBranchId && previousDepartmentId === newDepartmentId) throw new Error("New branch or department must be different from the previous assignment.");
  if (!transferDate) throw new Error("Transfer date is required.");
  return { employeeId, previousBranchId, newBranchId, previousDepartmentId, newDepartmentId, transferDate, remarks: remarks || null };
}
export async function fetchEmployeeTransfers(params: FetchEmployeeTransferParams = {}): Promise<EmployeeTransferListResponse> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );
  const result = await api.get(request.endpoint, { params: request.params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch employee transfers"));
  const response = normalizeListResponse(result.data);
  return { data: response.records.map(mapEmployeeTransferRecord), total: response.total };
}
export async function getEmployeeTransferById(id: string | number): Promise<EmployeeTransferFormData> { const result = await api.get(getEndpoint(id)); if (!result.success) throw new Error(formatApiError(result, "Failed to fetch employee transfer")); return mapEmployeeTransferToFormData(result.data); }
export async function createEmployeeTransfer(data: EmployeeTransferPayload) { const result = await api.post(BASE_PATH, data); if (!result.success) throw new Error(formatApiError(result, "Failed to create employee transfer")); return result.data; }
export async function updateEmployeeTransfer(id: string | number, data: EmployeeTransferPayload) { const result = await api.put(getEndpoint(id), data); if (!result.success) throw new Error(formatApiError(result, "Failed to update employee transfer")); return result.data; }
export async function deleteEmployeeTransfer(id: string | number) { const result = await api.delete(getEndpoint(id)); if (!result.success) throw new Error(formatApiError(result, "Failed to delete employee transfer")); return result.data; }
