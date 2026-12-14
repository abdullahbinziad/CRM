"use server";

import { createSession, destroySession, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { str } from "@/lib/utils";
import { go } from "./helpers";

export async function login(formData: FormData) {
  const email = str(formData.get("email"))?.toLowerCase();
  const password = String(formData.get("password") ?? "");
  const user = email ? await prisma.user.findUnique({ where: { email } }) : null;
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    go("/login", { error: "Wrong email or password" });
  }
  await createSession(user.id);
  go("/dashboard");
}

export async function logout() {
  await destroySession();
  go("/login");
}
