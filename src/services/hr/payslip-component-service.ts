import { api } from "@/utils/api.service";
import type {
  FetchPayslipComponentParams,
  PayslipComponentData,
  PayslipComponentFormData,
  PayslipComponentListResponse,
  PayslipComponentPayload,
} from "@/types/hr/payslip-component";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

type UnknownRecord = Record<string, unknown>;
const BASE_PATH = "/api/v1/hr/payroll-processs/payslip-components";

export const emptyPayslipComponentFormData: PayslipComponentFormData = {
  payslipId: "",
  salaryComponentId: "",
  type: "Earning",
  amount: "0",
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
  if (nested) return toStringValue(nested.name ?? nested.fullName ?? nested.employeeCode ?? nested.code ?? nested.label);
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
  if (!value) throw new Error("Payslip component ID is required.");
  return `${BASE_PATH}/${encodeURIComponent(value)}`;
}
function parsePositiveId(value: string, label: string) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new Error(`${label} is required.`);
  return id;
}

export function mapPayslipComponentRecord(record: unknown): PayslipComponentData {
  const item = getObject(record) ?? {};
  const payslipValue = item.payslip ?? item.payslipId;
  const componentValue = item.salaryComponent ?? item.salaryComponentId ?? item.componentId;
  return {
    id: toStringValue(item.id),
    payslipId: readEntityId(item.payslipId ?? payslipValue),
    payslip: readEntityLabel(item.payslip ?? item.payslipName ?? item.employeeName),
    salaryComponentId: readEntityId(item.salaryComponentId ?? item.componentId ?? componentValue),
    salaryComponent: readEntityLabel(item.salaryComponent ?? item.salaryComponentName ?? item.componentName),
    type: toStringValue(item.type ?? item.componentType, "Earning"),
    amount: toStringValue(item.amount ?? item.value, "0"),
  };
}

export function mapPayslipComponentToFormData(record: unknown): PayslipComponentFormData {
  const item = mapPayslipComponentRecord(record);
  return {
    payslipId: item.payslipId === null ? "" : String(item.payslipId),
    salaryComponentId: item.salaryComponentId === null ? "" : String(item.salaryComponentId),
    type: item.type || "Earning",
    amount: toStringValue(item.amount, "0"),
  };
}

export function buildPayslipComponentPayload(formData: PayslipComponentFormData): PayslipComponentPayload {
  const payslipId = parsePositiveId(formData.payslipId, "Payslip");
  const salaryComponentId = parsePositiveId(formData.salaryComponentId, "Salary component");
  const type = formData.type.trim();
  const amount = Number(formData.amount);
  if (!type) throw new Error("Type is required.");
  if (!Number.isFinite(amount) || amount < 0) throw new Error("Amount must be zero or greater.");
  return { payslipId, salaryComponentId, type, amount };
}

export async function fetchPayslipComponents(params: FetchPayslipComponentParams = {}): Promise<PayslipComponentListResponse> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );
  const result = await api.get(request.endpoint, { params: request.params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch payslip components"));
  const response = normalizeListResponse(result.data);
  return { data: response.records.map(mapPayslipComponentRecord), total: response.total };
}
export async function getPayslipComponentById(id: string | number): Promise<PayslipComponentFormData> {
  const result = await api.get(getEndpoint(id));
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch payslip component"));
  return mapPayslipComponentToFormData(result.data);
}
export async function createPayslipComponent(data: PayslipComponentPayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to create payslip component"));
  return result.data;
}
export async function updatePayslipComponent(id: string | number, data: PayslipComponentPayload) {
  const result = await api.put(getEndpoint(id), data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to update payslip component"));
  return result.data;
}
export async function deletePayslipComponent(id: string | number) {
  const result = await api.delete(getEndpoint(id));
  if (!result.success) throw new Error(formatApiError(result, "Failed to delete payslip component"));
  return result.data;
}
