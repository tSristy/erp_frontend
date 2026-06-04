"use server";

import { api } from "@/utils/api.service";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";

export type ActionState = {
  error: string | null;
  step?: 1 | 2;
  preAuthToken?: string;
  companyCodes?: string[];
} | null;

export async function loginAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const username = formData.get("username") as string;
  const password = formData.get("password") as string;
  
  try {
    const response = await api.post("/auth/login", {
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
       return await buildContextInternal(preAuthToken, companyCodes[0], prevState);
    } else {
       // Return step 2 to prompt user
       return {
         error: null,
         step: 2,
         preAuthToken,
         companyCodes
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
  
  if (!preAuthToken || !companyCode) {
    return { ...prevState, error: "Missing required fields" } as ActionState;
  }

  return await buildContextInternal(preAuthToken, companyCode, prevState);
}

async function buildContextInternal(preAuthToken: string, companyCode: string, prevState?: ActionState): Promise<ActionState> {
  let success = false;
  try {
    const response = await api.post("/auth/context", 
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
       (await cookies()).set("accessToken", accessToken, {
         httpOnly: true,
         secure: process.env.NODE_ENV === "production",
         path: "/",
         sameSite: "strict"
       });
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

export async function fetchMenusAction(moduleRoute: string) {
  try {
    const token = (await cookies()).get("accessToken")?.value;
    if (!token) return [];
    
    const response = await api.get(`/api/modules/${moduleRoute}/menus`, { token });
    return response.success ? response.data : [];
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
      await api.post("/auth/logout", {}, { headers: { Authorization: `Bearer ${token}` } });
    }
  } catch (error) {
    console.error("Logout backend failed", error);
  } finally {
    const cookieStore = await cookies();
    cookieStore.delete("accessToken");
  }
  redirect("/");
}