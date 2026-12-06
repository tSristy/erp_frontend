export type UserStatus = "Active" | "Inactive" | "Locked";

export interface UserData {
  id: string | number;
  name: string;
  email: string;
  username: string;
  mobile: string;
  status: UserStatus;
  active: boolean;
  locked: boolean;
  roles: string[];
}

export interface RoleData {
  id: number;
  code: string;
  name: string;
  active: boolean;
}

export interface RoleFormData {
  code: string;
  name: string;
  active: boolean;
  permissions: string[];
}

export interface RolePayload {
  code: string;
  name: string;
  active: boolean;
  permissions: string[];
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

export interface IamModuleFormData {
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

export interface IamModulePayload extends IamModuleFormData {}

export interface MenuData {
  id: number;
  code: string;
  name: string;
  path: string;
  icon: string;
  displayOrder: number;
  visible: boolean;
  /** True only when the menu API explicitly returned visible/isVisible. */
  visibilityKnown?: boolean;
  module: string;
  parent: string;
  moduleId: string;
  parentId: string;
}

export interface MenuFormData {
  code: string;
  name: string;
  path: string;
  icon: string;
  displayOrder: number;
  visible: boolean;
  moduleId: string;
  parentId: string;
}

export interface MenuPayload {
  code: string;
  name: string;
  path: string;
  icon: string;
  displayOrder: number;
  visible: boolean;
  moduleId: number;
  parentId: number | null;
}

export interface PermissionData {
  id: number;
  code: string;
  name: string;
  moduleCode: string;
  actionPath?: string;
  actionType: string;
  description: string;
}

export interface PermissionFormData {
  code: string;
  name: string;
  moduleCode: string;
  actionPath: string;
  actionType: string;
  description: string;
}

export interface PermissionPayload {
  code: string;
  name: string;
  moduleCode: string;
  actionPath?: string;
  actionType: string;
  description?: string;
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
  disabled?: boolean;
  aliases?: string[];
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

export interface UserRelationPayload {
  id: number;
}

export interface UserPayload {
  username: string;
  password?: string;
  email?: string;
  mobile?: string;
  active: boolean;
  locked: boolean;
  roles?: UserRelationPayload[];
  companies?: UserRelationPayload[];
  branches?: UserRelationPayload[];
  warehouses?: UserRelationPayload[];
  profitCenters?: UserRelationPayload[];
  costCenters?: UserRelationPayload[];
}

export interface UserAssignmentOptionsResult {
  options: Record<UserAssignmentKey, IamSelectOption[]>;
  errors: Partial<Record<UserAssignmentKey, string>>;
}
