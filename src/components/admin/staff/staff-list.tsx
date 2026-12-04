import Link from "next/link";

import { adminConfig } from "@/config";
import type { StaffMember } from "@/features/staff/admin-queries";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { fillMessage } from "@/lib/whatsapp/link";

const copy = adminConfig.staff;

const badge =
  "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap";

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

/** Every account with its role, state and last sign-in. */
export function StaffList({
  rows,
  currentId,
}: {
  rows: StaffMember[];
  currentId: string;
}) {
  return (
    <ul className="flex flex-col divide-y overflow-hidden rounded-[20px] border bg-card">
      {rows.map((m) => (
        <li
          key={m.id}
          className={cn(
            "relative flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/40 sm:px-5",
            !m.isActive && "text-muted-foreground",
          )}
        >
          <span
            aria-hidden
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
              m.isActive
                ? "bg-brand-gradient text-brand-foreground"
                : "bg-muted text-muted-foreground",
            )}
          >
            {initials(m.name)}
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="flex items-center gap-2">
              {/* The link covers the whole row. */}
              <Link
                href={`/admin/staff/${m.id}`}
                className={cn(
                  "truncate font-semibold after:absolute after:inset-0",
                  m.isActive && "text-heading",
                )}
              >
                {m.name}
              </Link>
              {m.id === currentId && (
                <span className={cn(badge, "bg-gold/15 text-gold")}>
                  {copy.you}
                </span>
              )}
            </span>
            <span className="truncate text-xs text-muted-foreground">
              {m.email}
              <span className="max-md:hidden">
                {" · "}
                {m.lastLoginAt
                  ? fillMessage(copy.lastLogin, {
                      date: formatDateTime(m.lastLoginAt),
                    })
                  : copy.neverSignedIn}
              </span>
            </span>
          </div>
          <div className="flex flex-wrap justify-end gap-1.5">
            {m.lockedUntil && (
              <span className={cn(badge, "bg-destructive/10 text-destructive")}>
                {copy.locked}
              </span>
            )}
            {!m.isActive && (
              <span className={cn(badge, "bg-muted text-muted-foreground")}>
                {copy.inactive}
              </span>
            )}
            <span
              className={cn(
                badge,
                m.role === "admin"
                  ? "bg-brand-deep text-brand-foreground"
                  : "bg-secondary text-secondary-foreground",
              )}
            >
              {adminConfig.roles[m.role]}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
