// The flat pages' "similar" links (R12) — one curated pool, three per page.
// Each note is written to stand alone (the SERP zero-context rule): a reader
// who lands on the box without the page above it still learns what the link
// is and why it matters. Icons are optional; these are text-first cards.

import type { RelatedEntry } from '@/components/platform/related-box'

const about: RelatedEntry = {
  href: '/about',
  label: 'About ShareOnWeb',
  note: 'Who builds this site and the story from 2023 to today, in my own words.',
}
const links: RelatedEntry = {
  href: '/links',
  label: 'My other projects',
  note: 'Strip, AKTU PYQ, Your Life Stats and everything else I have made public — introduced in my own words.',
}
const contact: RelatedEntry = {
  href: '/contact',
  label: 'Contact me',
  note: 'GitHub issues — the fastest way to reach the one person who builds all of this; Telegram lives on the links page.',
}
const security: RelatedEntry = {
  href: '/security',
  label: 'Security model',
  note: 'What ShareOnWeb touches, what it never sees, and how the on-device promise is enforced in code.',
}
const privacy: RelatedEntry = {
  href: '/privacy',
  label: 'Privacy policy',
  note: 'What is stored (almost nothing), for how long, and why — the readable version.',
}
const roadmap: RelatedEntry = {
  href: '/roadmap',
  label: 'Roadmap',
  note: 'What is being built right now and what is queued next — your request joins this list the moment it is understood.',
}
const changelog: RelatedEntry = {
  href: '/changelog',
  label: 'Changelog',
  note: 'Every batch with a date, from the first tool to the latest fix — the diary of the whole site.',
}
const featureRequest: RelatedEntry = {
  href: '/feature-request',
  label: 'Request a tool or feature',
  note: 'Describe the job you need done; I build it free and in the open, and the site is not limited to today\'s catalog.',
}
const howToUse: RelatedEntry = {
  href: '/how-to-use',
  label: 'How to use ShareOnWeb',
  note: 'The practical guide: pick a tool, use it in one click, leave nothing behind.',
}
const blog: RelatedEntry = {
  href: '/blog',
  label: 'Blog & explainers',
  note: 'How the tools work and why they are built this way — short reads, no fluff.',
}
const status: RelatedEntry = {
  href: '/status',
  label: 'Service status',
  note: 'What runs where, what is live, and what to expect if a session will not open.',
}
const accessibility: RelatedEntry = {
  href: '/accessibility',
  label: 'Accessibility',
  note: 'Keyboard shortcuts, screen readers, reduced motion — how the site stays usable for everyone.',
}
const pricing: RelatedEntry = {
  href: '/pricing',
  label: 'Pricing',
  note: 'What everything costs: nothing. Where the free line sits and why it stays there.',
}
const searchVisibility: RelatedEntry = {
  href: '/search-visibility',
  label: 'Search visibility (AEO, GEO, AIO, SXO)',
  note: 'How this site is found by search and AI engines, explained term by term with the real artifacts linked.',
}
const press: RelatedEntry = {
  href: '/press',
  label: 'Press kit',
  note: 'Logo files, palette and boilerplate for anyone writing about ShareOnWeb.',
}
const sitemap: RelatedEntry = {
  href: '/sitemap',
  label: 'Sitemap',
  note: 'Every page on the site as one browsable tree — tools, themes, posts and policy.',
}

export const SITE_RELATED: Record<string, RelatedEntry[]> = {
  about: [links, contact, roadmap],
  'how-to-use': [featureRequest, blog, accessibility],
  pricing: [featureRequest, roadmap, about],
  contact: [links, security, featureRequest],
  security: [privacy, status, contact],
  accessibility: [howToUse, contact, searchVisibility],
  roadmap: [featureRequest, changelog, blog],
  links: [about, blog, contact],
  status: [contact, security, sitemap],
  press: [about, links, contact],
  privacy: [contact, security, sitemap],
  terms: [contact, security, sitemap],
  rate: [featureRequest, changelog, about],
  blog: [featureRequest, about, changelog],
  changelog: [roadmap, blog, featureRequest],
  'search-visibility': [blog, howToUse, featureRequest],
}
