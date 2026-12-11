"use client";

import { useEffect } from "react";

export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;

    // Reload once when replacing an old worker so its cached private page cannot
    // remain mounted. A first install needs no reload.
    const wasControlled = Boolean(navigator.serviceWorker.controller);
    const onControllerChange = () => {
      if (wasControlled) window.location.reload();
    };
    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange, { once: true });

    void navigator.serviceWorker.register("/sw.js", {
      scope: "/",
      updateViaCache: "none",
    }).then((registration) => registration.update()).catch(() => {
      // A blocked worker must not prevent normal online access to the app.
    });

    return () => {
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
    };
  }, []);

  return null;
}
