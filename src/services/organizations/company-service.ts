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

import type { CompanyFormData, CompanyPayload, CompanyRecord } from "@/types/organizations/company";

const BASE_PATH = "/api/organization/companies";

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

export function mapCompanyRecord(record: unknown, index = 0): CompanyRecord {
  const item = (record || {}) as UnknownRecord;

  return {
    id: toStringValue(item.id, `company-${index + 1}`),
    code: toStringValue(item.code ?? item.companyCode),
    name: toStringValue(item.name ?? item.companyName),
    shortName: toStringValue(item.shortName),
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
    taxNumber: toStringValue(item.taxNumber),
    vatNumber: toStringValue(item.vatNumber),
    tradeLicenseNo: toStringValue(item.tradeLicenseNo),
    currencyCode: toStringValue(item.currencyCode, "BDT"),
    timezone: toStringValue(item.timezone, "Asia/Dhaka"),
    languageCode: toStringValue(item.languageCode, "en"),
    logoUrl: toStringValue(item.logoUrl),
    active: toBooleanValue(item.active, true),
    startDate: toStringValue(item.startDate),
    endDate: toStringValue(item.endDate),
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
  return cleanPayload({
    code: formData.code.trim(),
    name: formData.name.trim(),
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

export async function fetchCompanies(params: FetchParams = {}): Promise<InventoryListResponse<CompanyRecord>> {
  const result = await api.get(BASE_PATH, {
    params: { page: toApiPage(params.page), size: params.limit ?? 10, limit: params.limit ?? 10, search: params.search ?? "" },
  });

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch companies"));
  }

  const response = normalizeListResponse<unknown>(result.data);
  return { data: response.data.map(mapCompanyRecord), total: response.total };
}

export async function fetchCompanyOptions(): Promise<InventorySelectOption[]> {
  const result = await fetchCompanies({ page: 1, limit: 500 });
  return result.data.map((company) => ({
    value: String(company.id),
    label: company.name || company.code || String(company.id),
    meta: company.code || company.email,
  }));
}

export async function getCompanyById(id: string | number): Promise<CompanyFormData> {
  const result = await api.get(`${BASE_PATH}/${id}`);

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
  const result = await api.put(`${BASE_PATH}/${id}`, data);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to update company"));
  }

  return result.data;
}

export async function deleteCompany(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${id}`);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to delete company"));
  }

  return result.data;
}
