import { describe, expect, it } from "vitest";

import { changePasswordSchema } from "@/features/account/schemas";

describe("changePasswordSchema", () => {
  const valid = {
    current: "old password here",
    password: "correct horse battery",
    confirm: "correct horse battery",
  };

  it("accepts the current password and a matching new one", () => {
    expect(changePasswordSchema.safeParse(valid).success).toBe(true);
  });

  it("needs the current password", () => {
    const result = changePasswordSchema.safeParse({ ...valid, current: "" });
    expect(result.error?.issues[0]?.path).toEqual(["current"]);
  });

  it("needs 12 characters for the new password", () => {
    expect(
      changePasswordSchema.safeParse({
        ...valid,
        password: "short",
        confirm: "short",
      }).success,
    ).toBe(false);
  });

  it("flags a mismatched repeat on the repeat field", () => {
    const result = changePasswordSchema.safeParse({
      ...valid,
      confirm: "something else",
    });
    expect(result.error?.issues[0]?.path).toEqual(["confirm"]);
  });

  it("refuses the current password as the new one", () => {
    const result = changePasswordSchema.safeParse({
      current: valid.password,
      password: valid.password,
      confirm: valid.password,
    });
    expect(result.error?.issues[0]?.path).toEqual(["password"]);
  });
});
