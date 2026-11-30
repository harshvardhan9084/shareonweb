import type { Metadata } from 'next'
import { AppShell } from '@/components/platform/app-shell'
import { SITE_NAME } from '@/lib/site'
import { pageMeta, webPageJsonLd } from '@/lib/seo-pages'

// Pricing at its own real path.

export const metadata: Metadata = pageMeta({
  path: '/pricing',
  title: `Pricing · ${SITE_NAME}`,
  description:
    'Every ShareOnWeb tool is free: no plans, no trials, no paywalls, no ads. The page explains why the architecture keeps that possible and how open source and zero funding keep the claim honest.',
  keywords: ['shareonweb pricing', 'free online tools', 'no signup tools', 'free forever'],
})

export default function PricingPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: webPageJsonLd(
            '/pricing',
            `Pricing · ${SITE_NAME}`,
            'One honest price list: what free means here, why it can stay true, and the two free things that actually help the project.',
          ),
        }}
      />
      <AppShell initialView={{ name: 'pricing' }} />
    </>
  )
}
