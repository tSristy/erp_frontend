import { api } from "@/utils/api.service";
import type { InventorySelectOption } from "@/types/inventory/inventory";
import type {
  CompanyFormData,
  CompanyListResponse,
  CompanyPayload,
  CompanyRecord,
} from "@/types/organizations/company";

type UnknownRecord = Record<string, unknown>;

type FetchCompanyParams = {
  page?: number;
  limit?: number;
  search?: string;
};

const BASE_PATH = "/api/v1/organization/companies";
const SEARCH_PATH = "/api/v1/organization/companies/search";

export const emptyCompanyFormData: CompanyFormData = {
  code: "",
  name: "",
  shortName: "",
  email: "",
  phone: "",
  mobile: "",
  website: "",
  country: "",
  division: "",
  district: "",
  city: "",
  zipCode: "",
  address: "",
  taxNumber: "",
  vatNumber: "",
  tradeLicenseNo: "",
  currencyCode: "BDT",
  timezone: "Asia/Dhaka",
  languageCode: "en",
  logoUrl: "",
  active: true,
  startDate: "",
  endDate: "",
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

function toDateInputValue(value: unknown) {
  const dateValue = toStringValue(value).trim();
  if (!dateValue) return "";
  return /^\d{4}-\d{2}-\d{2}/.test(dateValue) ? dateValue.slice(0, 10) : dateValue;
}

function toNullableString(value: string | number | null | undefined) {
  if (value === null || value === undefined) return undefined;
  const normalized = String(value).trim();
  return normalized || undefined;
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

function normalizeCompanyListResponse(data: unknown): { data: unknown[]; total: number } {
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

function getCompanyEndpoint(id: string | number) {
  const normalizedId = String(id).trim();
  if (!normalizedId) throw new Error("Company ID is required.");
  return `${BASE_PATH}/${encodeURIComponent(normalizedId)}`;
}

export function mapCompanyRecord(record: unknown): CompanyRecord {
  const item = getObject(record) ?? {};

  return {
    id: toStringValue(item.id),
    code: toStringValue(item.code ?? item.companyCode),
    name: toStringValue(item.name ?? item.companyName),
    shortName: toStringValue(item.shortName ?? item.shortCode),
    email: toStringValue(item.email),
    phone: toStringValue(item.phone),
    mobile: toStringValue(item.mobile),
    website: toStringValue(item.website),
    country: toStringValue(item.country),
    division: toStringValue(item.division),
    district: toStringValue(item.district),
    city: toStringValue(item.city),
    zipCode: toStringValue(item.zipCode ?? item.postalCode),
    address: toStringValue(item.address),
    taxNumber: toStringValue(item.taxNumber ?? item.tin),
    vatNumber: toStringValue(item.vatNumber ?? item.bin),
    tradeLicenseNo: toStringValue(item.tradeLicenseNo ?? item.tradeLicenseNumber),
    currencyCode: toStringValue(item.currencyCode ?? item.currency, "BDT"),
    timezone: toStringValue(item.timezone ?? item.timeZone, "Asia/Dhaka"),
    languageCode: toStringValue(item.languageCode ?? item.language, "en"),
    logoUrl: toStringValue(item.logoUrl ?? item.logo),
    active: toBooleanValue(item.active ?? item.isActive, true),
    startDate: toDateInputValue(item.startDate ?? item.effectiveFrom),
    endDate: toDateInputValue(item.endDate ?? item.effectiveTo),
  };
}

export function mapCompanyToFormData(record: unknown): CompanyFormData {
  const item = mapCompanyRecord(record);
  return {
    code: item.code,
    name: item.name,
    shortName: item.shortName,
    email: item.email,
    phone: item.phone,
    mobile: item.mobile,
    website: item.website,
    country: item.country,
    division: item.division,
    district: item.district,
    city: item.city,
    zipCode: item.zipCode,
    address: item.address,
    taxNumber: item.taxNumber,
    vatNumber: item.vatNumber,
    tradeLicenseNo: item.tradeLicenseNo,
    currencyCode: item.currencyCode,
    timezone: item.timezone,
    languageCode: item.languageCode,
    logoUrl: item.logoUrl,
    active: item.active,
    startDate: item.startDate,
    endDate: item.endDate,
  };
}

export function buildCompanyPayload(formData: CompanyFormData): CompanyPayload {
  const code = formData.code.trim();
  const name = formData.name.trim();

  if (!code) throw new Error("Company code is required.");
  if (!name) throw new Error("Company name is required.");
  if (formData.startDate && formData.endDate && formData.endDate < formData.startDate) {
    throw new Error("End date cannot be earlier than start date.");
  }

  return cleanPayload({
    code,
    name,
    shortName: toNullableString(formData.shortName),
    email: toNullableString(formData.email),
    phone: toNullableString(formData.phone),
    mobile: toNullableString(formData.mobile),
    website: toNullableString(formData.website),
    country: toNullableString(formData.country),
    division: toNullableString(formData.division),
    district: toNullableString(formData.district),
    city: toNullableString(formData.city),
    zipCode: toNullableString(formData.zipCode),
    address: toNullableString(formData.address),
    taxNumber: toNullableString(formData.taxNumber),
    vatNumber: toNullableString(formData.vatNumber),
    tradeLicenseNo: toNullableString(formData.tradeLicenseNo),
    currencyCode: toNullableString(formData.currencyCode),
    timezone: toNullableString(formData.timezone),
    languageCode: toNullableString(formData.languageCode),
    logoUrl: toNullableString(formData.logoUrl),
    active: Boolean(formData.active),
    startDate: formData.startDate || null,
    endDate: formData.endDate || null,
  });
}

export async function fetchCompanies(
  params: FetchCompanyParams = {},
): Promise<CompanyListResponse> {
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
    throw new Error(formatApiError(result, "Failed to fetch companies"));
  }

  const response = normalizeCompanyListResponse(result.data);
  return {
    data: response.data.map(mapCompanyRecord),
    total: response.total,
  };
}

export async function fetchCompanyOptions(): Promise<InventorySelectOption[]> {
  const result = await fetchCompanies({ page: 1, limit: 500 });
  return result.data.map((company) => ({
    value: String(company.id),
    label: company.name || company.code || String(company.id),
    meta: [company.code, company.active ? "Active" : "Inactive"].filter(Boolean).join(" · "),
  }));
}

export async function getCompanyById(id: string | number): Promise<CompanyFormData> {
  const result = await api.get(getCompanyEndpoint(id));

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch company"));
  }

  return mapCompanyToFormData(result.data);
}

export async function createCompany(data: CompanyPayload) {
  const result = await api.post(BASE_PATH, data);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to create company"));
  }

  return result.data;
}

export async function updateCompany(id: string | number, data: CompanyPayload) {
  const result = await api.put(getCompanyEndpoint(id), data);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to update company"));
  }

  return result.data;
}

export async function deleteCompany(id: string | number) {
  const result = await api.delete(getCompanyEndpoint(id));

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to delete company"));
  }

  return result.data;
}
