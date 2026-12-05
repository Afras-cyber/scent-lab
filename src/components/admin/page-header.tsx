import type { ReactNode } from "react";

/** Title, intro and optional actions at the top of an admin page. */
export function PageHeader({
  title,
  text,
  actions,
}: {
  title: ReactNode;
  text?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-1.5">
        <h1 className="admin-page-title">{title}</h1>
        {text && (
          <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
            {text}
          </p>
        )}
      </div>
      {actions}
    </div>
  );
}
