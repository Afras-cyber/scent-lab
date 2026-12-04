import { describe, expect, it } from "vitest";

import {
  EMPTY_STAFF,
  newStaffSchema,
  passwordFormSchema,
  staffFormSchema,
  updateStaffSchema,
} from "@/features/staff/schemas";

describe("staffFormSchema", () => {
  const valid = {
    name: "Nimal Perera",
    email: "nimal@ayad.lk",
    role: "staff",
    isActive: true,
  };

  it("trims the name and lowercases the email", () => {
    const result = staffFormSchema.safeParse({
      ...valid,
      name: "  Nimal  ",
      email: " Nimal@AYAD.lk ",
    });
    expect(result.data).toMatchObject({
      name: "Nimal",
      email: "nimal@ayad.lk",
    });
  });

  it("rejects bad emails, short names and unknown roles", () => {
    expect(
      staffFormSchema.safeParse({ ...valid, email: "nimal" }).success,
    ).toBe(false);
    expect(staffFormSchema.safeParse({ ...valid, name: "N" }).success).toBe(
      false,
    );
    expect(staffFormSchema.safeParse({ ...valid, role: "owner" }).success).toBe(
      false,
    );
  });

  it("needs a uuid to update", () => {
    expect(updateStaffSchema.safeParse(valid).success).toBe(false);
    expect(
      updateStaffSchema.safeParse({
        ...valid,
        id: "00000000-0000-4000-8000-000000000001",
      }).success,
    ).toBe(true);
  });
});

describe("password schemas", () => {
  const password = "correct horse battery";

  it("needs 12 to 200 characters", () => {
    expect(
      passwordFormSchema.safeParse({ password: "short", confirm: "short" })
        .success,
    ).toBe(false);
    const long = "x".repeat(201);
    expect(
      passwordFormSchema.safeParse({ password: long, confirm: long }).success,
    ).toBe(false);
    expect(
      passwordFormSchema.safeParse({ password, confirm: password }).success,
    ).toBe(true);
  });

  it("flags a mismatched repeat on the repeat field", () => {
    const result = passwordFormSchema.safeParse({
      password,
      confirm: "something else",
    });
    expect(result.error?.issues[0]?.path).toEqual(["confirm"]);
  });

  it("asks a new account for a password", () => {
    const account = {
      ...EMPTY_STAFF,
      name: "Nimal",
      email: "nimal@ayad.lk",
    };
    expect(newStaffSchema.safeParse(account).success).toBe(false);
    expect(
      newStaffSchema.safeParse({ ...account, password, confirm: password })
        .success,
    ).toBe(true);
  });
});
