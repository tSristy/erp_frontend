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
