import { api } from "@/utils/api.service";
import type {
  FetchProvidentFundParams,
  ProvidentFundData,
  ProvidentFundFormData,
  ProvidentFundListResponse,
  ProvidentFundPayload,
} from "@/types/hr/provident-fund";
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

const BASE_PATH = "/api/v1/hr/provident-funds";

export const emptyProvidentFundFormData: ProvidentFundFormData = {
  employeeId: "",
  employeeContribution: "0",
  employerContribution: "0",
};

function getEndpoint(id: string | number) {
  const value = String(id).trim();
  if (!value) throw new Error("Provident fund ID is required.");
  return `${BASE_PATH}/${encodeURIComponent(value)}`;
}

function parseEmployeeId(value: string) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new Error("Employee is required.");
  return id;
}

export function mapProvidentFundRecord(record: unknown): ProvidentFundData {
  const item = getObject(record) ?? {};
  const employeeValue = item.employee ?? item.employeeId;
  const employeeContribution = Number(item.employeeContribution ?? item.employeeAmount ?? 0);
  const employerContribution = Number(item.employerContribution ?? item.employerAmount ?? 0);
  const responseTotal = Number(item.totalContribution ?? item.totalAmount);

  return {
    id: toStringValue(item.id),
    employeeId: readEntityId(item.employeeId ?? employeeValue),
    employee: readEntityLabel(item.employee ?? item.employeeName ?? item.employeeCode),
    employeeContribution: Number.isFinite(employeeContribution) ? employeeContribution : 0,
    employerContribution: Number.isFinite(employerContribution) ? employerContribution : 0,
    totalContribution: Number.isFinite(responseTotal)
      ? responseTotal
      : (Number.isFinite(employeeContribution) ? employeeContribution : 0) +
        (Number.isFinite(employerContribution) ? employerContribution : 0),
  };
}

export function mapProvidentFundToFormData(record: unknown): ProvidentFundFormData {
  const item = mapProvidentFundRecord(record);
  return {
    employeeId: item.employeeId === null ? "" : String(item.employeeId),
    employeeContribution: toStringValue(item.employeeContribution, "0"),
    employerContribution: toStringValue(item.employerContribution, "0"),
  };
}

export function buildProvidentFundPayload(
  formData: ProvidentFundFormData,
): ProvidentFundPayload {
  const employeeId = parseEmployeeId(formData.employeeId);
  const employeeContribution = Number(formData.employeeContribution);
  const employerContribution = Number(formData.employerContribution);

  if (!Number.isFinite(employeeContribution) || employeeContribution < 0) {
    throw new Error("Employee contribution must be zero or greater.");
  }
  if (!Number.isFinite(employerContribution) || employerContribution < 0) {
    throw new Error("Employer contribution must be zero or greater.");
  }

  return { employeeId, employeeContribution, employerContribution };
}

export async function fetchProvidentFunds(
  params: FetchProvidentFundParams = {},
): Promise<ProvidentFundListResponse> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );
  const result = await api.get(request.endpoint, { params: request.params });
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch provident funds"));
  }
  const response = normalizeListResponse(result.data);
  return { data: response.records.map(mapProvidentFundRecord), total: response.total };
}

export async function getProvidentFundById(
  id: string | number,
): Promise<ProvidentFundFormData> {
  const result = await api.get(getEndpoint(id));
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch provident fund"));
  }
  return mapProvidentFundToFormData(result.data);
}

export async function createProvidentFund(data: ProvidentFundPayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to create provident fund"));
  }
  return result.data;
}

export async function updateProvidentFund(
  id: string | number,
  data: ProvidentFundPayload,
) {
  const result = await api.put(getEndpoint(id), data);
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to update provident fund"));
  }
  return result.data;
}

export async function deleteProvidentFund(id: string | number) {
  const result = await api.delete(getEndpoint(id));
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to delete provident fund"));
  }
  return result.data;
}
