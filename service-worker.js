/* ==========================================================
   wavelink service worker
   Keeps a copy of the app's pages, styles, scripts and icons on the
   phone, so moving between pages doesn't wait for GitHub, and
   keeps recent weather data so numbers show straight away.

   After you change any app file, bump VERSION (wl-v1 -> wl-v2)
   so phones pick up the new copies.
   ========================================================== */

const VERSION = "wl-v1";
const API_CACHE = "wl-api";
const API_FRESH = 10 * 60 * 1000; // reuse weather data for 10 minutes

const APP_FILES = [
  "./",
  "index.html",
  "site.html",
  "map.html",
  "style.css",
  "motion.css",
  "map.css",
  "script.js",
  "motion.js",
  "manifest.json",
  "assets/icons/ui/search.svg",
  "assets/icons/ui/bell.svg",
  "assets/icons/ui/bell-blue.svg",
  "assets/icons/ui/old-map-icon.svg",
  "assets/icons/ui/old-map-icon-orange.svg",
  "assets/icons/ui/chevron-right.svg",
  "assets/icons/ui/chevron-right-blue.svg",
  "assets/icons/ui/chevron-left-blue.svg",
  "assets/icons/ui/chevron-down.svg",
  "assets/icons/ui/check-in-white.svg",
  "assets/icons/ui/check-green.svg",
  "assets/icons/ui/camera.svg",
  "assets/icons/ui/clock.svg",
  "assets/icons/ui/chat.svg",
  "assets/icons/nav/map.svg",
  "assets/icons/nav/home.svg",
  "assets/icons/nav/home-blue.svg",
  "assets/icons/nav/friends.svg",
  "assets/icons/nav/profile.svg",
  "assets/icons/activity/wing.svg",
  "assets/icons/activity/surf.svg",
  "assets/icons/activity/kite.svg",
  "assets/icons/activity/sup.svg",
  "assets/icons/activity/kayak.svg",
];

// Save every app file when the worker is installed.
// One missing file won't stop the rest from being saved.
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) =>
        Promise.all(APP_FILES.map((f) => cache.add(f).catch(() => {}))),
      )
      .then(() => self.skipWaiting()),
  );
});

// Throw away copies from older versions.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== VERSION && k !== API_CACHE)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  if (url.hostname.endsWith("open-meteo.com")) {
    event.respondWith(weather(req));
    return;
  }

  const isFont =
    url.hostname === "fonts.googleapis.com" ||
    url.hostname === "fonts.gstatic.com";

  if (url.origin === location.origin || isFont) {
    event.respondWith(appFile(event, req, url));
  }
});

// App files: answer from the saved copy instantly, and quietly
// fetch a fresh copy in the background for next time.
async function appFile(event, req, url) {
  const cache = await caches.open(VERSION);

  // site.html?spot=seaburn and site.html?spot=budle are the same file
  const key = req.mode === "navigate" ? url.origin + url.pathname : req;

  const saved = await cache.match(key);

  const fresh = fetch(req).then((res) => {
    if (res.ok || res.type === "opaque") cache.put(key, res.clone());
    return res;
  });

  if (saved) {
    event.waitUntil(fresh.catch(() => {}));
    return saved;
  }
  return fresh;
}

// Weather: reuse data saved in the last 10 minutes, otherwise ask
// Open-Meteo. With no signal, fall back to the last data saved.
async function weather(req) {
  const cache = await caches.open(API_CACHE);
  const saved = await cache.match(req);
  const age = saved
    ? Date.now() - Number(saved.headers.get("sw-saved-at"))
    : Infinity;

  if (saved && age < API_FRESH) return saved;

  try {
    const res = await fetch(req);
    if (res.ok) {
      const body = await res.clone().blob();
      const headers = new Headers(res.headers);
      headers.set("sw-saved-at", String(Date.now()));
      cache.put(req, new Response(body, { status: 200, headers }));
    }
    return res;
  } catch (err) {
    if (saved) return saved;
    throw err;
  }
}
