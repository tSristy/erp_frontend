import { api } from "@/utils/api.service";
import type { InventoryListResponse, InventorySelectOption } from "@/types/inventory/inventory";

type UnknownRecord = Record<string, unknown>;

type FetchParams = {
  page?: number;
  limit?: number;
  search?: string;
};

function normalizeListResponse<T>(data: unknown): InventoryListResponse<T> {
  const payload = data as {
    content?: T[];
    records?: T[];
    items?: T[];
    results?: T[];
    data?: T[];
    totalElements?: number;
    totalRecords?: number;
    totalItems?: number;
    total?: number;
    length?: number;
  };

  const records =
    payload?.content ||
    payload?.records ||
    payload?.items ||
    payload?.results ||
    payload?.data ||
    (Array.isArray(data) ? data : []);

  return {
    data: records as T[],
    total:
      payload?.totalElements ||
      payload?.totalRecords ||
      payload?.totalItems ||
      payload?.total ||
      records.length ||
      0,
  };
}

function formatApiError(result: { status?: number; message?: string; error?: unknown }, fallback: string) {
  if (typeof result.error === "string" && result.error.trim()) {
    return `${fallback}: ${result.error}`;
  }

  if (result.error && typeof result.error === "object") {
    const errorRecord = result.error as UnknownRecord;
    const details = errorRecord.message || errorRecord.error || errorRecord.detail || errorRecord.path;

    if (details) {
      return `${fallback}: ${String(details)}`;
    }

    return `${fallback}: ${JSON.stringify(result.error)}`;
  }

  return result.message || fallback;
}

function toStringValue(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;
  return String(value);
}

function toBooleanValue(value: unknown, fallback = true) {
  if (value === null || value === undefined) return fallback;
  return Boolean(value);
}

function toNullableString(value: string | number | null | undefined) {
  if (value === null || value === undefined) return undefined;
  const trimmedValue = String(value).trim();
  return trimmedValue ? trimmedValue : undefined;
}

function toNullableNumber(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return undefined;
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : undefined;
}

function readEntityValue(value: unknown, keys: string[] = ["id", "code", "name"]) {
  if (value === null || value === undefined) return "";

  if (typeof value === "object") {
    const record = value as UnknownRecord;
    for (const key of keys) {
      if (record[key] !== null && record[key] !== undefined) {
        return String(record[key]);
      }
    }
    return "";
  }

  return String(value);
}

function readEntityLabel(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "object") {
    const record = value as UnknownRecord;
    return toStringValue(record.name ?? record.title ?? record.code ?? record.id, fallback);
  }
  return String(value);
}

function toApiPage(page: number | undefined) {
  return Math.max(0, (page ?? 1) - 1);
}

function cleanPayload<T extends Record<string, unknown>>(payload: T): T {
  return Object.fromEntries(
    Object.entries(payload).filter(([, value]) => value !== undefined && value !== ""),
  ) as T;
}

import type { BranchFormData, BranchPayload, BranchRecord } from "@/types/organizations/branch";

const BASE_PATH = "/api/organization/branches";

export const emptyBranchFormData: BranchFormData = {
  code: "",
  name: "",
  shortName: "",
  branchType: "",
  email: "",
  phone: "",
  country: "",
  city: "",
  zipCode: "",
  address: "",
  active: true,
  headOffice: false,
  company: "",
};

export function mapBranchRecord(record: unknown, index = 0): BranchRecord {
  const item = (record || {}) as UnknownRecord;
  const company = item.company ?? item.companyId ?? item.companyName;

  return {
    id: toStringValue(item.id, `branch-${index + 1}`),
    code: toStringValue(item.code ?? item.branchCode),
    name: toStringValue(item.name ?? item.branchName),
    shortName: toStringValue(item.shortName),
    branchType: toStringValue(item.branchType ?? item.type),
    email: toStringValue(item.email),
    phone: toStringValue(item.phone),
    country: toStringValue(item.country),
    city: toStringValue(item.city),
    zipCode: toStringValue(item.zipCode ?? item.postalCode),
    address: toStringValue(item.address),
    active: toBooleanValue(item.active, true),
    headOffice: toBooleanValue(item.headOffice ?? item.isHeadOffice, false),
    company: readEntityLabel(company),
    companyId: readEntityValue(company, ["id"]),
  };
}

export function mapBranchToFormData(record: unknown): BranchFormData {
  const item = mapBranchRecord(record);
  return {
    code: item.code,
    name: item.name,
    shortName: item.shortName,
    branchType: item.branchType,
    email: item.email,
    phone: item.phone,
    country: item.country,
    city: item.city,
    zipCode: item.zipCode,
    address: item.address,
    active: item.active,
    headOffice: item.headOffice,
    company: item.companyId ? String(item.companyId) : item.company,
  };
}

export function buildBranchPayload(formData: BranchFormData): BranchPayload {
  return cleanPayload({
    code: formData.code.trim(),
    name: formData.name.trim(),
    shortName: toNullableString(formData.shortName),
    branchType: toNullableString(formData.branchType),
    email: toNullableString(formData.email),
    phone: toNullableString(formData.phone),
    country: toNullableString(formData.country),
    city: toNullableString(formData.city),
    zipCode: toNullableString(formData.zipCode),
    address: toNullableString(formData.address),
    active: Boolean(formData.active),
    headOffice: Boolean(formData.headOffice),
    companyId: toNullableNumber(formData.company),
  });
}

export async function fetchBranches(params: FetchParams = {}): Promise<InventoryListResponse<BranchRecord>> {
  const result = await api.get(BASE_PATH, {
    params: { page: toApiPage(params.page), size: params.limit ?? 10, limit: params.limit ?? 10, search: params.search ?? "" },
  });

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch branches"));
  }

  const response = normalizeListResponse<unknown>(result.data);
  return { data: response.data.map(mapBranchRecord), total: response.total };
}

export async function fetchBranchOptions(): Promise<InventorySelectOption[]> {
  const result = await fetchBranches({ page: 1, limit: 500 });
  return result.data.map((branch) => ({
    value: String(branch.id),
    label: branch.name || branch.code || String(branch.id),
    meta: branch.code || branch.company,
  }));
}

export async function getBranchById(id: string | number): Promise<BranchFormData> {
  const result = await api.get(`${BASE_PATH}/${id}`);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch branch"));
  }

  return mapBranchToFormData(result.data);
}

export async function createBranch(data: BranchPayload) {
  const result = await api.post(BASE_PATH, data);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to create branch"));
  }

  return result.data;
}

export async function updateBranch(id: string | number, data: BranchPayload) {
  const result = await api.put(`${BASE_PATH}/${id}`, data);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to update branch"));
  }

  return result.data;
}

export async function deleteBranch(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${id}`);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to delete branch"));
  }

  return result.data;
}
