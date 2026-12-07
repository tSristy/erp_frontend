import { api } from "@/utils/api.service";
import type { InventoryListResponse, InventorySelectOption } from "@/types/inventory/inventory";
import type {
  CostHeadFormData,
  CostHeadPayload,
  CostHeadRecord,
} from "@/types/inventory/cost-head";
import type {
  CostAccountingTreatment,
  CostCalculationBasis,
  CostHeadOptionMeta,
} from "@/utils/purchase-costs";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/inventory/cost-heads";

export const emptyCostHeadFormData: CostHeadFormData = {
  code: "",
  name: "",
  type: "LANDING",
  defaultTreatment: "INVENTORY_COST",
  defaultCalculationBasis: "FIXED_AMOUNT",
  defaultIncludedInInventoryCost: true,
  defaultPayableToVendor: true,
  accountId: "",
};

export const costHeadTypeOptions = [
  { value: "INVENTORY", label: "Inventory" },
  { value: "EXPENSE", label: "Expense" },
  { value: "LANDING", label: "Landing Cost" },
  { value: "TAX", label: "Tax / VAT / VDS / TDS" },
];

type FetchCostHeadParams = {
  page?: number;
  limit?: number;
  search?: string;
};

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

function toNullableString(value: string) {
  const trimmedValue = value.trim();
  return trimmedValue ? trimmedValue : undefined;
}

function cleanPayload<T extends Record<string, unknown>>(payload: T): T {
  return Object.fromEntries(
    Object.entries(payload).filter(([, value]) => value !== undefined && value !== ""),
  ) as T;
}

export function mapCostHeadRecord(record: unknown, index = 0): CostHeadRecord {
  const item = (record || {}) as UnknownRecord;
  const account = (item.account && typeof item.account === "object" ? item.account : null) as UnknownRecord | null;

  return {
    id: toStringValue(item.id, `cost-head-${index + 1}`),
    code: toStringValue(item.code ?? item.costHeadCode),
    name: toStringValue(item.name ?? item.costHeadName),
    type: toStringValue(item.type ?? item.costHeadType),
    defaultTreatment: (item.defaultTreatment as CostAccountingTreatment) || "INVENTORY_COST",
    defaultCalculationBasis: (item.defaultCalculationBasis as CostCalculationBasis) || "FIXED_AMOUNT",
    defaultIncludedInInventoryCost:
      item.defaultIncludedInInventoryCost !== undefined
        ? Boolean(item.defaultIncludedInInventoryCost)
        : true,
    defaultPayableToVendor:
      item.defaultPayableToVendor !== undefined
        ? Boolean(item.defaultPayableToVendor)
        : true,
    accountId: account?.id ? String(account.id) : toStringValue(item.accountId),
    accountName: account?.name ? String(account.name) : toStringValue(item.accountName),
  };
}

export function mapCostHeadToFormData(record: unknown): CostHeadFormData {
  const item = (record || {}) as UnknownRecord;
  const account = (item.account && typeof item.account === "object" ? item.account : null) as UnknownRecord | null;

  return {
    code: toStringValue(item.code ?? item.costHeadCode),
    name: toStringValue(item.name ?? item.costHeadName),
    type: toStringValue(item.type ?? item.costHeadType, "LANDING"),
    defaultTreatment: (item.defaultTreatment as CostAccountingTreatment) || "INVENTORY_COST",
    defaultCalculationBasis: (item.defaultCalculationBasis as CostCalculationBasis) || "FIXED_AMOUNT",
    defaultIncludedInInventoryCost:
      item.defaultIncludedInInventoryCost !== undefined
        ? Boolean(item.defaultIncludedInInventoryCost)
        : true,
    defaultPayableToVendor:
      item.defaultPayableToVendor !== undefined
        ? Boolean(item.defaultPayableToVendor)
        : true,
    accountId: account?.id ? String(account.id) : toStringValue(item.accountId),
  };
}

export function buildCostHeadPayload(formData: CostHeadFormData): CostHeadPayload {
  const numericAccountId = formData.accountId ? Number(formData.accountId) : NaN;
  return cleanPayload({
    code: toNullableString(formData.code),
    name: toNullableString(formData.name),
    type: toNullableString(formData.type),
    defaultTreatment: formData.defaultTreatment,
    defaultCalculationBasis: formData.defaultCalculationBasis,
    defaultIncludedInInventoryCost: Boolean(formData.defaultIncludedInInventoryCost),
    defaultPayableToVendor: Boolean(formData.defaultPayableToVendor),
    account: Number.isFinite(numericAccountId) && numericAccountId > 0 ? { id: numericAccountId } : undefined,
  });
}

export async function fetchCostHeads(params: FetchCostHeadParams = {}): Promise<InventoryListResponse<CostHeadRecord>> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    params.page ?? 1,
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch cost heads"));
  }

  const response = normalizeListResponse<unknown>(result.data);

  return {
    data: response.data.map(mapCostHeadRecord),
    total: response.total,
  };
}

export async function getCostHeadById(id: string | number): Promise<CostHeadFormData> {
  const result = await api.get(`${BASE_PATH}/${id}`);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch cost head"));
  }

  return mapCostHeadToFormData(result.data);
}

export async function createCostHead(data: CostHeadPayload) {
  const result = await api.post(BASE_PATH, data);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to create cost head"));
  }

  return result.data;
}

export async function updateCostHead(id: string | number, data: CostHeadPayload) {
  const result = await api.put(`${BASE_PATH}/${id}`, data);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to update cost head"));
  }

  return result.data;
}

export async function deleteCostHead(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${id}`);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to delete cost head"));
  }

  return result.data;
}


export async function fetchCostHeadOptions(): Promise<InventorySelectOption[]> {
  const result = await fetchCostHeads({ page: 1, limit: 500 });

  return result.data.map((costHead) => ({
    value: String(costHead.id),
    label: costHead.name || costHead.code || String(costHead.id),
    meta: costHead.code || costHead.type || "",
  }));
}

export async function fetchCostHeadOptionsWithMeta(): Promise<CostHeadOptionMeta[]> {
  const result = await fetchCostHeads({ page: 1, limit: 500 });

  return result.data.map((costHead) => ({
    value: String(costHead.id),
    label: costHead.name || costHead.code || String(costHead.id),
    meta: costHead.code || costHead.type || "",
    defaultTreatment: costHead.defaultTreatment,
    defaultCalculationBasis: costHead.defaultCalculationBasis,
    defaultIncludedInInventoryCost: costHead.defaultIncludedInInventoryCost,
    defaultPayableToVendor: costHead.defaultPayableToVendor,
    accountId: costHead.accountId,
    accountName: costHead.accountName,
  }));
}
