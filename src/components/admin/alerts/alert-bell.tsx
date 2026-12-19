"use client";

import { Bell, BellOff } from "lucide-react";
import { Popover } from "radix-ui";
import { useState } from "react";

import { Toggle } from "@/components/admin/form-fields";
import { adminConfig } from "@/config";
import { useAlertSettings } from "@/features/orders/alert-settings-store";
import { playChime, unlockChime } from "@/lib/chime";
import { cn } from "@/lib/utils";

const copy = adminConfig.orders.alerts;

/**
 * The bell beside the order search: chime on/off and the computer's own
 * notifications. Permission is asked only from the Turn on button.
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
          <NotificationSetting />
          <p className="border-t pt-3 text-xs text-muted-foreground">
            {copy.note}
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
