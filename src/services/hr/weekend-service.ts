import { api } from "@/utils/api.service";
import type {
  FetchWeekendParams,
  WeekendData,
  WeekendFormData,
  WeekendListResponse,
  WeekendPayload,
} from "@/types/hr/weekend";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

type UnknownRecord = Record<string, unknown>;
const BASE_PATH = "/api/v1/hr/weekends";

export const emptyWeekendFormData: WeekendFormData = {
  code: "",
  name: "",
  weekend1: "Friday",
  weekend2: "Saturday",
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
function toApiPage(page: number | undefined) { return Math.max(0, (page ?? 1) - 1); }
function normalizeListResponse(data: unknown): { records: unknown[]; total: number } {
  if (Array.isArray(data)) return { records: data, total: data.length };
  const root = getObject(data) ?? {};
  const payload = getObject(root.data) ?? root;
  const records =
    (Array.isArray(payload.content) && payload.content) ||
    (Array.isArray(payload.records) && payload.records) ||
    (Array.isArray(payload.items) && payload.items) ||
    (Array.isArray(payload.results) && payload.results) ||
    (Array.isArray(payload.data) && payload.data) || [];
  const rawTotal = payload.totalElements ?? payload.totalItems ?? payload.total ?? root.totalElements ?? root.totalItems ?? root.total ?? records.length;
  const total = Number(rawTotal);
  return { records, total: Number.isFinite(total) ? total : records.length };
}
function formatApiError(result: { message?: string; error?: unknown }, fallback: string) {
  if (typeof result.error === "string" && result.error.trim()) return `${fallback}: ${result.error}`;
  if (result.error && typeof result.error === "object") {
    const error = result.error as UnknownRecord;
    const detail = error.message ?? error.error ?? error.detail;
    if (detail) return `${fallback}: ${String(detail)}`;
  }
  return result.message || fallback;
}
function getEndpoint(id: string | number) {
  const value = String(id).trim();
  if (!value) throw new Error("Weekend ID is required.");
  return `${BASE_PATH}/${encodeURIComponent(value)}`;
}

export function mapWeekendRecord(record: unknown): WeekendData {
  const item = getObject(record) ?? {};
  return {
    id: toStringValue(item.id),
    code: toStringValue(item.code),
    name: toStringValue(item.name),
    weekend1: toStringValue(item.weekend1 ?? item.firstWeekend ?? item.weekendDay1),
    weekend2: toStringValue(item.weekend2 ?? item.secondWeekend ?? item.weekendDay2),
  };
}
export function mapWeekendToFormData(record: unknown): WeekendFormData {
  const item = mapWeekendRecord(record);
  return { code: item.code, name: item.name, weekend1: item.weekend1, weekend2: item.weekend2 };
}
export function buildWeekendPayload(formData: WeekendFormData): WeekendPayload {
  const code = formData.code.trim();
  const name = formData.name.trim();
  const weekend1 = formData.weekend1.trim();
  const weekend2 = formData.weekend2.trim();
  if (!code) throw new Error("Weekend code is required.");
  if (!name) throw new Error("Weekend name is required.");
  if (!weekend1) throw new Error("Weekend 1 is required.");
  if (weekend2 && weekend1 === weekend2) throw new Error("Weekend 1 and Weekend 2 cannot be the same day.");
  return { code, name, weekend1, weekend2: weekend2 || null };
}
export async function fetchWeekends(params: FetchWeekendParams = {}): Promise<WeekendListResponse> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );
  const result = await api.get(request.endpoint, { params: request.params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch weekends"));
  const response = normalizeListResponse(result.data);
  return { data: response.records.map(mapWeekendRecord), total: response.total };
}
export async function getWeekendById(id: string | number): Promise<WeekendFormData> {
  const result = await api.get(getEndpoint(id));
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch weekend"));
  return mapWeekendToFormData(result.data);
}
export async function createWeekend(data: WeekendPayload) { const result = await api.post(BASE_PATH, data); if (!result.success) throw new Error(formatApiError(result, "Failed to create weekend")); return result.data; }
export async function updateWeekend(id: string | number, data: WeekendPayload) { const result = await api.put(getEndpoint(id), data); if (!result.success) throw new Error(formatApiError(result, "Failed to update weekend")); return result.data; }
export async function deleteWeekend(id: string | number) { const result = await api.delete(getEndpoint(id)); if (!result.success) throw new Error(formatApiError(result, "Failed to delete weekend")); return result.data; }
