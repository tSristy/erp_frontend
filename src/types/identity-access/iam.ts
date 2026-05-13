export type UserStatus = "Active" | "Inactive";

export interface UserData {
  id: number;
  name: string;
  email: string;
  username: string;
  Mobile: string;
  status: UserStatus;
}

export interface RoleData {
  id: number;
  code: string;
  name: string;
  active: boolean;
}

export interface IamModuleData {
  id: number;
  code: string;
  name: string;
  icon: string;
  route: string;
  displayOrder: number;
  active: boolean;
  installed: boolean;
  visibleInLauncher: boolean;
  category: string;
}

export interface MenuData {
  id: number;
  code: string;
  name: string;
  path: string;
  icon: string;
  displayOrder: number;
  visible: boolean;
  module: string;
  parent: string;
}

export interface PermissionData {
  id: number;
  code: string;
  name: string;
  moduleCode: string;
  actionType: string;
  description: string;
}

export interface IamListResponse<T> {
  data: T[];
  total: number;
}

export type UserListResponse = IamListResponse<UserData>;


export type UserAssignmentKey =
  | "roles"
  | "companies"
  | "branches"
  | "warehouses"
  | "profitCenters"
  | "costCenters";

export interface IamSelectOption {
  value: string;
  label: string;
  meta?: string;
}

export interface UserFormData {
  username: string;
  password: string;
  email: string;
  mobile: string;
  active: boolean;
  locked: boolean;
  failedLoginAttempts: number;
  roles: string[];
  companies: string[];
  branches: string[];
  warehouses: string[];
  profitCenters: string[];
  costCenters: string[];
}