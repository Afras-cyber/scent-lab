import { describe, expect, it } from "vitest";

import { canAccess, type AdminArea } from "@/lib/auth/permissions";

const areas: AdminArea[] = [
  "orders",
  "reviews",
  "catalog",
  "customers",
  "settings",
  "staff",
];

describe("canAccess", () => {
  it("lets admins into every area", () => {
    expect(areas.every((area) => canAccess("admin", area))).toBe(true);
  });

  it("limits staff to orders and reviews", () => {
    expect(areas.filter((area) => canAccess("staff", area))).toEqual([
      "orders",
      "reviews",
    ]);
  });
});
