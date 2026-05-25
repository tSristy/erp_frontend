"use server";

import { API_CONFIG } from "@/config/api";
import { redirect } from "next/navigation";

export type ActionState = {
  error: string | null;
} | null;

export async function loginAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const username = formData.get("username") as string;
  const password = formData.get("password") as string;
  try {
    const response = await fetch(
      `${API_CONFIG.baseUrl}/auth/login`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username,
          password,
        }),
        cache: "no-store",
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return {
        error: data.message || "Login failed",
      };
    }

    redirect("/control-center");

  } catch (error) {
    console.error(error);

    return {
      error: "Something went wrong",
    };
  }

  return null;
}