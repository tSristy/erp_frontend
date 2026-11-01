import { api } from "@/utils/api.service";
import type {
  EmployeeLoanData,
  EmployeeLoanFormData,
  EmployeeLoanListResponse,
  EmployeeLoanOption,
  EmployeeLoanPayload,
  FetchEmployeeLoanParams,
} from "@/types/hr/employee-loan";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

type UnknownRecord = Record<string, unknown>;

const BASE_PATH = "/api/v1/hr/employee-loans";

export const emptyEmployeeLoanFormData: EmployeeLoanFormData = {
  employeeId: "",
  amount: "0",
  installment: "0",
  months: "0",
  paidMonths: "0",
  status: "",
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

function readEntityLabel(value: unknown): string {
  const nested = getObject(value);

  if (nested) {
    return toStringValue(
      nested.fullName ??
        nested.name ??
        nested.employeeCode ??
        nested.code ??
        nested.label,
    );
  }

  return typeof value === "string" ? value : "";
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

function getEmployeeLoanEndpoint(id: string | number) {
  const normalizedId = String(id).trim();

  if (!normalizedId) {
    throw new Error("Employee loan ID is required.");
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

function parsePositiveInteger(value: string, label: string) {
  const number = Number(value);

  if (!Number.isInteger(number) || number <= 0) {
    throw new Error(`${label} must be a positive whole number.`);
  }

  return number;
}

function parseNonNegativeInteger(value: string, label: string) {
  const number = Number(value);

  if (!Number.isInteger(number) || number < 0) {
    throw new Error(`${label} must be zero or a positive whole number.`);
  }

  return number;
}

export function mapEmployeeLoanRecord(record: unknown): EmployeeLoanData {
  const item = getObject(record) ?? {};
  const employeeValue = item.employee ?? item.employeeId;

  return {
    id: toStringValue(item.id),
    employeeId: readEntityId(item.employeeId ?? employeeValue),
    employee: readEntityLabel(
      item.employee ??
        item.employeeName ??
        item.employeeFullName ??
        item.employeeCode,
    ),
    amount: toStringValue(item.amount, "0"),
    installment: toStringValue(item.installment, "0"),
    months: toStringValue(item.months, "0"),
    paidMonths: toStringValue(item.paidMonths, "0"),
    status: toStringValue(item.status, "Active"),
  };
}

export function mapEmployeeLoanToFormData(
  record: unknown,
): EmployeeLoanFormData {
  const item = mapEmployeeLoanRecord(record);
  const root = getObject(record) ?? {};
  
  let installments: any[] = [];
  if (Array.isArray(root.installments)) {
    installments = root.installments.map((inst: any) => ({
      id: inst.id,
      dueDate: toStringValue(inst.dueDate),
      amount: inst.amount,
      status: inst.status || "Pending",
    }));
  }

  return {
    employeeId:
      item.employeeId === null || item.employeeId === undefined
        ? ""
        : String(item.employeeId),
    amount: toStringValue(item.amount, "0"),
    installment: toStringValue(item.installment, "0"),
    months: toStringValue(item.months, "0"),
    paidMonths: toStringValue(item.paidMonths, "0"),
    status: item.status || "Active",
    installments,
  };
}

export function buildEmployeeLoanPayload(
  formData: EmployeeLoanFormData,
): EmployeeLoanPayload {
  const employeeId = parsePositiveId(formData.employeeId, "Employee");
  const amount = Number(formData.amount);
  const installment = Number(formData.installment);
  const months = parsePositiveInteger(formData.months, "Months");
  const paidMonths = parseNonNegativeInteger(
    formData.paidMonths || "0",
    "Paid months",
  );

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Loan amount must be greater than zero.");
  }

  if (paidMonths > months) {
    throw new Error("Paid months cannot be greater than total months.");
  }

  return {
    employeeId,
    amount,
    installment,
    months,
    paidMonths,
    status: formData.status || "Active",
  };
}

export async function fetchEmployeeLoans(
  params: FetchEmployeeLoanParams = {},
): Promise<EmployeeLoanListResponse> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    throw new Error(
      formatApiError(result, "Failed to fetch employee loans"),
    );
  }

  const response = normalizeListResponse(result.data);

  return {
    data: response.records.map(mapEmployeeLoanRecord),
    total: response.total,
  };
}

export async function fetchEmployeeLoanOptions(): Promise<
  EmployeeLoanOption[]
> {
  const response = await fetchEmployeeLoans({
    page: 1,
    limit: 500,
  });

  return response.data
    .filter((loan) => String(loan.id).trim())
    .map((loan) => {
      const employeeLabel = loan.employee.trim();
      const amount = Number(loan.amount);
      const amountLabel = Number.isFinite(amount)
        ? `Amount ${amount.toFixed(2)}`
        : "";

      return {
        value: String(loan.id),
        label: employeeLabel
          ? `Loan #${loan.id} — ${employeeLabel}`
          : `Loan #${loan.id}`,
        meta: amountLabel || undefined,
      };
    });
}

export async function getEmployeeLoanById(
  id: string | number,
): Promise<EmployeeLoanFormData> {
  const result = await api.get(getEmployeeLoanEndpoint(id));

  if (!result.success) {
    throw new Error(
      formatApiError(result, "Failed to fetch employee loan"),
    );
  }

  return mapEmployeeLoanToFormData(result.data);
}

export async function createEmployeeLoan(data: EmployeeLoanPayload) {
  const result = await api.post(BASE_PATH, data);

  if (!result.success) {
    throw new Error(
      formatApiError(result, "Failed to create employee loan"),
    );
  }

  return result.data;
}

export async function updateEmployeeLoan(
  id: string | number,
  data: EmployeeLoanPayload,
) {
  const result = await api.put(getEmployeeLoanEndpoint(id), data);

  if (!result.success) {
    throw new Error(
      formatApiError(result, "Failed to update employee loan"),
    );
  }

  return result.data;
}

export async function deleteEmployeeLoan(id: string | number) {
  const result = await api.delete(getEmployeeLoanEndpoint(id));

  if (!result.success) {
    throw new Error(
      formatApiError(result, "Failed to delete employee loan"),
    );
  }

  return result.data;
}
