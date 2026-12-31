#!/usr/bin/env bun
// IndexNow submitter: pings the shared IndexNow endpoint (api.indexnow.org,
// which fans out to Bing, Seznam, Yandex and the rest) so search engines
// pick up changed pages without waiting for the next organic crawl.
//
// The protocol needs a key file hosted at the site root: public/<key>.txt
// already ships in the repo, so https://shareonweb.vercel.app/<key>.txt
// verifies as soon as the deploy carrying it is live.
//
// Usage (run AFTER the deploy carrying this file is live — the endpoint
// fetches the key file from the live site before accepting a ping):
//   bun scripts/indexnow-submit.ts                      # the default set
//   bun scripts/indexnow-submit.ts /share /zip /call    # specific paths
//
// The default set is the high-signal pages: home, the theme shelf and every
// theme page, the changelog and the blog index. Tool pages need no ping —
// they are all in sitemap-pages.xml, which engines read on their own.
// This script never runs in CI: IndexNow is a post-deploy nudge, not a gate.

import { SITE_URL } from '../src/lib/site'
import { CATEGORIES } from '../src/lib/registry'

async function loadKey(): Promise<string> {
  // The key file name IS the key; read the repo's public dir for the single
  // hex file so the script never duplicates the key in two places.
  const fs = await import('node:fs')
  const path = await import('node:path')
  const pub = path.join(import.meta.dir, '..', 'public')
  const candidates = fs.readdirSync(pub).filter((f) => /^[0-9a-f]{32}\.txt$/.test(f))
  if (candidates.length !== 1) {
    console.error(`expected exactly one IndexNow key file in public/, found: ${candidates.join(', ') || 'none'}`)
    process.exit(1)
  }
  return candidates[0].replace(/\.txt$/, '')
}

async function main() {
  const key = await loadKey()
  const host = new URL(SITE_URL).host
  const argPaths = process.argv.slice(2)
  const paths =
    argPaths.length > 0
      ? argPaths
      : [
          '/',
          '/themes',
          '/changelog',
          '/blog',
          '/tools',
          ...CATEGORIES.map((c) => `/themes/${c.id}`),
        ]
  const keyLocation = `${SITE_URL}/${key}.txt`
  const body = { host, key, keyLocation, urlList: paths.map((p) => `${SITE_URL}${p}`) }

  const res = await fetch('https://api.indexnow.org/IndexNow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(body),
  })
  // 200/202 accepted; 400 bad key, 403 key file not reachable (deploy not
  // live yet), 422 urls not owned, 429 too fast.
  if (res.ok) {
    console.log(`IndexNow accepted ${paths.length} urls for ${host} (key ${key.slice(0, 8)}…)`)
  } else {
    console.error(`IndexNow returned ${res.status} ${res.statusText}`)
    console.error('403 usually means the key file is not live yet — deploy first, then rerun.')
    process.exit(1)
  }
}

void main()
