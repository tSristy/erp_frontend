import { api } from "@/utils/api.service";
import type {
  FetchHolidayParams,
  HolidayData,
  HolidayFormData,
  HolidayListResponse,
  HolidayPayload,
} from "@/types/hr/holiday";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

type UnknownRecord = Record<string, unknown>;

const BASE_PATH = "/api/v1/hr/holidays";

export const emptyHolidayFormData: HolidayFormData = {
  code: "",
  name: "",
  fromDate: "",
  toDate: "",
  type: "",
};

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

function normalizeListResponse(data: unknown): { records: unknown[]; total: number } {
  if (Array.isArray(data)) return { records: data, total: data.length };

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

function getHolidayEndpoint(id: string | number) {
  const normalizedId = String(id).trim();
  if (!normalizedId) throw new Error("Holiday ID is required.");
  return `${BASE_PATH}/${encodeURIComponent(normalizedId)}`;
}

export function mapHolidayRecord(record: unknown): HolidayData {
  const item = getObject(record) ?? {};

  return {
    id: toStringValue(item.id),
    code: toStringValue(item.code ?? item.holidayCode),
    name: toStringValue(item.name ?? item.holidayName),
    fromDate: toStringValue(item.fromDate ?? item.startDate),
    toDate: toStringValue(item.toDate ?? item.endDate),
    type: toStringValue(item.type ?? item.holidayType),
  };
}

export function mapHolidayToFormData(record: unknown): HolidayFormData {
  const holiday = mapHolidayRecord(record);
  return {
    code: holiday.code,
    name: holiday.name,
    fromDate: holiday.fromDate,
    toDate: holiday.toDate,
    type: holiday.type,
  };
}

export function buildHolidayPayload(formData: HolidayFormData): HolidayPayload {
  const code = formData.code.trim();
  const name = formData.name.trim();
  const fromDate = formData.fromDate.trim();
  const toDate = formData.toDate.trim();
  const type = formData.type.trim();

  if (!code) throw new Error("Holiday code is required.");
  if (!name) throw new Error("Holiday name is required.");
  if (!type) throw new Error("Holiday type is required.");
  if (!fromDate) throw new Error("Holiday from date is required.");
  if (!toDate) throw new Error("Holiday to date is required.");
  if (toDate < fromDate) throw new Error("Holiday to date cannot be earlier than from date.");

  return { code, name, fromDate, toDate, type };
}

export async function fetchHolidays(
  params: FetchHolidayParams = {},
): Promise<HolidayListResponse> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch holidays"));
  }

  const response = normalizeListResponse(result.data);
  return {
    data: response.records.map(mapHolidayRecord),
    total: response.total,
  };
}

export async function getHolidayById(id: string | number): Promise<HolidayFormData> {
  const result = await api.get(getHolidayEndpoint(id));
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch holiday"));
  }
  return mapHolidayToFormData(result.data);
}

export async function createHoliday(data: HolidayPayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to create holiday"));
  }
  return result.data;
}

export async function updateHoliday(id: string | number, data: HolidayPayload) {
  const result = await api.put(getHolidayEndpoint(id), data);
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to update holiday"));
  }
  return result.data;
}

export async function deleteHoliday(id: string | number) {
  const result = await api.delete(getHolidayEndpoint(id));
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to delete holiday"));
  }
  return result.data;
}
