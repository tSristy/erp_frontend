import { api } from "@/utils/api.service";
import type { BankAccountRecord } from "@/types/finance/bank-account";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/finance/bank-accounts";

type FetchBankAccountParams = {
  page?: number;
  limit?: number;
  search?: string;
};

type UnknownRecord = Record<string, unknown>;

function getObject(value: unknown): UnknownRecord | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as UnknownRecord)
    : null;
}

function toStringValue(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;
  return String(value);
}

function toBooleanValue(value: unknown, fallback = true) {
  if (value === null || value === undefined || value === "") return fallback;
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  return ["true", "1", "yes", "active"].includes(String(value).trim().toLowerCase());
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
  return {
    records,
    total: Number.isFinite(total) ? total : records.length,
  };
}

function mapBankAccountRecord(record: unknown): BankAccountRecord {
  const item = getObject(record) ?? {};
  const account = getObject(item.account ?? item.glAccount ?? item.ledgerAccount);

  return {
    id: Number(item.id) || undefined,
    accountName: toStringValue(item.accountName ?? item.name),
    bankName: toStringValue(item.bankName ?? item.bank),
    branchName: toStringValue(item.branchName ?? item.branch),
    accountNumber: toStringValue(item.accountNumber ?? item.accountNo),
    routingNumber: toStringValue(item.routingNumber ?? item.routingNo),
    currencyCode: toStringValue(item.currencyCode ?? item.currency, "BDT"),
    account: account
      ? ({
          ...account,
          id: Number(account.id),
          code: toStringValue(account.code),
          name: toStringValue(account.name),
        } as BankAccountRecord["account"])
      : undefined,
    active: toBooleanValue(item.active, true),
  };
}

export async function fetchBankAccounts(
  params: FetchBankAccountParams = {},
): Promise<{ data: BankAccountRecord[]; total: number }> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    throw new Error(result.message || "Failed to fetch bank accounts");
  }

  const response = normalizeListResponse(result.data);
  return {
    data: response.records.map(mapBankAccountRecord),
    total: response.total,
  };
}

export async function getBankAccountById(id: string | number) {
  const result = await api.get(`${BASE_PATH}/${encodeURIComponent(String(id))}`);
  if (!result.success) {
    throw new Error(result.message || "Failed to fetch bank account");
  }
  return mapBankAccountRecord(result.data);
}

export async function createBankAccount(data: BankAccountRecord) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) {
    throw new Error(result.message || "Failed to create bank account");
  }
  return result.data;
}

export async function updateBankAccount(
  id: string | number,
  data: Partial<BankAccountRecord>,
) {
  const result = await api.put(
    `${BASE_PATH}/${encodeURIComponent(String(id))}`,
    data,
  );
  if (!result.success) {
    throw new Error(result.message || "Failed to update bank account");
  }
  return result.data;
}

export async function deleteBankAccount(id: string | number) {
  const result = await api.delete(
    `${BASE_PATH}/${encodeURIComponent(String(id))}`,
  );
  if (!result.success) {
    throw new Error(result.message || "Failed to delete bank account");
  }
  return result.data;
}
