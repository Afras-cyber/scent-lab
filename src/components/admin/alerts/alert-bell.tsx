"use client";

import { Bell, BellOff } from "lucide-react";
import { Popover } from "radix-ui";
import { useEffect, useState } from "react";

import { Toggle } from "@/components/admin/form-fields";
import { adminConfig } from "@/config";
import { useAlertSettings } from "@/features/orders/alert-settings-store";
import {
  disablePush,
  enablePush,
  pushAvailable,
  readPushState,
  type PushState,
} from "@/features/push/client";
import { playChime, unlockChime } from "@/lib/chime";
import { cn } from "@/lib/utils";

const copy = adminConfig.orders.alerts;

/**
 * The bell beside the order search: chime on/off and notifications. With
 * VAPID keys set, notifications are Web Push (also while the panel is
 * closed); without, they show only while a panel tab is open. Permission is
 * asked only from the Turn on button.
 */
export function AlertBell({ className }: { className?: string }) {
  const sound = useAlertSettings((s) => s.sound);
  const Icon = sound ? Bell : BellOff;
  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label={copy.bell}
        title={copy.bell}
        className={cn(
          "inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-brand-foreground transition-colors hover:bg-white/15",
          className,
        )}
      >
        <Icon className="size-5" aria-hidden />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="bottom"
          align="start"
          sideOffset={8}
          collisionPadding={16}
          className="z-50 flex w-[min(20rem,calc(100vw-2rem))] flex-col gap-4 rounded-2xl border bg-card p-4 text-foreground shadow-xl outline-none data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in"
        >
          <p className="font-display font-semibold text-heading">{copy.bell}</p>
          <SoundToggle />
          {pushAvailable ? <DeviceAlerts /> : <NotificationSetting />}
          <p className="border-t pt-3 text-xs text-muted-foreground">
            {pushAvailable ? copy.push.signOutNote : copy.note}
          </p>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function SoundToggle() {
  const sound = useAlertSettings((s) => s.sound);
  const setSound = useAlertSettings((s) => s.setSound);
  return (
    <Toggle
      label={copy.sound}
      hint={copy.soundHint}
      checked={sound}
      onChange={(e) => {
        setSound(e.target.checked);
        if (e.target.checked) {
          // This click unlocks audio, so the sample plays right away.
          unlockChime();
          window.setTimeout(playChime, 50);
        }
      }}
    />
  );
}

type Permission = NotificationPermission | "unsupported";

function readPermission(): Permission {
  return "Notification" in window ? Notification.permission : "unsupported";
}

function NotificationSetting() {
  // Rendered only while the popover is open, so `window` is there.
  const [permission, setPermission] = useState(readPermission);

  async function turnOn() {
    try {
      setPermission(await Notification.requestPermission());
    } catch {
      setPermission(readPermission());
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-start justify-between gap-3">
        <span className="flex flex-col">
          <span className="text-sm font-semibold text-heading">
            {copy.notifications}
          </span>
          <span className="text-xs text-muted-foreground">
            {copy.notificationsHint}
          </span>
        </span>
        {permission === "granted" ? (
          <span className="shrink-0 rounded-full bg-whatsapp/15 px-2.5 py-0.5 text-xs font-semibold text-whatsapp">
            {copy.on}
          </span>
        ) : (
          permission === "default" && (
            <button
              type="button"
              onClick={turnOn}
              className="shrink-0 rounded-full bg-brand-deep px-3 py-1 text-xs font-semibold text-brand-foreground transition-colors hover:bg-brand-darkest"
            >
              {copy.turnOn}
            </button>
          )
        )}
      </div>
      {permission === "denied" && (
        <p className="text-xs text-destructive">{copy.blocked}</p>
      )}
      {permission === "unsupported" && (
        <p className="text-xs text-muted-foreground">{copy.unsupported}</p>
      )}
    </div>
  );
}

/** Web Push for this device: phone or computer alerts, panel open or not. */
function DeviceAlerts() {
  const setPush = useAlertSettings((s) => s.setPush);
  const [state, setState] = useState<PushState | "loading" | "working">(
    "loading",
  );
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    readPushState()
      .then((next) => live && setState(next))
      .catch(() => live && setState("unsupported"));
    return () => {
      live = false;
    };
  }, []);

  async function turnOn() {
    setFailed(false);
    setState("working");
    try {
      const next = await enablePush();
      setState(next);
      setPush(next === "on");
    } catch {
      setFailed(true);
      setState("off");
    }
  }

  async function turnOff() {
    setState("working");
    await disablePush().catch(() => {});
    setPush(false);
    setState("off");
  }

  const button =
    "shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition-colors disabled:opacity-60";

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-start justify-between gap-3">
        <span className="flex flex-col">
          <span className="text-sm font-semibold text-heading">
            {copy.push.label}
          </span>
          <span className="text-xs text-muted-foreground">
            {copy.push.hint}
          </span>
        </span>
        {state === "on" && (
          <span className="shrink-0 rounded-full bg-whatsapp/15 px-2.5 py-0.5 text-xs font-semibold text-whatsapp">
            {copy.push.on}
          </span>
        )}
        {(state === "off" || state === "working") && (
          <button
            type="button"
            onClick={turnOn}
            disabled={state === "working"}
            className={cn(
              button,
              "bg-brand-deep text-brand-foreground hover:bg-brand-darkest",
            )}
          >
            {state === "working" ? copy.push.working : copy.push.turnOn}
          </button>
        )}
      </div>
      {state === "on" && (
        <button
          type="button"
          onClick={turnOff}
          className="w-fit text-xs font-semibold text-muted-foreground underline-offset-2 hover:text-heading hover:underline"
        >
          {copy.push.turnOff}
        </button>
      )}
      {failed && <p className="text-xs text-destructive">{copy.push.failed}</p>}
      {state === "denied" && (
        <p className="text-xs text-destructive">{copy.blocked}</p>
      )}
      {state === "ios-install" && (
        <p className="text-xs text-muted-foreground">{copy.push.iosInstall}</p>
      )}
      {state === "unsupported" && (
        <p className="text-xs text-muted-foreground">{copy.unsupported}</p>
      )}
    </div>
  );
}
