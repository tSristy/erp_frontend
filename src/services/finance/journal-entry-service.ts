import { api } from "@/utils/api.service";
import type { FinanceListResponse } from "@/types/finance/finance";
import type {
  JournalEntryData,
  JournalEntryFormData,
  JournalEntryLineFormData,
  JournalEntryPayload,
} from "@/types/finance/journal";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/finance/journal-entrys";

type FetchJournalEntryParams = {
  page?: number;
  limit?: number;
  search?: string;
};

type UnknownRecord = Record<string, unknown>;

function normalizeListResponse<T>(data: unknown): FinanceListResponse<T> {
  const payload = data as {
    content?: T[];
    totalElements?: number;
    data?: T[];
    total?: number;
    length?: number;
  };

  const records = payload?.content || payload?.data || (Array.isArray(data) ? data : []);

  return {
    data: records as T[],
    total: payload?.totalElements || payload?.total || records.length || 0,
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

function toNumberValue(value: unknown) {
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : 0;
}

function toNullableNumber(value: unknown) {
  if (value === "" || value === null || value === undefined) return null;
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : null;
}

function readEntityValue(value: unknown) {
  if (value === null || value === undefined) return "";

  if (typeof value === "object") {
    const entity = value as UnknownRecord;
    return toStringValue(entity.id ?? entity.code ?? entity.name ?? entity.label ?? "");
  }

  return String(value);
}

function toEntityReference(value: unknown) {
  const id = toNullableNumber(value);
  return id ? { id } : null;
}

function mapJournalEntryLine(line: unknown, index: number): JournalEntryLineFormData {
  const record = (line || {}) as UnknownRecord;

  return {
    id: toStringValue(record.id, `journal-line-${index + 1}`),
    account: readEntityValue(record.account ?? record.accountId),
    debit: toStringValue(record.debit, "0.00"),
    credit: toStringValue(record.credit, "0.00"),
    costCenter: readEntityValue(record.costCenter ?? record.costCenterId),
    profitCenter: readEntityValue(record.profitCenter ?? record.profitCenterId),
    branch: readEntityValue(record.branch ?? record.branchId),
    businessPartner: readEntityValue(record.businessPartner ?? record.businessPartnerId),
    project: readEntityValue(record.project ?? record.projectId),
    internalOrder: readEntityValue(record.internalOrder ?? record.internalOrderId),
    letterOfCredit: readEntityValue(record.letterOfCredit ?? record.letterOfCreditId),
    loan: readEntityValue(record.loan ?? record.loanId),
  };
}

export function mapJournalEntryRecord(record: unknown): JournalEntryData {
  const item = (record || {}) as UnknownRecord;
  const lines = Array.isArray(item.lines) ? item.lines : [];
  const calculatedDebit = lines.reduce((total, line) => total + toNumberValue((line as UnknownRecord)?.debit), 0);
  const calculatedCredit = lines.reduce((total, line) => total + toNumberValue((line as UnknownRecord)?.credit), 0);

  return {
    id: toStringValue(item.id),
    journalNo: toStringValue(item.journalNo),
    postingDate: toStringValue(item.postingDate),
    referenceType: toStringValue(item.referenceType),
    referenceId: toStringValue(item.referenceId),
    status: toStringValue(item.status, "DRAFT"),
    totalDebit: item.totalDebit !== undefined && item.totalDebit !== null ? toStringValue(item.totalDebit) : calculatedDebit.toFixed(2),
    totalCredit: item.totalCredit !== undefined && item.totalCredit !== null ? toStringValue(item.totalCredit) : calculatedCredit.toFixed(2),
  };
}

export function mapJournalEntryToFormData(record: unknown): JournalEntryFormData {
  const item = (record || {}) as UnknownRecord;
  const lines = Array.isArray(item.lines) ? item.lines.map(mapJournalEntryLine) : [];

  return {
    journalNo: toStringValue(item.journalNo),
    postingDate: toStringValue(item.postingDate),
    referenceType: toStringValue(item.referenceType, "MANUAL"),
    referenceId: toStringValue(item.referenceId),
    status: toStringValue(item.status, "DRAFT"),
    totalDebit: toStringValue(item.totalDebit, "0.00"),
    totalCredit: toStringValue(item.totalCredit, "0.00"),
    lines,
  };
}

export function buildJournalEntryPayload(formData: JournalEntryFormData): JournalEntryPayload {
  return {
    journalNo: formData.journalNo,
    postingDate: formData.postingDate,
    referenceType: formData.referenceType,
    referenceId: toNullableNumber(formData.referenceId),
    status: formData.status,
    totalDebit: toNumberValue(formData.totalDebit),
    totalCredit: toNumberValue(formData.totalCredit),
    lines: formData.lines.map((line) => ({
      ...(toNullableNumber(line.id) ? { id: toNullableNumber(line.id) } : {}),
      account: toEntityReference(line.account),
      debit: toNumberValue(line.debit),
      credit: toNumberValue(line.credit),
      costCenter: toEntityReference(line.costCenter),
      profitCenter: toEntityReference(line.profitCenter),
      branch: toEntityReference(line.branch),
      businessPartner: toEntityReference(line.businessPartner),
      project: toEntityReference(line.project),
      internalOrder: toEntityReference(line.internalOrder),
      letterOfCredit: toEntityReference(line.letterOfCredit),
      loan: toEntityReference(line.loan),
    })),
  };
}

export async function fetchJournalEntries(params: FetchJournalEntryParams = {}): Promise<FinanceListResponse<JournalEntryData>> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    params.page ?? 1,
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch journal entries"));
  }

  const response = normalizeListResponse<unknown>(result.data);

  return {
    data: response.data.map(mapJournalEntryRecord),
    total: response.total,
  };
}

export async function getJournalEntryById(id: string | number): Promise<JournalEntryFormData> {
  const result = await api.get(`${BASE_PATH}/${id}`);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch journal entry"));
  }

  return mapJournalEntryToFormData(result.data);
}

export async function createJournalEntry(data: JournalEntryPayload) {
  const result = await api.post(BASE_PATH, data);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to create journal entry"));
  }

  return result.data;
}

export async function updateJournalEntry(id: string | number, data: JournalEntryPayload) {
  const result = await api.put(`${BASE_PATH}/${id}`, data);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to update journal entry"));
  }

  return result.data;
}

export async function postJournalEntry(id: string | number) {
  const result = await api.post(`${BASE_PATH}/${id}/post`, {});

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to post journal entry"));
  }

  return result.data;
}

export async function deleteJournalEntry(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${id}`);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to delete journal entry"));
  }

  return result.data;
}