import { api } from "@/utils/api.service";
import type {
  BiometricDeviceData,
  BiometricDeviceFormData,
  BiometricDeviceListResponse,
  BiometricDevicePayload,
  FetchBiometricDeviceParams,
} from "@/types/hr/biometric-device";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

type UnknownRecord = Record<string, unknown>;

const BASE_PATH = "/api/v1/hr/biometric-devices";

export const emptyBiometricDeviceFormData: BiometricDeviceFormData = {
  deviceCode: "",
  deviceName: "",
  ipAddress: "",
  port: "4370",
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

function getBiometricDeviceEndpoint(id: string | number) {
  const normalizedId = String(id).trim();
  if (!normalizedId) throw new Error("Biometric device ID is required.");
  return `${BASE_PATH}/${encodeURIComponent(normalizedId)}`;
}

export function mapBiometricDeviceRecord(record: unknown): BiometricDeviceData {
  const item = getObject(record) ?? {};

  return {
    id: toStringValue(item.id),
    deviceCode: toStringValue(item.deviceCode ?? item.code),
    deviceName: toStringValue(item.deviceName ?? item.name),
    ipAddress: toStringValue(item.ipAddress ?? item.ip ?? item.host),
    port: toStringValue(item.port ?? item.devicePort),
  };
}

export function mapBiometricDeviceToFormData(record: unknown): BiometricDeviceFormData {
  const device = mapBiometricDeviceRecord(record);
  return {
    deviceCode: device.deviceCode,
    deviceName: device.deviceName,
    ipAddress: device.ipAddress,
    port: toStringValue(device.port),
  };
}

export function buildBiometricDevicePayload(
  formData: BiometricDeviceFormData,
): BiometricDevicePayload {
  const deviceCode = formData.deviceCode.trim();
  const deviceName = formData.deviceName.trim();
  const ipAddress = formData.ipAddress.trim();
  const portText = formData.port.trim();

  if (!deviceCode) throw new Error("Device code is required.");
  if (!deviceName) throw new Error("Device name is required.");

  let port: number | undefined;
  if (portText) {
    const parsedPort = Number(portText);
    if (!Number.isInteger(parsedPort) || parsedPort <= 0 || parsedPort > 65535) {
      throw new Error("Port must be a valid number between 1 and 65535.");
    }
    port = parsedPort;
  }

  return {
    deviceCode,
    deviceName,
    ...(ipAddress ? { ipAddress } : {}),
    ...(port !== undefined ? { port } : {}),
  };
}

export async function fetchBiometricDevices(
  params: FetchBiometricDeviceParams = {},
): Promise<BiometricDeviceListResponse> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch biometric devices"));
  }

  const response = normalizeListResponse(result.data);
  return {
    data: response.records.map(mapBiometricDeviceRecord),
    total: response.total,
  };
}

export async function getBiometricDeviceById(
  id: string | number,
): Promise<BiometricDeviceFormData> {
  const result = await api.get(getBiometricDeviceEndpoint(id));
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch biometric device"));
  }
  return mapBiometricDeviceToFormData(result.data);
}

export async function createBiometricDevice(data: BiometricDevicePayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to create biometric device"));
  }
  return result.data;
}

export async function updateBiometricDevice(
  id: string | number,
  data: BiometricDevicePayload,
) {
  const result = await api.put(getBiometricDeviceEndpoint(id), data);
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to update biometric device"));
  }
  return result.data;
}

export async function deleteBiometricDevice(id: string | number) {
  const result = await api.delete(getBiometricDeviceEndpoint(id));
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to delete biometric device"));
  }
  return result.data;
}
