import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

const variants = {
  // The last child of a page-wide form: full bleed, like the page padding.
  page: "-mx-4 bg-background/95 px-4 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8",
  // The last child of a form card (`Section`): to the card's edges.
  card: "-mx-4 -mb-4 rounded-b-[20px] bg-card px-4 pb-4 lg:-mx-5 lg:-mb-5 lg:px-5 lg:pb-5",
} as const;

/**
 * A form's error, state and Save button, stuck to the bottom of the screen
 * while the form scrolls (above the phone tab bar), so Save is always in
 * reach on long forms.
 */
export function SaveBar({
  variant = "page",
  children,
}: {
  variant?: keyof typeof variants;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "sticky bottom-(--admin-tabbar-h) z-20 flex flex-col gap-3 border-t pt-3 print:static",
        variant === "page" && "pb-3",
        variants[variant],
      )}
    >
      {children}
    </div>
  );
}
