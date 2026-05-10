export type UserStatus = "Active" | "Inactive";

export interface UserData {
  id: number;
  name: string;
  email: string;
  username: string;
  Mobile: string;
  status: UserStatus;
}

export interface UserListResponse {
  data: UserData[];
  total: number;
}