import { api } from "@/utils/api.service";
import type { EmployeeConfirmationData, EmployeeConfirmationFormData, EmployeeConfirmationListResponse, EmployeeConfirmationPayload, FetchEmployeeConfirmationParams } from "@/types/hr/employee-confirmation";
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

const BASE_PATH = "/api/v1/hr/employee-confirmations";
export const emptyEmployeeConfirmationFormData: EmployeeConfirmationFormData = { employeeId: "", confirmationDate: "", status: "Pending", remarks: "" };
function getEndpoint(id: string | number) { const value = String(id).trim(); if (!value) throw new Error("Employee confirmation ID is required."); return `${BASE_PATH}/${encodeURIComponent(value)}`; }
export function mapEmployeeConfirmationRecord(record: unknown): EmployeeConfirmationData {
  const item = getObject(record) ?? {};
  const employeeValue = item.employee ?? item.employeeId;
  return { id: toStringValue(item.id), employeeId: readEntityId(item.employeeId ?? employeeValue), employee: readEntityLabel(item.employee ?? item.employeeName ?? item.employeeCode), confirmationDate: toStringValue(item.confirmationDate ?? item.date), status: toStringValue(item.status), remarks: toStringValue(item.remarks ?? item.remark) };
}
export function mapEmployeeConfirmationToFormData(record: unknown): EmployeeConfirmationFormData { const item = mapEmployeeConfirmationRecord(record); return { employeeId: item.employeeId ? String(item.employeeId) : "", confirmationDate: item.confirmationDate, status: item.status || "Pending", remarks: item.remarks }; }
export function buildEmployeeConfirmationPayload(formData: EmployeeConfirmationFormData): EmployeeConfirmationPayload {
  const employeeId = Number(formData.employeeId); const confirmationDate = formData.confirmationDate.trim(); const status = formData.status.trim(); const remarks = formData.remarks.trim();
  if (!Number.isInteger(employeeId) || employeeId <= 0) throw new Error("Employee is required.");
  if (!confirmationDate) throw new Error("Confirmation date is required.");
  if (!status) throw new Error("Status is required.");
  return { employeeId, confirmationDate, status, ...(remarks ? { remarks } : {}) };
}
export async function fetchEmployeeConfirmations(params: FetchEmployeeConfirmationParams = {}): Promise<EmployeeConfirmationListResponse> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  ); const size=Math.max(1,params.limit??10); const result=await api.get(request.endpoint, { params: request.params }); if(!result.success)throw new Error(formatApiError(result,"Failed to fetch employee confirmations")); const response=normalizeListResponse(result.data); return {data:response.records.map(mapEmployeeConfirmationRecord),total:response.total}; }
export async function getEmployeeConfirmationById(id:string|number):Promise<EmployeeConfirmationFormData>{const result=await api.get(getEndpoint(id));if(!result.success)throw new Error(formatApiError(result,"Failed to fetch employee confirmation"));return mapEmployeeConfirmationToFormData(result.data);}
export async function createEmployeeConfirmation(data:EmployeeConfirmationPayload){const result=await api.post(BASE_PATH,data);if(!result.success)throw new Error(formatApiError(result,"Failed to create employee confirmation"));return result.data;}
export async function updateEmployeeConfirmation(id:string|number,data:EmployeeConfirmationPayload){const result=await api.put(getEndpoint(id),data);if(!result.success)throw new Error(formatApiError(result,"Failed to update employee confirmation"));return result.data;}
export async function deleteEmployeeConfirmation(id:string|number){const result=await api.delete(getEndpoint(id));if(!result.success)throw new Error(formatApiError(result,"Failed to delete employee confirmation"));return result.data;}
