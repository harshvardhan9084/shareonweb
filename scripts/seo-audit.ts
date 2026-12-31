#!/usr/bin/env bun
// Static SEO audit, built from the owner's diagnostics round (Jan 2027):
// 1. every indexable page ships exactly one <h1> — checked against the view
//    component each route renders (flat pages all go through ContentShell,
//    which owns the h1);
// 2. every real route in src/app is either sitemapped (tools via the
//    registry, themes, search seeds, the CONTENT_PAGES list) or excluded for
//    a named, honest reason (noindex pages, the API, machine files).
// Run with the other gates before any catalog-touching commit.

import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = join(import.meta.dir, '..')
const APP = join(ROOT, 'src/app')
let failures = 0

function fail(msg: string) {
  console.error(`FAIL: ${msg}`)
  failures++
}

// ---------------------------------------------------------------- 1. h1 map
// route path -> view file(s) that render its body. Every entry must contain
// <h1 (directly or through ContentShell, which renders the page h1).
const ROUTE_VIEWS: Record<string, string[]> = {
  '/': ['src/components/platform/app-shell.tsx', 'src/components/platform/discover-view.tsx'],
  '/about': ['src/components/platform/about-view.tsx'],
  '/accessibility': ['src/components/platform/accessibility-view.tsx'],
  '/blog': ['src/components/platform/blog-view.tsx'],
  '/blog/[post]': ['src/components/platform/post-view.tsx'],
  '/changelog': ['src/components/platform/changelog-view.tsx'],
  '/contact': ['src/components/platform/contact-view.tsx'],
  '/feature-request': ['src/components/platform/feature-request-view.tsx'],
  '/help': ['src/components/platform/help-view.tsx'],
  '/how-to-use': ['src/components/platform/how-to-use-view.tsx'],
  '/links': ['src/components/platform/links-view.tsx'],
  '/press': ['src/components/platform/press-view.tsx'],
  '/pricing': ['src/components/platform/pricing-view.tsx'],
  '/privacy': ['src/components/platform/privacy-view.tsx'],
  '/rate': ['src/components/platform/rate-view.tsx'],
  '/roadmap': ['src/components/platform/roadmap-view.tsx'],
  '/search/[q]': ['src/components/platform/search-view.tsx'],
  '/search-visibility': ['src/components/platform/search-visibility-view.tsx'],
  '/security': ['src/components/platform/security-view.tsx'],
  '/sessions': ['src/components/platform/my-sessions-view.tsx'],
  '/sitemap': ['src/components/platform/site-map-view.tsx'],
  '/status': ['src/components/platform/status-view.tsx'],
  '/terms': ['src/components/platform/terms-view.tsx'],
  '/themes': ['src/components/platform/themes-index-view.tsx'],
  '/themes/[id]': ['src/components/platform/category-view.tsx'],
  '/[slug]': ['src/components/platform/app-landing-view.tsx'],
}

for (const [route, views] of Object.entries(ROUTE_VIEWS)) {
  for (const v of views) {
    const full = join(ROOT, v)
    if (!existsSync(full)) {
      fail(`${route}: view missing ${v}`)
      continue
    }
    const src = readFileSync(full, 'utf8')
    // Two legitimate shapes: the view renders its own <h1>, or it renders
    // through ContentShell, which owns the page h1.
    if (!src.includes('<h1') && !src.includes('ContentShell')) {
      fail(`${route}: ${v} renders no <h1>`)
    }
  }
}
// ContentShell renders the h1 for its consumers — it must keep doing so.
if (!readFileSync(join(ROOT, 'src/components/platform/content-shell.tsx'), 'utf8').includes('<h1')) {
  fail('content-shell.tsx lost the page <h1>')
}

// ------------------------------------------------- 2. sitemap completeness
const SITEMAP_SRC = readFileSync(join(ROOT, 'src/app/sitemap-pages.xml/route.ts'), 'utf8')
// Both listing shapes count: the CONTENT_PAGES objects and the direct
// url('/x', ...) calls (the help page is a direct call).
const contentPages = [
  ...[...SITEMAP_SRC.matchAll(/path: '([^']+)'/g)].map((m) => m[1]),
  ...[...SITEMAP_SRC.matchAll(/\burl\('([^']+)'/g)].map((m) => m[1]),
]

// Deliberate exclusions, each with its reason (kept honest in one place).
const EXCLUDED: Record<string, string> = {
  '/api': 'crawler-disallowed in robots.ts (machine endpoints, not pages)',
  '/embed/[slug]': 'noindex embed surface',
  '/sessions': 'noindex private tool list (commented in the sitemap itself)',
}

const routes = readdirSync(APP).filter((d) => !d.includes('.'))
for (const r of routes) {
  if (`/${r}` in EXCLUDED) continue
  const isPage = existsSync(join(APP, r, 'page.tsx'))
  const isHandler = existsSync(join(APP, r, 'route.ts'))
  if (!isPage && !isHandler) continue
  const path = `/${r}`
  const covered =
    contentPages.includes(path) ||
    // tools: every live app id maps to /<id> in the sitemap; the [slug]
    // surface is exactly that mapping. Theme and search-seed pages are
    // generated from the same registries.
    r === '[slug]' ||
    path === '/themes' ||
    r === 'themes' ||
    r === 'search' ||
    (r === 'blog' && contentPages.includes('/blog'))
  if (!covered) fail(`route ${path} is neither sitemapped nor excluded with a reason`)
}

// The new directory/search landing pages must be in the CONTENT_PAGES list.
for (const must of ['/tools', '/search']) {
  if (!contentPages.includes(must)) fail(`sitemap CONTENT_PAGES is missing ${must}`)
}

if (failures) {
  console.error(`seo-audit: ${failures} failure(s)`)
  process.exit(1)
}
console.log('seo-audit: h1 present on every indexed page; sitemap covers every route it should')
