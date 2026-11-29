import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/site'
import { getLiveApps } from '@/lib/registry'
import { POSTS } from '@/lib/blog'

// Every live tool lives at its own real path (/share, /call) — self-canonical,
// with its own metadata and structured data — so each tool can rank on its
// own search terms. The flat content pages (about, blog, legal, …) are listed
// too. Session paths are private and never listed.
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()
  const staticPages = [
    { path: '/', priority: 1, freq: 'daily' as const },
    { path: '/sessions', priority: 0.6, freq: 'weekly' as const },
    { path: '/help', priority: 0.7, freq: 'weekly' as const },
    { path: '/about', priority: 0.7, freq: 'monthly' as const },
    { path: '/how-to-use', priority: 0.7, freq: 'monthly' as const },
    { path: '/blog', priority: 0.6, freq: 'weekly' as const },
    { path: '/changelog', priority: 0.5, freq: 'weekly' as const },
    { path: '/rate', priority: 0.3, freq: 'monthly' as const },
    { path: '/feature-request', priority: 0.4, freq: 'monthly' as const },
    { path: '/privacy', priority: 0.3, freq: 'yearly' as const },
    { path: '/terms', priority: 0.3, freq: 'yearly' as const },
    { path: '/links', priority: 0.4, freq: 'monthly' as const },
  ].map((p) => ({
    url: `${SITE_URL}${p.path}`,
    lastModified: now,
    changeFrequency: p.freq,
    priority: p.priority,
  }))

  const posts = POSTS.map((p) => ({
    url: `${SITE_URL}/blog/${p.slug}`,
    lastModified: new Date(p.date),
    changeFrequency: 'monthly' as const,
    priority: 0.5,
  }))

  return [
    ...staticPages,
    ...posts,
    ...getLiveApps().map((app) => ({
      url: `${SITE_URL}/${app.id}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
  ]
}
