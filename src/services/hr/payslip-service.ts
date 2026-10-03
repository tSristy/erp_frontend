import { api } from "@/utils/api.service";
import type {
  FetchPayslipParams,
  PayslipData,
  PayslipFormData,
  PayslipListResponse,
  PayslipPayload,
} from "@/types/hr/payslip";
import type { HrSelectOption } from "@/types/hr/hr";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

type UnknownRecord = Record<string, unknown>;
const BASE_PATH = "/api/v1/hr/payroll-processs/payslips";

export const emptyPayslipFormData: PayslipFormData = {
  employeeId: "",
  payrollProcessId: "",
  processMonth: "",
  processYear: "",
  grossSalary: "0",
  totalEarning: "0",
  totalDeduction: "0",
  netPayable: "0",
  status: "Draft",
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
  if (!value) throw new Error("Payslip ID is required.");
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

export function mapPayslipRecord(record: unknown): PayslipData {
  const item = getObject(record) ?? {};
  const employeeValue = item.employee ?? item.employeeId;
  const payrollValue = item.payrollProcess ?? item.payrollProcessId;
  return {
    id: toStringValue(item.id),
    employeeId: readEntityId(item.employeeId ?? employeeValue),
    employee: readEntityLabel(item.employee ?? item.employeeName ?? item.employeeCode),
    payrollProcessId: readEntityId(item.payrollProcessId ?? payrollValue),
    payrollProcess: readEntityLabel(item.payrollProcess ?? item.payrollProcessName ?? item.processName),
    processMonth: toStringValue(item.processMonth ?? item.month),
    processYear: toStringValue(item.processYear ?? item.year),
    grossSalary: toStringValue(item.grossSalary ?? item.salary, "0"),
    totalEarning: toStringValue(item.totalEarning ?? item.totalEarnings, "0"),
    totalDeduction: toStringValue(item.totalDeduction ?? item.totalDeductions, "0"),
    netPayable: toStringValue(item.netPayable ?? item.netPayment ?? item.netAmount, "0"),
    status: toStringValue(item.status, "Draft"),
  };
}

export function mapPayslipToFormData(record: unknown): PayslipFormData {
  const item = mapPayslipRecord(record);
  const root = getObject(record) ?? {};
  let components: any[] = [];
  if (Array.isArray(root.components)) {
    components = root.components.map((c: any) => ({
      id: c.id,
      salaryComponentId: c.salaryComponentId,
      salaryComponentName: c.salaryComponentName,
      type: c.type,
      amount: c.amount,
    }));
  }

  return {
    employeeId: item.employeeId === null ? "" : String(item.employeeId),
    payrollProcessId: item.payrollProcessId === null ? "" : String(item.payrollProcessId),
    processMonth: toStringValue(item.processMonth),
    processYear: toStringValue(item.processYear),
    grossSalary: toStringValue(item.grossSalary, "0"),
    totalEarning: toStringValue(item.totalEarning, "0"),
    totalDeduction: toStringValue(item.totalDeduction, "0"),
    netPayable: toStringValue(item.netPayable, "0"),
    status: item.status || "Draft",
    components,
  };
}

export function buildPayslipPayload(formData: PayslipFormData): PayslipPayload {
  const employeeId = parsePositiveId(formData.employeeId, "Employee");
  const payrollProcessId = parsePositiveId(formData.payrollProcessId, "Payroll process");
  const processMonth = Number(formData.processMonth);
  const processYear = Number(formData.processYear);
  const grossSalary = parseNonNegative(formData.grossSalary, "Gross salary");
  const totalEarning = parseNonNegative(formData.totalEarning, "Total earning");
  const totalDeduction = parseNonNegative(formData.totalDeduction, "Total deduction");
  const netPayable = parseNonNegative(formData.netPayable, "Net payable");
  const status = formData.status.trim();

  if (!Number.isInteger(processMonth) || processMonth < 1 || processMonth > 12) throw new Error("Process month is required.");
  if (!Number.isInteger(processYear) || processYear < 1900) throw new Error("Process year is invalid.");
  if (!status) throw new Error("Status is required.");

  return { employeeId, payrollProcessId, processMonth, processYear, grossSalary, totalEarning, totalDeduction, netPayable, status };
}

export async function fetchPayslips(params: FetchPayslipParams = {}): Promise<PayslipListResponse> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );
  const result = await api.get(request.endpoint, { params: request.params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch payslips"));
  const response = normalizeListResponse(result.data);
  return { data: response.records.map(mapPayslipRecord), total: response.total };
}

export async function fetchPayslipOptions(): Promise<HrSelectOption[]> {
  const result = await fetchPayslips({ page: 1, limit: 500 });
  return result.data.map((item) => ({
    value: String(item.id),
    label: item.employee || `Payslip #${item.id}`,
    meta: [item.processMonth && item.processYear ? `${item.processMonth}/${item.processYear}` : "", item.status].filter(Boolean).join(" · ") || undefined,
  }));
}

export async function getPayslipById(id: string | number): Promise<PayslipFormData> {
  const result = await api.get(getEndpoint(id));
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch payslip"));
  return mapPayslipToFormData(result.data);
}
export async function createPayslip(data: PayslipPayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to create payslip"));
  return result.data;
}
export async function updatePayslip(id: string | number, data: PayslipPayload) {
  const result = await api.put(getEndpoint(id), data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to update payslip"));
  return result.data;
}
export async function deletePayslip(id: string | number) {
  const result = await api.delete(getEndpoint(id));
  if (!result.success) throw new Error(formatApiError(result, "Failed to delete payslip"));
  return result.data;
}
