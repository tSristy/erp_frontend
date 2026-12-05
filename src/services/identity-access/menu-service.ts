import { api } from "@/utils/api.service";
import type {
  IamListResponse,
  MenuData,
  MenuFormData,
  MenuPayload,
} from "@/types/identity-access/iam";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/security/menus";

type UnknownRecord = Record<string, unknown>;

type FetchMenuParams = {
  page?: number;
  limit?: number;
  search?: string;
};

export const emptyMenuFormData: MenuFormData = {
  code: "",
  name: "",
  path: "",
  icon: "",
  displayOrder: 10,
  visible: true,
  moduleId: "",
  parentId: "",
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
  if (["true", "1", "yes", "y", "active", "enabled", "visible"].includes(normalized)) {
    return true;
  }
  if (["false", "0", "no", "n", "inactive", "disabled", "hidden"].includes(normalized)) {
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

function getMenuEndpoint(id: string | number) {
  const normalizedId = String(id).trim();
  if (!normalizedId) throw new Error("Menu ID is required.");
  return `${BASE_PATH}/${encodeURIComponent(normalizedId)}`;
}

function readRelationId(
  item: UnknownRecord,
  directKeys: string[],
  nestedKeys: string[],
) {
  for (const key of directKeys) {
    const value = item[key];
    if (value !== null && value !== undefined && value !== "") {
      const directObject = getObject(value);
      if (directObject) {
        const id = directObject.id ?? directObject.value;
        if (id !== null && id !== undefined && id !== "") return String(id);
      } else {
        return String(value);
      }
    }
  }

  for (const key of nestedKeys) {
    const nested = getObject(item[key]);
    if (!nested) continue;
    const id = nested.id ?? nested.value;
    if (id !== null && id !== undefined && id !== "") return String(id);
  }

  return "";
}

function readRelationLabel(
  item: UnknownRecord,
  nestedKeys: string[],
  fallbackKeys: string[],
) {
  for (const key of nestedKeys) {
    const nested = getObject(item[key]);
    if (!nested) continue;
    const label =
      nested.name ?? nested.code ?? nested.title ?? nested.label ?? nested.id;
    if (label !== null && label !== undefined && label !== "") return String(label);
  }

  for (const key of fallbackKeys) {
    const value = item[key];
    if (value !== null && value !== undefined && value !== "") return String(value);
  }

  return "";
}

export function mapMenuRecord(record: unknown): MenuData {
  const item = getObject(record) ?? {};
  const nestedMenu = getObject(item.menu);
  const source = nestedMenu ?? item;

  const moduleId = readRelationId(
    source,
    ["moduleId"],
    ["module", "applicationModule"],
  );
  const parentId = readRelationId(
    source,
    ["parentId", "parentMenuId"],
    ["parent", "parentMenu"],
  );

  const moduleLabel = readRelationLabel(
    source,
    ["module", "applicationModule"],
    ["moduleName", "moduleCode"],
  );
  const parentLabel = readRelationLabel(
    source,
    ["parent", "parentMenu"],
    ["parentName", "parentCode"],
  );

  return {
    id: toNumberValue(source.id ?? item.menuId ?? item.id),
    code: toStringValue(source.code ?? source.menuCode ?? source.key),
    name: toStringValue(
      source.name ?? source.menuName ?? source.displayName ?? source.title,
    ),
    path: toStringValue(source.path ?? source.route ?? source.url),
    icon: toStringValue(source.icon ?? source.iconName ?? source.iconKey),
    displayOrder: toNumberValue(
      source.displayOrder ?? source.sortOrder ?? source.order ?? source.sequence,
    ),
    // Visibility is not the same as the menu's active/enabled status.
    // Never infer "visible" from "active" when bulk-changing menus.
    visible: toBooleanValue(source.visible ?? source.isVisible, true),
    visibilityKnown: source.visible != null || source.isVisible != null,
    module: moduleLabel || (moduleId ? `Module #${moduleId}` : ""),
    parent: parentLabel || (parentId ? `Menu #${parentId}` : ""),
    moduleId,
    parentId,
  };
}

export function mapMenuToFormData(record: unknown): MenuFormData {
  const menu = mapMenuRecord(record);
  return {
    code: menu.code,
    name: menu.name,
    path: menu.path,
    icon: menu.icon,
    displayOrder: menu.displayOrder,
    visible: menu.visible,
    moduleId: menu.moduleId,
    parentId: menu.parentId,
  };
}

export async function fetchMenus(
  params: FetchMenuParams = {},
): Promise<IamListResponse<MenuData>> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch menus"));
  }

  const response = normalizeListResponse(result.data, ["menus"]);
  return {
    data: response.data.map(mapMenuRecord).filter((menu) => menu.id > 0),
    total: response.total,
  };
}

export async function getMenuById(
  id: string | number,
): Promise<MenuFormData> {
  const result = await api.get(getMenuEndpoint(id));

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch menu"));
  }

  return mapMenuToFormData(result.data);
}

function toRequiredRelationId(value: string, label: string) {
  const normalizedValue = value.trim();
  const id = Number(normalizedValue);
  if (!normalizedValue || !Number.isFinite(id) || id <= 0) {
    throw new Error(`${label} is required.`);
  }
  return id;
}

function toOptionalRelationId(value: string) {
  const normalizedValue = value.trim();
  if (!normalizedValue) return null;
  const id = Number(normalizedValue);
  if (!Number.isFinite(id) || id <= 0) {
    throw new Error("Parent menu must be a valid backend menu ID.");
  }
  return id;
}

export function buildMenuPayload(formData: MenuFormData): MenuPayload {
  const code = formData.code.trim();
  const name = formData.name.trim();
  const path = formData.path.trim();

  if (!code) throw new Error("Menu code is required.");
  if (!name) throw new Error("Menu name is required.");
  if (!path) throw new Error("Menu path is required.");

  return {
    code,
    name,
    path,
    icon: formData.icon.trim(),
    displayOrder: Number.isFinite(Number(formData.displayOrder))
      ? Number(formData.displayOrder)
      : 0,
    visible: Boolean(formData.visible),
    moduleId: toRequiredRelationId(formData.moduleId, "Module"),
    parentId: toOptionalRelationId(formData.parentId),
  };
}

export async function createMenu(data: MenuPayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to create menu"));
  }
  return result.data;
}

export async function updateMenu(
  id: string | number,
  data: MenuPayload,
) {
  const result = await api.put(getMenuEndpoint(id), data);
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to update menu"));
  }
  return result.data;
}

export async function deleteMenu(id: string | number) {
  const result = await api.delete(getMenuEndpoint(id));
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to delete menu"));
  }
  return result.data;
}

/**
 * Load the complete menu catalog for safe cross-page selection.
 * We deliberately paginate rather than assume the API accepts one huge size.
 * Refuse to proceed if the server repeats a page or an expected page fails.
 */
export async function fetchAllMenus(): Promise<MenuData[]> {
  const pageSize = 100;
  const maxPages = 200;
  const seen = new Map<number, MenuData>();

  for (let page = 1; page <= maxPages; page += 1) {
    const response = await fetchMenus({ page, limit: pageSize, search: "" });
    if (response.data.length === 0) {
      if (response.total > seen.size) {
        throw new Error(`Menu list is incomplete (${seen.size} of ${response.total}).`);
      }
      return [...seen.values()];
    }

    let added = 0;
    for (const menu of response.data) {
      if (!seen.has(menu.id)) added += 1;
      seen.set(menu.id, menu);
    }
    if (added === 0) {
      throw new Error("Menu API returned a repeated page. Bulk update was disabled to protect other menus.");
    }

    // When the backend supplies the true total, stop at that total.
    // Without a reliable total, continue until an empty next page; the
    // backend may cap the page size below the 100 requested here.
    if (response.total > 0 && response.total > response.data.length && seen.size >= response.total) {
      return [...seen.values()];
    }
    if (response.total > pageSize && seen.size >= response.total) {
      return [...seen.values()];
    }
  }
  throw new Error("Menu pagination exceeded the safety limit; no changes were made.");
}

/**
 * Read a fresh individual menu before PUT to avoid replacing its other
 * properties with a stale paginated-list snapshot. Return null if no-op.
 */
export async function prepareMenuVisibilityUpdate(
  id: string | number,
  visible: boolean,
): Promise<MenuPayload | null> {
  const result = await api.get(getMenuEndpoint(id), { silent: true });
  if (!result.success) {
    throw new Error(formatApiError(result, `Failed to read menu ${id}`));
  }

  const current = mapMenuRecord(result.data);
  if (!current.visibilityKnown) {
    throw new Error(`Menu ${id} API detail does not expose its visible flag.`);
  }
  if (current.visible === visible) return null;
  return buildMenuPayload({ ...mapMenuToFormData(result.data), visible });
}

export async function saveMenuVisibility(
  id: string | number,
  payload: MenuPayload,
): Promise<void> {
  const result = await api.put(getMenuEndpoint(id), payload, { silent: true });
  if (!result.success) {
    throw new Error(formatApiError(result, `Failed to update menu ${id}`));
  }
}
