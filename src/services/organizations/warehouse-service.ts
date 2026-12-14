import { api } from "@/utils/api.service";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";
import type { InventoryListResponse } from "@/types/inventory/inventory";
import type {
  WarehouseFormData,
  WarehousePayload,
  WarehouseRecord,
} from "@/types/organizations/warehouse";

const BASE_PATH = "/api/v1/inventory/warehouses";

type FetchWarehouseParams = {
  page?: number;
  limit?: number;
  search?: string;
};

type UnknownRecord = Record<string, unknown>;

export const warehouseTypes = [
  "CENTRAL",
  "FACTORY",
  "DISTRIBUTION",
  "TRANSIT",
  "RETAIL",
];

export const warehouseCategories = [
  "RAW",
  "FINISHED_GOODS",
  "DAMAGE",
  "RETURNS",
];

export const accountOptions = [
  "Inventory Control",
  "Cost of Goods Sold",
  "Sales Revenue",
  "Sales Return",
  "Work in Progress",
  "VAT Payable",
];

export const emptyWarehouseFormData: WarehouseFormData = {
  code: "",
  name: "",
  shortName: "",
  type: "",
  warehouseCategory: "",
  displayOrder: "",
  active: true,
  defaultWarehouse: false,
  allowNegativeStock: false,
  batchManaged: false,
  serialManaged: false,
  binManaged: true,
  quarantineEnabled: false,
  contactPerson: "",
  email: "",
  phone: "",
  vatNumber: "",
  country: "",
  city: "",
  zipCode: "",
  address: "",
  latitude: "",
  longitude: "",
  effectiveFrom: "",
  effectiveTo: "",
  remarks: "",
  branch: "",
  inventoryAccount: "",
  cogsAccount: "",
  salesRevenueAccount: "",
  salesReturnAccount: "",
  wipAccount: "",
  vatPayableAccount: "",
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

function toBooleanValue(value: unknown, fallback = false) {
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

function toEntityReference(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return undefined;
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return String(value);
  return { id: numericValue };
}

function toApiPage(page: number | undefined) {
  return Math.max(0, (page ?? 1) - 1);
}

function cleanPayload<T extends Record<string, unknown>>(payload: T): T {
  return Object.fromEntries(
    Object.entries(payload).filter(([, value]) => value !== undefined && value !== ""),
  ) as T;
}

function toDateInputValue(value: unknown): string {
  if (!value) return "";
  if (Array.isArray(value) && value.length >= 3) {
    const y = String(value[0]).padStart(4, "0");
    const m = String(value[1]).padStart(2, "0");
    const d = String(value[2]).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  const str = String(value).trim();
  if (str.includes("T")) {
    return str.split("T")[0];
  }
  return str;
}

export function mapWarehouseRecord(record: unknown, index = 0): WarehouseRecord {
  const item = (record || {}) as UnknownRecord;
  const branch = item.branch ?? item.branchId ?? item.branchName;

  return {
    id: toStringValue(item.id, `warehouse-${index + 1}`),
    code: toStringValue(item.code ?? item.warehouseCode),
    name: toStringValue(item.name ?? item.warehouseName ?? item.title),
    shortName: toStringValue(item.shortName ?? item.shortCode),
    type: toStringValue(item.type ?? item.warehouseType),
    warehouseCategory: toStringValue(item.warehouseCategory ?? item.category),
    displayOrder: toStringValue(item.displayOrder ?? item.sequenceNo),
    active: toBooleanValue(item.active, true),
    defaultWarehouse: toBooleanValue(item.defaultWarehouse ?? item.isDefaultWarehouse, false),
    allowNegativeStock: toBooleanValue(item.allowNegativeStock, false),
    batchManaged: toBooleanValue(item.batchManaged ?? item.isBatchManaged, false),
    serialManaged: toBooleanValue(item.serialManaged ?? item.isSerialManaged, false),
    binManaged: toBooleanValue(item.binManaged ?? item.isBinManaged, false),
    quarantineEnabled: toBooleanValue(item.quarantineEnabled, false),
    contactPerson: toStringValue(item.contactPerson ?? item.contactName),
    email: toStringValue(item.email),
    phone: toStringValue(item.phone),
    vatNumber: toStringValue(item.vatNumber ?? item.binNumber),
    country: toStringValue(item.country),
    city: toStringValue(item.city),
    zipCode: toStringValue(item.zipCode ?? item.postalCode),
    address: toStringValue(item.address ?? item.addressLine),
    latitude: toStringValue(item.latitude),
    longitude: toStringValue(item.longitude),
    effectiveFrom: toDateInputValue(item.effectiveFrom ?? item.startDate),
    effectiveTo: toDateInputValue(item.effectiveTo ?? item.endDate),
    remarks: toStringValue(item.remarks ?? item.notes),
    branch: readEntityLabel(branch),
    branchId: readEntityValue(branch, ["id"]),
    inventoryAccount: readEntityValue(item.inventoryAccount, ["id"]) || toStringValue(item.inventoryAccountId) || readEntityLabel(item.inventoryAccount),
    cogsAccount: readEntityValue(item.cogsAccount, ["id"]) || toStringValue(item.cogsAccountId) || readEntityLabel(item.cogsAccount),
    salesRevenueAccount: readEntityValue(item.salesRevenueAccount, ["id"]) || toStringValue(item.salesRevenueAccountId) || readEntityLabel(item.salesRevenueAccount),
    salesReturnAccount: readEntityValue(item.salesReturnAccount, ["id"]) || toStringValue(item.salesReturnAccountId) || readEntityLabel(item.salesReturnAccount),
    wipAccount: readEntityValue(item.wipAccount, ["id"]) || toStringValue(item.wipAccountId) || readEntityLabel(item.wipAccount),
    vatPayableAccount: readEntityValue(item.vatPayableAccount, ["id"]) || toStringValue(item.vatPayableAccountId) || readEntityLabel(item.vatPayableAccount),
  };
}

export function mapWarehouseToFormData(record: unknown): WarehouseFormData {
  const item = mapWarehouseRecord(record);

  return {
    code: item.code,
    name: item.name,
    shortName: item.shortName,
    type: item.type,
    warehouseCategory: item.warehouseCategory,
    displayOrder: item.displayOrder,
    active: item.active,
    defaultWarehouse: item.defaultWarehouse,
    allowNegativeStock: item.allowNegativeStock,
    batchManaged: item.batchManaged,
    serialManaged: item.serialManaged,
    binManaged: item.binManaged,
    quarantineEnabled: item.quarantineEnabled,
    contactPerson: item.contactPerson,
    email: item.email,
    phone: item.phone,
    vatNumber: item.vatNumber,
    country: item.country,
    city: item.city,
    zipCode: item.zipCode,
    address: item.address,
    latitude: item.latitude,
    longitude: item.longitude,
    effectiveFrom: item.effectiveFrom,
    effectiveTo: item.effectiveTo,
    remarks: item.remarks,
    branch: item.branchId ? String(item.branchId) : item.branch,
    inventoryAccount: item.inventoryAccount,
    cogsAccount: item.cogsAccount,
    salesRevenueAccount: item.salesRevenueAccount,
    salesReturnAccount: item.salesReturnAccount,
    wipAccount: item.wipAccount,
    vatPayableAccount: item.vatPayableAccount,
  };
}

export function buildWarehousePayload(formData: WarehouseFormData): WarehousePayload {
  return cleanPayload({
    code: formData.code.trim(),
    name: formData.name.trim(),
    shortName: toNullableString(formData.shortName),
    type: toNullableString(formData.type),
    warehouseCategory: toNullableString(formData.warehouseCategory),
    displayOrder: toNullableNumber(formData.displayOrder),
    active: formData.active,
    defaultWarehouse: formData.defaultWarehouse,
    allowNegativeStock: formData.allowNegativeStock,
    batchManaged: formData.batchManaged,
    serialManaged: formData.serialManaged,
    binManaged: formData.binManaged,
    quarantineEnabled: formData.quarantineEnabled,
    contactPerson: toNullableString(formData.contactPerson),
    email: toNullableString(formData.email),
    phone: toNullableString(formData.phone),
    vatNumber: toNullableString(formData.vatNumber),
    country: toNullableString(formData.country),
    city: toNullableString(formData.city),
    zipCode: toNullableString(formData.zipCode),
    address: toNullableString(formData.address),
    latitude: toNullableNumber(formData.latitude),
    longitude: toNullableNumber(formData.longitude),
    effectiveFrom: formData.effectiveFrom || null,
    effectiveTo: formData.effectiveTo || null,
    remarks: toNullableString(formData.remarks),
    branch: toEntityReference(formData.branch),
    branchId: toNullableNumber(formData.branch),
    inventoryAccountId: toNullableNumber(formData.inventoryAccount),
    inventoryAccount: toEntityReference(formData.inventoryAccount),
    cogsAccountId: toNullableNumber(formData.cogsAccount),
    cogsAccount: toEntityReference(formData.cogsAccount),
    salesRevenueAccountId: toNullableNumber(formData.salesRevenueAccount),
    salesRevenueAccount: toEntityReference(formData.salesRevenueAccount),
    salesReturnAccountId: toNullableNumber(formData.salesReturnAccount),
    salesReturnAccount: toEntityReference(formData.salesReturnAccount),
    wipAccountId: toNullableNumber(formData.wipAccount),
    wipAccount: toEntityReference(formData.wipAccount),
    vatPayableAccountId: toNullableNumber(formData.vatPayableAccount),
    vatPayableAccount: toEntityReference(formData.vatPayableAccount),
  });
}

export async function fetchWarehouses(params: FetchWarehouseParams = {}): Promise<InventoryListResponse<WarehouseRecord>> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );

  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch warehouses"));
  }

  const response = normalizeListResponse<unknown>(result.data);

  return {
    data: response.data.map(mapWarehouseRecord),
    total: response.total,
  };
}

function getWarehouseEndpoint(id: string | number) {
  const normalizedId = String(id).trim();
  if (!normalizedId) throw new Error("A valid warehouse ID is required.");
  return `${BASE_PATH}/${encodeURIComponent(normalizedId)}`;
}

export async function getWarehouseById(id: string | number): Promise<WarehouseFormData> {
  const result = await api.get(getWarehouseEndpoint(id));

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch warehouse"));
  }

  return mapWarehouseToFormData(result.data);
}

export async function createWarehouse(data: WarehousePayload) {
  const result = await api.post(BASE_PATH, data);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to create warehouse"));
  }

  return result.data;
}

export async function updateWarehouse(id: string | number, data: WarehousePayload) {
  const result = await api.put(getWarehouseEndpoint(id), data);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to update warehouse"));
  }

  return result.data;
}

export async function deleteWarehouse(id: string | number) {
  const result = await api.delete(getWarehouseEndpoint(id));

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to delete warehouse"));
  }

  return result.data;
}
