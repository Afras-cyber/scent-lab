import type { ReactNode } from "react";

/** Centered card for the 404 and error pages: pill, serif heading, actions. */
export function StatusPage({
  eyebrow,
  heading,
  text,
  children,
}: {
  eyebrow: string;
  heading: string;
  text: string;
  children: ReactNode;
}) {
  return (
    <div className="container-page flex justify-center py-16 lg:py-28">
      <div className="flex max-w-xl flex-col items-center gap-5 text-center">
        <span className="rounded-full bg-secondary px-3 py-1 text-[11px] font-semibold tracking-[0.12em] text-secondary-foreground uppercase">
          {eyebrow}
        </span>
        <h1 className="font-serif text-4xl font-semibold text-heading md:text-5xl">
          {heading}
        </h1>
        <p className="text-muted-foreground md:text-lg">{text}</p>
        <div className="mt-3 flex flex-wrap justify-center gap-3">
          {children}
        </div>
      </div>
    </div>
  );
}
