
"use client";

import { useEffect } from "react";

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      return;
    }

    if (!("serviceWorker" in navigator)) {
      console.warn("Service workers are not supported.");
      return;
    }

    async function registerServiceWorker() {
      try {
        const registration =
          await navigator.serviceWorker.register("/sw.js", {
            scope: "/",
          });

        console.info(
          "Service worker registered:",
          registration.scope,
        );

        registration.addEventListener("updatefound", () => {
          const installingWorker = registration.installing;

          console.info("New service worker found.");

          installingWorker?.addEventListener("statechange", () => {
            console.info(
              "New service worker state:",
              installingWorker.state,
            );
          });
        });

        const activeRegistration =
          await navigator.serviceWorker.ready;

        console.info(
          "Active service worker:",
          activeRegistration.active?.state,
        );
      } catch (error) {
        console.error(
          "Service worker registration failed:",
          error,
        );
      }
    }

    registerServiceWorker();
  }, []);

  return null;
}
