"use server";

import { redirect } from 'next/navigation';

export type ActionState = {
  error: string | null;
} | null;

export async function loginAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  const username = formData.get('username') as string;
  const password = formData.get('password') as string;

  if (username === "admin" && password === "123") {
    redirect('/control-center'); 
  }

  return { error: "Invalid credentials" };
}