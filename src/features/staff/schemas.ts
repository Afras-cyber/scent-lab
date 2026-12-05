import { z } from "zod";

// Admin staff forms (React Hook Form) and their server actions use the same
// schemas. The table keeps emails unique and lowercase, and a trigger keeps
// at least one active admin.

export const ADMIN_ROLES = ["staff", "admin"] as const;

export const staffFormSchema = z.object({
  name: z.string().trim().min(2, "Enter their name").max(80),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .pipe(z.email("Enter a valid email")),
  role: z.enum(ADMIN_ROLES),
  isActive: z.boolean(),
});

export type StaffFormValues = z.infer<typeof staffFormSchema>;

// The login form accepts up to 200 characters.
export const newPassword = z
  .string()
  .min(12, "Use at least 12 characters")
  .max(200, "Use at most 200 characters");

const passwordFields = { password: newPassword, confirm: z.string() };

const passwordsMatch = {
  check: (v: { password: string; confirm: string }) => v.password === v.confirm,
  params: { message: "The passwords don't match", path: ["confirm"] },
};

export const passwordFormSchema = z
  .object(passwordFields)
  .refine(passwordsMatch.check, passwordsMatch.params);

export type PasswordFormValues = z.infer<typeof passwordFormSchema>;

/** A new account needs its first password. */
export const newStaffSchema = staffFormSchema
  .extend(passwordFields)
  .refine(passwordsMatch.check, passwordsMatch.params);

export type NewStaffValues = z.infer<typeof newStaffSchema>;

export const EMPTY_STAFF: NewStaffValues = {
  name: "",
  email: "",
  role: "staff",
  isActive: true,
  password: "",
  confirm: "",
};

export const updateStaffSchema = staffFormSchema.extend({ id: z.uuid() });

export type UpdateStaffInput = z.infer<typeof updateStaffSchema>;

export const STAFF_ACTION_ERRORS = [
  "INVALID_INPUT",
  "NOT_FOUND",
  "EMAIL_TAKEN",
  "SELF_CHANGE",
  "LAST_ADMIN",
  "SERVER_ERROR",
] as const;
export type StaffActionError = (typeof STAFF_ACTION_ERRORS)[number];

export type StaffActionResult<T = object> =
  ({ ok: true } & T) | { ok: false; error: StaffActionError };
