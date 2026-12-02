// 스마트주보 Service Worker (v2 · 여러 교회)
//
// 이 파일 하나가 교회마다 따로 등록됩니다 (등록 범위 = /교회ID/).
// 그래서 저장본(캐시)도 교회별로 나뉘고, 한 교회의 저장본을 지워도 다른 교회는 그대로입니다.
//
// 동작 원칙 (v1과 같음)
//  - 화면(index.html)·설정·주보 데이터(.json): 인터넷 우선, 안 될 때만 저장본
//    → 앱을 고쳐 올리면 다음에 열 때 바로 새 화면. 버전 번호를 올릴 필요가 없습니다.
//  - 배너·아이콘·글꼴: 저장본 우선, 뒤에서 조용히 갱신
//  - 인터넷이 안 될 때는 마지막으로 본 주보가 그대로 열립니다.

const SCOPE_PATH = new URL(self.registration.scope).pathname;          // 예: /nrjch/
const CHURCH = SCOPE_PATH.split('/').filter(Boolean)[0] || 'root';
const CACHE_PREFIX = 'smartjubo-' + CHURCH + '-';
const CACHE_NAME = CACHE_PREFIX + 'v1';
const DATA = '/_data/' + CHURCH + '/';

const PRECACHE = [
  SCOPE_PATH,
  DATA + 'config.json',
  DATA + 'jubo.json',
  DATA + 'manifest.json'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => Promise.all(PRECACHE.map(u => cache.add(u).catch(() => {}))))
  );
  self.skipWaiting();
});

// 이 교회의 옛 버전 저장본만 지움 (다른 교회 것은 건드리지 않음)
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;

  const isPage = req.mode === 'navigate';
  const isData = sameOrigin && url.pathname.endsWith('.json');
  if (isPage || isData) { event.respondWith(networkFirst(req, url, isPage)); return; }

  event.respondWith(staleWhileRevalidate(req));
});

// 저장 열쇠: ?v=... 같은 꼬리표를 떼고 저장 (매번 새 항목이 쌓이지 않도록)
function cacheKey(url, isPage) {
  return isPage ? SCOPE_PATH : url.origin + url.pathname;
}

async function networkFirst(req, url, isPage) {
  const cache = await caches.open(CACHE_NAME);
  const key = cacheKey(url, isPage);
  try {
    // 화면 열기 요청은 그대로, 데이터는 브라우저 저장본을 건너뛰고 새로 받음
    const res = await (isPage ? fetch(req) : fetch(req, { cache: 'no-store' }));
    if (res && res.ok) cache.put(key, res.clone());
    return res;
  } catch (e) {
    const cached = await cache.match(key);
    if (cached) return cached;
    throw e;
  }
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(req);
  const fetching = fetch(req)
    .then(res => { if (res && res.ok) cache.put(req, res.clone()); return res; })
    .catch(() => null);
  return cached || (await fetching) || Response.error();
}
