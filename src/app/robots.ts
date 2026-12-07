import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/site'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // The API surface is not for crawlers; embed pages keep their
        // noindex meta and stay crawlable. '/api/' covers the subtree, the
        // end-anchored '/api$' covers the bare endpoint itself — a plain
        // '/api' would prefix-match the live /api-tester tool page too.
        disallow: ['/api/', '/api$'],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
