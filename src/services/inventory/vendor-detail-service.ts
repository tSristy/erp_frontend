import { api } from "@/utils/api.service";
import type { InventoryListResponse } from "@/types/inventory/inventory";
import type { VendorDetailFormData, VendorDetailPayload, VendorDetailRecord } from "@/types/inventory/vendor-detail";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/inventory/vendor-details";

export const emptyVendorDetailFormData: VendorDetailFormData = {
  partner: "",
  leadTimeDays: "0",
  supplierType: "LOCAL",
  preferredVendor: false,
};

export const supplierTypeOptions = [
  { value: "LOCAL", label: "Local" },
  { value: "FOREIGN", label: "Foreign" },
  { value: "SERVICE", label: "Service" },
];

type FetchVendorDetailParams = { page?: number; limit?: number; search?: string };

type UnknownRecord = Record<string, unknown>;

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

function toNumberValue(value: unknown, fallback = 0) {
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : fallback;
}

function toNullableNumber(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return undefined;
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : undefined;
}

function toNullableString(value: string | number | null | undefined) {
  if (value === null || value === undefined) return undefined;
  const trimmedValue = String(value).trim();
  return trimmedValue ? trimmedValue : undefined;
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

function toEntityReference(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return undefined;
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return undefined;
  return { id: numericValue };
}

function cleanPayload<T extends Record<string, unknown>>(payload: T): T {
  return Object.fromEntries(
    Object.entries(payload).filter(([, value]) => value !== undefined && value !== ""),
  ) as T;
}


export function mapVendorDetailRecord(record: unknown, index = 0): VendorDetailRecord {
  const item = (record || {}) as UnknownRecord;
  const partner = item.partner ?? item.businessPartner ?? item.vendor ?? item.supplier;

  return {
    id: toStringValue(item.id, `vendor-detail-${index + 1}`),
    partner: readEntityLabel(partner),
    partnerId: readEntityValue(partner, ["id"]),
    leadTimeDays: toNumberValue(item.leadTimeDays ?? item.leadTime ?? item.deliveryLeadTime),
    supplierType: toStringValue(item.supplierType ?? item.type, "LOCAL"),
    preferredVendor: Boolean(item.preferredVendor ?? item.preferred ?? false),
  };
}

export function mapVendorDetailToFormData(record: unknown): VendorDetailFormData {
  const item = (record || {}) as UnknownRecord;
  const partner = item.partner ?? item.businessPartner ?? item.vendor ?? item.supplier;

  return {
    partner: readEntityValue(partner, ["id"]),
    leadTimeDays: toStringValue(item.leadTimeDays ?? item.leadTime ?? item.deliveryLeadTime, "0"),
    supplierType: toStringValue(item.supplierType ?? item.type, "LOCAL"),
    preferredVendor: Boolean(item.preferredVendor ?? item.preferred ?? false),
  };
}

export function buildVendorDetailPayload(formData: VendorDetailFormData): VendorDetailPayload {
  return cleanPayload({
    partner: toEntityReference(formData.partner),
    leadTimeDays: toNullableNumber(formData.leadTimeDays),
    supplierType: toNullableString(formData.supplierType),
    preferredVendor: Boolean(formData.preferredVendor),
  });
}

export async function fetchVendorDetails(params: FetchVendorDetailParams = {}): Promise<InventoryListResponse<VendorDetailRecord>> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    params.page ?? 1,
  );
  const result = await api.get(request.endpoint, { params: request.params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch vendor details"));
  const response = normalizeListResponse<unknown>(result.data);
  return { data: response.data.map(mapVendorDetailRecord), total: response.total };
}

export async function getVendorDetailById(id: string | number): Promise<VendorDetailFormData> {
  const result = await api.get(`${BASE_PATH}/${id}`);
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch vendor detail"));
  return mapVendorDetailToFormData(result.data);
}

export async function createVendorDetail(data: VendorDetailPayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to create vendor detail"));
  return result.data;
}

export async function updateVendorDetail(id: string | number, data: VendorDetailPayload) {
  const result = await api.put(`${BASE_PATH}/${id}`, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to update vendor detail"));
  return result.data;
}

export async function deleteVendorDetail(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${id}`);
  if (!result.success) throw new Error(formatApiError(result, "Failed to delete vendor detail"));
  return result.data;
}
