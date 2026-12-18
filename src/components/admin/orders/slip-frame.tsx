"use client";

import { Loader2, RefreshCw, TriangleAlert } from "lucide-react";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import type { SlipSize } from "@/features/orders/slip";

const copy = adminConfig.orders.slip;
// CSS reference pixels per millimetre.
const PX_PER_MM = 96 / 25.4;
// How long the page CSS may take before the page reloads once.
const CSS_TIMEOUT_MS = 4000;

const ReadyContext = createContext<{
  ready: boolean;
  setReady: (ready: boolean) => void;
} | null>(null);

/** Shares "the slip is ready" between the sheet and the Print button. */
export function SlipReadyProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  return (
    <ReadyContext.Provider value={{ ready, setReady }}>
      {children}
    </ReadyContext.Provider>
  );
}

/** True once the slip is ready to print; true outside a provider. */
export function useSlipReady(): boolean {
  return useContext(ReadyContext)?.ready ?? true;
}

const nextFrame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/**
 * Screen preview of the slip at its real sheet size. It stays hidden behind
 * "Preparing the slip…" until fonts, the logo and the page CSS are in and
 * the phone zoom is set, so staff never see (or print) a half-loaded slip.
 * If the CSS never arrives, the page reloads once, then offers Reload. It
 * also scales the sheet with `zoom` for narrow screens and warns when the
 * content is taller than the sheet. Print ignores all of it: the page CSS
 * resets the zoom, and the sheet always prints.
 */
export function SlipFrame({
  size,
  widthMm,
  switchHref,
  check,
  children,
}: {
  size: SlipSize;
  widthMm: number;
  /** The same slip on A5, offered when A6 is too small. */
  switchHref: string;
  /** Warn when the content is taller than the sheet (not for the item list). */
  check: boolean;
  children: ReactNode;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const context = useContext(ReadyContext);
  const setReady = context?.setReady;
  const ready = context?.ready ?? true;
  const [zoom, setZoom] = useState(1);
  const [overflows, setOverflows] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const box = wrap.current;
    const page = sheet.current;
    if (!box || !page) return;
    let cancelled = false;
    setReady?.(false);

    const measure = () => {
      setZoom(Math.min(1, box.clientWidth / (widthMm * PX_PER_MM)));
      setOverflows(check && page.scrollHeight > page.clientHeight + 1);
    };
    // The page CSS sets the sheet's width in mm (zoom doesn't change the
    // computed width), and Tailwind makes the slip a flex or grid box.
    const styled = () => {
      const width = parseFloat(getComputedStyle(page).width);
      const article = page.firstElementChild;
      return (
        Math.abs(width - widthMm * PX_PER_MM) <= 2 &&
        !!article &&
        getComputedStyle(article).display !== "block"
      );
    };
    const reloadKey = `ayad:slip-reload:${location.pathname}${location.search}`;

    const prepare = async () => {
      await document.fonts?.ready;
      await Promise.all(
        [...page.querySelectorAll("img")].map((img) =>
          img.decode().catch(() => undefined),
        ),
      );
      const deadline = Date.now() + CSS_TIMEOUT_MS;
      while (!styled()) {
        if (cancelled) return;
        if (Date.now() > deadline) {
          let reloaded = true;
          try {
            reloaded = sessionStorage.getItem(reloadKey) === "1";
            if (!reloaded) sessionStorage.setItem(reloadKey, "1");
          } catch {
            // No storage: don't risk a reload loop.
          }
          if (!reloaded) location.reload();
          else setFailed(true);
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      if (cancelled) return;
      measure();
      // Let the zoom apply before the overflow check.
      await nextFrame();
      await nextFrame();
      if (cancelled) return;
      measure();
      try {
        sessionStorage.removeItem(reloadKey);
      } catch {
        // Nothing to clear.
      }
      setReady?.(true);
    };
    void prepare();

    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [widthMm, check, setReady]);

  if (failed) {
    return (
      <div
        role="alert"
        className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-[20px] border bg-card px-6 py-10 text-center print:hidden"
      >
        <TriangleAlert className="size-6 text-destructive" aria-hidden />
        <p className="font-medium text-heading">{copy.loading.failed}</p>
        <Button type="button" variant="gold" onClick={() => location.reload()}>
          <RefreshCw aria-hidden />
          {copy.loading.reload}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {ready && overflows && (
        <p
          role="alert"
          className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive print:hidden"
        >
          <TriangleAlert className="size-4 shrink-0" aria-hidden />
          {size === "a6" ? copy.fit.tooLongA6 : copy.fit.tooLong}
          {size === "a6" && (
            // A full load: the other size brings its own page CSS.
            <a href={switchHref} className="underline underline-offset-2">
              {copy.fit.switchToA5}
            </a>
          )}
        </p>
      )}
      <div ref={wrap} className="relative w-full" aria-busy={!ready}>
        {!ready && (
          <div
            role="status"
            className="absolute inset-x-0 top-0 z-10 flex h-48 flex-col items-center justify-center gap-3 text-muted-foreground print:hidden"
          >
            <Loader2 className="size-7 animate-spin text-gold" aria-hidden />
            <span className="text-sm font-medium">
              {copy.loading.preparing}
            </span>
          </div>
        )}
        <div
          ref={sheet}
          style={{ zoom }}
          className={
            "slip-sheet mx-auto border border-neutral-300 bg-white text-black shadow-sm print:visible print:border-0 print:shadow-none" +
            (ready ? "" : " invisible")
          }
        >
          {children}
        </div>
      </div>
    </div>
  );
}
