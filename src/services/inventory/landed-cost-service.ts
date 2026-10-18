import { api } from "@/utils/api.service";
import type { InventoryListResponse } from "@/types/inventory/inventory";
import type {
  LandedCostVoucherFormData,
  LandedCostVoucherPayload,
  LandedCostVoucherRecord,
} from "@/types/inventory/landed-cost";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/inventory/landed-cost-vouchers";

export const emptyLandedCostVoucherFormData: LandedCostVoucherFormData = {
  voucherNo: "",
  postingDate: "",
  referenceNo: "",
  goodsReceipt: "",
  totalSecondaryCost: "0",
  status: "DRAFT",
  details: [{ costHead: "", amount: 0, relatedInvoice: "" }],
};

type FetchLandedCostParams = {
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

function toNullableNumber(value: string) {
  const trimmedValue = value.trim();
  if (!trimmedValue) return undefined;

  const numericValue = Number(trimmedValue);
  return Number.isFinite(numericValue) ? numericValue : undefined;
}

function cleanPayload<T extends Record<string, unknown>>(payload: T): T {
  return Object.fromEntries(
    Object.entries(payload).filter(([, value]) => value !== undefined && value !== ""),
  ) as T;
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

function readDetailsCollection(item: UnknownRecord, keys: string[]) {
  for (const key of keys) {
    const value = item[key];
    if (Array.isArray(value) && value.length) return value;
  }
  return [];
}

export function mapLandedCostVoucherRecord(record: unknown, index = 0): LandedCostVoucherRecord {
  const item = (record || {}) as UnknownRecord;
  const goodsReceipt = item.goodsReceipt ?? item.receipt ?? item.goodsReceiptId;

  return {
    id: toStringValue(item.id, `landed-cost-${index + 1}`),
    voucherNo: toStringValue(item.voucherNo ?? item.landedCostNo ?? item.number),
    postingDate: toStringValue(item.postingDate ?? item.date ?? item.voucherDate),
    referenceNo: toStringValue(item.referenceNo ?? item.referenceNumber ?? item.refNo),
    totalSecondaryCost: toStringValue(item.totalSecondaryCost ?? item.secondaryCost ?? item.amount ?? item.totalAmount, "0"),
    status: toStringValue(item.status, "DRAFT"),
  };
}

export function mapLandedCostVoucherToFormData(record: unknown): LandedCostVoucherFormData {
  const item = (record || {}) as UnknownRecord;
  const mapped = mapLandedCostVoucherRecord(record);
  const goodsReceipt = item.goodsReceipt ?? item.receipt ?? item.goodsReceiptId;
  const details = readDetailsCollection(item, ["details", "lines", "costs"]);

  return {
    voucherNo: mapped.voucherNo,
    postingDate: mapped.postingDate,
    referenceNo: mapped.referenceNo,
    goodsReceipt: readEntityValue(goodsReceipt, ["id"]),
    totalSecondaryCost: mapped.totalSecondaryCost,
    status: mapped.status,
    details: details.length > 0 ? details.map((d: any) => ({
      id: d.id,
      costHead: readEntityValue(d.costHead ?? d.costHeadId, ["id"]),
      amount: d.amount ?? 0,
      relatedInvoice: readEntityValue(d.relatedInvoice ?? d.relatedInvoiceId ?? d.invoice, ["id"]) || "",
    })) : [{ costHead: "", amount: 0, relatedInvoice: "" }],
  };
}

export function buildLandedCostVoucherPayload(formData: LandedCostVoucherFormData): LandedCostVoucherPayload {
  const goodsReceiptId = toNullableNumber(formData.goodsReceipt);
  return cleanPayload({
    voucherNo: toNullableString(formData.voucherNo),
    postingDate: toNullableString(formData.postingDate),
    referenceNo: toNullableString(formData.referenceNo),
    goodsReceiptId,
    goodsReceipt: goodsReceiptId ? { id: goodsReceiptId } : undefined,
    totalSecondaryCost: toNullableNumber(formData.totalSecondaryCost),
    details: formData.details
      .filter((d) => toNullableNumber(d.costHead))
      .map((d) => {
        const costHeadId = Number(d.costHead);
        const relatedInvoiceId = toNullableNumber(d.relatedInvoice ?? "");
        return {
          id: toNullableNumber(String(d.id)),
          costHeadId,
          costHead: { id: costHeadId },
          amount: Number(d.amount) || 0,
          relatedInvoiceId,
          relatedInvoice: relatedInvoiceId ? { id: relatedInvoiceId } : undefined,
        };
      }),
  });
}

export async function fetchLandedCostVouchers(params: FetchLandedCostParams = {}): Promise<InventoryListResponse<LandedCostVoucherRecord>> {
  const normalPage = Math.max(0, (params.page ?? 1) - 1);
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    normalPage,
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    const message = String(result.message ?? "");
    if (/unexpected token|not valid json|json/i.test(message)) {
      throw new Error(
        `Failed to fetch landed cost vouchers: backend returned malformed JSON (${message})`,
      );
    }

    throw new Error(formatApiError(result, "Failed to fetch landed cost vouchers"));
  }

  const response = normalizeListResponse<unknown>(result.data);

  return {
    data: response.data.map(mapLandedCostVoucherRecord),
    total: response.total,
  };
}

export async function getLandedCostVoucherById(id: string | number): Promise<LandedCostVoucherFormData> {
  const result = await api.get(`${BASE_PATH}/${id}`);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch landed cost voucher"));
  }

  return mapLandedCostVoucherToFormData(result.data);
}

export async function createLandedCostVoucher(data: LandedCostVoucherPayload) {
  const result = await api.post(BASE_PATH, data);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to create landed cost voucher"));
  }

  return result.data;
}

export async function postLandedCostVoucher(id: string | number) {
  const result = await api.post(`${BASE_PATH}/${id}/post`);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to post landed cost voucher"));
  }

  return result.data;
}
