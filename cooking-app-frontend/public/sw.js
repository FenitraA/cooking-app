
const SW_VERSION = "cooking-ap-v2";

self.addEventListener("install", (event) => {
  console.info(`[Service Worker] Installing ${SW_VERSION}`);
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  console.info(`[Service Worker] Activated ${SW_VERSION}`);
  event.waitUntil(self.clients.claim());
});

// Handle normal navigation requests
self.addEventListener("fetch", (event) => {
  if (event.request.mode === "navigate") {
    event.respondWith(fetch(event.request));
  }
});

// Receive push notifications from the backend
self.addEventListener("push", (event) => {
  event.waitUntil(
    (async () => {
      let data = {};

      try {
        data = event.data ? event.data.json() : {};
      } catch {
        data = {
          title: "Cooking App",
          body: event.data?.text() || "You have a new notification.",
        };
      }

      const title = data.title || "Cooking App";

      const options = {
        body: data.body || "You have a new notification.",
        icon: "/icons/icon-192x192.png",
        badge: "/icons/icon-192x192.png",
        data: {
          url: data.url || "/",
        },
        tag: data.tag || "cooking-app-notification",
        renotify: false,
      };

      await self.registration.showNotification(title, options);
    })(),
  );
});

// Handle notification clicks
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  event.waitUntil(
    (async () => {
      const notificationUrl = new URL(
        event.notification.data?.url || "/",
        self.location.origin,
      );

      // Only allow navigation within your own application
      if (notificationUrl.origin !== self.location.origin) {
        return;
      }

      const clientsList = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });

      // Focus an existing application window if possible
      for (const client of clientsList) {
        if (client.url.startsWith(self.location.origin) && "focus" in client) {
          await client.navigate(notificationUrl.href);
          return client.focus();
        }
      }

      // Otherwise open a new window
      return self.clients.openWindow(notificationUrl.href);
    })(),
  );
});
