import { api } from "@/utils/api.service";
import type {
  FetchLoanInstallmentParams,
  LoanInstallmentData,
  LoanInstallmentFormData,
  LoanInstallmentListResponse,
  LoanInstallmentPayload,
} from "@/types/hr/loan-installment";

type UnknownRecord = Record<string, unknown>;

const BASE_PATH = "/api/hr/employee-loans/installments";

export const emptyLoanInstallmentFormData: LoanInstallmentFormData = {
  loanId: "",
  dueDate: "",
  amount: "0",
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

function readEntityId(value: unknown): string | number | null {
  const nested = getObject(value);
  const candidate = nested?.id ?? nested?.value ?? value;

  if (
    candidate === null ||
    candidate === undefined ||
    String(candidate).trim() === ""
  ) {
    return null;
  }

  return typeof candidate === "number" ? candidate : String(candidate);
}

function readLoanLabel(value: unknown) {
  const nested = getObject(value);

  if (!nested) {
    return typeof value === "string" ? value : "";
  }

  const id = nested.id ?? nested.value;
  const employee = getObject(nested.employee);
  const employeeLabel = toStringValue(
    nested.employeeName ??
      employee?.fullName ??
      employee?.name ??
      employee?.employeeCode,
  );

  if (id && employeeLabel) {
    return `Loan #${id} — ${employeeLabel}`;
  }

  if (id) {
    return `Loan #${id}`;
  }

  return "";
}

function normalizeListResponse(data: unknown): {
  records: unknown[];
  total: number;
} {
  if (Array.isArray(data)) {
    return { records: data, total: data.length };
  }

  const root = getObject(data) ?? {};
  const payload = getObject(root.data) ?? root;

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

function formatApiError(
  result: { status?: number; message?: string; error?: unknown },
  fallback: string,
) {
  if (typeof result.error === "string" && result.error.trim()) {
    return `${fallback}: ${result.error}`;
  }

  if (result.error && typeof result.error === "object") {
    const error = result.error as UnknownRecord;
    const detail = error.message ?? error.error ?? error.detail ?? error.path;

    if (detail) {
      return `${fallback}: ${String(detail)}`;
    }
  }

  return result.message || fallback;
}

function getInstallmentEndpoint(id: string | number) {
  const normalizedId = String(id).trim();

  if (!normalizedId) {
    throw new Error("Loan installment ID is required.");
  }

  return `${BASE_PATH}/${encodeURIComponent(normalizedId)}`;
}

function parsePositiveId(value: string, label: string) {
  const id = Number(value);

  if (!Number.isInteger(id) || id <= 0) {
    throw new Error(`${label} is required.`);
  }

  return id;
}

export function mapLoanInstallmentRecord(
  record: unknown,
): LoanInstallmentData {
  const item = getObject(record) ?? {};
  const loanValue = item.loan ?? item.loanId;

  return {
    id: toStringValue(item.id),
    loanId: readEntityId(item.loanId ?? loanValue),
    loan: readLoanLabel(item.loan),
    dueDate: toStringValue(item.dueDate),
    amount: toStringValue(item.amount, "0"),
  };
}

export function mapLoanInstallmentToFormData(
  record: unknown,
): LoanInstallmentFormData {
  const item = mapLoanInstallmentRecord(record);

  return {
    loanId:
      item.loanId === null || item.loanId === undefined
        ? ""
        : String(item.loanId),
    dueDate: item.dueDate,
    amount: toStringValue(item.amount, "0"),
  };
}

export function buildLoanInstallmentPayload(
  formData: LoanInstallmentFormData,
): LoanInstallmentPayload {
  const loanId = parsePositiveId(formData.loanId, "Employee loan");
  const dueDate = formData.dueDate.trim();
  const amount = Number(formData.amount);

  if (!dueDate) {
    throw new Error("Due date is required.");
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Installment amount must be greater than zero.");
  }

  return {
    loanId,
    dueDate,
    amount,
  };
}

export async function fetchLoanInstallments(
  params: FetchLoanInstallmentParams = {},
): Promise<LoanInstallmentListResponse> {
  const size = Math.max(1, params.limit ?? 10);

  const result = await api.get(BASE_PATH, {
    params: {
      page: toApiPage(params.page),
      size,
      limit: size,
      search: params.search?.trim() ?? "",
    },
  });

  if (!result.success) {
    throw new Error(
      formatApiError(result, "Failed to fetch loan installments"),
    );
  }

  const response = normalizeListResponse(result.data);

  return {
    data: response.records.map(mapLoanInstallmentRecord),
    total: response.total,
  };
}

export async function getLoanInstallmentById(
  id: string | number,
): Promise<LoanInstallmentFormData> {
  const result = await api.get(getInstallmentEndpoint(id));

  if (!result.success) {
    throw new Error(
      formatApiError(result, "Failed to fetch loan installment"),
    );
  }

  return mapLoanInstallmentToFormData(result.data);
}

export async function createLoanInstallment(
  data: LoanInstallmentPayload,
) {
  const result = await api.post(BASE_PATH, data);

  if (!result.success) {
    throw new Error(
      formatApiError(result, "Failed to create loan installment"),
    );
  }

  return result.data;
}

export async function updateLoanInstallment(
  id: string | number,
  data: LoanInstallmentPayload,
) {
  const result = await api.put(getInstallmentEndpoint(id), data);

  if (!result.success) {
    throw new Error(
      formatApiError(result, "Failed to update loan installment"),
    );
  }

  return result.data;
}

export async function deleteLoanInstallment(id: string | number) {
  const result = await api.delete(getInstallmentEndpoint(id));

  if (!result.success) {
    throw new Error(
      formatApiError(result, "Failed to delete loan installment"),
    );
  }

  return result.data;
}
