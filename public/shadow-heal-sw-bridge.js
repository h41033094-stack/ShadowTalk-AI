/* Shadow Heal service worker bridge — imported by Workbox-generated SW */
self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || data.type !== "SHADOW_HEAL_APPLY") return;

  const reply = (ok, detail) => {
    if (event.ports && event.ports[0]) {
      event.ports[0].postMessage({ ok, detail });
    }
  };

  switch (data.action) {
    case "skipWaiting":
      self.skipWaiting();
      reply(true, "skipWaiting");
      break;
    case "clearRuntimeCache":
      caches.keys().then((keys) =>
        Promise.all(
          keys
            .filter((k) => !k.includes("workbox-precache"))
            .slice(0, 10)
            .map((k) => caches.delete(k)),
        ),
      ).then(() => reply(true, "clearRuntimeCache"));
      break;
    case "trimPrecache":
      caches.keys().then((keys) => {
        const precache = keys.find((k) => k.includes("workbox-precache"));
        if (!precache) return reply(true, "no-precache");
        return caches.open(precache).then((cache) =>
          cache.keys().then((reqs) => {
            if (reqs.length > 80) {
              return Promise.all(reqs.slice(0, 20).map((r) => cache.delete(r)));
            }
            return undefined;
          }),
        ).then(() => reply(true, "trimPrecache"));
      });
      break;
    case "bump_sw_version":
      self.skipWaiting();
      reply(true, "bump_sw_version");
      break;
    default:
      reply(false, "unknown action");
  }
});
