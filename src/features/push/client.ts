"use client";

import { publicEnv } from "@/lib/public-env";

import { removePushSubscription, savePushSubscription } from "./actions";
import { deviceLabel } from "./device-label";

// Turning new-order alerts on and off for this device. The worker lives at
// /admin/sw.js with scope /admin/, so the shop never loads it.

const SW_URL = "/admin/sw.js";
const SCOPE = "/admin/";
const publicKey = publicEnv.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

/** Off without VAPID keys: the bell then offers only in-tab notifications. */
export const pushAvailable = Boolean(publicKey);

/**
 * - `ios-install`: iPhone Safari, which allows push only from a Home Screen app.
 * - `unsupported`: this browser has no push.
 */
export type PushState = "unsupported" | "ios-install" | "denied" | "off" | "on";

function supported() {
  return (
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

function iosBrowserTab() {
  const ios =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const installed =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return ios && !installed;
}

/** The VAPID key in the form `pushManager.subscribe` takes. */
function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const base64 = (base64url + "=".repeat((4 - (base64url.length % 4)) % 4))
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const raw = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

/**
 * Waits for the worker to activate. Not `serviceWorker.ready`: the dashboard
 * is "/admin", outside the "/admin/" scope, so `ready` would never settle.
 */
function activated(reg: ServiceWorkerRegistration): Promise<void> {
  const worker = reg.installing ?? reg.waiting;
  if (!worker) return Promise.resolve();
  return new Promise((resolve, reject) => {
    worker.addEventListener("statechange", () => {
      if (worker.state === "activated") resolve();
      if (worker.state === "redundant") reject(new Error("SW_FAILED"));
    });
  });
}

async function currentSubscription(): Promise<PushSubscription | null> {
  const reg = await navigator.serviceWorker.getRegistration(SCOPE);
  return (await reg?.pushManager.getSubscription()) ?? null;
}

async function save(sub: PushSubscription) {
  const result = await savePushSubscription(
    sub.toJSON(),
    deviceLabel(navigator.userAgent),
  );
  if (!result.ok) throw new Error(result.error);
}

export async function readPushState(): Promise<PushState> {
  if (!supported()) return iosBrowserTab() ? "ios-install" : "unsupported";
  if (Notification.permission === "denied") return "denied";
  if (Notification.permission !== "granted") return "off";
  return (await currentSubscription()) ? "on" : "off";
}

/** Asks for permission (call from a click), subscribes and saves this device. */
export async function enablePush(): Promise<PushState> {
  if (!publicKey || !supported()) return readPushState();
  const permission = await Notification.requestPermission();
  if (permission !== "granted")
    return permission === "denied" ? "denied" : "off";

  const reg = await navigator.serviceWorker.register(SW_URL, {
    scope: SCOPE,
    updateViaCache: "none",
  });
  await activated(reg);
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyBytes(publicKey),
    }));
  try {
    await save(sub);
  } catch (error) {
    await sub.unsubscribe().catch(() => {});
    throw error;
  }
  return "on";
}

/** Stops alerts on this device (Turn off, or signing out). */
export async function disablePush(): Promise<void> {
  if (!supported()) return;
  const sub = await currentSubscription();
  if (!sub) return;
  await removePushSubscription(sub.endpoint).catch(() => {});
  await sub.unsubscribe().catch(() => {});
}

/**
 * On panel load: re-saves this device's subscription, so it belongs to
 * whoever is signed in and survives a cleared row. True when push is on.
 */
export async function syncPush(): Promise<boolean> {
  if (!pushAvailable || !supported()) return false;
  if (Notification.permission !== "granted") return false;
  const sub = await currentSubscription();
  if (!sub) return false;
  await save(sub);
  return true;
}
