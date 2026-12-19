// AYAD admin service worker: new-order alerts while the panel is closed.
// Scope /admin/ only, so the shop never loads it. No caching or offline
// mode: it can't serve stale admin pages. The message comes from
// src/features/push/send.ts ({ title, body, tag, url }).

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    // Not ours: still show something, browsers require it.
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "New order", {
      body: data.body || "",
      tag: data.tag,
      icon: "/icon.png",
      badge: "/icon.png",
      data: { url: data.url || "/admin/orders" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const path =
    (event.notification.data && event.notification.data.url) || "/admin";
  const url = new URL(path, self.location.origin);
  // Same-site admin pages only.
  const target =
    url.origin === self.location.origin && url.pathname.startsWith("/admin")
      ? url.href
      : new URL("/admin", self.location.origin).href;

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windows) => {
        const open = windows.find((w) =>
          new URL(w.url).pathname.startsWith("/admin"),
        );
        // navigate() works only on pages this worker controls.
        if (open) {
          return open
            .focus()
            .then((w) => (w || open).navigate(target))
            .catch(() => self.clients.openWindow(target));
        }
        return self.clients.openWindow(target);
      }),
  );
});
