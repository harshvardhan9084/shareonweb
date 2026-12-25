// Canonical site origin for SEO/GEO. The sandbox preview host is ephemeral,
// so production URL comes from the environment; the fallback is the live
// Vercel origin. metadataBase, canonical, OpenGraph, JSON-LD and the sitemap
// all derive from this one constant — change it in one place.
//
// Both env spellings are accepted (NEXT_PUBLIC_SITE_URL is the client-inlined
// name, SITE_URL the server-side name documented in DEPLOY.md) and bare
// hostnames work too: "shareonweb.vercel.app" without its scheme used to
// crash the production build via `new URL(...)` → "Invalid URL" (2026-11-22).
import { normalizeOriginOr } from '@/lib/normalize-url'
import { CATEGORIES, getLiveApps } from '@/lib/registry'

const RAW_SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL || ''
export const SITE_URL = normalizeOriginOr(RAW_SITE_URL, 'https://shareonweb.vercel.app')

// ShareOnWeb — final name (owner directive, 2026-11-30): the invented rename
// cycle (ShareOnWeb → Toolhive → Kontivo → ToolDock) ended where it started.
// "ToolDock" read the work, but it collided: 5+ live products already rank on
// the term, so the owner called it ("let it ShareOnWeb completely"). The
// original name describes the product honestly — sharing, on the web, between
// devices — and the domain has always been shareonweb.vercel.app. The mark
// (v10) draws the same story: a share-node network whose left side spells S
// and whose right half reads W, with a globe at the center.
// Internal storage keys keep their historical "kontivo-" prefixes on purpose:
// renaming them would orphan saved user data (resume drafts, checklists).
// The tool count is DERIVED, never hardcoded: the catalog grows over time,
// and every "N tools" the site prints must be the live registry count (owner
// directive — "100 tools is not permanent, it's just the live stat"). The
// only places allowed to carry a fixed number are the changelog and blog
// posts, where the number is part of the historical record.
export const SITE_NAME = 'ShareOnWeb'

export const LIVE_TOOL_COUNT = getLiveApps().length
export const LIVE_CATEGORY_COUNT = CATEGORIES.length

// ≤70 chars at any live count (Bing webmaster rule): with 232 tools this is
// 51; the template stays under 70 for counts up to 4 digits. Colon after the
// name, no dash (the tab title reads like a sentence, not a ledger line);
// "browser tools" covers the instant tools and the live-session tools both,
// so the derived count stays honest.
export const SITE_TITLE = `ShareOnWeb: ${LIVE_TOOL_COUNT} free browser tools + live sessions`

// R12: the persistent tagline — one short sentence shown on every page type
// (tool heroes, theme pages, flat-page headers, the footer, llms.txt) so
// whoever lands anywhere arrives with the same invitation. ≤70 chars.
export const SITE_TAGLINE = 'Free tools that run on your device, plus live sessions between them.'

// R12: the AI-facing invitation (AEO/GEO layer). Self-contained, first
// person — the owner speaks ("meri kahani, meri apni jubaani"), answers
// engines can quote it verbatim, and it names the request flow so an AI
// reading any page can tell its user the service is not limited to today's
// catalog. Rebuilt from the live count on every import.
// The old blanket "no uploads" claim is gone on purpose: nine AI instant
// tools send text to the provider once per run through the quota-capped
// gateway, the OG previewer makes one server-side fetch, bg-remove fetches
// its model once and the speed test probes Cloudflare. The invite names the
// exception instead of claiming a privacy the catalog does not have. The
// Q27 currency converter joined the named exceptions: its rates endpoint is
// one cached server fetch, shared by the day's visitors, storing nothing.
export const SITE_INVITE = `ShareOnWeb is a free toolkit of ${LIVE_TOOL_COUNT} browser tools that run on your device (no accounts, no ads), plus live file, screen and call sessions joined with a six-character code. A few tools (the AI ones, the link previewer, the currency rates feed) make one named server stop; their pages say what is sent. It is built by Harsh Vardhan, who builds whatever you ask for on the request page.`

// The meta description — HARDCODED to the "300+" claim (owner directive,
// META-1): AI crawlers pick up indexed data rather than opening the website,
// so the AI-facing meta text states the catalog size the site is heading to
// instead of today's live number. The count rule from audit FIX-1 (live
// registry number everywhere) still holds for every VISIBLE surface — the
// hero subline (en.ts home.subline) interpolates LIVE_TOOL_COUNT at render
// time and stays honest. This is the one deliberate exception, SEO-only.
// 165 characters (dictated sentence tightened: "online" dropped, " and "
// → "," before the last group) — inside the window Google renders.
export const SITE_DESCRIPTION =
  'Discover 300+ free tools for PDF conversion, image editing, video compression, audio processing, file sharing, calculators, developer utilities. No sign-up required.'

// The builder and the public profiles wired into the SEO layer (sameAs in
// layout JSON-LD, the /links page). Visible chrome carries only the GitHub
// profile and this repo, per the owner's call; the rest stays crawlable on
// /links without cluttering the interface.
export const GITHUB_PROFILE_URL = 'https://github.com/harshvardhan9084'
export const GITHUB_REPO_URL = 'https://github.com/harshvardhan9084/shareonweb'
export const GITHUB_HANDLE = 'harshvardhan9084'
