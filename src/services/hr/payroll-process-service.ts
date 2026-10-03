import { api } from "@/utils/api.service";
import type {
  FetchPayrollProcessParams,
  PayrollProcessData,
  PayrollProcessFormData,
  PayrollProcessListResponse,
  PayrollProcessPayload,
} from "@/types/hr/payroll-process";
import type { HrSelectOption } from "@/types/hr/hr";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

type UnknownRecord = Record<string, unknown>;
const BASE_PATH = "/api/v1/hr/payroll-processs";

export const emptyPayrollProcessFormData: PayrollProcessFormData = {
  processDate: "",
  processMonth: "",
  processYear: "",
  status: "Draft",
  totalEarning: "0",
  totalDeduction: "0",
  netPayment: "0",
};

function getObject(value: unknown): UnknownRecord | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as UnknownRecord) : null;
}
function toStringValue(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;
  return String(value);
}
function toApiPage(page: number | undefined) { return Math.max(0, (page ?? 1) - 1); }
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
  if (!value) throw new Error("Payroll process ID is required.");
  return `${BASE_PATH}/${encodeURIComponent(value)}`;
}
function parseNonNegative(value: string, label: string) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) throw new Error(`${label} must be zero or greater.`);
  return number;
}

export function mapPayrollProcessRecord(record: unknown): PayrollProcessData {
  const item = getObject(record) ?? {};
  return {
    id: toStringValue(item.id),
    processDate: toStringValue(item.processDate ?? item.date),
    processMonth: toStringValue(item.processMonth ?? item.month),
    processYear: toStringValue(item.processYear ?? item.year),
    status: toStringValue(item.status, "Draft"),
    totalEarning: toStringValue(item.totalEarning ?? item.totalEarnings, "0"),
    totalDeduction: toStringValue(item.totalDeduction ?? item.totalDeductions, "0"),
    netPayment: toStringValue(item.netPayment ?? item.netPayable ?? item.netAmount, "0"),
  };
}

export function mapPayrollProcessToFormData(record: unknown): PayrollProcessFormData {
  const item = mapPayrollProcessRecord(record);
  return {
    processDate: item.processDate.slice(0, 10),
    processMonth: toStringValue(item.processMonth),
    processYear: toStringValue(item.processYear),
    status: item.status || "Draft",
    totalEarning: toStringValue(item.totalEarning, "0"),
    totalDeduction: toStringValue(item.totalDeduction, "0"),
    netPayment: toStringValue(item.netPayment, "0"),
  };
}

export function buildPayrollProcessPayload(formData: PayrollProcessFormData): PayrollProcessPayload {
  const processDate = formData.processDate.trim();
  const processMonth = Number(formData.processMonth);
  const processYear = Number(formData.processYear);
  const status = formData.status.trim();
  const totalEarning = parseNonNegative(formData.totalEarning, "Total earning");
  const totalDeduction = parseNonNegative(formData.totalDeduction, "Total deduction");
  const netPayment = parseNonNegative(formData.netPayment, "Net payment");

  if (!processDate) throw new Error("Process date is required.");
  if (!Number.isInteger(processMonth) || processMonth < 1 || processMonth > 12) throw new Error("Process month is required.");
  if (!Number.isInteger(processYear) || processYear < 1900) throw new Error("Process year is invalid.");
  if (!status) throw new Error("Status is required.");

  return { processDate, processMonth, processYear, status, totalEarning, totalDeduction, netPayment };
}

export async function fetchPayrollProcesses(params: FetchPayrollProcessParams = {}): Promise<PayrollProcessListResponse> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );
  const result = await api.get(request.endpoint, { params: request.params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch payroll processes"));
  const response = normalizeListResponse(result.data);
  return { data: response.records.map(mapPayrollProcessRecord), total: response.total };
}

export async function fetchPayrollProcessOptions(): Promise<HrSelectOption[]> {
  const result = await fetchPayrollProcesses({ page: 1, limit: 500 });
  return result.data.map((item) => ({
    value: String(item.id),
    label: `${item.processMonth || "-"}/${item.processYear || "-"} Payroll`,
    meta: [item.status, item.processDate].filter(Boolean).join(" · ") || undefined,
  }));
}

export async function getPayrollProcessById(id: string | number): Promise<PayrollProcessFormData> {
  const result = await api.get(getEndpoint(id));
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch payroll process"));
  return mapPayrollProcessToFormData(result.data);
}
export async function createPayrollProcess(data: PayrollProcessPayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to create payroll process"));
  return result.data;
}
export async function updatePayrollProcess(id: string | number, data: PayrollProcessPayload) {
  const result = await api.put(getEndpoint(id), data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to update payroll process"));
  return result.data;
}
export async function deletePayrollProcess(id: string | number) {
  const result = await api.delete(getEndpoint(id));
  if (!result.success) throw new Error(formatApiError(result, "Failed to delete payroll process"));
  return result.data;
}
