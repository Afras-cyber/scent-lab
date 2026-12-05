import { z } from "zod";

import { newPassword } from "@/features/staff/schemas";

// "My account": anyone signed in to the panel changes their own password,
// proving it's them with the current one. The form and the action share it.

export const changePasswordSchema = z
  .object({
    // The login form accepts up to 200 characters.
    current: z.string().min(1, "Enter your current password").max(200),
    password: newPassword,
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, {
    message: "The passwords don't match",
    path: ["confirm"],
  })
  .refine((v) => v.password !== v.current, {
    message: "Choose a password different from your current one",
    path: ["password"],
  });

export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

export const ACCOUNT_ACTION_ERRORS = [
  "INVALID_INPUT",
  "WRONG_PASSWORD",
  "RATE_LIMITED",
  "SERVER_ERROR",
] as const;
export type AccountActionError = (typeof ACCOUNT_ACTION_ERRORS)[number];

export type AccountActionResult =
  { ok: true } | { ok: false; error: AccountActionError };
