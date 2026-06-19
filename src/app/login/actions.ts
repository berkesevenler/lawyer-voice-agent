"use server";

import { redirect } from "next/navigation";

export async function loginAction(): Promise<undefined> {
  redirect("/dashboard");
}

export async function logout() {
  redirect("/dashboard");
}
