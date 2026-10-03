import { api } from "@/utils/api.service";
import { fetchBranchOptions } from "@/services/organizations/branch-service";
import { fetchCompanyOptions } from "@/services/organizations/company-service";
import { fetchWarehouseOptions } from "@/services/inventory/warehouse-service";
import { fetchProfitCenters } from "@/services/finance/profit-center-service";
import { fetchCostCenters } from "@/services/finance/cost-center-service";
import type {
  IamSelectOption,
  UserAssignmentOptionsResult,
  UserAssignmentKey,
  UserData,
  UserFormData,
  UserListResponse,
  UserPayload,
  UserStatus,
} from "@/types/identity-access/iam";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/security/users";
const ROLES_PATH = "/api/v1/security/roles";

type UnknownRecord = Record<string, unknown>;

type FetchUserParams = {
  page?: number;
  limit?: number;
  search?: string;
};

export const emptyUserFormData: UserFormData = {
  username: "",
  password: "",
  email: "",
  mobile: "",
  active: true,
  locked: false,
  failedLoginAttempts: 0,
  roles: [],
  companies: [],
  branches: [],
  warehouses: [],
  profitCenters: [],
  costCenters: [],
};

function toApiPage(page: number | undefined) {
  return Math.max(0, (page ?? 1) - 1);
}

function getObject(value: unknown): UnknownRecord | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as UnknownRecord)
    : null;
}

function toStringValue(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;
  return String(value);
}

function toNumberValue(value: unknown, fallback = 0) {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : fallback;
}

function toBooleanValue(value: unknown, fallback = true) {
  if (value === null || value === undefined || value === "") return fallback;
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;

  const normalized = String(value).trim().toLowerCase();
  if (["true", "1", "yes", "y", "active", "enabled"].includes(normalized)) return true;
  if (["false", "0", "no", "n", "inactive", "disabled"].includes(normalized)) return false;
  return fallback;
}

function toNullableString(value: unknown) {
  if (value === null || value === undefined) return undefined;
  const normalized = String(value).trim();
  return normalized || undefined;
}

function normalizeListResponse(data: unknown): { data: unknown[]; total: number } {
  if (Array.isArray(data)) return { data, total: data.length };

  const root = getObject(data) ?? {};
  const nestedData = getObject(root.data);
  const payload = nestedData ?? root;

  const records =
    (Array.isArray(payload.content) && payload.content) ||
    (Array.isArray(payload.records) && payload.records) ||
    (Array.isArray(payload.items) && payload.items) ||
    (Array.isArray(payload.results) && payload.results) ||
    (Array.isArray(payload.users) && payload.users) ||
    (Array.isArray(payload.data) && payload.data) ||
    [];

  const totalValue =
    payload.totalElements ??
    payload.totalRecords ??
    payload.totalItems ??
    payload.total ??
    root.totalElements ??
    root.totalRecords ??
    root.totalItems ??
    root.total ??
    records.length;

  const total = Number(totalValue);
  return {
    data: records,
    total: Number.isFinite(total) ? total : records.length,
  };
}

function formatApiError(
  result: { status?: number; message?: string; error?: unknown },
  fallback: string,
  permissionMessage?: string,
) {
  if (result.status === 403 && permissionMessage) {
    return `${fallback}: ${permissionMessage}`;
  }

  if (typeof result.error === "string" && result.error.trim()) {
    return `${fallback}: ${result.error}`;
  }

  if (result.error && typeof result.error === "object") {
    const errorRecord = result.error as UnknownRecord;
    const details =
      errorRecord.message ??
      errorRecord.error ??
      errorRecord.detail ??
      errorRecord.path;

    if (details) return `${fallback}: ${String(details)}`;
    return `${fallback}: ${JSON.stringify(result.error)}`;
  }

  return result.message || fallback;
}

function getUserEndpoint(id: string | number) {
  const normalizedId = String(id).trim();
  if (!normalizedId) throw new Error("User ID is required.");
  return `${BASE_PATH}/${encodeURIComponent(normalizedId)}`;
}

function readEntityLabel(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;
  const record = getObject(value);
  if (!record) return String(value);

  return toStringValue(
    record.name ??
      record.fullName ??
      record.displayName ??
      record.username ??
      record.code ??
      record.title ??
      record.id,
    fallback,
  );
}

function readRelationValue(
  value: unknown,
  directKeys: string[],
  nestedKeys: string[],
) {
  if (value === null || value === undefined || value === "") return "";
  if (typeof value !== "object") return String(value);

  const record = getObject(value);
  if (!record) return "";

  for (const key of directKeys) {
    const candidate = record[key];
    if (candidate !== null && candidate !== undefined && candidate !== "") {
      return String(candidate);
    }
  }

  for (const key of nestedKeys) {
    const nested = getObject(record[key]);
    if (!nested) continue;

    const candidate =
      nested.id ?? nested.code ?? nested.name ?? nested.username;
    if (candidate !== null && candidate !== undefined && candidate !== "") {
      return String(candidate);
    }
  }

  return "";
}

function readRelationValues(
  value: unknown,
  directKeys: string[],
  nestedKeys: string[],
) {
  const values = Array.isArray(value) ? value : value === null || value === undefined ? [] : [value];
  return Array.from(
    new Set(
      values
        .map((item) => readRelationValue(item, directKeys, nestedKeys))
        .filter(Boolean),
    ),
  );
}

function readUserAssignments(item: UnknownRecord): Pick<
  UserFormData,
  "roles" | "companies" | "branches" | "warehouses" | "profitCenters" | "costCenters"
> {
  return {
    roles: readRelationValues(
      item.roleIds ?? item.roles ?? item.roleCodes ?? item.authorities ?? item.userRoles,
      ["roleId", "id", "code", "name", "authority"],
      ["role"],
    ),
    companies: readRelationValues(
      item.companyIds ?? item.companies ?? item.userCompanies,
      ["companyId", "id", "code", "name"],
      ["company"],
    ),
    branches: readRelationValues(
      item.branchIds ?? item.branches ?? item.userBranches,
      ["branchId", "id", "code", "name"],
      ["branch"],
    ),
    warehouses: readRelationValues(
      item.warehouseIds ?? item.warehouses ?? item.userWarehouses,
      ["warehouseId", "id", "code", "name"],
      ["warehouse"],
    ),
    profitCenters: readRelationValues(
      item.profitCenterIds ?? item.profitCenters ?? item.userProfitCenters,
      ["profitCenterId", "id", "code", "name"],
      ["profitCenter"],
    ),
    costCenters: readRelationValues(
      item.costCenterIds ?? item.costCenters ?? item.userCostCenters,
      ["costCenterId", "id", "code", "name"],
      ["costCenter"],
    ),
  };
}

function readUserRoleLabels(item: UnknownRecord) {
  const roles = item.roles ?? item.authorities ?? item.userRoles;
  const values = Array.isArray(roles) ? roles : roles ? [roles] : [];
  const labels = values
    .map((role) => {
      const record = getObject(role);
      if (!record) return toStringValue(role);
      const nestedRole = getObject(record.role);
      return readEntityLabel(nestedRole ?? record);
    })
    .filter(Boolean);

  if (labels.length) return Array.from(new Set(labels));

  return readRelationValues(
    item.roleIds ?? item.roleCodes,
    ["roleId", "id", "code", "name"],
    ["role"],
  ).map((value) => `Role #${value}`);
}

export function mapUserRecord(record: unknown): UserData {
  const item = getObject(record) ?? {};
  const active = toBooleanValue(item.active ?? item.enabled ?? item.isActive, true);
  const locked = toBooleanValue(item.locked ?? item.accountLocked ?? item.isLocked, false);
  const status: UserStatus = locked ? "Locked" : active ? "Active" : "Inactive";
  const username = toStringValue(item.username ?? item.userName ?? item.login);

  return {
    id: toStringValue(item.id),
    name: toStringValue(
      item.name ?? item.fullName ?? item.displayName ?? item.employeeName,
      username,
    ),
    email: toStringValue(item.email ?? item.emailAddress),
    username,
    mobile: toStringValue(item.mobile ?? item.phone ?? item.phoneNumber),
    status,
    active,
    locked,
    roles: readUserRoleLabels(item),
  };
}

export function mapUserToFormData(record: unknown): UserFormData {
  const item = getObject(record) ?? {};
  const assignments = readUserAssignments(item);

  return {
    username: toStringValue(item.username ?? item.userName ?? item.login),
    password: "",
    email: toStringValue(item.email ?? item.emailAddress),
    mobile: toStringValue(item.mobile ?? item.phone ?? item.phoneNumber),
    active: toBooleanValue(item.active ?? item.enabled ?? item.isActive, true),
    locked: toBooleanValue(item.locked ?? item.accountLocked ?? item.isLocked, false),
    failedLoginAttempts: toNumberValue(
      item.failedLoginAttempts ?? item.failedAttempts ?? item.loginFailureCount,
      0,
    ),
    ...assignments,
  };
}

function toRelationPayload(values: string[], label: string) {
  const invalidValues = values.filter((value) => {
    const numericValue = Number(value);
    return !Number.isInteger(numericValue) || numericValue <= 0;
  });

  if (invalidValues.length) {
    throw new Error(
      `${label} assignments must use backend numeric IDs. Invalid: ${invalidValues.join(", ")}`,
    );
  }

  const uniqueIds = Array.from(new Set(values.map((value) => Number(value))));

  return uniqueIds.map((id) => ({ id }));
}

export function buildUserPayload(
  formData: UserFormData,
  options: { edit?: boolean } = {},
): UserPayload {
  const username = formData.username.trim();
  const password = formData.password.trim();
  const email = formData.email.trim();

  if (!username) throw new Error("Username is required.");
  if (!options.edit && !password) throw new Error("Password is required for a new user.");
  if (email && !/^\S+@\S+\.\S+$/.test(email)) {
    throw new Error("Enter a valid email address.");
  }

  return {
    username,
    ...(password ? { password } : {}),
    ...(toNullableString(email) ? { email } : {}),
    ...(toNullableString(formData.mobile) ? { mobile: formData.mobile.trim() } : {}),
    active: Boolean(formData.active),
    locked: Boolean(formData.locked),
    ...(formData.roles.length
      ? { roles: toRelationPayload(formData.roles, "Role") }
      : {}),
    ...(formData.companies.length
      ? { companies: toRelationPayload(formData.companies, "Company") }
      : {}),
    ...(formData.branches.length
      ? { branches: toRelationPayload(formData.branches, "Branch") }
      : {}),
    ...(formData.warehouses.length
      ? { warehouses: toRelationPayload(formData.warehouses, "Warehouse") }
      : {}),
    ...(formData.profitCenters.length
      ? { profitCenters: toRelationPayload(formData.profitCenters, "Profit Center") }
      : {}),
    ...(formData.costCenters.length
      ? { costCenters: toRelationPayload(formData.costCenters, "Cost Center") }
      : {}),
  };
}

export async function fetchUsers(
  params: FetchUserParams = {},
): Promise<UserListResponse> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    throw new Error(
      formatApiError(
        result,
        "Failed to fetch users",
        "USER_READ or USER_WRITE permission is required.",
      ),
    );
  }

  const response = normalizeListResponse(result.data);
  return {
    data: response.data.map(mapUserRecord),
    total: response.total,
  };
}

export async function getUserById(id: string | number): Promise<UserFormData> {
  const result = await api.get(getUserEndpoint(id));

  if (!result.success) {
    throw new Error(
      formatApiError(
        result,
        "Failed to fetch user",
        "USER_READ or USER_WRITE permission is required.",
      ),
    );
  }

  return mapUserToFormData(result.data);
}

export async function createUser(data: UserPayload) {
  const result = await api.post(BASE_PATH, data);

  if (!result.success) {
    throw new Error(
      formatApiError(result, "Failed to create user", "USER_WRITE permission is required."),
    );
  }

  return result.data;
}

export async function updateUser(id: string | number, data: UserPayload) {
  const result = await api.put(getUserEndpoint(id), data);

  if (!result.success) {
    throw new Error(
      formatApiError(result, "Failed to update user", "USER_WRITE permission is required."),
    );
  }

  return result.data;
}

export async function deleteUser(id: string | number) {
  const result = await api.delete(getUserEndpoint(id));

  if (!result.success) {
    throw new Error(
      formatApiError(result, "Failed to delete user", "USER_WRITE permission is required."),
    );
  }

  return result.data;
}

async function fetchRoleOptions(): Promise<IamSelectOption[]> {
  const result = await api.get(ROLES_PATH, {
    params: { page: 0, size: 500, limit: 500, search: "" },
  });

  if (!result.success) {
    throw new Error(
      formatApiError(
        result,
        "Failed to fetch roles",
        "ROLE_READ or ROLE_WRITE permission is required.",
      ),
    );
  }

  const response = normalizeListResponse(result.data);
  return response.data.flatMap((role) => {
    const item = getObject(role) ?? {};
    const id = toStringValue(item.id);
    if (!id) return [];
    const code = toStringValue(item.code ?? item.roleCode);
    const name = toStringValue(item.name ?? item.roleName, code || id);
    const active = toBooleanValue(item.active ?? item.isActive, true);

    return [{
      value: id,
      label: name,
      meta: [code, active ? "Active" : "Inactive"].filter(Boolean).join(" · "),
      disabled: !active,
      aliases: [code, name].filter(Boolean),
    }];
  });
}

function mapMasterOptions(records: unknown[], entityLabel: string): IamSelectOption[] {
  return records.flatMap((record) => {
    const item = getObject(record) ?? {};
    const id = toStringValue(item.id);
    if (!id) return [];
    const code = toStringValue(item.code);
    const name = toStringValue(item.name, code || id);
    const active = toBooleanValue(item.active ?? item.isActive, true);

    return [{
      value: id,
      label: name,
      meta: [code, active ? "Active" : "Inactive"].filter(Boolean).join(" · "),
      disabled: !active,
      aliases: [code, name].filter(Boolean),
    }];
  });
}

function withOptionAliases(option: IamSelectOption): IamSelectOption {
  const code = option.meta?.split(" · ")[0]?.trim();
  return {
    ...option,
    aliases: [option.label, code].filter(Boolean) as string[],
  };
}

function getRejectedMessage(result: PromiseRejectedResult, fallback: string) {
  const reason = result.reason;
  if (reason instanceof Error && reason.message.trim()) return reason.message;
  if (typeof reason === "string" && reason.trim()) return reason;
  return fallback;
}

export async function fetchUserAssignmentOptions(): Promise<UserAssignmentOptionsResult> {
  const [
    rolesResult,
    companiesResult,
    branchesResult,
    warehousesResult,
    profitCentersResult,
    costCentersResult,
  ] = await Promise.allSettled([
    fetchRoleOptions(),
    fetchCompanyOptions(),
    fetchBranchOptions(),
    fetchWarehouseOptions(),
    fetchProfitCenters({ page: 0, size: 500, limit: 500 }),
    fetchCostCenters({ page: 0, size: 500, limit: 500 }),
  ]);

  const roles = rolesResult.status === "fulfilled" ? rolesResult.value : [];
  const companies =
    companiesResult.status === "fulfilled" ? companiesResult.value : [];
  const branches =
    branchesResult.status === "fulfilled" ? branchesResult.value : [];
  const warehouses =
    warehousesResult.status === "fulfilled" ? warehousesResult.value : [];
  const profitCenters =
    profitCentersResult.status === "fulfilled"
      ? profitCentersResult.value.data
      : [];
  const costCenters =
    costCentersResult.status === "fulfilled"
      ? costCentersResult.value.data
      : [];

  const errors: UserAssignmentOptionsResult["errors"] = {};
  if (rolesResult.status === "rejected") {
    errors.roles = getRejectedMessage(rolesResult, "Failed to fetch roles.");
  }
  if (companiesResult.status === "rejected") {
    errors.companies = getRejectedMessage(
      companiesResult,
      "Failed to fetch companies.",
    );
  }
  if (branchesResult.status === "rejected") {
    errors.branches = getRejectedMessage(
      branchesResult,
      "Failed to fetch branches.",
    );
  }
  if (warehousesResult.status === "rejected") {
    errors.warehouses = getRejectedMessage(
      warehousesResult,
      "Failed to fetch warehouses.",
    );
  }
  if (profitCentersResult.status === "rejected") {
    errors.profitCenters = getRejectedMessage(
      profitCentersResult,
      "Failed to fetch profit centers.",
    );
  }
  if (costCentersResult.status === "rejected") {
    errors.costCenters = getRejectedMessage(
      costCentersResult,
      "Failed to fetch cost centers.",
    );
  }

  return {
    options: {
      roles,
      companies: companies
        .filter((option) => Number(option.value) > 0)
        .map(withOptionAliases),
      branches: branches
        .filter((option) => Number(option.value) > 0)
        .map(withOptionAliases),
      warehouses: warehouses
        .filter((option) => Number(option.value) > 0)
        .map(withOptionAliases),
      profitCenters: mapMasterOptions(profitCenters, "Profit Center"),
      costCenters: mapMasterOptions(costCenters, "Cost Center"),
    },
    errors,
  };
}

export function reconcileUserAssignments(
  formData: UserFormData,
  options: Record<UserAssignmentKey, IamSelectOption[]>,
): UserFormData {
  const next = { ...formData };
  const keys: UserAssignmentKey[] = [
    "roles",
    "companies",
    "branches",
    "warehouses",
    "profitCenters",
    "costCenters",
  ];

  keys.forEach((key) => {
    const optionList = options[key];
    const aliasMap = new Map<string, string>();

    optionList.forEach((option) => {
      aliasMap.set(option.value.toLowerCase(), option.value);
      aliasMap.set(option.label.toLowerCase(), option.value);
      option.aliases?.forEach((alias) => aliasMap.set(alias.toLowerCase(), option.value));
    });

    next[key] = Array.from(
      new Set(
        formData[key].map((value) => aliasMap.get(value.toLowerCase()) ?? value),
      ),
    );
  });

  return next;
}

export function mergeSelectedAssignmentOptions(
  formData: UserFormData,
  options: Record<UserAssignmentKey, IamSelectOption[]>,
): Record<UserAssignmentKey, IamSelectOption[]> {
  const keys: UserAssignmentKey[] = [
    "roles",
    "companies",
    "branches",
    "warehouses",
    "profitCenters",
    "costCenters",
  ];
  const next = { ...options };

  keys.forEach((key) => {
    const known = new Set(options[key].map((option) => option.value));
    const missing = formData[key]
      .filter((value) => value && !known.has(value))
      .map((value) => ({
        value,
        label: `${key.slice(0, -1)} #${value}`,
        meta: "Saved backend assignment",
      }));

    next[key] = [...options[key], ...missing];
  });

  return next;
}
