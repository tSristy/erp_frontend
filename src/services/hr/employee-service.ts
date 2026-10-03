import { api } from "@/utils/api.service";
import type {
  EmployeeData,
  EmployeeEducationFormData,
  EmployeeEducationPayload,
  EmployeeExperienceFormData,
  EmployeeExperiencePayload,
  EmployeeFormData,
  EmployeeListResponse,
  EmployeePayload,
  EmployeeSalaryFormData,
  EmployeeSalaryPayload,
  FetchEmployeeParams,
} from "@/types/hr/employee";
import type { HrSelectOption } from "@/types/hr/hr";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

type UnknownRecord = Record<string, unknown>;

const BASE_PATH = "/api/v1/hr/employees";

export const emptyEmployeeFormData: EmployeeFormData = {
  employeeCode: "",
  firstName: "",
  lastName: "",
  fullName: "",
  gender: "",
  maritalStatus: "",
  dateOfBirth: "",
  joiningDate: "",
  mobile: "",
  email: "",
  presentAddress: "",
  permanentAddress: "",
  branch: "",
  department: "",
  designation: "",
  defaultShift: "",
  active: true,
  education: [],
  experience: [],
  salary: [],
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

function toBooleanValue(value: unknown, fallback = false) {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (["true", "1", "yes", "active"].includes(normalized)) return true;
    if (["false", "0", "no", "inactive"].includes(normalized)) return false;
  }
  return fallback;
}

function toApiPage(page: number | undefined) {
  return Math.max(0, (page ?? 1) - 1);
}

function toPositiveNumber(value: unknown): number | null {
  if (value === null || value === undefined || String(value).trim() === "") return null;
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
}

function toNullableString(value: unknown) {
  const normalized = toStringValue(value).trim();
  return normalized || undefined;
}

function readEntityId(value: unknown): string | number | null {
  const nested = getObject(value);
  const candidate = nested?.id ?? nested?.value ?? value;
  if (candidate === null || candidate === undefined || String(candidate).trim() === "") {
    return null;
  }
  return typeof candidate === "number" ? candidate : String(candidate);
}

function readEntityLabel(value: unknown): string {
  const nested = getObject(value);
  if (nested) {
    return toStringValue(
      nested.name ?? nested.fullName ?? nested.code ?? nested.employeeCode ?? nested.label,
    );
  }
  return typeof value === "string" ? value : "";
}

function getArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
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
    const detail = error.message ?? error.error ?? error.detail ?? error.path;
    if (detail) return `${fallback}: ${String(detail)}`;
  }

  return result.message || fallback;
}

function getEmployeeEndpoint(id: string | number) {
  const normalizedId = String(id).trim();
  if (!normalizedId) throw new Error("Employee ID is required.");
  return `${BASE_PATH}/${encodeURIComponent(normalizedId)}`;
}

function mapEducationRows(value: unknown): EmployeeEducationFormData[] {
  return getArray(value).map((row, index) => {
    const item = getObject(row) ?? {};
    return {
      id: toStringValue(item.id, `edu-${index + 1}`),
      degreeName: toStringValue(item.degreeName ?? item.degree),
      institute: toStringValue(item.institute ?? item.institution),
      passingYear: toStringValue(item.passingYear ?? item.year),
    };
  });
}

function mapExperienceRows(value: unknown): EmployeeExperienceFormData[] {
  return getArray(value).map((row, index) => {
    const item = getObject(row) ?? {};
    return {
      id: toStringValue(item.id, `exp-${index + 1}`),
      companyName: toStringValue(item.companyName ?? item.company),
      designation: toStringValue(item.designation ?? item.position),
      fromDate: toStringValue(item.fromDate ?? item.startDate),
      toDate: toStringValue(item.toDate ?? item.endDate),
    };
  });
}

function mapSalaryRows(value: unknown): EmployeeSalaryFormData[] {
  return getArray(value).map((row, index) => {
    const item = getObject(row) ?? {};
    return {
      id: toStringValue(item.id, `sal-${index + 1}`),
      grossSalary: toStringValue(item.grossSalary ?? item.salary ?? item.amount),
    };
  });
}

export function mapEmployeeRecord(record: unknown): EmployeeData {
  const item = getObject(record) ?? {};

  const branchValue = item.branch ?? item.branchId ?? item.branchName;
  const departmentValue = item.department ?? item.departmentId ?? item.departmentName;
  const designationValue = item.designation ?? item.designationId ?? item.designationName;
  const defaultShiftValue =
    item.defaultShift ??
    item.shift ??
    item.defaultShiftId ??
    item.shiftId ??
    item.defaultShiftName ??
    item.shiftName;

  const firstName = toStringValue(item.firstName);
  const lastName = toStringValue(item.lastName);
  const fullName =
    toStringValue(item.fullName ?? item.name).trim() ||
    `${firstName} ${lastName}`.trim();

  return {
    id: toStringValue(item.id),
    employeeCode: toStringValue(item.employeeCode ?? item.code),
    firstName,
    lastName,
    fullName,
    gender: toStringValue(item.gender),
    maritalStatus: toStringValue(item.maritalStatus),
    dateOfBirth: toStringValue(item.dateOfBirth ?? item.dob),
    joiningDate: toStringValue(item.joiningDate ?? item.joinDate),
    mobile: toStringValue(item.mobile ?? item.phone),
    email: toStringValue(item.email),
    presentAddress: toStringValue(item.presentAddress ?? item.currentAddress),
    permanentAddress: toStringValue(item.permanentAddress),
    branch: readEntityLabel(item.branch ?? item.branchName),
    branchId: readEntityId(item.branchId ?? branchValue),
    department: readEntityLabel(item.department ?? item.departmentName),
    departmentId: readEntityId(item.departmentId ?? departmentValue),
    designation: readEntityLabel(item.designation ?? item.designationName),
    designationId: readEntityId(item.designationId ?? designationValue),
    defaultShift: readEntityLabel(
      item.defaultShift ??
        item.shift ??
        item.defaultShiftName ??
        item.shiftName ??
        item.defaultShiftCode ??
        item.shiftCode,
    ),
    defaultShiftId: readEntityId(
      item.defaultShiftId ?? item.shiftId ?? defaultShiftValue,
    ),
    active: toBooleanValue(item.active ?? item.isActive, true),
    education: mapEducationRows(
      item.education ?? item.educations ?? item.employeeEducation ?? item.employeeEducations,
    ),
    experience: mapExperienceRows(
      item.experience ?? item.experiences ?? item.employeeExperience ?? item.employeeExperiences,
    ),
    salary: mapSalaryRows(
      item.salary ?? item.salaries ?? item.employeeSalary ?? item.employeeSalaries,
    ),
  };
}

export function mapEmployeeToFormData(record: unknown): EmployeeFormData {
  const employee = mapEmployeeRecord(record);
  return {
    employeeCode: employee.employeeCode,
    firstName: employee.firstName,
    lastName: employee.lastName,
    fullName: employee.fullName,
    gender: employee.gender,
    maritalStatus: employee.maritalStatus,
    dateOfBirth: employee.dateOfBirth,
    joiningDate: employee.joiningDate,
    mobile: employee.mobile,
    email: employee.email,
    presentAddress: employee.presentAddress,
    permanentAddress: employee.permanentAddress,
    branch: employee.branchId ? String(employee.branchId) : "",
    department: employee.departmentId ? String(employee.departmentId) : "",
    designation: employee.designationId ? String(employee.designationId) : "",
    defaultShift: employee.defaultShiftId ? String(employee.defaultShiftId) : "",
    active: employee.active,
    education: employee.education,
    experience: employee.experience,
    salary: employee.salary,
  };
}

function mapEducationPayload(rows: EmployeeEducationFormData[]): EmployeeEducationPayload[] {
  return rows
    .filter((row) => row.degreeName.trim() || row.institute.trim() || row.passingYear.trim())
    .map((row) => ({
      ...(toNullableString(row.degreeName) ? { degreeName: row.degreeName.trim() } : {}),
      ...(toNullableString(row.institute) ? { institute: row.institute.trim() } : {}),
      ...(toPositiveNumber(row.passingYear)
        ? { passingYear: Number(row.passingYear) }
        : {}),
    }));
}

function mapExperiencePayload(rows: EmployeeExperienceFormData[]): EmployeeExperiencePayload[] {
  return rows
    .filter(
      (row) =>
        row.companyName.trim() ||
        row.designation.trim() ||
        row.fromDate.trim() ||
        row.toDate.trim(),
    )
    .map((row) => ({
      ...(toNullableString(row.companyName) ? { companyName: row.companyName.trim() } : {}),
      ...(toNullableString(row.designation) ? { designation: row.designation.trim() } : {}),
      ...(toNullableString(row.fromDate) ? { fromDate: row.fromDate.trim() } : {}),
      ...(toNullableString(row.toDate) ? { toDate: row.toDate.trim() } : {}),
    }));
}

function mapSalaryPayload(rows: EmployeeSalaryFormData[]): EmployeeSalaryPayload[] {
  return rows
    .filter((row) => row.grossSalary.trim())
    .map((row) => {
      const grossSalary = Number(row.grossSalary);
      if (!Number.isFinite(grossSalary) || grossSalary < 0) {
        throw new Error("Gross salary must be a valid non-negative number.");
      }
      return { grossSalary };
    });
}

export function buildEmployeePayload(formData: EmployeeFormData): EmployeePayload {
  const employeeCode = formData.employeeCode.trim();
  const fullName = formData.fullName.trim();
  const joiningDate = formData.joiningDate.trim();
  const branchId = toPositiveNumber(formData.branch);
  const departmentId = toPositiveNumber(formData.department);
  const designationId = toPositiveNumber(formData.designation);
  const defaultShiftId = toPositiveNumber(formData.defaultShift);

  if (!employeeCode) throw new Error("Employee code is required.");
  if (!fullName) throw new Error("Employee full name is required.");
  if (!joiningDate) throw new Error("Joining date is required.");
  if (!branchId) throw new Error("Branch is required.");
  if (!departmentId) throw new Error("Department is required.");
  if (!designationId) throw new Error("Designation is required.");

  const education = mapEducationPayload(formData.education);
  const experience = mapExperiencePayload(formData.experience);
  const salary = mapSalaryPayload(formData.salary);

  return {
    employeeCode,
    ...(toNullableString(formData.firstName) ? { firstName: formData.firstName.trim() } : {}),
    ...(toNullableString(formData.lastName) ? { lastName: formData.lastName.trim() } : {}),
    fullName,
    ...(toNullableString(formData.gender) ? { gender: formData.gender.trim() } : {}),
    ...(toNullableString(formData.maritalStatus)
      ? { maritalStatus: formData.maritalStatus.trim() }
      : {}),
    ...(toNullableString(formData.dateOfBirth) ? { dateOfBirth: formData.dateOfBirth.trim() } : {}),
    joiningDate,
    ...(toNullableString(formData.mobile) ? { mobile: formData.mobile.trim() } : {}),
    ...(toNullableString(formData.email) ? { email: formData.email.trim() } : {}),
    ...(toNullableString(formData.presentAddress)
      ? { presentAddress: formData.presentAddress.trim() }
      : {}),
    ...(toNullableString(formData.permanentAddress)
      ? { permanentAddress: formData.permanentAddress.trim() }
      : {}),
    branchId,
    departmentId,
    designationId,
    ...(defaultShiftId ? { defaultShiftId } : {}),
    active: Boolean(formData.active),
    ...(education.length ? { education } : {}),
    ...(experience.length ? { experience } : {}),
    ...(salary.length ? { salary } : {}),
  };
}

export async function fetchEmployees(
  params: FetchEmployeeParams = {},
): Promise<EmployeeListResponse> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch employees"));
  }

  const response = normalizeListResponse(result.data);
  return {
    data: response.records.map(mapEmployeeRecord),
    total: response.total,
  };
}

export async function fetchEmployeeOptions(): Promise<HrSelectOption[]> {
  const result = await fetchEmployees({ page: 1, limit: 500 });
  return result.data.map((employee) => ({
    value: String(employee.id),
    label: employee.fullName || employee.employeeCode || String(employee.id),
    meta: [employee.employeeCode, employee.designation, employee.department]
      .filter(Boolean)
      .join(" · ") || undefined,
  }));
}

export async function getEmployeeById(id: string | number): Promise<EmployeeFormData> {
  const result = await api.get(getEmployeeEndpoint(id));
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch employee"));
  }
  return mapEmployeeToFormData(result.data);
}

export async function createEmployee(data: EmployeePayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to create employee"));
  }
  return result.data;
}

export async function updateEmployee(id: string | number, data: EmployeePayload) {
  const result = await api.put(getEmployeeEndpoint(id), data);
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to update employee"));
  }
  return result.data;
}

export async function deleteEmployee(id: string | number) {
  const result = await api.delete(getEmployeeEndpoint(id));
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to delete employee"));
  }
  return result.data;
}

export function createEmployeeEducationRow(index: number): EmployeeEducationFormData {
  return {
    id: `edu-${Date.now()}-${index}`,
    degreeName: "",
    institute: "",
    passingYear: "",
  };
}

export function createEmployeeExperienceRow(index: number): EmployeeExperienceFormData {
  return {
    id: `exp-${Date.now()}-${index}`,
    companyName: "",
    designation: "",
    fromDate: "",
    toDate: "",
  };
}

export function createEmployeeSalaryRow(index: number): EmployeeSalaryFormData {
  return {
    id: `sal-${Date.now()}-${index}`,
    grossSalary: "0",
  };
}
