"use client";

import { ArrowRight, BellRing, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { DeliveryChip } from "@/components/admin/orders/order-badges";
import { adminConfig } from "@/config";
import type { OrderAlertRow } from "@/features/orders/admin-queries";
import {
  useOrderAlerts,
  type OrderAlertStart,
} from "@/features/orders/alert-hooks";
import {
  alertTitle,
  firstName,
  notificationText,
} from "@/features/orders/alerts";
import { useAlertSettings } from "@/features/orders/alert-settings-store";
import { playChime, unlockChime } from "@/lib/chime";
import { formatLKR } from "@/lib/format";
import { fillMessage } from "@/lib/whatsapp/link";

const copy = adminConfig.orders.alerts;
const MAX_CARDS = 3;
const CARD_MS = 60 * 1000;

/** Pages whose server data shows new orders: refreshed when one arrives. */
function showsOrders(pathname: string) {
  return pathname === "/admin" || pathname === "/admin/orders";
}

/** The computer notification, unless Web Push already shows it here. */
function notify(order: OrderAlertRow, open: (href: string) => void) {
  if (!("Notification" in window) || Notification.permission !== "granted") {
    return;
  }
  if (useAlertSettings.getState().push) return;
  const { title, body } = notificationText(order);
  try {
    const n = new Notification(title, {
      body,
      tag: order.id,
      icon: "/icon.png",
    });
    n.onclick = () => {
      window.focus();
      open(`/admin/orders/${order.code}`);
      n.close();
    };
  } catch {
    // Android Chrome allows notifications only from a service worker.
  }
}

/** Puts `(N) ` in front of the tab title, kept through page changes. */
function useTitleCount(count: number) {
  useEffect(() => {
    const apply = () => {
      const next = alertTitle(count, document.title);
      if (next !== document.title) document.title = next;
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.head, {
      subtree: true,
      childList: true,
      characterData: true,
    });
    return () => {
      observer.disconnect();
      document.title = alertTitle(0, document.title);
    };
  }, [count]);
}

/**
 * New-order alerts for the panel frame: the live badge count and the pop-up
 * cards. The leader tab also chimes and shows computer notifications; a tab
 * in the background counts unseen orders in its title.
 */
export function useOrderAlertCenter(initial: OrderAlertStart | null) {
  const router = useRouter();
  const [cards, setCards] = useState<OrderAlertRow[]>([]);
  const [unseen, setUnseen] = useState(0);

  const pending = useOrderAlerts(initial, (orders, leader) => {
    setCards((prev) => [...[...orders].reverse(), ...prev]);
    if (document.visibilityState !== "visible") {
      setUnseen((n) => n + orders.length);
    }
    if (leader) {
      if (useAlertSettings.getState().sound) playChime();
      orders.forEach((o) => notify(o, router.push));
    }
    if (showsOrders(window.location.pathname)) router.refresh();
  });

  useTitleCount(unseen);

  useEffect(() => {
    const seen = () => {
      if (document.visibilityState === "visible") setUnseen(0);
    };
    const unlock = () => unlockChime();
    document.addEventListener("visibilitychange", seen);
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      document.removeEventListener("visibilitychange", seen);
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  const dismiss = useCallback(
    (id: string) => setCards((prev) => prev.filter((o) => o.id !== id)),
    [],
  );
  const dismissAll = useCallback(() => setCards([]), []);

  return { pending, cards, dismiss, dismissAll };
}

/**
 * The pop-up cards: top right on large screens, above the tab bar on phones.
 * Newest first; past three, one line links to all new orders.
 */
export function OrderAlertStack({
  cards,
  onDismiss,
  onDismissAll,
}: {
  cards: OrderAlertRow[];
  onDismiss: (id: string) => void;
  onDismissAll: () => void;
}) {
  const extra = cards.length - MAX_CARDS;
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-[calc(var(--admin-tabbar-h)+0.75rem)] z-50 flex flex-col-reverse gap-2 sm:left-auto sm:w-[22rem] lg:top-6 lg:right-6 lg:bottom-auto lg:flex-col print:hidden"
    >
      {cards.slice(0, MAX_CARDS).map((order) => (
        <AlertCard key={order.id} order={order} onDismiss={onDismiss} />
      ))}
      {extra > 0 && (
        <Link
          href="/admin/orders?status=pending"
          onClick={onDismissAll}
          className="pointer-events-auto self-end rounded-full bg-brand-deep px-4 py-2 text-sm font-semibold text-brand-foreground shadow-lg transition-colors hover:bg-brand-darkest"
        >
          {fillMessage(copy.more, { count: extra })}
        </Link>
      )}
    </div>
  );
}

function AlertCard({
  order,
  onDismiss,
}: {
  order: OrderAlertRow;
  onDismiss: (id: string) => void;
}) {
  const timer = useRef<number | undefined>(undefined);
  const close = useCallback(() => onDismiss(order.id), [onDismiss, order.id]);
  const start = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(close, CARD_MS);
  }, [close]);
  const pause = () => window.clearTimeout(timer.current);

  useEffect(() => {
    start();
    return () => window.clearTimeout(timer.current);
  }, [start]);

  const name = [firstName(order.customerName), order.city]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      onMouseEnter={pause}
      onMouseLeave={start}
      className="pointer-events-auto flex animate-fade-in flex-col gap-3 rounded-2xl border bg-card p-4 shadow-xl"
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-gold/20 text-gold-ink"
        >
          <BellRing className="size-5" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-[11px] font-semibold tracking-[0.14em] text-gold-ink uppercase">
            {copy.label}
          </span>
          <span className="font-display font-semibold text-heading">
            {order.code}
          </span>
          <span className="truncate text-sm text-muted-foreground">{name}</span>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label={copy.dismiss}
          className="-mt-1 -mr-1 inline-flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-heading"
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-heading tabular-nums">
          {formatLKR(order.total)}
        </span>
        <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-heading">
          {adminConfig.orders.paymentMethods[order.paymentMethod]}
        </span>
        <DeliveryChip method={order.deliveryMethod} />
        <Link
          href={`/admin/orders/${order.code}`}
          onClick={close}
          className="ml-auto inline-flex items-center gap-1 rounded-full bg-brand-deep px-3.5 py-1.5 text-sm font-semibold text-brand-foreground transition-colors hover:bg-brand-darkest"
        >
          {copy.view}
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </div>
  );
}
