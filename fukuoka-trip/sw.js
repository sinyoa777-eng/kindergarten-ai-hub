/* 한얼이와 요아의 후쿠오카 여행 — 서비스워커
 * v20: 🌸 유후인 도보 지도(관광 명소 12 · 식사 13 · 간식·카페 11 = 36곳 핀) · 유후인 맛집 스코프 · 1/2 유후인 코스·목록 갱신
 * 같은 폴더(fukuoka-trip/)의 같은 출처 GET 요청만 다룬다.
 * 전략: 네트워크 우선 → 성공하면 캐시에 갱신, 실패(오프라인)하면 캐시에서 응답.
 * 외부 요청(Google Maps, 웹폰트 CDN 등)은 건드리지 않는다(브라우저 기본 처리).
 */
const CACHE = "fukuoka-trip-v20";
const CORE = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon-180.png",
  "./icon-192.png",
  "./icon-512.png"
];
const SCOPE_PATH = new URL(self.registration.scope).pathname;

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches
      .open(CACHE)
      .then(function (cache) {
        return Promise.allSettled(
          CORE.map(function (url) {
            return cache.add(new Request(url, { cache: "reload" }));
          })
        );
      })
      .then(function () {
        return self.skipWaiting();
      })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches
      .keys()
      .then(function (keys) {
        return Promise.all(
          keys
            .filter(function (key) {
              return key.indexOf("fukuoka-trip-") === 0 && key !== CACHE;
            })
            .map(function (key) {
              return caches.delete(key);
            })
        );
      })
      .then(function () {
        return self.clients.claim();
      })
  );
});

self.addEventListener("fetch", function (event) {
  const request = event.request;
  if (request.method !== "GET") return;
  let url;
  try {
    url = new URL(request.url);
  } catch (e) {
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf(SCOPE_PATH) !== 0) return;

  event.respondWith(
    fetch(request)
      .then(function (response) {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then(function (cache) {
            cache.put(request, copy).catch(function () {});
          });
        }
        return response;
      })
      .catch(function () {
        return caches.match(request, { ignoreSearch: true }).then(function (cached) {
          if (cached) return cached;
          if (request.mode === "navigate") {
            return caches.match("./index.html").then(function (fallback) {
              return fallback || Response.error();
            });
          }
          return Response.error();
        });
      })
  );
});
