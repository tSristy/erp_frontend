import { API_CONFIG } from "@/config/api";
import type {
  IamListResponse,
  IamModuleData,
  MenuData,
  PermissionData,
  RoleData,
  UserData,
  UserListResponse,
} from "@/types/identity-access/iam";

type FetchParams = {
  page: number;
  limit: number;
  search?: string;
};

export const rolesSeed: RoleData[] = [
  { id: 1, code: "SUPER_ADMIN", name: "Super Admin" },
  { id: 2, code: "INVENTORY_MANAGER", name: "Inventory Manager" },
  { id: 3, code: "SALES_OPERATOR", name: "Sales Operator" },
];

export const modulesSeed: IamModuleData[] = [
  {
    id: 1,
    code: "IAM",
    name: "Identity & Access",
    icon: "ShieldCheck",
    route: "/identity-access",
    displayOrder: 1,
    active: true,
    installed: true,
    visibleInLauncher: true,
    category: "Administration",
  },
  {
    id: 2,
    code: "INV",
    name: "Inventory",
    icon: "Package",
    route: "/inventory",
    displayOrder: 2,
    active: true,
    installed: true,
    visibleInLauncher: true,
    category: "Operations",
  },
];

export const menusSeed: MenuData[] = [
  {
    id: 1,
    code: "IAM_USER",
    name: "User Management",
    path: "/identity-access/user",
    icon: "UserRound",
    displayOrder: 1,
    visible: true,
    module: "IAM",
    parent: "",
  },
  {
    id: 2,
    code: "IAM_ROLE",
    name: "Role Management",
    path: "/identity-access/role",
    icon: "ShieldCheck",
    displayOrder: 2,
    visible: true,
    module: "IAM",
    parent: "",
  },
  {
    id: 3,
    code: "INV_STOCK",
    name: "Stock Items",
    path: "/inventory",
    icon: "Package",
    displayOrder: 1,
    visible: true,
    module: "INV",
    parent: "",
  },
];

export const permissionsSeed: PermissionData[] = [
  {
    id: 1,
    code: "USER_CREATE",
    name: "Create User",
    moduleCode: "IAM",
    actionType: "CREATE",
    description: "Allows creating new users.",
  },
  {
    id: 2,
    code: "ROLE_UPDATE",
    name: "Update Role",
    moduleCode: "IAM",
    actionType: "UPDATE",
    description: "Allows updating role records.",
  },
  {
    id: 3,
    code: "STOCK_VIEW",
    name: "View Stock",
    moduleCode: "INV",
    actionType: "VIEW",
    description: "Allows viewing inventory stock records.",
  },
];

export async function fetchUsers(params: FetchParams): Promise<UserListResponse> {
  const cleanSearch = params.search?.trim() ?? "";

  // Start - Temporary dummyjson for frontend testing. Remove after the ERP backend is ready.
  if (API_CONFIG.mode === "dummyjson") {
    return fetchUsersFromDummyJson({ ...params, search: cleanSearch });
  }
  // End - Temporary dummyjson for frontend testing. Remove after the ERP backend is ready.

  return fetchUsersFromErpApi({ ...params, search: cleanSearch });
}

export async function fetchRoles(
  params: FetchParams,
): Promise<IamListResponse<RoleData>> {
  return filterAndPaginate(rolesSeed, params, ["code", "name"]);
}

export async function fetchIamModules(
  params: FetchParams,
): Promise<IamListResponse<IamModuleData>> {
  return filterAndPaginate(modulesSeed, params, [
    "code",
    "name",
    "route",
    "category",
  ]);
}

export async function fetchMenus(
  params: FetchParams,
): Promise<IamListResponse<MenuData>> {
  return filterAndPaginate(menusSeed, params, [
    "code",
    "name",
    "path",
    "module",
  ]);
}

export async function fetchPermissions(
  params: FetchParams,
): Promise<IamListResponse<PermissionData>> {
  return filterAndPaginate(permissionsSeed, params, [
    "code",
    "name",
    "moduleCode",
    "actionType",
  ]);
}

export function findRole(id: string | null): RoleData | undefined {
  return rolesSeed.find((item) => String(item.id) === id);
}

export function findIamModule(id: string | null): IamModuleData | undefined {
  return modulesSeed.find((item) => String(item.id) === id);
}

export function findMenu(id: string | null): MenuData | undefined {
  return menusSeed.find((item) => String(item.id) === id);
}

export function findPermission(id: string | null): PermissionData | undefined {
  return permissionsSeed.find((item) => String(item.id) === id);
}

async function fetchUsersFromErpApi({
  page,
  limit,
  search,
}: FetchParams): Promise<UserListResponse> {
  const url = new URL(`${API_CONFIG.baseUrl}/identity-access/users`);

  url.searchParams.set("page", String(page));
  url.searchParams.set("limit", String(limit));

  if (search) {
    url.searchParams.set("search", search);
  }

  const response = await fetch(url.toString());

  if (!response.ok) {
    throw new Error("Failed to fetch users");
  }

  return response.json() as Promise<UserListResponse>;
}


// Start - Temporary dummyjson for frontend testing. Remove after the ERP backend is ready.
type DummyJsonUser = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  phone: string;
};

type DummyJsonResponse = {
  users: DummyJsonUser[];
  total: number;
};

async function fetchUsersFromDummyJson({
  page,
  limit,
  search,
}: FetchParams): Promise<UserListResponse> {
  const skip = (page - 1) * limit;

  const url = new URL(
    search
      ? `${API_CONFIG.baseUrl}/users/search`
      : `${API_CONFIG.baseUrl}/users`,
  );

  url.searchParams.set("limit", String(limit));
  url.searchParams.set("skip", String(skip));

  if (search) {
    url.searchParams.set("q", search);
  }

  const response = await fetch(url.toString());

  if (!response.ok) {
    throw new Error("Failed to fetch users");
  }

  const result = (await response.json()) as DummyJsonResponse;

  return {
    total: result.total,
    data: result.users.map(mapDummyJsonUserToUserData),
  };
}

function mapDummyJsonUserToUserData(user: DummyJsonUser): UserData {
  return {
    id: user.id,
    name: `${user.firstName} ${user.lastName}`,
    email: user.email,
    username: user.username,
    Mobile: user.phone,
    status: user.id % 3 === 0 ? "Inactive" : "Active",
  };
}
// End - Temporary dummyjson for frontend testing. Remove after the ERP backend is ready.

function filterAndPaginate<T extends { id: number }>(
  records: T[],
  params: FetchParams,
  searchKeys: Array<keyof T>,
): Promise<IamListResponse<T>> {
  const search = params.search?.trim().toLowerCase() ?? "";

  const filtered = search
    ? records.filter((record) =>
        searchKeys.some((key) =>
          String(record[key]).toLowerCase().includes(search),
        ),
      )
    : records;

  const start = (params.page - 1) * params.limit;
  const end = start + params.limit;

  return Promise.resolve({
    data: filtered.slice(start, end),
    total: filtered.length,
  });
}
