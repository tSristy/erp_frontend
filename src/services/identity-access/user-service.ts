import { API_CONFIG } from "@/config/api";
import type { UserData, UserListResponse } from "@/types/identity-access/user";

type FetchUsersParams = {
    page: number;
    limit: number;
    search?: string;
};

export async function fetchUsers({
  page,
  limit,
  search,
}: FetchUsersParams): Promise<UserListResponse> {
  const cleanSearch = search?.trim() ?? "";

// ***For testing purposes, we can switch between real and dummy API calls based on the configuration***
// After the real backend is ready, can remove the dummy API logic.
  if (API_CONFIG.mode === "dummyjson") {
    return fetchDummyUsers({ page, limit, search: cleanSearch });
  }
// ***End of testing logic***

  return fetchRealUsers({ page, limit, search: cleanSearch });
}

async function fetchRealUsers({
  page,
  limit,
  search,
}: FetchUsersParams): Promise<UserListResponse> {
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

  return response.json();
}



// ***for temp testing, replace with real API calls when backend is ready ***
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

async function fetchDummyUsers({
  page,
  limit,
  search,
}: FetchUsersParams): Promise<UserListResponse> {
  const skip = (page - 1) * limit;

  const url = new URL(
    search
      ? `${API_CONFIG.baseUrl}/users/search`
      : `${API_CONFIG.baseUrl}/users`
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
    data: result.users.map(mapDummyUserToUserData),
  };
}

function mapDummyUserToUserData(user: DummyJsonUser): UserData {
  return {
    id: user.id,
    name: `${user.firstName} ${user.lastName}`,
    email: user.email,
    username: user.username,
    Mobile: user.phone,
    status: user.id % 3 === 0 ? "Inactive" : "Active", // Just a dummy logic to assign status for testing
  };
}

// **** End of temp testing types ****





// ***** After backend is ready, upper all part can be removed and use the below code to directly call real API *****

// import { API_CONFIG } from "@/config/api";
// import type { UserListResponse } from "@/types/identity-access/user";

// type FetchUsersParams = {
//   page: number;
//   limit: number;
//   search?: string;
// };

// export async function fetchUsers({
//   page,
//   limit,
//   search,
// }: FetchUsersParams): Promise<UserListResponse> {
//   const cleanSearch = search?.trim() ?? "";

//   const url = new URL(`${API_CONFIG.baseUrl}/identity-access/users`);

//   url.searchParams.set("page", String(page));
//   url.searchParams.set("limit", String(limit));

//   if (cleanSearch) {
//     url.searchParams.set("search", cleanSearch);
//   }

//   const response = await fetch(url.toString());

//   if (!response.ok) {
//     throw new Error("Failed to fetch users");
//   }

//   return response.json() as Promise<UserListResponse>;
// }