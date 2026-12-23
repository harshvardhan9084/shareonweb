'use client'

// Bio Page Builder — a Linktree-style one-pager that exports as ONE
// self-contained HTML file: the avatar rides inline as a data URL, the links
// are plain anchors with target="_blank" rel="noopener", and the output has
// zero JavaScript, so it works from GitHub Pages, Netlify, or straight off
// disk. The preview renders the very markup and stylesheet the export writes
// — one builder, two consumers, so what you see is what downloads. Storage
// is this browser only, under one localStorage key; nothing uploads.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Check, Copy, Download, ImagePlus, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import {
  PrivacyStrip,
  copyWithFeedback,
  downloadBlob,
  formatBytes,
  useFilePick,
} from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

type AccentKey = 'amber' | 'rose' | 'teal' | 'violet' | 'green' | 'orange'
type ModeKey = 'dark' | 'light'
type CornerKey = 'sharp' | 'rounded' | 'pill'
type FontKey = 'sans' | 'mono' | 'serif'

interface LinkItem {
  id: string
  label: string
  /** Stored exactly as typed; the https:// is added at export time, visibly. */
  url: string
}

interface BioData {
  name: string
  handle: string
  bio: string
  /** A data URL, never an upload. */
  avatar: string | null
  links: LinkItem[]
}

interface BioTheme {
  accent: AccentKey
  mode: ModeKey
  corner: CornerKey
  font: FontKey
}

interface StoredPage {
  data: BioData
  theme: BioTheme
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-biopage-v1'
const MAX_LINKS = 12
const MAX_AVATAR_MB = 2
const MAX_AVATAR_BYTES = MAX_AVATAR_MB * 1024 * 1024

// Six curated accents; no blue, no indigo — the catalog's own defaults stay
// out of the exported page's face. Amber is the tool's default accent.
const ACCENTS: ReadonlyArray<{ key: AccentKey; label: string; hex: string }> = [
  { key: 'amber', label: 'Amber', hex: '#f59e0b' },
  { key: 'rose', label: 'Rose', hex: '#f43f5e' },
  { key: 'teal', label: 'Teal', hex: '#14b8a6' },
  { key: 'violet', label: 'Violet', hex: '#8b5cf6' },
  { key: 'green', label: 'Green', hex: '#22c55e' },
  { key: 'orange', label: 'Orange', hex: '#f97316' },
]

const ACCENT_HEX: Record<AccentKey, string> = {
  amber: '#f59e0b',
  rose: '#f43f5e',
  teal: '#14b8a6',
  violet: '#8b5cf6',
  green: '#22c55e',
  orange: '#f97316',
}

const MODES: ReadonlyArray<{ key: ModeKey; name: string }> = [
  { key: 'dark', name: 'Dark' },
  { key: 'light', name: 'Light' },
]

const CORNERS: ReadonlyArray<{ key: CornerKey; name: string }> = [
  { key: 'sharp', name: 'Sharp' },
  { key: 'rounded', name: 'Rounded' },
  { key: 'pill', name: 'Pill' },
]

const FONTS: ReadonlyArray<{ key: FontKey; name: string }> = [
  { key: 'sans', name: 'Sans' },
  { key: 'mono', name: 'Mono' },
  { key: 'serif', name: 'Serif' },
]

const RADIUS: Record<CornerKey, string> = { sharp: '0px', rounded: '14px', pill: '999px' }

const EMPTY_PAGE: StoredPage = {
  data: { name: '', handle: '', bio: '', avatar: null, links: [] },
  theme: { accent: 'amber', mode: 'dark', corner: 'rounded', font: 'sans' },
}

// The preview's style scope: the same generated CSS, but rooted at an id so
// none of its rules can leak onto the tool page around the phone frame.
const PREVIEW_ROOT = 'bio-preview-scope'

// The sample's avatar is a tiny generated SVG data URL — it fills the avatar
// slot without shipping a photo.
const SAMPLE_AVATAR =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f59e0b"/><stop offset="1" stop-color="#b45309"/></linearGradient></defs><rect width="96" height="96" fill="url(#g)"/><circle cx="34" cy="32" r="13" fill="rgba(255,255,255,0.85)"/><path d="M0 72 Q30 52 52 70 T96 66 V96 H0 Z" fill="rgba(120,53,15,0.55)"/></svg>',
  )

function mkId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

// A photographer's page, and the "Print shop" link is stored WITHOUT a
// scheme on purpose — it demonstrates the https:// hint in the editor.
function samplePage(): StoredPage {
  return {
    data: {
      name: 'Marta Vieira',
      handle: '@marta.frame — photographer',
      bio: 'Documentary photography in Lisbon. Slow work, available light, prints twice a year, and a workshop when the mood is right.',
      avatar: SAMPLE_AVATAR,
      links: [
        { id: mkId(), label: 'Portfolio', url: 'https://marta.example.com/portfolio' },
        { id: mkId(), label: 'Print shop', url: 'marta.example.com/prints' },
        { id: mkId(), label: 'Instagram', url: 'https://instagram.com/marta.frame' },
        { id: mkId(), label: 'Workshop dates', url: 'https://marta.example.com/workshops' },
      ],
    },
    theme: { accent: 'amber', mode: 'dark', corner: 'rounded', font: 'sans' },
  }
}

// ---------- pure helpers (the export's engine) ----------

/** Escape a string for safe interpolation into HTML text AND attributes. */
function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** The URL as it will export: a bare domain gets https:// prepended, so an
 *  anchor never turns into a relative link that only works by accident. */
function normalizeUrl(raw: string): { url: string; applied: boolean } {
  const trimmed = raw.trim()
  if (!trimmed) return { url: '', applied: false }
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) return { url: trimmed, applied: false }
  return { url: `https://${trimmed}`, applied: true }
}

/** What a card prints under its label: the address, minus the machinery. */
function displayUrl(url: string): string {
  return url.replace(/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//, '').replace(/^mailto:/, '').replace(/^tel:/, '')
}

function rgba(hex: string, alpha: number): string {
  const n = hex.replace('#', '')
  const r = parseInt(n.slice(0, 2), 16)
  const g = parseInt(n.slice(2, 4), 16)
  const b = parseInt(n.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function fontStack(font: FontKey): string {
  if (font === 'mono') return 'ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace'
  if (font === 'serif') return 'ui-serif, Georgia, Cambria, "Times New Roman", serif'
  return '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
}

interface Palette {
  bg: string
  card: string
  text: string
  muted: string
}

function palette(mode: ModeKey): Palette {
  return mode === 'light'
    ? { bg: '#fafaf9', card: '#ffffff', text: '#1c1917', muted: '#78716c' }
    : { bg: '#111113', card: '#191a1d', text: '#f4f4f5', muted: '#a1a1aa' }
}

/** The page's stylesheet. `root` is the selector that plays the role of
 *  <body> — 'body' in the export, the preview scope's id here — and
 *  `allPrefix` scopes the universal box-sizing rule so the preview's rules
 *  cannot reach the tool page around the phone frame. */
function buildCss(theme: BioTheme, root: string, allPrefix = ''): string {
  const pal = palette(theme.mode)
  const accent = ACCENT_HEX[theme.accent]
  const r = RADIUS[theme.corner]
  const stack = fontStack(theme.font)
  return [
    `${allPrefix}*{box-sizing:border-box}`,
    `${root}{margin:0;padding:44px 22px;background:${pal.bg};color:${pal.text};font-family:${stack};-webkit-font-smoothing:antialiased}`,
    '.bp-wrap{max-width:420px;margin:0 auto;display:flex;flex-direction:column;align-items:center;text-align:center}',
    `.bp-avatar{width:96px;height:96px;border-radius:50%;object-fit:cover;border:2px solid ${accent};display:block}`,
    `.bp-avatar-letter{display:flex;align-items:center;justify-content:center;font-size:38px;font-weight:700;color:${accent};background:${rgba(accent, 0.14)}}`,
    '.bp-name{font-size:22px;font-weight:700;line-height:1.25;margin:18px 0 0;overflow-wrap:anywhere}',
    `.bp-handle{font-size:14px;margin:6px 0 0;color:${accent};overflow-wrap:anywhere}`,
    `.bp-bio{font-size:14px;line-height:1.65;margin:12px 0 0;color:${pal.muted};max-width:42ch;overflow-wrap:anywhere}`,
    '.bp-links{width:100%;margin:30px 0 0;display:flex;flex-direction:column;gap:12px}',
    `.bp-card{display:block;width:100%;padding:14px 18px;border:1px solid ${rgba(accent, 0.45)};border-radius:${r};background:${rgba(accent, 0.08)};color:${pal.text};text-decoration:none;text-align:center;transition:background-color 0.15s ease,border-color 0.15s ease}`,
    `.bp-card:hover{background:${rgba(accent, 0.16)};border-color:${accent}}`,
    `.bp-card:focus-visible{outline:2px solid ${accent};outline-offset:2px}`,
    '.bp-card-label{display:block;font-size:15px;font-weight:600;overflow-wrap:anywhere}',
    `.bp-card-url{display:block;margin-top:3px;font-size:12px;color:${pal.muted};overflow-wrap:anywhere}`,
    `.bp-footer{margin:44px 0 0;font-size:12px;color:${pal.muted}}`,
    `.bp-footer a{color:${pal.muted};text-decoration:underline;text-underline-offset:2px}`,
    `.bp-footer a:hover{color:${accent}}`,
  ].join('\n')
}

/** The body markup — the single source both the preview and the export
 *  render, so they cannot drift apart. Blank fields are left out; rows with
 *  no usable URL never become dead anchors. */
function buildBody(data: BioData): string {
  const parts: string[] = []
  const name = data.name.trim()
  if (data.avatar) {
    parts.push(
      `<img class="bp-avatar" src="${escapeHtml(data.avatar)}" alt="${escapeHtml(name ? `Avatar of ${name}` : 'Avatar')}" width="96" height="96">`,
    )
  } else if (name) {
    parts.push(`<div class="bp-avatar bp-avatar-letter" aria-hidden="true">${escapeHtml([...name][0] ?? '')}</div>`)
  }
  if (name) parts.push(`<h1 class="bp-name">${escapeHtml(name)}</h1>`)
  const handle = data.handle.trim()
  if (handle) parts.push(`<p class="bp-handle">${escapeHtml(handle)}</p>`)
  const bio = data.bio.trim()
  if (bio) parts.push(`<p class="bp-bio">${escapeHtml(bio).replace(/\n/g, '<br>')}</p>`)
  const cards = data.links
    .map((l) => ({ label: l.label.trim(), url: normalizeUrl(l.url).url }))
    .filter((l) => l.url !== '')
  if (cards.length > 0) {
    parts.push(
      '<nav class="bp-links" aria-label="Links">' +
        cards
          .map(
            (l) =>
              `<a class="bp-card" href="${escapeHtml(l.url)}" target="_blank" rel="noopener"><span class="bp-card-label">${escapeHtml(l.label || displayUrl(l.url))}</span><span class="bp-card-url">${escapeHtml(displayUrl(l.url))}</span></a>`,
          )
          .join('') +
        '</nav>',
    )
  }
  parts.push('<footer class="bp-footer">Built with <a href="https://shareonweb.vercel.app">ShareOnWeb</a></footer>')
  return `<main class="bp-wrap">${parts.join('\n')}</main>`
}

/** The full standalone document: doctype, inline style, inline avatar, the
 *  display name as the title, zero JavaScript. Opened from disk it behaves
 *  exactly as it does from a host. */
function buildDocument(page: StoredPage): string {
  const title = escapeHtml(page.data.name.trim() || 'Bio page')
  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${title}</title>`,
    '<style>',
    buildCss(page.theme, 'body'),
    '</style>',
    '</head>',
    '<body>',
    buildBody(page.data),
    '</body>',
    '</html>',
  ].join('\n')
}

/** Read the key back, the todo-tool's way: validate every field, drop what
 *  doesn't validate, and fall back to defaults — a corrupt or half-written
 *  key never becomes a broken page. */
function loadStored(): StoredPage | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const e = parsed as Record<string, unknown>
    const d = (typeof e.data === 'object' && e.data !== null && !Array.isArray(e.data) ? e.data : {}) as Record<string, unknown>
    const t = (typeof e.theme === 'object' && e.theme !== null && !Array.isArray(e.theme) ? e.theme : {}) as Record<string, unknown>
    const str = (v: unknown): string => (typeof v === 'string' ? v : '')
    const isAccent = (v: unknown): v is AccentKey =>
      v === 'amber' || v === 'rose' || v === 'teal' || v === 'violet' || v === 'green' || v === 'orange'
    const links: LinkItem[] = (Array.isArray(d.links) ? d.links : [])
      .filter(
        (l): l is Record<string, unknown> =>
          typeof l === 'object' && l !== null && typeof (l as Record<string, unknown>).url === 'string' && (l as Record<string, unknown>).url !== '',
      )
      .slice(0, MAX_LINKS)
      .map((l) => ({ id: str(l.id) || mkId(), label: str(l.label), url: str(l.url) }))
    return {
      data: {
        name: str(d.name),
        handle: str(d.handle),
        bio: str(d.bio),
        avatar: typeof d.avatar === 'string' && d.avatar !== '' ? d.avatar : null,
        links,
      },
      theme: {
        accent: isAccent(t.accent) ? t.accent : 'amber',
        mode: t.mode === 'light' ? 'light' : 'dark',
        corner: t.corner === 'sharp' || t.corner === 'pill' ? t.corner : 'rounded',
        font: t.font === 'mono' || t.font === 'serif' ? t.font : 'sans',
      },
    }
  } catch {
    return null
  }
}

// ---------- small components ----------

/** The theme's segmented choices, in the catalog's chip style — buttons with
 *  aria-pressed, not select dropdowns, so every state is visible at once. */
function ChoiceRow<K extends string>({ label, options, value, onChange }: {
  label: string
  options: ReadonlyArray<{ key: K; name: string }>
  value: K
  onChange: (key: K) => void
}) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-medium text-muted-foreground">{label}</p>
      <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button
            key={o.key}
            type="button"
            onClick={() => onChange(o.key)}
            aria-pressed={value === o.key}
            className={cn(
              'rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
              value === o.key ? 'border-primary bg-primary/10 text-primary' : 'bg-card text-foreground/80 hover:bg-muted/60',
            )}
          >
            {o.name}
          </button>
        ))}
      </div>
    </div>
  )
}

// ---------- the tool ----------

export function BioPageTool() {
  // Defaults on both server and client for the first render; the stored page
  // arrives after mount. Reading storage in the state initializer would
  // render a different first paint on each side, so it doesn't happen here.
  const [page, setPage] = useState<StoredPage>(EMPTY_PAGE)
  const [avatarError, setAvatarError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  // Set by Delete everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty page.
  const skipSaveRef = useRef(false)

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(page))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [page, loaded])

  // Load once after mount, via the house deferred probe (the project
  // planner's pattern): the empty first render is what keeps SSR and
  // hydration identical, and the setState moves into a timeout so it is
  // never synchronous inside the effect body.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) setPage(stored)
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const setData = (patch: Partial<BioData>) =>
    setPage((cur) => ({ ...cur, data: { ...cur.data, ...patch } }))

  const setTheme = (patch: Partial<BioTheme>) =>
    setPage((cur) => ({ ...cur, theme: { ...cur.theme, ...patch } }))

  const updateLink = (id: string, patch: Partial<Omit<LinkItem, 'id'>>) =>
    setData({ links: page.data.links.map((l) => (l.id === id ? { ...l, ...patch } : l)) })

  const removeLink = (id: string) => setData({ links: page.data.links.filter((l) => l.id !== id) })

  const moveLink = (id: string, dir: -1 | 1) => {
    const idx = page.data.links.findIndex((l) => l.id === id)
    const to = idx + dir
    if (idx < 0 || to < 0 || to >= page.data.links.length) return
    const next = [...page.data.links]
    ;[next[idx], next[to]] = [next[to], next[idx]]
    setData({ links: next })
  }

  const addLink = () => {
    if (page.data.links.length >= MAX_LINKS) return
    setData({ links: [...page.data.links, { id: mkId(), label: '', url: '' }] })
  }

  const onAvatar = useCallback((files: File[]) => {
    const picked = files[0]
    if (!picked) return
    setAvatarError(null)
    if (!picked.type.startsWith('image/')) {
      setAvatarError('That file is not an image — PNG, JPEG, WebP or GIF only.')
      return
    }
    if (picked.size > MAX_AVATAR_BYTES) {
      setAvatarError(
        `That image is ${formatBytes(picked.size)} — over the ${MAX_AVATAR_MB} MB cap. The avatar rides inside the exported file, so resize or compress it first.`,
      )
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const res = reader.result
      if (typeof res === 'string' && res.length > 0) {
        setData({ avatar: res })
      } else {
        setAvatarError('That file could not be read on this device.')
      }
    }
    reader.onerror = () => setAvatarError('That file could not be read on this device.')
    reader.readAsDataURL(picked)
  }, [])
  const avatarPick = useFilePick('image/*', false, false, onAvatar)

  const removeAvatar = () => {
    setAvatarError(null)
    setData({ avatar: null })
  }

  const wipeAll = () => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setPage(EMPTY_PAGE)
    setAvatarError(null)
  }

  // One builder, two consumers: the preview injects the same body markup and
  // the same stylesheet the document gets, only rooted at the scope id.
  const exportHtml = useMemo(() => buildDocument(page), [page])
  const previewHtml = useMemo(
    () => `<style>${buildCss(page.theme, `#${PREVIEW_ROOT}`, `#${PREVIEW_ROOT} `)}</style>${buildBody(page.data)}`,
    [page],
  )

  const links = page.data.links
  const atCap = links.length >= MAX_LINKS
  const hasContent =
    page.data.name.trim() !== '' ||
    page.data.handle.trim() !== '' ||
    page.data.bio.trim() !== '' ||
    page.data.avatar !== null ||
    links.length > 0
  const themeTouched =
    page.theme.accent !== EMPTY_PAGE.theme.accent ||
    page.theme.mode !== EMPTY_PAGE.theme.mode ||
    page.theme.corner !== EMPTY_PAGE.theme.corner ||
    page.theme.font !== EMPTY_PAGE.theme.font

  const downloadHtml = () => {
    try {
      downloadBlob(new Blob([exportHtml], { type: 'text/html;charset=utf-8' }), 'bio-page.html')
    } catch {
      toast.error('Could not build the download — try again')
    }
  }

  const copyHtml = async () => {
    const ok = await copyWithFeedback(exportHtml)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            setAvatarError(null)
            setPage(samplePage())
          }}
        >
          Fill a sample
        </Button>
        {(hasContent || themeTouched) && (
          <TwoStepClear
            question="Delete the page, its theme and the stored avatar from this browser?"
            confirmLabel="Delete"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="bio-clear"
            trigger={
              <>
                <Trash2 className="size-4" aria-hidden="true" /> Delete everything
              </>
            }
          />
        )}
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_390px]">
        <div className="space-y-4">
          <div className="rounded-xl border bg-card p-4" data-testid="bio-profile-form">
            <p className="text-xs font-medium text-muted-foreground">The person</p>
            <div className="mt-3 space-y-3">
              <div>
                <Label htmlFor="bio-name">Display name</Label>
                <Input
                  id="bio-name"
                  value={page.data.name}
                  onChange={(e) => setData({ name: e.target.value })}
                  placeholder="Marta Vieira"
                  maxLength={80}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="bio-handle">Handle or tagline</Label>
                <Input
                  id="bio-handle"
                  value={page.data.handle}
                  onChange={(e) => setData({ handle: e.target.value })}
                  placeholder="@marta.frame — photographer"
                  maxLength={80}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="bio-bio">Short bio</Label>
                <Textarea
                  id="bio-bio"
                  value={page.data.bio}
                  onChange={(e) => setData({ bio: e.target.value })}
                  placeholder="Two sentences is plenty."
                  rows={3}
                  maxLength={280}
                  className="mt-1.5"
                />
              </div>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Blank fields are left out of the exported file — including the page&apos;s &lt;title&gt;, which takes the display
              name.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">The avatar</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={avatarPick.pick}>
                <ImagePlus className="size-4" aria-hidden="true" /> Choose an image
              </Button>
              {page.data.avatar && (
                <Button type="button" variant="ghost" size="sm" className="text-muted-foreground" onClick={removeAvatar}>
                  <Trash2 className="size-4" aria-hidden="true" /> Remove
                </Button>
              )}
            </div>
            {page.data.avatar && (
              <div className="mt-3 flex items-center gap-3">
                <img src={page.data.avatar} alt="The avatar, as stored" className="size-16 rounded-full border object-cover" />
                <p className="text-xs text-muted-foreground">
                  Stored as a data URL — {formatBytes(page.data.avatar.length)} of HTML travels with every export.
                </p>
              </div>
            )}
            {avatarPick.input}
            {avatarError && (
              <p className="mt-3 text-xs text-destructive" aria-live="polite">
                {avatarError}
              </p>
            )}
            <p className="mt-3 text-xs text-muted-foreground">
              PNG, JPEG, WebP or GIF, up to {MAX_AVATAR_MB} MB. The image lives inside the exported file as a data URL, so a big
              avatar makes a big HTML file — nothing uploads.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="bio-links-list">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The links</p>
              <p className="text-xs tabular-nums text-muted-foreground">
                {links.length} of {MAX_LINKS}
              </p>
            </div>
            {links.length > 0 && (
              <div className="mt-3 space-y-3">
                {links.map((l, i) => {
                  const norm = normalizeUrl(l.url)
                  const name = l.label.trim() || `link ${i + 1}`
                  return (
                    <div key={l.id} className="rounded-lg border bg-background p-3">
                      <div className="flex items-start gap-2">
                        <div className="min-w-0 flex-1 space-y-2">
                          <Input
                            value={l.label}
                            onChange={(e) => updateLink(l.id, { label: e.target.value })}
                            placeholder="What the card says"
                            aria-label={`Text of ${name}`}
                            maxLength={60}
                            className="h-9 text-sm"
                          />
                          <Input
                            value={l.url}
                            onChange={(e) => updateLink(l.id, { url: e.target.value })}
                            placeholder="Where it goes (https://…)"
                            aria-label={`Address of ${name}`}
                            className="h-9 text-sm"
                          />
                          {norm.applied && (
                            <p className="text-xs text-muted-foreground">
                              No scheme typed — https:// is added on export: {norm.url}
                            </p>
                          )}
                        </div>
                        <div className="flex shrink-0 flex-col gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-8 text-muted-foreground"
                            aria-label={`Move ${name} up`}
                            disabled={i === 0}
                            onClick={() => moveLink(l.id, -1)}
                          >
                            <ArrowUp className="size-4" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-8 text-muted-foreground"
                            aria-label={`Move ${name} down`}
                            disabled={i === links.length - 1}
                            onClick={() => moveLink(l.id, 1)}
                          >
                            <ArrowDown className="size-4" aria-hidden="true" />
                          </Button>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-8 shrink-0 text-muted-foreground"
                          aria-label={`Remove ${name}`}
                          onClick={() => removeLink(l.id)}
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={addLink} disabled={atCap}>
                <Plus className="size-4" aria-hidden="true" /> Add a link
              </Button>
            </div>
            {atCap ? (
              <p className="mt-2 text-xs text-amber-600" aria-live="polite">
                {MAX_LINKS} links is the cap — a bio page wants the short list anyway.
              </p>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">
                Up to {MAX_LINKS} links. A row with no address doesn&apos;t export; a row with no text shows its address instead.
              </p>
            )}
          </div>

          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">The theme</p>
            <div className="mt-3 space-y-4">
              <div>
                <p className="mb-1.5 text-xs font-medium text-muted-foreground">Accent</p>
                <div role="group" aria-label="Accent color" className="flex flex-wrap gap-2">
                  {ACCENTS.map((a) => (
                    <button
                      key={a.key}
                      type="button"
                      onClick={() => setTheme({ accent: a.key })}
                      aria-pressed={page.theme.accent === a.key}
                      aria-label={`${a.label} accent`}
                      title={`${a.label} accent`}
                      style={{ backgroundColor: a.hex }}
                      className={cn(
                        'size-7 rounded-full border border-foreground/20 transition-shadow',
                        page.theme.accent === a.key && 'ring-2 ring-foreground/70 ring-offset-2 ring-offset-card',
                      )}
                    />
                  ))}
                </div>
              </div>
              <ChoiceRow label="Background" options={MODES} value={page.theme.mode} onChange={(key) => setTheme({ mode: key })} />
              <ChoiceRow label="Corners" options={CORNERS} value={page.theme.corner} onChange={(key) => setTheme({ corner: key })} />
              <ChoiceRow label="Typeface" options={FONTS} value={page.theme.font} onChange={(key) => setTheme({ font: key })} />
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Four fixed choices, not a CSS playground — the export writes exactly these values into its stylesheet.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="mx-auto w-full max-w-[390px]">
            <div data-testid="bio-preview" className="overflow-hidden rounded-3xl border bg-muted/40">
              <div id={PREVIEW_ROOT} style={{ minHeight: 560 }} dangerouslySetInnerHTML={{ __html: previewHtml }} />
            </div>
            <p className="mt-2 text-center text-xs text-muted-foreground">
              Live preview — the same markup and stylesheet the export writes, at phone width.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="bio-export">
            <p className="text-xs font-medium text-muted-foreground">The export</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={downloadHtml}>
                <Download className="size-4" aria-hidden="true" /> Download the HTML
              </Button>
              <Button type="button" variant="outline" onClick={copyHtml} aria-label="Copy the HTML">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy the HTML'}
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              bio-page.html — one self-contained file, zero JavaScript. Drop it on GitHub Pages, Netlify or any static host and
              it works; opened straight from disk too.
            </p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: the avatar is capped at {MAX_AVATAR_MB} MB because it travels inside the HTML, {MAX_LINKS} links is the
        cap because a bio page wants the short list, and this tool hosts nothing — you download a file and drop it on a host
        yourself. The preview and the export share one builder, so the page you look at is the page you get; its links open in a
        new tab with rel=&quot;noopener&quot;.
      </p>

      <PrivacyStrip detail="Your build persists in this browser's localStorage under the key kontivo-biopage-v1 — no account, no sync, no server; clear your browser data or press Delete everything and it is gone. The avatar lives in that same key as a data URL, so nothing uploads — the export copies it straight into the HTML file." />
    </div>
  )
}
