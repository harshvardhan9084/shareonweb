'use client'

// Launch intent consumer: one client component mounted once by the app
// shell. It catches payloads arriving from outside the tab and routes them:
//
//   1. PWA file launches — window.launchQueue (Chromium only; the other
//      browsers have no launch handler, so nothing fires and nothing is
//      claimed). Files go into the incoming mailbox and the shell walks to
//      the tool that can open the first file.
//   2. OS share hand-offs — the share target POSTs to /share-receive, the
//      service worker parks the bytes in a cache slot and redirects here
//      with ?shared=<token> (files) or ?title&text&url (text). The token is
//      claimed once, the slot is deleted on read, and the shell walks to
//      Share, where the panels adopt the payload.
//
// It renders nothing. Navigation happens through the platform store — the
// same singleton the header, palette and tool cards navigate with — so no
// shell internals need exposing.

import { useEffect } from 'react'
import { appForFile } from '@/lib/file-handoff'
import { setIncoming } from '@/lib/incoming-file'
import { usePlatform } from '@/lib/store'

interface LaunchParamsLike {
  files?: FileList | File[]
}
interface LaunchQueueLike {
  setConsumer(consumer: (params: LaunchParamsLike) => void | Promise<void>): void
}

// Must match the service worker's inbox cache name (public/sw.js).
const SHARE_INBOX_CACHE = 'sow-share-inbox-v1'

// One consumer and one param read per page load, however often React
// mounts this component (StrictMode double-mounts in dev).
let consumed = false

function navigateToTool(appId: string) {
  const view = usePlatform.getState().view
  // Already on the target tool (the share-target redirect lands on /share
  // directly): cleaning the query is enough — pushing a second history
  // entry for the same view would trap the back button.
  if (view.name === 'app' && view.appId === appId) return
  usePlatform.getState().openApp(appId)
}

function cleanSharedQuery() {
  if (window.location.search) {
    window.history.replaceState(null, '', window.location.pathname)
  }
}

/**
 * Read the shared files out of the service worker's cache slot, then
 * delete the slot — read-once by contract ("the slot is deleted on read").
 * A missing or unreadable slot returns []: the share degrades to an empty
 * Share page instead of an error pretending files are coming.
 */
async function claimSharedFiles(token: string): Promise<File[]> {
  const cache = await caches.open(SHARE_INBOX_CACHE)
  const manifest = await cache.match('/share-inbox/' + token)
  if (!manifest) return []
  const meta = (await manifest.json().catch(() => null)) as { n?: number } | null
  const count =
    meta && typeof meta.n === 'number' && Number.isFinite(meta.n) ? Math.max(0, Math.floor(meta.n)) : 0
  const files: File[] = []
  for (let i = 0; i < count; i++) {
    const res = await cache.match('/share-inbox/' + token + '/' + i)
    if (!res) continue
    const buf = await res.arrayBuffer()
    files.push(
      new File([buf], res.headers.get('x-sow-name') || 'shared', {
        type: res.headers.get('x-sow-type') || 'application/octet-stream',
      }),
    )
  }
  const keys = await cache.keys()
  const prefix = '/share-inbox/' + token
  for (const req of keys) {
    const path = new URL(req.url).pathname
    if (path === prefix || path.startsWith(prefix + '/')) await cache.delete(req)
  }
  return files
}

async function consumeUrlIntent() {
  const params = new URLSearchParams(window.location.search)
  const token = params.get('shared')
  const title = params.get('title')
  const text = params.get('text')
  const url = params.get('url')
  if (!token && !title && !text && !url) return

  if (token) {
    let files: File[] = []
    try {
      files = await claimSharedFiles(token)
    } catch {
      files = []
    }
    if (files.length) setIncoming({ files, token })
    navigateToTool('share')
    // Cleaned last and either way: a reload or a back press must never
    // replay a hand-off whose slot is already gone.
    cleanSharedQuery()
    return
  }

  const payload: { text?: string; title?: string; url?: string } = {}
  if (text) payload.text = text
  if (title) payload.title = title
  if (url) payload.url = url
  if (payload.text || payload.title || payload.url) setIncoming(payload)
  navigateToTool('share')
  cleanSharedQuery()
}

export default function LaunchIntent() {
  useEffect(() => {
    if (consumed) return
    consumed = true

    // PWA file launch. Type-guarded: window.launchQueue exists only where
    // the Launch Handler API does (Chromium). The consumer fires when the
    // OS opens the app with files — after the shell's URL boot has settled,
    // so the navigation below wins.
    const queue = (window as Window & { launchQueue?: LaunchQueueLike }).launchQueue
    if (queue && typeof queue.setConsumer === 'function') {
      queue.setConsumer(async (params) => {
        const list = params?.files
        const files = list ? Array.from(list) : []
        if (!files.length) return
        const app = appForFile(files[0])
        // No tool claims this type today: the launch is ignored rather than
        // walking somewhere that cannot open the file.
        if (!app) return
        setIncoming({ files })
        navigateToTool(app.id)
      })
    }

    // Share hand-off via query params (?shared=<token> or title/text/url).
    void consumeUrlIntent()
  }, [])

  return null
}
