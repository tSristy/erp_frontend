import { API_CONFIG } from "@/config/api";
import type {
  IamListResponse,
  IamModuleData,
  MenuData,
  PermissionData,
  RoleData,
  UserData,
  UserListResponse,
  IamSelectOption,
  UserAssignmentKey,
  UserFormData,
} from "@/types/identity-access/iam";

type FetchParams = {
  page: number;
  limit: number;
  search?: string;
};

export const rolesSeed: RoleData[] = [
  { id: 1, code: "SUPER_ADMIN", name: "Super Admin", active: true },
  { id: 2, code: "INVENTORY_MANAGER", name: "Inventory Manager", active: true },
  { id: 3, code: "SALES_OPERATOR", name: "Sales Operator", active: false },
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


// Start - Temporary IAM user manage static data for frontend testing.
// Replace with ERP backend API calls when backend is ready.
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

export const userFormSeed: Record<string, UserFormData> = {
  "1": {
    username: "inventory_user",
    password: "",
    email: "inventory@example.com",
    mobile: "123-456-7890",
    active: true,
    locked: false,
    failedLoginAttempts: 0,
    roles: ["INVENTORY_MANAGER"],
    companies: ["TB"],
    branches: ["DHK-HQ"],
    warehouses: ["MAIN-WH", "DHK-STORE"],
    profitCenters: ["PC-SALES"],
    costCenters: ["CC-OPS"],
  },
  "2": {
    username: "sales_user",
    password: "",
    email: "sales@example.com",
    mobile: "123-456-7891",
    active: true,
    locked: false,
    failedLoginAttempts: 1,
    roles: ["SALES_OPERATOR"],
    companies: ["TB", "TB-TRADING"],
    branches: ["DHK-HQ", "CTG"],
    warehouses: ["DHK-STORE"],
    profitCenters: ["PC-SALES"],
    costCenters: ["CC-ADMIN"],
  },
  "3": {
    username: "finance_user",
    password: "",
    email: "finance@example.com",
    mobile: "123-456-7892",
    active: false,
    locked: false,
    failedLoginAttempts: 3,
    roles: ["FINANCE_CONTROLLER"],
    companies: ["TB"],
    branches: ["DHK-HQ"],
    warehouses: [],
    profitCenters: ["PC-SERVICE"],
    costCenters: ["CC-ADMIN", "CC-IT"],
  },
};

export const userAssignmentOptions: Record<UserAssignmentKey, IamSelectOption[]> = {
  roles: [
    { value: "SUPER_ADMIN", label: "Super Admin", meta: "Full ERP access" },
    { value: "INVENTORY_MANAGER", label: "Inventory Manager", meta: "Inventory operations" },
    { value: "SALES_OPERATOR", label: "Sales Operator", meta: "Sales & invoicing" },
    { value: "FINANCE_CONTROLLER", label: "Finance Controller", meta: "Finance module" },
  ],
  companies: [
    { value: "TB", label: "Techno Bangla", meta: "Primary company" },
    { value: "TB-TRADING", label: "Techno Bangla Trading", meta: "Trading entity" },
    { value: "TB-SERVICES", label: "Techno Bangla Services", meta: "Service entity" },
  ],
  branches: [
    { value: "DHK-HQ", label: "Dhaka Head Office", meta: "Dhanmondi" },
    { value: "CTG", label: "Chattogram Branch", meta: "Agrabad" },
    { value: "SYL", label: "Sylhet Branch", meta: "Zindabazar" },
  ],
  warehouses: [
    { value: "MAIN-WH", label: "Main Warehouse", meta: "Central stock" },
    { value: "DHK-STORE", label: "Dhaka Store", meta: "Retail storage" },
    { value: "CTG-WH", label: "Chattogram Warehouse", meta: "Regional stock" },
  ],
  profitCenters: [
    { value: "PC-SALES", label: "Sales Profit Center", meta: "Revenue tracking" },
    { value: "PC-SERVICE", label: "Service Profit Center", meta: "Service revenue" },
    { value: "PC-EXPORT", label: "Export Profit Center", meta: "Export business" },
  ],
  costCenters: [
    { value: "CC-ADMIN", label: "Admin Cost Center", meta: "Administrative cost" },
    { value: "CC-OPS", label: "Operations Cost Center", meta: "Operational cost" },
    { value: "CC-IT", label: "IT Cost Center", meta: "Technology cost" },
  ],
};

export function findUserFormData(id: string | null): UserFormData {
  if (!id) return emptyUserFormData;
  return userFormSeed[id] ?? emptyUserFormData;
}
// End - Temporary IAM user manage static data for frontend testing.