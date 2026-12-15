import { api } from "@/utils/api.service";
import type {
  IamListResponse,
  IamSelectOption,
  PermissionData,
  PermissionFormData,
  PermissionPayload,
} from "@/types/identity-access/iam";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/security/permissions";
const MODULES_PATH = "/api/v1/security/modules";

type UnknownRecord = Record<string, unknown>;

type FetchPermissionParams = {
  page?: number;
  limit?: number;
  search?: string;
};

export const emptyPermissionFormData: PermissionFormData = {
  code: "",
  name: "",
  moduleCode: "",
  actionPath: "",
  actionType: "READ",
  description: "",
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
) {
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

function getPermissionEndpoint(id: string | number) {
  const normalizedId = String(id).trim();
  if (!normalizedId) throw new Error("Permission ID is required.");
  return `${BASE_PATH}/${encodeURIComponent(normalizedId)}`;
}

function readModuleCode(item: UnknownRecord) {
  const moduleValue =
    item.moduleCode ??
    item.moduleKey ??
    item.module ??
    item.moduleName ??
    item.applicationModule;
  const moduleRecord = getObject(moduleValue);

  if (moduleRecord) {
    return toStringValue(
      moduleRecord.code ??
        moduleRecord.moduleCode ??
        moduleRecord.key ??
        moduleRecord.name,
    );
  }

  return toStringValue(moduleValue);
}

export function mapPermissionRecord(record: unknown): PermissionData {
  const item = getObject(record) ?? {};
  const nestedPermission = getObject(item.permission);
  const source = nestedPermission ?? item;

  return {
    id: toNumberValue(source.id ?? item.permissionId ?? item.id),
    code: toStringValue(
      source.code ?? source.permissionCode ?? source.authority ?? source.key,
    ),
    name: toStringValue(
      source.name ?? source.permissionName ?? source.displayName ?? source.code,
    ),
    moduleCode: readModuleCode(source),
    actionPath: toStringValue(source.actionPath ?? source.path),
    actionType: toStringValue(
      source.actionType ?? source.action ?? source.type ?? source.operation,
    ),
    description: toStringValue(
      source.description ?? source.remarks ?? source.details,
    ),
  };
}

export function mapPermissionToFormData(record: unknown): PermissionFormData {
  const permission = mapPermissionRecord(record);
  return {
    code: permission.code,
    name: permission.name,
    moduleCode: permission.moduleCode,
    actionPath: permission.actionPath || "",
    actionType: permission.actionType || "READ",
    description: permission.description,
  };
}

export async function fetchPermissions(
  params: FetchPermissionParams = {},
): Promise<IamListResponse<PermissionData>> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch permissions"));
  }

  const response = normalizeListResponse(result.data, ["permissions"]);
  return {
    data: response.data.map(mapPermissionRecord).filter((item) => item.id > 0),
    total: response.total,
  };
}

export async function getPermissionById(
  id: string | number,
): Promise<PermissionFormData> {
  const result = await api.get(getPermissionEndpoint(id));

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch permission"));
  }

  return mapPermissionToFormData(result.data);
}

export function buildPermissionPayload(
  formData: PermissionFormData,
): PermissionPayload {
  const code = formData.code.trim();
  const name = formData.name.trim();
  const moduleCode = formData.moduleCode.trim();
  const actionPath = formData.actionPath.trim();
  const actionType = formData.actionType.trim();
  const description = formData.description.trim();

  if (!code) throw new Error("Permission code is required.");
  if (!name) throw new Error("Permission name is required.");
  if (!moduleCode) throw new Error("Module code is required.");
  if (!actionType) throw new Error("Action type is required.");

  return {
    code,
    name,
    moduleCode,
    actionPath,
    actionType,
    ...(description ? { description } : {}),
  };
}

export async function createPermission(data: PermissionPayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to create permission"));
  }
  return result.data;
}

export async function updatePermission(
  id: string | number,
  data: PermissionPayload,
) {
  const result = await api.put(getPermissionEndpoint(id), data);
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to update permission"));
  }
  return result.data;
}

export async function deletePermission(id: string | number) {
  const result = await api.delete(getPermissionEndpoint(id));
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to delete permission"));
  }
  return result.data;
}

export async function fetchPermissionModuleOptions(): Promise<IamSelectOption[]> {
  let result = await api.get(`${MODULES_PATH}/search`, {
    params: { page: 0, size: 1000, query: "" },
  });

  if (!result.success) {
    result = await api.get(MODULES_PATH, {
      params: { page: 0, size: 1000, limit: 1000, search: "" },
    });
  }

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch modules"));
  }

  const response = normalizeListResponse(result.data, ["modules"]);
  const options = response.data.flatMap((record) => {
    const item = getObject(record) ?? {};
    const code = toStringValue(
      item.code ?? item.moduleCode ?? item.key ?? item.name,
    ).trim();
    if (!code) return [];

    const name = toStringValue(
      item.name ?? item.moduleName ?? item.displayName,
      code,
    );
    const id = toStringValue(item.id).trim();

    return [
      {
        value: code,
        label: name,
        meta: [code, id ? `ID ${id}` : ""].filter(Boolean).join(" · "),
      },
    ];
  });

  return Array.from(
    new Map(options.map((option) => [option.value, option])).values(),
  );
}
