import { api } from "@/utils/api.service";
import type { InventoryListResponse } from "@/types/inventory/inventory";
import type { LetterOfCreditFormData, LetterOfCreditPayload, LetterOfCreditRecord } from "@/types/inventory/letter-of-credit";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/inventory/letters-of-credit";

type FetchLetterOfCreditParams = { page?: number; limit?: number; search?: string };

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


export const emptyLetterOfCreditFormData: LetterOfCreditFormData = {
  lcNumber: "",
  lcDate: new Date().toISOString().split("T")[0],
  lcValue: "0",
  currency: "BDT",
  exchangeRate: "1",
  issuingBank: "",
  advisingBank: "",
  portOfLoading: "",
  portOfDischarge: "",
  expiryDate: "",
  status: "DRAFT",
  remarks: "",
};

export const letterOfCreditStatusOptions = [
  { value: "DRAFT", label: "Draft" },
  { value: "OPENED", label: "Opened" },
  { value: "CLOSED", label: "Closed" },
  { value: "CANCELLED", label: "Cancelled" },
];

export function mapLetterOfCreditRecord(record: unknown, index = 0): LetterOfCreditRecord {
  const item = (record || {}) as UnknownRecord;
  const supplier = item.supplier ?? item.vendor ?? item.businessPartner;
  return {
    id: toStringValue(item.id, `letter-of-credit-${index + 1}`),
    lcNumber: toStringValue(item.lcNumber ?? item.lcNo ?? item.code),
    lcDate: toStringValue(item.lcDate ?? item.openingDate ?? item.date),
    lcValue: toNumberValue(item.lcValue ?? item.value ?? item.amount),
    currency: toStringValue(item.currency, "BDT"),
    issuingBank: readEntityLabel(item.issuingBank),
    advisingBank: toStringValue(item.advisingBank),
    status: toStringValue(item.status, "DRAFT"),
  };
}

export function mapLetterOfCreditToFormData(record: unknown): LetterOfCreditFormData {
  const item = (record || {}) as UnknownRecord;
  return {
    lcNumber: toStringValue(item.lcNumber ?? item.lcNo ?? item.code),
    lcDate: toStringValue(item.lcDate ?? item.openingDate ?? item.date, new Date().toISOString().split("T")[0]),
    lcValue: toStringValue(item.lcValue ?? item.value ?? item.amount, "0"),
    currency: toStringValue(item.currency, "BDT"),
    exchangeRate: toStringValue(item.exchangeRate, "1"),
    issuingBank: readEntityValue(item.issuingBank, ["id", "name"]),
    advisingBank: toStringValue(item.advisingBank),
    portOfLoading: toStringValue(item.portOfLoading),
    portOfDischarge: toStringValue(item.portOfDischarge),
    expiryDate: toStringValue(item.expiryDate ?? item.validTo),
    status: toStringValue(item.status, "DRAFT"),
    remarks: toStringValue(item.remarks ?? item.description),
  };
}

export function buildLetterOfCreditPayload(formData: LetterOfCreditFormData): LetterOfCreditPayload {
  return cleanPayload({
    lcNumber: toNullableString(formData.lcNumber),
    lcDate: toNullableString(formData.lcDate),
    lcValue: toNullableNumber(formData.lcValue),
    currency: toNullableString(formData.currency),
    exchangeRate: toNullableNumber(formData.exchangeRate),
    issuingBank: toEntityReference(formData.issuingBank) ?? toNullableString(formData.issuingBank),
    advisingBank: toNullableString(formData.advisingBank),
    portOfLoading: toNullableString(formData.portOfLoading),
    portOfDischarge: toNullableString(formData.portOfDischarge),
    expiryDate: toNullableString(formData.expiryDate),
    status: toNullableString(formData.status),
    remarks: toNullableString(formData.remarks),
  });
}

export async function fetchLetterOfCredits(params: FetchLetterOfCreditParams = {}): Promise<InventoryListResponse<LetterOfCreditRecord>> {
  const normalPage = Math.max(0, (params.page ?? 1) - 1);
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    normalPage,
  );
  const result = await api.get(request.endpoint, { params: request.params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch letters of credit"));
  const response = normalizeListResponse<unknown>(result.data);
  return { data: response.data.map(mapLetterOfCreditRecord), total: response.total };
}

export async function getLetterOfCreditById(id: string | number): Promise<LetterOfCreditFormData> {
  const result = await api.get(`${BASE_PATH}/${id}`);
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch letter of credit"));
  return mapLetterOfCreditToFormData(result.data);
}

export async function createLetterOfCredit(data: LetterOfCreditPayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to create letter of credit"));
  return result.data;
}

export async function updateLetterOfCredit(id: string | number, data: LetterOfCreditPayload) {
  const result = await api.put(`${BASE_PATH}/${id}`, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to update letter of credit"));
  return result.data;
}

export async function deleteLetterOfCredit(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${id}`);
  if (!result.success) throw new Error(formatApiError(result, "Failed to delete letter of credit"));
  return result.data;
}

export async function updateLetterOfCreditStatus(id: string | number, status: string) {
  const result = await api.put(`${BASE_PATH}/${id}/status?status=${encodeURIComponent(status)}`);
  if (!result.success) throw new Error(formatApiError(result, "Failed to update letter of credit status"));
  return result.data;
}

export async function fetchLetterOfCreditOptions() {
  const response = await fetchLetterOfCredits({ page: 1, limit: 500 });
  return response.data
    .filter((item: any) => item.status === "OPENED")
    .map((item: any) => ({
      value: String(item.id),
      label: item.lcNumber,
      currency: item.currency,
      exchangeRate: item.exchangeRate
    }));
}

export async function getPOsByLetterOfCredit(id: string | number) {
  const result = await api.get(`/api/v1/inventory/purchase-orders/by-lc/${id}`);
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch linked purchase orders"));
  const response = normalizeListResponse<any>(result.data);
  return response.data;
}
