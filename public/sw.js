// ShareOnWeb service worker — the offline shell.
//
// Caches the app shell and the most-visited tool shells so a repeat visit or
// installed PWA opens instantly on a weak network and the shell still opens
// with no connection at all. Every other tool page fills the cache
// opportunistically: the navigate handler below stores each page (plus the
// /_next/static assets its HTML references) on first visit. Live traffic is
// never touched: the relay socket (which rides this origin via the gateway
// query), session join links and every API call pass straight through —
// ShareOnWeb runs between live browsers, and nothing here pretends otherwise.
//
// Bump VERSION whenever the precache list or a strategy changes; activation
// deletes every older cache — except the share inbox below, which outlives
// worker updates on purpose.
const VERSION = 'sow-shell-v26'

// Q3 share target: the inbox where OS-shared files wait for the Share tab.
// Deliberately NOT named after VERSION — a worker update must never wipe
// files the person shared before the tab claimed them. Slots are deleted
// on read (see the fetch handler and the /share client that claims them).
const SHARE_INBOX_CACHE = 'sow-share-inbox-v1'

// R33: install precaches the shell plus the ten most-used tool shells — no
// longer the whole catalog. The v24 install loop fetched 115 tool-page HTMLs
// sequentially and gated skipWaiting() on the entire download: a first visit
// pulled the whole site over mobile data, and after every VERSION bump the
// new worker sat waiting on that loop before it could activate. Now the
// install is small, and offline coverage of every other tool page still
// grows through the navigate handler's cache.put on first visit. The tool
// shells are landing pages, not live rooms: one fetched offline still shows
// the tool's start surface, and starting a session still needs the network
// (session-code links themselves never enter the cache — the navigate
// handler's session logic below is unchanged).
// MIRROR RULE: every quoted path below must be a real, live route —
// scripts/final-qa.sh asserts each quoted path in this file answers 200.
const SHELL_ASSETS = ['/', '/offline.html']
const TOOL_SHELL_PATHS = [
  '/qr', '/share', '/calculator', '/password', '/notepad',
  '/call', '/screen', '/camera', '/percentage', '/markdown',
]

/** Fetch a page, cache it, and cache every build asset its HTML references. */
async function cacheToolShell(cache, path) {
  const res = await fetch(new Request(path, { cache: 'reload' }))
  if (!res.ok) return
  await cache.put(path, res.clone())
  const html = await res.text()
  const assets = [...html.matchAll(/\/_next\/static\/[^"'\s\\]+/g)].map((m) => m[0])
  for (const asset of new Set(assets)) {
    try {
      const hit = await cache.match(asset)
      if (hit) continue
      const fresh = await fetch(new Request(asset, { cache: 'reload' }))
      if (fresh.ok) await cache.put(asset, fresh)
    } catch {
      /* a missing asset is a degraded shell, not a failed install */
    }
  }
}

const IMMUTABLE_PREFIXES = ['/_next/static/', '/icons/']
const IMMUTABLE_EXACT = ['/favicon.svg', '/manifest.webmanifest']
const NAV_TIMEOUT_MS = 6000

// A session room's real path: one segment of 6–8 characters from the code
// alphabet (src/lib/code.ts CODE_PATH_RE — no I/L/O/0/1). The digit-first
// anchor is deliberate: since R13 every generated code starts with a digit
// (CODE_FIRST / looksLikeSessionCode), and a bare 6–8 alphabet match also
// swallows real tool slugs (/canvas, /resume, /present, /screen, /screens,
// /transfer, /encrypt, /camera, /everyday). Pre-R13 letter-first codes are
// long past their 24-hour TTL, so digit-first is complete for live rooms.
const SESSION_PATH_RE = /^[2-9][ABCDEFGHJKMNPQRSTUVWXYZ23456789]{5,7}$/i

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(VERSION)
      // cache:'reload' bypasses the HTTP cache so the shell is stored fresh.
      await Promise.allSettled(
        SHELL_ASSETS.map((asset) => cache.add(new Request(asset, { cache: 'reload' }))),
      )
      // Instant-tool shells are gone from install (R33): only the shell set
      // and the ten most-used tool shells precache here — one page at a
      // time, so a flaky network degrades to fewer cached tools instead of
      // failing the whole install. Every other tool page is cached on first
      // visit by the navigate handler below.
      for (const path of TOOL_SHELL_PATHS) {
        try {
          await cacheToolShell(cache, path)
        } catch {
          /* keep installing the rest */
        }
      }
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        // The share inbox is not a versioned shell cache: a pending share
        // must survive this update (its slots are deleted on read, not here).
        if (key !== VERSION && key !== SHARE_INBOX_CACHE) await caches.delete(key)
      }
      await self.clients.claim()
    })(),
  )
})

// Navigations cannot be fetched by re-passing the navigate-mode Request (plus
// init, which Chromium rejects), so network-first fetches go by URL string.
// Cached responses are rebuilt before being returned: some Chromium versions
// refuse raw cache.match Response objects as navigation bodies.
async function fetchWithTimeout(url, ms) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), ms)
  try {
    return await fetch(url, { signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

async function cachedHtml(cache, key) {
  const hit = await cache.match(key)
  if (!hit) return null
  return new Response(await hit.arrayBuffer(), {
    status: hit.status,
    headers: {
      'Content-Type': hit.headers.get('Content-Type') || 'text/html; charset=utf-8',
    },
  })
}

// Q3 share target: the installed PWA hands an OS share to exactly one
// route — a same-origin POST navigation to /share-receive (manifest
// share_target, multipart/form-data). Shared files wait in a browser cache
// slot until the Share tab claims them; the slot is deleted on read. The
// Cache API on this device is the whole inbox: nothing is uploaded
// anywhere, and the slot dies with the browser's storage.
async function handleSharePost(request) {
  try {
    const form = await request.formData()
    const files = form.getAll('files').filter((v) => v instanceof Blob)
    if (files.length > 0) {
      const token = crypto.randomUUID()
      const cache = await caches.open(SHARE_INBOX_CACHE)
      for (let i = 0; i < files.length; i++) {
        const blob = files[i]
        await cache.put(
          '/share-inbox/' + token + '/' + i,
          new Response(blob, {
            headers: {
              'x-sow-name': blob.name || 'shared-' + (i + 1),
              'x-sow-type': blob.type || 'application/octet-stream',
            },
          }),
        )
      }
      await cache.put(
        '/share-inbox/' + token,
        new Response(JSON.stringify({ n: files.length }), {
          headers: { 'content-type': 'application/json' },
        }),
      )
      return Response.redirect(new URL('/share?shared=' + token, self.location.origin).href, 302)
    }
    // No files: pass the text fields that exist straight through to Share.
    const params = new URLSearchParams()
    for (const field of ['title', 'text', 'url']) {
      const value = form.get(field)
      if (typeof value === 'string' && value) params.set(field, value)
    }
    const qs = params.toString()
    return Response.redirect(new URL('/share' + (qs ? '?' + qs : ''), self.location.origin).href, 302)
  } catch {
    // A body that will not parse (or a cache failure) still lands the
    // person on Share — the shared payload is gone, and this must not
    // pretend otherwise.
    return Response.redirect(new URL('/share', self.location.origin).href, 302)
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)

  // The share-target POST is a navigation like any other — but only that
  // one route and only same-origin. Everything below still opens with the
  // GET check, so live traffic is untouched.
  if (
    request.method === 'POST' &&
    (request.mode === 'navigate' || request.destination === 'document') &&
    url.origin === self.location.origin &&
    url.pathname === '/share-receive'
  ) {
    event.respondWith(handleSharePost(request))
    return
  }

  if (request.method !== 'GET') return

  if (url.origin !== self.location.origin) return

  // Always live: relay socket polling (gateway query), the socket.io path and
  // the API routes. A cached handshake would fake a session that isn't there.
  if (
    url.searchParams.has('XTransformPort') ||
    url.pathname.startsWith('/socket.io') ||
    url.pathname.startsWith('/api/')
  ) {
    return
  }

  // Navigations: network first with a short timeout, then the best cached
  // surface. Tool and home navigations refresh the shell cache as they pass —
  // since R33 this is also how every tool page beyond the small install list
  // lands in the cache on first visit. Session links never enter the cache
  // (ephemeral by design) and fall back to the honest offline page instead of
  // a stale session view.
  if (request.mode === 'navigate') {
    const isSessionLink =
      url.searchParams.has('s') ||
      url.searchParams.has('join') ||
      SESSION_PATH_RE.test(url.pathname.slice(1))
    const navUrl = url.pathname + url.search
    event.respondWith(
      (async () => {
        // Network first — but a broken upstream (5xx, e.g. the gateway's 502
        // when the app server is down) is as useless as no network, so it
        // also falls back to the cache. Honest 4xx pages pass through.
        let fresh = null
        try {
          fresh = await fetchWithTimeout(navUrl, NAV_TIMEOUT_MS)
        } catch {
          fresh = null
        }
        if (fresh && fresh.ok && !isSessionLink) {
          const cache = await caches.open(VERSION)
          cache.put(navUrl, fresh.clone())
        }
        if (fresh && (fresh.ok || fresh.status < 500)) return fresh
        const cache = await caches.open(VERSION)
        // A session link offline must never fake a room: the SPA would sit on
        // a join that cannot happen. Serve the honest offline page instead.
        if (isSessionLink) {
          return (
            (await cachedHtml(cache, '/offline.html')) ||
            new Response('You are offline. ShareOnWeb sessions need a connection.', {
              status: 503,
              headers: { 'Content-Type': 'text/plain; charset=utf-8' },
            })
          )
        }
        return (
          (await cachedHtml(cache, navUrl)) ||
          (await cachedHtml(cache, '/')) ||
          (await cachedHtml(cache, '/offline.html')) ||
          new Response('You are offline.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          })
        )
      })(),
    )
    return
  }

  // Immutable static assets: cache first, fill on first use.
  if (
    IMMUTABLE_EXACT.includes(url.pathname) ||
    IMMUTABLE_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))
  ) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(VERSION)
        const hit = await cache.match(request)
        if (hit) {
          return new Response(await hit.arrayBuffer(), {
            status: hit.status,
            headers: {
              'Content-Type': hit.headers.get('Content-Type') || 'application/octet-stream',
            },
          })
        }
        try {
          const fresh = await fetch(request)
          if (fresh.ok) cache.put(request, fresh.clone())
          return fresh
        } catch {
          return Response.error()
        }
      })(),
    )
  }
})
