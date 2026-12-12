import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { AppShell } from '@/components/platform/app-shell'
import { APP_ALIASES, APPS, getCategory, getTopApp, getVariant } from '@/lib/registry'
import { CODE_PATH_RE, normalizeCode } from '@/lib/code'
import { SITE_URL, SITE_NAME } from '@/lib/site'
import { appMeta, defaultFaqsFor } from '@/lib/seo'
import { SITE_FEED_ALTERNATE_TYPES } from '@/lib/seo-pages'

// One dynamic segment resolves the shared namespace:
//   /share       -> the Share tool page (statically generated, indexable)
//   /beam,/drop  -> variant deep links: the merged tool with that mode open
//                   (canonical still points at the tool page)
//   /7K2T29      -> a session path (private, never indexed, client-hydrated)
//   /garbage     -> a real 404
// Static tool routes take precedence; session paths render dynamically.

type Params = Promise<{ slug: string }>

const CATEGORY_SCHEMA: Record<string, string> = {
  live: 'CommunicationApplication',
  ai: 'UtilitiesApplication',
  pdf: 'UtilitiesApplication',
  images: 'MultimediaApplication',
  video: 'MultimediaApplication',
  audio: 'MultimediaApplication',
  documents: 'UtilitiesApplication',
  viewers: 'UtilitiesApplication',
  data: 'DeveloperApplication',
  developer: 'DeveloperApplication',
  design: 'DesignApplication',
  text: 'UtilitiesApplication',
  converters: 'UtilitiesApplication',
  calculators: 'UtilitiesApplication',
  security: 'SecurityApplication',
  codes: 'UtilitiesApplication',
  business: 'BusinessApplication',
  everyday: 'UtilitiesApplication',
}

export const dynamicParams = true

export function generateStaticParams(): Array<{ slug: string }> {
  return APPS.filter((a) => a.status === 'live').map((a) => ({ slug: a.id }))
}

function toolJsonLd(appId: string): string {
  const app = getTopApp(appId)!
  const category = getCategory(app.category)
  const url = `${SITE_URL}/${app.id}`
  const faqs = defaultFaqsFor(app)
  const graph: Array<Record<string, unknown>> = [
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'ShareOnWeb', item: `${SITE_URL}/` },
        {
          '@type': 'ListItem',
          position: 2,
          name: category.label,
          // The category id IS the theme id — the real hub lives at
          // /themes/<id> (themes/[id] routes over the same CATEGORIES list),
          // so the breadcrumb points at the page that actually exists.
          item: `${SITE_URL}/themes/${app.category}`,
        },
        { '@type': 'ListItem', position: 3, name: app.name, item: url },
      ],
    },
    {
      '@type': 'WebApplication',
      '@id': `${url}#app`,
      name: app.name,
      url,
      applicationCategory: CATEGORY_SCHEMA[app.category] ?? 'UtilitiesApplication',
      operatingSystem: 'Any modern web browser',
      browserRequirements: 'Requires JavaScript',
      description: app.description,
      featureList: app.features,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      isPartOf: { '@id': `${SITE_URL}/#website` },
    },
    {
      // AEO speakable for the tool page itself: the h1 and the article lede
      // are written to stand alone (brand + what the tool does), so a voice
      // assistant or answer engine can quote them without extra context.
      '@type': 'WebPage',
      '@id': `${url}#page`,
      url,
      name: `${app.name} · ShareOnWeb`,
      description: app.tagline,
      isPartOf: { '@id': `${SITE_URL}/#website` },
      inLanguage: 'en',
      speakable: {
        '@type': 'SpeakableSpecification',
        cssSelector: ['h1', 'article'],
      },
    },
  ]
  if (app.howItWorks?.length) {
    graph.push({
      '@type': 'HowTo',
      name: `How ${app.name} works`,
      step: app.howItWorks.map((s, i) => ({
        '@type': 'HowToStep',
        position: i + 1,
        text: s,
      })),
    })
  }
  // FAQPage mirrors the Q&As the page shows on first paint (default mode +
  // tool level) — same source, same order, same dedupe (defaultFaqsFor).
  if (faqs.length) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${url}#faq`,
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    })
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })
}

/** Per-tool OG card if one has been generated, else the site card.
 *
 * Accepts candidates in priority order: a variant slug (e.g. "video-call")
 * first — sessions open under variant ids and 26 live-room variants carry
 * their own generated cards — then the resolved tool id. Session codes can
 * never collide with a card name: every card filename is a lowercase tool or
 * variant id, while codes are 6–8 characters drawn from an alphabet that
 * starts with a digit (see src/lib/code.ts), and none starts with a digit.
 */
function ogImageFor(...appIds: string[]): string {
  for (const appId of appIds) {
    try {
      if (existsSync(join(process.cwd(), 'public', 'og', `${appId}.png`))) {
        return `/og/${appId}.png`
      }
    } catch {
      // fall through to the next candidate
    }
  }
  return '/og.png'
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params
  const app = getTopApp(slug)

  if (app && app.status === 'live') {
    const meta = appMeta(app)
    const url = `${SITE_URL}/${app.id}`
    // A variant URL (/video-call, /quick-pair) shows its own card when one
    // was generated for it; the tool URL and unmatched slugs keep the tool
    // card, falling back to the site card. Lowercase first: card filenames
    // are lowercase ids while a path may arrive mixed-case.
    const og = ogImageFor(slug.toLowerCase(), app.id)
    return {
      title: meta.title,
      description: meta.description,
      keywords: meta.keywords,
      alternates: { canonical: url, types: SITE_FEED_ALTERNATE_TYPES },
      openGraph: {
        title: meta.title,
        description: meta.description,
        siteName: SITE_NAME,
        type: 'website',
        url,
        locale: 'en_US',
        images: [
          {
            url: og,
            width: 1200,
            height: 630,
            alt: `${app.name} — ${app.tagline}`,
          },
        ],
      },
      twitter: {
        card: 'summary_large_image',
        title: meta.title,
        description: meta.description,
        images: [og],
      },
    }
  }

  // Variant deep links (/video-call, /quick-pair): the merged tool's modes
  // are addressable. The canonical stays on the tool page — one indexable
  // URL per tool, so the deep link is a UX address, not an SEO entry — but
  // the title, description and OG card describe the mode the visitor asked
  // for, and the mode's own generated card is served when one exists.
  const lowerSlug = slug.toLowerCase()
  const variantInfo = getVariant(lowerSlug)
  if (variantInfo && variantInfo.app.status === 'live') {
    const { app, variant } = variantInfo
    const toolMeta = appMeta(app)
    const SUFFIX = ' · ShareOnWeb'
    const name = variant.name
    // Same ≤70-char SERP seatbelt as appMeta: trim to the last whole word,
    // never mid-word.
    const title =
      name.length + SUFFIX.length <= 70
        ? `${name}${SUFFIX}`
        : `${name.slice(0, 70 - SUFFIX.length).replace(/\s+\S*$/, '').trimEnd()}${SUFFIX}`
    // The variant's tagline carries the what; the suffix carries the
    // who/where/how-much, mirroring appMeta's description grammar. Session
    // modes transit the relay, so the claim is "nothing stored", never
    // "runs entirely in your browser".
    const description =
      variant.tagline.length + 68 <= 158
        ? `${variant.tagline} Free on ShareOnWeb — no account, nothing stored beyond the session.`
        : variant.tagline
    const url = `${SITE_URL}/${app.id}`
    const og = ogImageFor(lowerSlug, app.id)
    return {
      title,
      description,
      keywords: toolMeta.keywords,
      alternates: { canonical: url, types: SITE_FEED_ALTERNATE_TYPES },
      openGraph: {
        title,
        description,
        siteName: SITE_NAME,
        type: 'website',
        url,
        locale: 'en_US',
        images: [
          {
            url: og,
            width: 1200,
            height: 630,
            alt: `${variant.name} — ${app.name}`,
          },
        ],
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
        images: [og],
      },
    }
  }

  // Session deep links are private and ephemeral — never indexed.
  if (CODE_PATH_RE.test(slug.toUpperCase())) {
    return {
      title: 'Join a ShareOnWeb session',
      robots: { index: false, follow: false },
      // Same canonical:null suppression as the unknown-slug branch below —
      // the layout's home canonical must not leak onto a session path.
      alternates: { canonical: null },
    }
  }

  // Unknown slug: the 404 renders via notFound() below. Without metadata it
  // would inherit the home title and a canonical to "/" — a soft-404 that
  // tells crawlers the junk URL IS the homepage. So: noindex, no canonical.
  // R33 6-d finding 2: noindex alone was not enough — the layout's default
  // `alternates: { canonical: "/" }` merged in whenever this return omitted
  // `alternates`. canonical:null (typed `null | string | URL | …` in Next 16)
  // overrides the whole alternates object and suppresses the link tag.
  return {
    title: 'Page not found · ShareOnWeb',
    robots: { index: false, follow: false },
    alternates: { canonical: null },
  }
}

export default async function Page({ params }: { params: Params }) {
  const { slug } = await params

  // Case-insensitive canonicalization: /Beam -> /beam.
  const lower = slug.toLowerCase()
  if (slug !== lower && getTopApp(lower)) redirect(`/${lower}`)

  const app = getTopApp(lower)
  if (app) {
    if (app.status !== 'live') notFound()
    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: toolJsonLd(app.id) }}
        />
        <AppShell initialView={{ name: 'app', appId: app.id }} />
      </>
    )
  }

  // Variant deep links (/drop, /video-call, /quick-pair): render the merged
  // tool with that mode selected — every mode keeps an addressable URL while
  // the canonical stays on the tool page (see generateMetadata). A variant
  // of a non-live tool has nothing to open, so it goes straight to the 404
  // the tool page would render anyway.
  if (APP_ALIASES[lower]) {
    const parent = getTopApp(APP_ALIASES[lower])
    if (parent && parent.status === 'live') {
      return <AppShell initialView={{ name: 'app', appId: lower }} />
    }
    notFound()
  }

  // A session path: the shell hydrates it against the session API and shows
  // an honest dead-end if it does not resolve.
  if (CODE_PATH_RE.test(slug.toUpperCase())) {
    return <AppShell initialView={{ name: 'session', code: normalizeCode(slug) }} />
  }

  // R29 (owner): a not-so-exact slug typed into the address bar becomes an
  // in-site search, not a dead end — /cleint-fast lands on the results page
  // for "cleint fast", which ranks the closest tools by similarity. The
  // slug is sanitized to the shape /search accepts (lowercase alphanumerics
  // and single dashes); if nothing usable remains, the real 404 stands.
  const searchSlug = lower
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
  if (/^[a-z0-9](-?[a-z0-9])*$/i.test(searchSlug)) {
    redirect(`/search/${searchSlug}`)
  }

  notFound()
}
