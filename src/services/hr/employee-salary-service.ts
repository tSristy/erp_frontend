import { api } from "@/utils/api.service";
import type {
  EmployeeSalaryData,
  EmployeeSalaryFormData,
  EmployeeSalaryListResponse,
  EmployeeSalaryPayload,
  FetchEmployeeSalaryParams,
} from "@/types/hr/employee-salary";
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
  const payload = getObject(root.data) ?? root;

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

const BASE_PATH = "/api/v1/hr/employee-salarys";

export const emptyEmployeeSalaryFormData: EmployeeSalaryFormData = {
  employeeId: "",
  grossSalary: "0",
};

function getEndpoint(id: string | number) {
  const value = String(id).trim();
  if (!value) throw new Error("Employee salary ID is required.");
  return `${BASE_PATH}/${encodeURIComponent(value)}`;
}

function parseEmployeeId(value: string) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new Error("Employee is required.");
  return id;
}

export function mapEmployeeSalaryRecord(record: unknown): EmployeeSalaryData {
  const item = getObject(record) ?? {};
  const employeeValue = item.employee ?? item.employeeId;
  return {
    id: toStringValue(item.id),
    employeeId: readEntityId(item.employeeId ?? employeeValue),
    employee: readEntityLabel(item.employee ?? item.employeeName ?? item.employeeCode),
    grossSalary: toStringValue(item.grossSalary ?? item.salary ?? item.amount, "0"),
  };
}

export function mapEmployeeSalaryToFormData(record: unknown): EmployeeSalaryFormData {
  const item = mapEmployeeSalaryRecord(record);
  return {
    employeeId: item.employeeId === null ? "" : String(item.employeeId),
    grossSalary: toStringValue(item.grossSalary, "0"),
  };
}

export function buildEmployeeSalaryPayload(
  formData: EmployeeSalaryFormData,
): EmployeeSalaryPayload {
  const employeeId = parseEmployeeId(formData.employeeId);
  const grossSalary = Number(formData.grossSalary);
  if (!Number.isFinite(grossSalary) || grossSalary < 0) {
    throw new Error("Gross salary must be zero or greater.");
  }
  return { employeeId, grossSalary };
}

export async function fetchEmployeeSalaries(
  params: FetchEmployeeSalaryParams = {},
): Promise<EmployeeSalaryListResponse> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );
  const result = await api.get(request.endpoint, { params: request.params });
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch employee salaries"));
  }
  const response = normalizeListResponse(result.data);
  return {
    data: response.records.map(mapEmployeeSalaryRecord),
    total: response.total,
  };
}

export async function getEmployeeSalaryById(
  id: string | number,
): Promise<EmployeeSalaryFormData> {
  const result = await api.get(getEndpoint(id));
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch employee salary"));
  }
  return mapEmployeeSalaryToFormData(result.data);
}

export async function createEmployeeSalary(data: EmployeeSalaryPayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to create employee salary"));
  }
  return result.data;
}

export async function updateEmployeeSalary(
  id: string | number,
  data: EmployeeSalaryPayload,
) {
  const result = await api.put(getEndpoint(id), data);
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to update employee salary"));
  }
  return result.data;
}

export async function deleteEmployeeSalary(id: string | number) {
  const result = await api.delete(getEndpoint(id));
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to delete employee salary"));
  }
  return result.data;
}
