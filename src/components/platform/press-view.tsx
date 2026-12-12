'use client'

// /press — the brand kit, quoting the permanent palette exactly. The swatch
// blocks below are the one place inline background colors are allowed: they
// ARE the palette being displayed. The source of truth for every color and
// font in the app is src/app/tokens.css — nothing here redefines anything.
// No "featured in" logos and no press quotes: none exist yet, and this page
// does not invent them.

import { ContentShell, ProseH2, ProseP, ProseUL, ProseMeta } from '@/components/platform/content-shell'
import { SITE_RELATED } from '@/lib/related-links'
import { usePlatform } from '@/lib/store'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { BrandMark } from '@/components/platform/app-icon'
import { Download, FileText } from 'lucide-react'

// Swatch data — display values only; tokens.css is the source of truth.
// `ink` picks the readable text color for each block (dark text on light
// swatches, light text on dark ones).
const PALETTE: {
  name: string
  value: string
  role: string
  background: string
  ink: 'dark' | 'light'
}[] = [
  {
    name: 'Signal Green',
    value: '#00866d · oklch(0.553 0.106 173.5)',
    role: 'The one green — primary actions, links, focus, status, the mark’s connectors, the wordmark, the browser theme color',
    background: '#00866d',
    ink: 'light',
  },
  {
    name: 'Pool Cyan',
    value: '#079fc2 · oklch(0.651 0.118 221.1)',
    role: 'The mark’s share nodes and cyan data accents',
    background: '#079fc2',
    ink: 'dark',
  },
  {
    name: 'Mist Tint',
    value: '#f2f9fb',
    role: 'Icon tiles and OG background',
    background: '#f2f9fb',
    ink: 'dark',
  },
  {
    name: 'Paper Light',
    value: 'oklch(0.977 0.008 173)',
    role: 'Tinted neutral surfaces — never pure white',
    background: 'oklch(0.977 0.008 173)',
    ink: 'dark',
  },
  {
    name: 'Paper Dark',
    value: 'oklch(0.16 0.012 173)',
    role: 'Tinted neutral surfaces — never pure black',
    background: 'oklch(0.16 0.012 173)',
    ink: 'light',
  },
  {
    name: 'Caution Amber',
    value: 'oklch(0.769 0.188 70.08)',
    role: 'Caution and warning states',
    background: 'oklch(0.769 0.188 70.08)',
    ink: 'dark',
  },
  {
    name: 'Alert Red',
    value: 'oklch(0.577 0.245 27.325)',
    role: 'Destructive actions and alerts',
    background: 'oklch(0.577 0.245 27.325)',
    ink: 'light',
  },
]

const SWATCH_INK = {
  dark: 'oklch(0.215 0.017 173)',
  light: 'oklch(0.985 0.004 173)',
} as const

// The mark at its three working sizes, plus the mono variant. 64/40/24 px.
const SIZES = [
  { className: 'size-16', px: 64 },
  { className: 'size-10', px: 40 },
  { className: 'size-6', px: 24 },
]

// Real files in public/ — same origin, so a plain anchor with download.
const FILES = [
  { href: '/logo.svg', label: 'logo.svg', desc: 'Full logo, SVG' },
  { href: '/icon.svg', label: 'icon.svg', desc: 'App icon, SVG' },
  { href: '/favicon.svg', label: 'favicon.svg', desc: 'Favicon, SVG' },
]

const TYPE: { face: string; role: string; className: string }[] = [
  { face: 'Bricolage Grotesque', role: 'Display — headings and the wordmark', className: 'font-display text-xl font-semibold tracking-[-0.01em]' },
  { face: 'Hanken Grotesk', role: 'Body — everything you read', className: 'text-xl' },
  { face: 'Geist Mono', role: 'Codes — session codes, figures, keys', className: 'font-mono text-xl' },
]

export function PressView() {
  const navigate = usePlatform((s) => s.navigate)

  return (
    <ContentShell
      related={SITE_RELATED["press"]}
      eyebrow="Press kit"
      title="The palette, the mark, the name, the type"
      description="Everything needed to write about ShareOnWeb or embed it in a screenshot: the permanent palette with exact values, the mark at working sizes with downloads, the name rules, and the typefaces. All of it matches what the product actually renders."
    >
      <div className="space-y-4">
        <ProseH2>The palette</ProseH2>
        <ProseP>
          The permanent palette, locked in the design tokens and deduplicated:
          one green, one cyan, one cyan-family tint, one tinted paper family,
          one amber, one red. Six color families, seven swatches, no
          look-alikes — every color the product renders resolves into exactly
          one of them. Dark mode brightens within the same hues for contrast;
          the values below are the light-mode source.
        </ProseP>
        <div className="grid gap-3 sm:grid-cols-2">
          {PALETTE.map((swatch) => (
            <div key={swatch.name} className="overflow-hidden rounded-xl border bg-card">
              <div
                className="flex h-24 items-end justify-between gap-2 p-3"
                style={{ background: swatch.background, color: SWATCH_INK[swatch.ink] }}
              >
                <span className="text-sm font-semibold">{swatch.name}</span>
                <span className="max-w-[60%] text-right font-mono text-[11px] leading-tight">
                  {swatch.value}
                </span>
              </div>
              <p className="px-4 py-2.5 text-xs leading-relaxed text-muted-foreground">
                {swatch.role}
              </p>
            </div>
          ))}
        </div>
        <ProseMeta>
          Source of truth: <span className="font-mono">src/app/tokens.css</span> — the
          swatches above quote it, they do not redefine it. UI chrome reads the same
          file through theme utilities.
        </ProseMeta>
      </div>

      <div className="space-y-4">
        <ProseH2>The mark</ProseH2>
        <ProseP>
          Six share nodes and a central hub, joined by double lines, form the
          S+W network; a globe sits at the very center — the nodes in Pool
          Cyan, the hub and lines in Signal Green. It is drawn inline in the
          app, so the favicon, the installed-app icon and the in-app mark are
          the same drawing.
        </ProseP>
        {/* Inline backgrounds here are the palette itself (Mist Tint tile) being
            displayed; every other surface uses tokens. */}
        <div
          className="flex flex-wrap items-end gap-6 rounded-xl border p-6"
          style={{ background: '#f2f9fb' }}
        >
          {SIZES.map((s) => (
            <div key={s.px} className="flex flex-col items-center gap-2">
              <BrandMark className={s.className} />
              <span className="font-mono text-[11px]" style={{ color: 'oklch(0.215 0.017 173)' }}>
                {s.px}px
              </span>
            </div>
          ))}
          <div className="flex flex-col items-center gap-2">
            <span className="flex size-16 items-center justify-center">
              <BrandMark variant="mono" className="size-16" />
            </span>
            <span className="font-mono text-[11px]" style={{ color: 'oklch(0.215 0.017 173)' }}>
              mono
            </span>
          </div>
        </div>
        <ProseUL
          items={[
            'Give the mark clear space of at least one node’s width on every side.',
            'Use the mono variant on colored or photographic backgrounds where the brand colors would fight.',
            'Do not recolor the nodes, thin the double lines, or place the mark inside another shape.',
          ]}
        />
        <div className="grid gap-2.5 sm:grid-cols-3">
          {FILES.map((file) => (
            <a
              key={file.href}
              href={file.href}
              download
              className="flex items-start gap-3 rounded-xl border bg-card p-4 transition-colors hover:bg-accent/60 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                <Download className="size-4.5 text-primary" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium">{file.label}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{file.desc}</span>
              </span>
            </a>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <ProseH2>The name</ProseH2>
        <ProseP>
          The name is written as one word, capital S and capital W:{' '}
          <span className="font-semibold text-foreground">ShareOnWeb</span>. The
          name is the description: sharing, on the web, between your own devices.
        </ProseP>
        <ProseUL
          items={[
            'Never split it: “Share On Web” and “ShareOnWeb.com”-style stylings are wrong; the product has no other spelling.',
            'In sentences it keeps its capitals: “ShareOnWeb runs the tools on your device.”',
            'URLs and the repository stay lowercase, as domains are: shareonweb.vercel.app.',
            'First mention can be expanded once — “ShareOnWeb, a collection of browser tools” — after that the name stands alone.',
          ]}
        />
      </div>

      <div className="space-y-4">
        <ProseH2>The type</ProseH2>
        <ProseP>
          Three faces, three jobs. All are Google Fonts released under the SIL
          Open Font License, so screenshots, articles and forks can use them
          freely.
        </ProseP>
        <ul className="divide-y overflow-hidden rounded-xl border bg-card">
          {TYPE.map((t) => (
            <li key={t.face} className="flex flex-wrap items-baseline justify-between gap-2 px-4 py-3.5">
              <span className={t.className}>{t.face}</span>
              <span className="text-xs text-muted-foreground">{t.role}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-4">
        <ProseH2>About the builder</ProseH2>
        <ProseP>
          ShareOnWeb is built and run by Harsh Vardhan, an independent developer in India —
          the GitHub profile and the public repo carry every commit. His other product is
          <a
            href="https://repeatrank.com"
            target="_blank"
            rel="noopener noreferrer"
            className="ml-1 font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
          >
            Repeat Rank
          </a>
          , an AKTU previous-year-question ranker with an AI teacher for B.Tech, B.Pharm,
          MBA and MCA students.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2>Press contact</ProseH2>
        <ProseP>
          Questions before you publish — or a correction to send? The builder
          answers everything personally; there is no press desk in front of that
          inbox.
        </ProseP>
        <div className="flex flex-wrap gap-2.5">
          <a
            {...spaAnchorProps('/contact', () => navigate({ name: 'contact' }))}
            className="inline-flex items-center gap-2 rounded-xl border bg-card px-4 py-3 text-sm font-medium transition-colors hover:bg-accent/60 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none"
          >
            <FileText className="size-4 text-primary" aria-hidden="true" /> Contact the builder
          </a>
        </div>
      </div>

      <ProseMeta>
        There are no “featured in” logos or press quotes on this page, because
        there is no coverage to quote yet. When there is, it will be listed with
        links, not invented.
      </ProseMeta>
    </ContentShell>
  )
}
