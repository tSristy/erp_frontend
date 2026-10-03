import { api } from "@/utils/api.service";
import type {
  IamListResponse,
  IamModuleData,
  IamModuleFormData,
  IamModulePayload,
  IamSelectOption,
} from "@/types/identity-access/iam";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/security/modules";

type UnknownRecord = Record<string, unknown>;

type FetchIamModuleParams = {
  page?: number;
  limit?: number;
  search?: string;
};

export const emptyIamModuleFormData: IamModuleFormData = {
  code: "",
  name: "",
  icon: "",
  route: "",
  displayOrder: 10,
  active: true,
  installed: true,
  visibleInLauncher: true,
  category: "",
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

function toBooleanValue(value: unknown, fallback = false) {
  if (value === null || value === undefined || value === "") return fallback;
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;

  const normalized = String(value).trim().toLowerCase();
  if (["true", "1", "yes", "y", "active", "enabled"].includes(normalized)) {
    return true;
  }
  if (["false", "0", "no", "n", "inactive", "disabled"].includes(normalized)) {
    return false;
  }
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

function getModuleEndpoint(id: string | number) {
  const normalizedId = String(id).trim();
  if (!normalizedId) throw new Error("Module ID is required.");
  return `${BASE_PATH}/${encodeURIComponent(normalizedId)}`;
}

export function mapIamModuleRecord(record: unknown): IamModuleData {
  const item = getObject(record) ?? {};
  const nestedModule = getObject(item.module);
  const source = nestedModule ?? item;

  return {
    id: toNumberValue(source.id ?? item.moduleId ?? item.id),
    code: toStringValue(
      source.code ?? source.moduleCode ?? source.key ?? source.slug,
    ),
    name: toStringValue(
      source.name ?? source.moduleName ?? source.displayName ?? source.title,
    ),
    icon: toStringValue(source.icon ?? source.iconName ?? source.iconKey),
    route: toStringValue(
      source.route ?? source.path ?? source.url ?? source.moduleRoute,
    ),
    displayOrder: toNumberValue(
      source.displayOrder ?? source.sortOrder ?? source.order ?? source.sequence,
    ),
    active: toBooleanValue(source.active ?? source.isActive, true),
    installed: toBooleanValue(source.installed ?? source.isInstalled, true),
    visibleInLauncher: toBooleanValue(
      source.visibleInLauncher ??
        source.launcherVisible ??
        source.visible ??
        source.showInLauncher,
      true,
    ),
    category: toStringValue(
      source.category ?? source.categoryName ?? source.group ?? source.moduleCategory,
    ),
  };
}

export function mapIamModuleToFormData(record: unknown): IamModuleFormData {
  const module = mapIamModuleRecord(record);
  return {
    code: module.code,
    name: module.name,
    icon: module.icon,
    route: module.route,
    displayOrder: module.displayOrder,
    active: module.active,
    installed: module.installed,
    visibleInLauncher: module.visibleInLauncher,
    category: module.category,
  };
}

export async function fetchIamModules(
  params: FetchIamModuleParams = {},
): Promise<IamListResponse<IamModuleData>> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch modules"));
  }

  const response = normalizeListResponse(result.data, ["modules"]);
  return {
    data: response.data.map(mapIamModuleRecord).filter((module) => module.id > 0),
    total: response.total,
  };
}

export async function getIamModuleById(
  id: string | number,
): Promise<IamModuleFormData> {
  const result = await api.get(getModuleEndpoint(id));

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch module"));
  }

  return mapIamModuleToFormData(result.data);
}

export function buildIamModulePayload(
  formData: IamModuleFormData,
): IamModulePayload {
  const code = formData.code.trim();
  const name = formData.name.trim();

  if (!code) throw new Error("Module code is required.");
  if (!name) throw new Error("Module name is required.");

  return {
    code,
    name,
    icon: formData.icon.trim(),
    route: formData.route.trim(),
    displayOrder: Number.isFinite(Number(formData.displayOrder))
      ? Number(formData.displayOrder)
      : 0,
    active: Boolean(formData.active),
    installed: Boolean(formData.installed),
    visibleInLauncher: Boolean(formData.visibleInLauncher),
    category: formData.category.trim(),
  };
}

export async function createIamModule(data: IamModulePayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to create module"));
  }
  return result.data;
}

export async function updateIamModule(
  id: string | number,
  data: IamModulePayload,
) {
  const result = await api.put(getModuleEndpoint(id), data);
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to update module"));
  }
  return result.data;
}

export async function deleteIamModule(id: string | number) {
  const result = await api.delete(getModuleEndpoint(id));
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to delete module"));
  }
  return result.data;
}

export async function fetchIamModuleOptions(): Promise<IamSelectOption[]> {
  const result = await fetchIamModules({ page: 1, limit: 1000, search: "" });
  return result.data.map((module) => ({
    value: String(module.id),
    label: module.name || module.code || `Module #${module.id}`,
    meta: [module.code, module.active ? "Active" : "Inactive"]
      .filter(Boolean)
      .join(" · "),
    disabled: !module.active,
    aliases: [module.code, module.route].filter(Boolean),
  }));
}
