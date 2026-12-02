"use server";

import { AuthError, CredentialsSignin } from "next-auth";

import { signIn, signOut } from "@/lib/auth/auth";
import { ADMIN_LOGIN_PATH } from "@/lib/auth/guards";

export type LoginError = "INVALID" | "RATE_LIMITED" | "SERVER_ERROR";
export type LoginState = { error?: LoginError };

/** Only paths inside the admin area: never an open redirect. */
function safeNext(next: FormDataEntryValue | null): string {
  return typeof next === "string" &&
    /^\/admin(?:[/?#]|$)/.test(next) &&
    !next.includes("\\")
    ? next
    : "/admin";
}

export async function login(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  try {
    await signIn("credentials", {
      email: formData.get("email"),
      password: formData.get("password"),
      redirectTo: safeNext(formData.get("next")),
    });
  } catch (error) {
    if (error instanceof CredentialsSignin) {
      return {
        error: error.code === "rate_limited" ? "RATE_LIMITED" : "INVALID",
      };
    }
    if (error instanceof AuthError) {
      // The error type only: never the email or password.
      console.error("Admin sign-in failed", error.type);
      return { error: "SERVER_ERROR" };
    }
    // A successful sign-in redirects by throwing; let it through.
    throw error;
  }
  return {};
}

export async function logout() {
  await signOut({ redirectTo: ADMIN_LOGIN_PATH });
}
