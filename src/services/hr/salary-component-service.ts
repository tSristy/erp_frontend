import { api } from "@/utils/api.service";
import type {
  FetchSalaryComponentParams,
  SalaryComponentData,
  SalaryComponentFormData,
  SalaryComponentListResponse,
  SalaryComponentPayload,
} from "@/types/hr/salary-component";
import type { HrSelectOption } from "@/types/hr/hr";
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

const BASE_PATH = "/api/v1/hr/salary-components";

export const emptySalaryComponentFormData: SalaryComponentFormData = {
  name: "",
  description: "",
  type: "Earning",
  calculationMethod: "Fixed",
  amount: "0",
};

function getEndpoint(id: string | number) {
  const value = String(id).trim();
  if (!value) throw new Error("Salary component ID is required.");
  return `${BASE_PATH}/${encodeURIComponent(value)}`;
}

export function mapSalaryComponentRecord(record: unknown): SalaryComponentData {
  const item = getObject(record) ?? {};
  return {
    id: toStringValue(item.id),
    name: toStringValue(item.name ?? item.componentName),
    description: toStringValue(item.description),
    type: toStringValue(item.type ?? item.componentType),
    calculationMethod: toStringValue(item.calculationMethod ?? item.method),
    amount: toStringValue(item.amount ?? item.value, "0"),
  };
}

export function mapSalaryComponentToFormData(record: unknown): SalaryComponentFormData {
  const item = mapSalaryComponentRecord(record);
  return {
    name: item.name,
    description: item.description,
    type: item.type,
    calculationMethod: item.calculationMethod,
    amount: toStringValue(item.amount, "0"),
  };
}

export function buildSalaryComponentPayload(
  formData: SalaryComponentFormData,
): SalaryComponentPayload {
  const name = formData.name.trim();
  const description = formData.description.trim();
  const type = formData.type.trim();
  const calculationMethod = formData.calculationMethod.trim();
  const amount = Number(formData.amount);

  if (!name) throw new Error("Salary component name is required.");
  if (!type) throw new Error("Salary component type is required.");
  if (!calculationMethod) throw new Error("Calculation method is required.");
  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error("Amount must be zero or greater.");
  }

  return {
    name,
    description: description || null,
    type,
    calculationMethod,
    amount,
  };
}

export async function fetchSalaryComponents(
  params: FetchSalaryComponentParams = {},
): Promise<SalaryComponentListResponse> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );
  const result = await api.get(request.endpoint, { params: request.params });
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch salary components"));
  }
  const response = normalizeListResponse(result.data);
  return { data: response.records.map(mapSalaryComponentRecord), total: response.total };
}

export async function fetchSalaryComponentOptions(): Promise<HrSelectOption[]> {
  const result = await fetchSalaryComponents({ page: 1, limit: 500 });
  return result.data.map((item) => ({
    value: String(item.id),
    label: item.name || String(item.id),
    meta: [item.type, item.calculationMethod].filter(Boolean).join(" · ") || undefined,
  }));
}

export async function getSalaryComponentById(
  id: string | number,
): Promise<SalaryComponentFormData> {
  const result = await api.get(getEndpoint(id));
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch salary component"));
  }
  return mapSalaryComponentToFormData(result.data);
}

export async function createSalaryComponent(data: SalaryComponentPayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to create salary component"));
  }
  return result.data;
}

export async function updateSalaryComponent(
  id: string | number,
  data: SalaryComponentPayload,
) {
  const result = await api.put(getEndpoint(id), data);
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to update salary component"));
  }
  return result.data;
}

export async function deleteSalaryComponent(id: string | number) {
  const result = await api.delete(getEndpoint(id));
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to delete salary component"));
  }
  return result.data;
}
