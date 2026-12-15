"use server";

import { api } from "@/utils/api.service";
import { redirect } from "next/navigation";
import { cookies, headers } from "next/headers";

export type ActionState = {
  error: string | null;
  step?: 1 | 2;
  preAuthToken?: string;
  companyCodes?: string[];
  username?: string;
} | null;

export async function loginAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const username = formData.get("username") as string;
  const password = formData.get("password") as string;
  
  try {
    const response = await api.post("/api/v1/auth/login", {
      username,
      password,
    });

    if (!response.success) {
      return {
        error: response.message || "Login failed",
        step: 1
      };
    }
    
    const preAuthToken = response.data?.preAuthToken;
    const companyCodes = response.data?.companyCodes || [];

    if (!preAuthToken || companyCodes.length === 0) {
       return { error: "Invalid server response", step: 1 };
    }

    if (companyCodes.length === 1) {
       // Auto-login if only 1 company
       return await buildContextInternal(preAuthToken, companyCodes[0], username, prevState);
    } else {
       // Return step 2 to prompt user
       return {
         error: null,
         step: 2,
         preAuthToken,
         companyCodes,
         username
       };
    }

  } catch (error: any) {
    if (error?.message === "NEXT_REDIRECT" || error?.digest?.startsWith("NEXT_REDIRECT")) {
      throw error;
    }
    console.error(error);
    return { error: "Something went wrong", step: 1 };
  }
}

export async function buildContextAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const preAuthToken = formData.get("preAuthToken") as string;
  const companyCode = formData.get("companyCode") as string;
  const username = formData.get("username") as string;
  
  if (!preAuthToken || !companyCode) {
    return { ...prevState, error: "Missing required fields" } as ActionState;
  }

  return await buildContextInternal(preAuthToken, companyCode, username, prevState);
}

async function buildContextInternal(
  preAuthToken: string,
  companyCode: string,
  username = "",
  prevState?: ActionState,
): Promise<ActionState> {
  let success = false;
  try {
    const response = await api.post("/api/v1/auth/context", 
      { companyCode }, 
      { headers: { Authorization: `Bearer ${preAuthToken}` } }
    );

    if (!response.success) {
      return {
        ...(prevState || {}),
        error: response.message || "Context build failed",
      } as ActionState;
    }

    const accessToken = response.data?.accessToken;
    if (accessToken) {
       const reqHeaders = await headers();
       const forwardedProto = reqHeaders.get("x-forwarded-proto");
       const originHeader = reqHeaders.get("origin") || reqHeaders.get("referer") || "";
       const isHttps = forwardedProto === "https" || originHeader.startsWith("https://");

       const cookieStore = await cookies();
       cookieStore.set("accessToken", accessToken, {
         httpOnly: true,
         secure: isHttps,
         path: "/",
         sameSite: "lax"
       });

       cookieStore.set("erpCompanyCode", companyCode, {
         httpOnly: false,
         secure: isHttps,
         path: "/",
         sameSite: "lax"
       });

       const companyId = await resolveCurrentCompanyId({
         accessToken,
         companyCode,
         username,
         contextData: response.data,
       });

       if (companyId) {
         cookieStore.set("erpCompanyId", String(companyId), {
           httpOnly: false,
           secure: isHttps,
           path: "/",
           sameSite: "lax"
         });
       } else {
         cookieStore.delete("erpCompanyId");
         console.warn(
           `Could not resolve company ID for selected company ${companyCode}.`,
         );
       }

       success = true;
    } else {
       return { ...(prevState || {}), error: "Missing access token in response" } as ActionState;
    }
  } catch (error: any) {
     if (error?.message === "NEXT_REDIRECT" || error?.digest?.startsWith("NEXT_REDIRECT")) {
       throw error;
     }
     console.error(error);
     return { ...(prevState || {}), error: "Something went wrong building context" } as ActionState;
  }

  if (success) {
     redirect("/control-center");
  }

  return null;
}

type UnknownRecord = Record<string, unknown>;

function getObject(value: unknown): UnknownRecord | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as UnknownRecord)
    : null;
}

function toPositiveInteger(value: unknown): number | undefined {
  const numberValue = Number(value);
  return Number.isInteger(numberValue) && numberValue > 0
    ? numberValue
    : undefined;
}

function readCompanyIdFromContext(data: unknown): number | undefined {
  const root = getObject(data);
  if (!root) return undefined;

  const company = getObject(root.company);
  const context = getObject(root.context);
  const contextCompany = getObject(context?.company);

  return (
    toPositiveInteger(root.companyId) ||
    toPositiveInteger(company?.id) ||
    toPositiveInteger(context?.companyId) ||
    toPositiveInteger(contextCompany?.id)
  );
}

function normalizeRecords(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;

  const root = getObject(data) ?? {};
  const nestedData = getObject(root.data);
  const payload = nestedData ?? root;

  const candidates = [
    payload.content,
    payload.records,
    payload.items,
    payload.results,
    payload.users,
    payload.data,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate;
  }

  return [];
}

function readCompanyIdFromJwt(accessToken: string): number | undefined {
  try {
    const parts = accessToken.split(".");
    if (parts.length < 2) return undefined;
    const payloadJson = Buffer.from(parts[1], "base64url").toString("utf8");
    const payload = JSON.parse(payloadJson) as UnknownRecord;
    return toPositiveInteger(payload?.companyId);
  } catch {
    return undefined;
  }
}

async function resolveCurrentCompanyId({
  accessToken,
  companyCode,
  username,
  contextData,
}: {
  accessToken: string;
  companyCode: string;
  username: string;
  contextData: unknown;
}): Promise<number | undefined> {
  const contextCompanyId = readCompanyIdFromContext(contextData);
  if (contextCompanyId) return contextCompanyId;

  const jwtCompanyId = readCompanyIdFromJwt(accessToken);
  if (jwtCompanyId) return jwtCompanyId;

  try {
    const companyResponse = await api.get("/api/v1/organization/companies", {
      token: accessToken,
      params: {
        page: 0,
        size: 500,
        limit: 500,
        search: companyCode,
      },
    });

    if (companyResponse.success) {
      const normalizedCode = companyCode.trim().toLowerCase();
      const matchingCompany = normalizeRecords(companyResponse.data)
        .map((record) => getObject(record))
        .find((record) => {
          const code = String(
            record?.code ?? record?.companyCode ?? "",
          ).trim().toLowerCase();
          return code === normalizedCode;
        });

      const companyId = toPositiveInteger(matchingCompany?.id);
      if (companyId) return companyId;
    }
  } catch (error) {
    console.warn("Failed to resolve selected company from company API.", error);
  }

  if (!username.trim()) return undefined;

  try {
    const userResponse = await api.get("/api/v1/security/users", {
      token: accessToken,
      params: {
        page: 0,
        size: 500,
        limit: 500,
        search: username.trim(),
      },
    });

    if (!userResponse.success) return undefined;

    const normalizedUsername = username.trim().toLowerCase();
    const currentUser = normalizeRecords(userResponse.data)
      .map((record) => getObject(record))
      .find((record) =>
        String(record?.username ?? record?.userName ?? "")
          .trim()
          .toLowerCase() === normalizedUsername
      );

    const companyIds = Array.isArray(currentUser?.companies)
      ? currentUser.companies
          .map((value) => {
            if (typeof value === "object" && value !== null) {
              return toPositiveInteger((value as UnknownRecord).id);
            }
            return toPositiveInteger(value);
          })
          .filter((value): value is number => Boolean(value))
      : [];

    return companyIds.length === 1 ? companyIds[0] : undefined;
  } catch (error) {
    console.warn("Failed to resolve company from logged-in user.", error);
    return undefined;
  }
}

export async function fetchMenusAction(moduleRoute: string) {
  try {
    const token = (await cookies()).get("accessToken")?.value;
    if (!token) return [];
    
    const normalizedRoute = moduleRoute.replace(/^\/+|\/+$/g, "");
    const response = await api.get(`/api/v1/security/modules/${encodeURIComponent(normalizedRoute)}/menus`, { token });
    return response.success && Array.isArray(response.data) ? response.data : [];
  } catch (error) {
    console.error("Failed to fetch menus:", error);
    return [];
  }
}

export async function logoutAction() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("accessToken")?.value;
    if (token) {
      await api.post("/api/v1/auth/logout", {}, { headers: { Authorization: `Bearer ${token}` } });
    }
  } catch (error) {
    console.error("Logout backend failed", error);
  } finally {
    const cookieStore = await cookies();
    cookieStore.delete("accessToken");
    cookieStore.delete("erpCompanyId");
    cookieStore.delete("erpCompanyCode");
  }
  redirect("/");
}