"use server";

import { cookies } from "next/headers";
import { createSession, safeEqual, SESSION_COOKIE, SESSION_DAYS } from "@/lib/auth";

export type LoginState = { error?: string; next?: string } | null;

export async function login(_prev: LoginState, f: FormData): Promise<LoginState> {
  const expected = process.env.APP_PASSWORD;
  if (!expected) return { error: "APP_PASSWORD ist auf dem Server nicht gesetzt." };

  const password = String(f.get("password") ?? "");
  if (!safeEqual(password, expected)) {
    await new Promise((r) => setTimeout(r, 800)); // Ausprobieren bremsen
    return { error: "Falsches Passwort." };
  }

  (await cookies()).set(SESSION_COOKIE, await createSession(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 86_400,
  });
  const next = String(f.get("next") ?? "/");
  // Weiterleitung macht das Formular per vollständigem Neuladen (siehe LoginForm)
  return { next: next.startsWith("/") && !next.startsWith("//") ? next : "/" };
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
}
