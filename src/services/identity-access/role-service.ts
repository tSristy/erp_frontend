import { api } from "@/utils/api.service";
import type {
  IamListResponse,
  PermissionData,
  RoleData,
  RoleFormData,
  RolePayload,
} from "@/types/identity-access/iam";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/security/roles";
const PERMISSIONS_PATH = "/api/v1/security/permissions";

type UnknownRecord = Record<string, unknown>;

type FetchRoleParams = {
  page?: number;
  limit?: number;
  search?: string;
};

export const emptyRoleFormData: RoleFormData = {
  code: "",
  name: "",
  active: true,
  permissions: [],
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
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : fallback;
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

function normalizeListResponse(data: unknown, collectionKeys: string[] = []) {
  if (Array.isArray(data)) return { data, total: data.length };

  const root = getObject(data) ?? {};
  const nestedData = getObject(root.data);
  const payload = nestedData ?? root;

  const candidateKeys = [
    ...collectionKeys,
    "content",
    "records",
    "items",
    "results",
    "data",
  ];

  let records: unknown[] = [];
  for (const key of candidateKeys) {
    if (Array.isArray(payload[key])) {
      records = payload[key] as unknown[];
      break;
    }
  }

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

function getRoleEndpoint(id: string | number) {
  const normalizedId = String(id).trim();
  if (!normalizedId) throw new Error("Role ID is required.");
  return `${BASE_PATH}/${encodeURIComponent(normalizedId)}`;
}

export function mapRoleRecord(record: unknown): RoleData {
  const item = getObject(record) ?? {};
  const code = toStringValue(item.code ?? item.roleCode ?? item.authority);
  const name = toStringValue(item.name ?? item.roleName ?? item.displayName, code);

  return {
    id: toNumberValue(item.id),
    code,
    name: name || code,
    active: toBooleanValue(item.active ?? item.enabled ?? item.isActive, true),
  };
}

function mapPermissionRecord(record: unknown): PermissionData | null {
  if (record !== null && record !== undefined && typeof record !== "object") {
    const code = String(record).trim();
    if (!code) return null;
    return {
      id: 0,
      code,
      name: code,
      moduleCode: "GLOBAL",
      actionType: "",
      description: "",
    };
  }

  const item = getObject(record) ?? {};
  const nestedPermission = getObject(item.permission);
  const source = nestedPermission ?? item;
  const code = toStringValue(
    source.code ?? source.permissionCode ?? source.authority ?? source.name,
  ).trim();

  if (!code) return null;

  const moduleValue = source.moduleCode ?? source.module ?? source.moduleName;
  const moduleRecord = getObject(moduleValue);
  const moduleCode = moduleRecord
    ? toStringValue(moduleRecord.code ?? moduleRecord.name, "GLOBAL")
    : toStringValue(moduleValue, "GLOBAL");

  return {
    id: toNumberValue(source.id ?? item.permissionId ?? item.id),
    code,
    name: toStringValue(source.name ?? source.permissionName, code),
    moduleCode,
    actionType: toStringValue(source.actionType ?? source.action ?? source.type),
    description: toStringValue(source.description ?? source.remarks),
  };
}

function normalizeAssignedPermissionCodes(
  data: unknown,
  permissions: PermissionData[],
): string[] {
  const response = normalizeListResponse(data, ["permissions", "authorities"]);
  const permissionCodeById = new Map(
    permissions
      .filter((permission) => Number(permission.id) > 0)
      .map((permission) => [String(permission.id), permission.code]),
  );
  const codes = response.data.flatMap((entry) => {
    if (entry === null || entry === undefined || entry === "") return [];

    if (typeof entry !== "object") {
      const value = String(entry).trim();
      if (!value) return [];
      return [permissionCodeById.get(value) ?? value];
    }

    const item = getObject(entry) ?? {};
    const nestedPermission = getObject(item.permission);
    const source = nestedPermission ?? item;
    const code = toStringValue(
      source.code ??
        source.permissionCode ??
        source.authority ??
        item.permissionCode,
    ).trim();

    if (code) return [code];

    const id = toStringValue(source.id ?? item.permissionId).trim();
    if (id && permissionCodeById.has(id)) {
      return [permissionCodeById.get(id) as string];
    }

    return [];
  });

  return Array.from(new Set(codes));
}

export async function fetchRoles(
  params: FetchRoleParams = {},
): Promise<IamListResponse<RoleData>> {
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
        "Failed to fetch roles",
        "ROLE_READ or ROLE_WRITE permission is required.",
      ),
    );
  }

  const response = normalizeListResponse(result.data, ["roles"]);
  return {
    data: response.data.map(mapRoleRecord).filter((role) => role.id > 0),
    total: response.total,
  };
}

export async function getRoleById(id: string | number): Promise<RoleData> {
  const result = await api.get(getRoleEndpoint(id));

  if (!result.success) {
    throw new Error(
      formatApiError(
        result,
        "Failed to fetch role",
        "ROLE_READ or ROLE_WRITE permission is required.",
      ),
    );
  }

  return mapRoleRecord(result.data);
}

export async function fetchRolePermissionCatalog(): Promise<PermissionData[]> {
  const result = await api.get(PERMISSIONS_PATH, {
    params: { page: 0, size: 1000, limit: 1000, search: "" },
  });

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch permissions"));
  }

  const response = normalizeListResponse(result.data, ["permissions"]);
  return response.data
    .map(mapPermissionRecord)
    .filter((permission): permission is PermissionData => Boolean(permission));
}

export async function fetchRolePermissions(
  id: string | number,
  permissions: PermissionData[] = [],
): Promise<string[]> {
  const result = await api.get(`${getRoleEndpoint(id)}/permissions`);

  if (!result.success) {
    throw new Error(
      formatApiError(
        result,
        "Failed to fetch assigned role permissions",
        "ROLE_READ or ROLE_WRITE permission is required.",
      ),
    );
  }

  return normalizeAssignedPermissionCodes(result.data, permissions);
}

export function buildRolePayload(formData: RoleFormData): RolePayload {
  const code = formData.code.trim();
  const name = formData.name.trim();

  if (!code) throw new Error("Role code is required.");
  if (!name) throw new Error("Role name is required.");

  return {
    code,
    name,
    active: Boolean(formData.active),
    permissions: Array.from(
      new Set(formData.permissions.map((permission) => permission.trim()).filter(Boolean)),
    ),
  };
}

export async function createRole(data: RolePayload) {
  const result = await api.post(BASE_PATH, data);

  if (!result.success) {
    throw new Error(
      formatApiError(result, "Failed to create role", "ROLE_WRITE permission is required."),
    );
  }

  return result.data;
}

export async function updateRole(id: string | number, data: RolePayload) {
  const result = await api.put(getRoleEndpoint(id), data);

  if (!result.success) {
    throw new Error(
      formatApiError(result, "Failed to update role", "ROLE_WRITE permission is required."),
    );
  }

  return result.data;
}

export async function deleteRole(id: string | number) {
  const result = await api.delete(getRoleEndpoint(id));

  if (!result.success) {
    throw new Error(
      formatApiError(result, "Failed to delete role", "ROLE_WRITE permission is required."),
    );
  }

  return result.data;
}
