import { api } from "@/utils/api.service";
import type { InventorySelectOption } from "@/types/inventory/inventory";
import type {
  BranchFormData,
  BranchListResponse,
  BranchPayload,
  BranchRecord,
} from "@/types/organizations/branch";

type UnknownRecord = Record<string, unknown>;

type FetchBranchParams = {
  page?: number;
  limit?: number;
  search?: string;
};

const BASE_PATH = "/api/v1/organization/branches";
const SEARCH_PATH = "/api/v1/organization/branches/search";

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

function toApiPage(page: number | undefined) {
  return Math.max(0, (page ?? 1) - 1);
}

function toStringValue(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;
  return String(value);
}

function toBooleanValue(value: unknown, fallback = true) {
  if (value === null || value === undefined || value === "") return fallback;
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;

  const normalized = String(value).trim().toLowerCase();
  if (["true", "1", "yes", "y", "active"].includes(normalized)) return true;
  if (["false", "0", "no", "n", "inactive"].includes(normalized)) return false;
  return fallback;
}

function toNullableString(value: string | number | null | undefined) {
  if (value === null || value === undefined) return undefined;
  const normalized = String(value).trim();
  return normalized || undefined;
}

function toPositiveNumber(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return undefined;
  const numericValue = Number(value);
  return Number.isFinite(numericValue) && numericValue > 0 ? numericValue : undefined;
}

function cleanPayload<T extends Record<string, unknown>>(payload: T): T {
  return Object.fromEntries(
    Object.entries(payload).filter(([, value]) => value !== undefined && value !== ""),
  ) as T;
}

function getObject(value: unknown): UnknownRecord | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as UnknownRecord)
    : null;
}

function readEntityValue(value: unknown, keys: string[] = ["id", "code", "name"]) {
  if (value === null || value === undefined) return "";

  const record = getObject(value);
  if (record) {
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

  const record = getObject(value);
  if (record) {
    return toStringValue(
      record.name ?? record.companyName ?? record.title ?? record.code ?? record.id,
      fallback,
    );
  }

  return String(value);
}

function normalizeBranchListResponse(data: unknown): { data: unknown[]; total: number } {
  if (Array.isArray(data)) {
    return { data, total: data.length };
  }

  const root = getObject(data) ?? {};
  const nestedData = getObject(root.data);
  const payload = nestedData ?? root;

  const records =
    (Array.isArray(payload.content) && payload.content) ||
    (Array.isArray(payload.records) && payload.records) ||
    (Array.isArray(payload.items) && payload.items) ||
    (Array.isArray(payload.results) && payload.results) ||
    (Array.isArray(payload.data) && payload.data) ||
    [];

  const totalValue =
    payload.totalElements ??
    payload.totalRecords ??
    payload.totalItems ??
    payload.total ??
    root.totalElements ??
    root.totalRecords ??
    root.totalItems ??
    root.total ??
    records.length;

  const numericTotal = Number(totalValue);
  return {
    data: records,
    total: Number.isFinite(numericTotal) ? numericTotal : records.length,
  };
}

function formatApiError(
  result: { status?: number; message?: string; error?: unknown },
  fallback: string,
) {
  if (typeof result.error === "string" && result.error.trim()) {
    return `${fallback}: ${result.error}`;
  }

  if (result.error && typeof result.error === "object") {
    const errorRecord = result.error as UnknownRecord;
    const details =
      errorRecord.message ??
      errorRecord.error ??
      errorRecord.detail ??
      errorRecord.path;

    if (details) return `${fallback}: ${String(details)}`;
    return `${fallback}: ${JSON.stringify(result.error)}`;
  }

  return result.message || fallback;
}

function getBranchEndpoint(id: string | number) {
  const normalizedId = String(id).trim();
  if (!normalizedId) throw new Error("Branch ID is required.");
  return `${BASE_PATH}/${encodeURIComponent(normalizedId)}`;
}

export function mapBranchRecord(record: unknown): BranchRecord {
  const item = getObject(record) ?? {};
  const nestedCompany =
    getObject(item.company) ??
    getObject(item.parentCompany) ??
    getObject(item.organizationCompany);
  const companyId = readEntityValue(
    item.companyId ??
      item.parentCompanyId ??
      item.organizationCompanyId ??
      nestedCompany ??
      item.company,
    ["id"],
  );
  const company = readEntityLabel(
    nestedCompany ??
      item.companyName ??
      item.parentCompanyName ??
      item.organizationCompanyName,
  );

  return {
    id: toStringValue(item.id),
    code: toStringValue(item.code ?? item.branchCode),
    name: toStringValue(item.name ?? item.branchName),
    shortName: toStringValue(item.shortName ?? item.shortCode),
    branchType: toStringValue(item.branchType ?? item.type),
    email: toStringValue(item.email),
    phone: toStringValue(item.phone ?? item.mobile),
    country: toStringValue(item.country),
    city: toStringValue(item.city),
    zipCode: toStringValue(item.zipCode ?? item.postalCode),
    address: toStringValue(item.address),
    active: toBooleanValue(item.active ?? item.isActive, true),
    headOffice: toBooleanValue(item.headOffice ?? item.isHeadOffice, false),
    company,
    companyId,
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
    company: item.companyId ? String(item.companyId) : "",
  };
}

export function buildBranchPayload(formData: BranchFormData): BranchPayload {
  const code = formData.code.trim();
  const name = formData.name.trim();
  const companyId = toPositiveNumber(formData.company);

  if (!code) throw new Error("Branch code is required.");
  if (!name) throw new Error("Branch name is required.");
  if (!companyId) throw new Error("Company is required.");

  return cleanPayload({
    code,
    name,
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
    companyId,
  });
}

export async function fetchBranches(
  params: FetchBranchParams = {},
): Promise<BranchListResponse> {
  const pageSize = Math.max(1, params.limit ?? 10);
  const search = params.search?.trim() ?? "";
  const endpoint = search ? SEARCH_PATH : BASE_PATH;
  
  const result = await api.get(endpoint, {
    params: {
      page: toApiPage(params.page),
      size: pageSize,
      limit: pageSize,
      ...(search ? { query: search } : {}),
    },
  });

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch branches"));
  }

  const response = normalizeBranchListResponse(result.data);
  return {
    data: response.data.map(mapBranchRecord),
    total: response.total,
  };
}

export async function fetchBranchOptions(): Promise<InventorySelectOption[]> {
  const result = await fetchBranches({ page: 1, limit: 500 });
  return result.data.map((branch) => ({
    value: String(branch.id),
    label: branch.name || branch.code || String(branch.id),
    meta: [
      branch.code,
      branch.company,
      branch.active ? "Active" : "Inactive",
    ].filter(Boolean).join(" · "),
  }));
}

export async function getBranchById(id: string | number): Promise<BranchFormData> {
  const result = await api.get(getBranchEndpoint(id));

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
  const result = await api.put(getBranchEndpoint(id), data);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to update branch"));
  }

  return result.data;
}

export async function deleteBranch(id: string | number) {
  const result = await api.delete(getBranchEndpoint(id));

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to delete branch"));
  }

  return result.data;
}
