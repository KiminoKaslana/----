/*
  Service Worker (root scope): Attach Authorization header for download/preview requests.
  Includes same-origin and cross-origin fetches (subject to CORS).
*/

const TOKEN_CACHE_NAME = 'auth-token-cache-v1';
const TOKEN_CACHE_KEY = '/__auth_token__';

let authToken = null;

async function persistAuthToken(token) {
  const cache = await caches.open(TOKEN_CACHE_NAME);
  if (token) {
    await cache.put(TOKEN_CACHE_KEY, new Response(token, { headers: { 'Content-Type': 'text/plain' } }));
    console.log('[SW] token persisted to cache');
  } else {
    await cache.delete(TOKEN_CACHE_KEY);
  }
}

async function restoreAuthToken() {
  const cache = await caches.open(TOKEN_CACHE_NAME);
  const match = await cache.match(TOKEN_CACHE_KEY);
  authToken = match ? await match.text() : null;
  console.log('[SW] token restored from cache:', authToken ? 'set' : 'empty');
}

async function GetToken() {
  if (authToken) return authToken;
  await restoreAuthToken();
  return authToken;
}

self.addEventListener('message', (event) => {
  const { type, token } = event.data || {};
  if (type === 'SET_TOKEN') {
    authToken = token || null;
    console.log('[SW] token updated:', authToken ? 'set' : 'cleared');
    event.waitUntil(persistAuthToken(authToken));
  }
});

self.addEventListener('install', (event) => {
  console.log('[SW] install');
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  console.log('[SW] activate');
  event.waitUntil(Promise.all([
    self.clients.claim(),
    restoreAuthToken(),
  ]));
});

function cloneRequestWithAuth(request, token) {
  const headers = new Headers(request.headers);
  if (!headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const init = {
    method: request.method,
    headers,
    credentials: request.credentials,
    cache: request.cache,
    redirect: request.redirect,
    referrer: request.referrer,
    referrerPolicy: request.referrerPolicy,
    integrity: request.integrity,
    keepalive: request.keepalive,
  };

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    // 仅在需要时克隆 body；某些环境可能需要 duplex
    try { init.body = request.clone().body; } catch { }
    try { init.duplex = 'half'; } catch { }
  }

  return new Request(request.url, init);
}

async function shouldAttachAuth(request) {
  try {
    if (!await GetToken()) {
      console.warn('[SW] no auth token available for request:', request.url);
      return false; // 无 token，走默认流程
    }

    const url = new URL(request.url);

    const isSameOrigin = url.origin === self.location.origin;

    // 方法
    const isGetOrHead = request.method === 'GET' || request.method === 'HEAD';
    if (!isGetOrHead) {
      console.log('[SW] skip non-GET/HEAD request:', request.method, request.url);
      return false;
    }

    // 登录相关（仅同源）
    const isLoginPage = isSameOrigin && (url.pathname === '/login' || url.pathname === '/login/');
    const isAuthApi = isSameOrigin && (url.pathname.startsWith('/api/auth') || url.pathname.startsWith('/auth'));

    // 静态资源排除
    const isStaticAsset =
      (isSameOrigin && (
        url.pathname.startsWith('/icon/') ||
        url.pathname.startsWith('/font/') ||
        url.pathname.startsWith('/worker/') ||
        url.pathname.startsWith('/assets/')
      )) ||
      url.pathname.endsWith('.css') ||
      url.pathname.endsWith('.js')

    // 文件相关接口
    const isApiFiles = url.pathname.startsWith('/files');

    // 媒体/字幕资源
    const isFilePreview = /\.(mp4|mkv|mov|webm|mp3|flac|wav|m4a|ogg|ass|srt|vtt)$/i.test(url.pathname);

    const isMediaDestination = ['video', 'audio'].includes(request.destination);

    if (isStaticAsset || isLoginPage || isAuthApi) return false;

    return isApiFiles || isFilePreview || isMediaDestination;
  } catch (e) {
    return false;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // 记录关键 fetch 日志（采样）
  const url = (() => { try { return new URL(request.url); } catch { return null; } })();
  if (url && (request.destination === 'video' || request.destination === 'audio')) {
    console.log('[SW] fetch media:', url.href, 'mode:', request.mode);
  }

  event.respondWith((async () => {
    try {
      if (!await shouldAttachAuth(request)) {
        return fetch(request); // 走默认流程
      }

      const authRequest = cloneRequestWithAuth(request, await GetToken());
      if (request.mode === 'no-cors') {
        console.log('[SW] injecting Authorization for no-cors request:', request.url);
      }
      return await fetch(authRequest);
    } catch (err) {
      console.warn('[SW] fetch with auth failed, fallback original:', err);
      return fetch(request);
    }
  })());
});
