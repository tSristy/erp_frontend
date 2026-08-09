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
  return fetchUsersFromErpApi({ ...params, search: cleanSearch });
};

export async function fetchRoles(
  params: FetchParams,
): Promise<IamListResponse<RoleData>> {
  const query = new URLSearchParams();
  if (params.search) query.set("search", params.search);
  const qStr = query.toString() ? `?${query.toString()}` : "";
  
  const response = await fetch(`${API_CONFIG.baseUrl}/api/identity-access/roles${qStr}`);

  if (!response.ok) {
    throw new Error("Failed to fetch roles");
  }

  const data = (await response.json()) as RoleData[];
  
  return filterAndPaginate(data, params, ["code", "name"]);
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
  const response = await fetch(`${API_CONFIG.baseUrl}/api/identity-access/permissions`);

  if (!response.ok) {
    throw new Error("Failed to fetch permissions");
  }

  const data = (await response.json()) as PermissionData[];
  
  return filterAndPaginate(data, params, ["code", "name", "moduleCode", "actionType"]);
}

export async function fetchRole(id: string | null): Promise<RoleData | undefined> {
  if (!id) return undefined;
  try {
    const response = await fetch(`${API_CONFIG.baseUrl}/api/identity-access/roles/${id}`);
    if (!response.ok) return undefined;
    return response.json();
  } catch {
    return undefined;
  }
}

export function findIamModule(id: string | null): IamModuleData | undefined {
  return modulesSeed.find((item) => String(item.id) === id);
}

export function findMenu(id: string | null): MenuData | undefined {
  return menusSeed.find((item) => String(item.id) === id);
}

export async function fetchRolePermissions(id: string | null): Promise<string[]> {
  if (!id) return [];
  try {
    const response = await fetch(`${API_CONFIG.baseUrl}/api/identity-access/roles/${id}/permissions`);
    if (!response.ok) return [];
    return response.json();
  } catch {
    return [];
  }
}

async function fetchUsersFromErpApi({
  page,
  limit,
  search,
}: FetchParams): Promise<UserListResponse> {
  const query = new URLSearchParams();
  if (search) query.set("search", search);
  const qStr = query.toString() ? `?${query.toString()}` : "";

  const response = await fetch(`${API_CONFIG.baseUrl}/api/identity-access/users${qStr}`);

  if (!response.ok) {
    throw new Error("Failed to fetch users");
  }

  const rawData = await response.json();
  const data: UserData[] = rawData.map((u: any) => ({
    id: u.id,
    name: u.username,
    email: u.email || "",
    username: u.username,
    mobile: u.mobile || "",
    status: u.active ? "Active" : "Inactive",
    active: u.active,
    locked: u.locked,
    roles: u.roles || []
  }));
  
  return filterAndPaginate(data, { page, limit, search }, ["username", "email", "name"]);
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

  const query = new URLSearchParams();
  query.set("limit", String(limit));
  query.set("skip", String(skip));
  if (search) query.set("q", search);
  
  const endpoint = search 
    ? `${API_CONFIG.baseUrl}/users/search` 
    : `${API_CONFIG.baseUrl}/users`;
    
  const response = await fetch(`${endpoint}?${query.toString()}`);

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
    companies: ["1"],
    branches: ["1"],
    warehouses: ["1", "2"],
    profitCenters: ["1"],
    costCenters: ["2"],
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
    companies: ["1", "2"],
    branches: ["1", "2"],
    warehouses: ["2"],
    profitCenters: ["1"],
    costCenters: ["1"],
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
    companies: ["1"],
    branches: ["1"],
    warehouses: [],
    profitCenters: ["2"],
    costCenters: ["1", "3"],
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
    { value: "1", label: "Default Company", meta: "Primary company" },
    { value: "2", label: "ACME Corp", meta: "Trading entity" },
  ],
  branches: [
    { value: "1", label: "Dhaka Head Office", meta: "Dhanmondi" },
    { value: "2", label: "Chattogram Branch", meta: "Agrabad" },
    { value: "3", label: "Sylhet Branch", meta: "Zindabazar" },
  ],
  warehouses: [
    { value: "1", label: "Main Warehouse", meta: "Central stock" },
    { value: "2", label: "Dhaka Store", meta: "Retail storage" },
    { value: "3", label: "Chattogram Warehouse", meta: "Regional stock" },
  ],
  profitCenters: [
    { value: "1", label: "Sales Profit Center", meta: "Revenue tracking" },
    { value: "2", label: "Service Profit Center", meta: "Service revenue" },
    { value: "3", label: "Export Profit Center", meta: "Export business" },
  ],
  costCenters: [
    { value: "1", label: "Admin Cost Center", meta: "Administrative cost" },
    { value: "2", label: "Operations Cost Center", meta: "Operational cost" },
    { value: "3", label: "IT Cost Center", meta: "Technology cost" },
  ],
};

export async function fetchUserFormData(id: string | null): Promise<UserFormData> {
  if (!id) return emptyUserFormData;
  
  try {
    const response = await fetch(`${API_CONFIG.baseUrl}/api/identity-access/users/${id}`);
    if (!response.ok) return emptyUserFormData;
    
    // In a real app, map the UserDto back to UserFormData here. 
    // For now, return what we get assuming it matches the shape.
    const userDto = await response.json();
    return {
      ...emptyUserFormData,
      ...userDto,
      roles: (userDto.roles || []).map(String),
      companies: (userDto.companies || []).map(String),
      branches: (userDto.branches || []).map(String),
      warehouses: (userDto.warehouses || []).map(String),
      profitCenters: (userDto.profitCenters || []).map(String),
      costCenters: (userDto.costCenters || []).map(String),
    };
} catch {
    return emptyUserFormData;
  }
}

export async function fetchUserAssignmentOptions(): Promise<Record<UserAssignmentKey, IamSelectOption[]>> {
  // Fetch real roles from API
  let dynamicRoles: IamSelectOption[] = [];
  try {
    const rolesResult = await fetchRoles({ page: 1, limit: 100 });
    dynamicRoles = rolesResult.data.map(r => ({
      value: String(r.id),
      label: r.name || r.code,
      meta: "Role"
    }));
  } catch (error) {
    console.error("Failed to fetch roles for assignment", error);
  }

  return {
    ...userAssignmentOptions,
    roles: dynamicRoles.length > 0 ? dynamicRoles : userAssignmentOptions.roles
  };
}
// End - Temporary IAM user manage static data for frontend testing.