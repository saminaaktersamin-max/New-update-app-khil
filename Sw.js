const CACHE_NAME = 'samity-management-app-v1.0.0';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

// Install Event: প্রয়োজনীয় ফাইলগুলো ক্যাশে সংরক্ষণ
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(CORE_ASSETS).catch((err) => {
        console.warn('কিছু ফাইল ক্যাশ করা যায়নি:', err);
      });
    })
  );
});

// Activate Event: পুরনো ভার্সনের ক্যাশ মুছে ফেলা
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch Event: অফলাইনে ক্যাশ থেকে দেখানো এবং অনলাইনে আপডেট রাখা
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') {
    return;
  }

  const requestUrl = new URL(event.request.url);

  // Firebase বা বাইরের API কল হলে সরাসরি নেটওয়ার্ক থেকে নেওয়া
  if (
    requestUrl.origin.includes('firebaseio.com') ||
    requestUrl.origin.includes('googleapis.com') ||
    requestUrl.origin.includes('gstatic.com')
  ) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      const networkFetch = fetch(event.request)
        .then((networkResponse) => {
          if (
            networkResponse &&
            networkResponse.status === 200 &&
            networkResponse.type === 'basic'
          ) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseClone);
            });
          }
          return networkResponse;
        })
        .catch(() => cachedResponse);

      // ক্যাশে থাকলে দ্রুত ক্যাশ থেকে রিটার্ন করবে, সাথে ব্যাকগ্রাউন্ডে আপডেট চেক করবে
      return cachedResponse || networkFetch;
    })
  );
});

// অ্যাপ থেকে সরাসরি ক্যাশ আপডেট বা স্কিপ-ওয়েটিং কমান্ড গ্রহণ
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
