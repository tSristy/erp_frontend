"use server";

import { api } from "@/utils/api.service";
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
  let success = false;
  try {
    const response = await api.post("/auth/login", {
      username,
      password,
    });

    if (!response.success) {
      return {
        error: response.message || "Login failed",
      };
    }
    
    success = true;
  } catch (error) {
    console.error(error);

    return {
      error: "Something went wrong",
    };
  }

  if (success) {
    redirect("/control-center");
  }

  return null;
}