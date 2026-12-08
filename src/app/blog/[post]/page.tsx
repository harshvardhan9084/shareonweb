import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { AppShell } from '@/components/platform/app-shell'
import { GITHUB_PROFILE_URL, SITE_NAME, SITE_URL } from '@/lib/site'
import { articleJsonLd, clampDescription, SITE_FEED_ALTERNATE_TYPES } from '@/lib/seo-pages'
import { POSTS, getPost } from '@/lib/blog'

// One blog post at /blog/<slug> — statically generated from src/lib/blog.ts,
// Article JSON-LD on the server so the first HTML carries the full schema.

type Params = Promise<{ post: string }>

// Soft-404 fix: POSTS is enumerable, so unknown params 404 at the router with
// a real 404 status instead of an in-stream not-found shell that commits 200.
export const dynamicParams = false

export function generateStaticParams(): Array<{ post: string }> {
  return POSTS.map((p) => ({ post: p.slug }))
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { post: slug } = await params
  const post = getPost(slug)
  if (!post) {
    // R33 6-d finding 1: returning {} here let unknown posts inherit the home
    // title, a canonical pointing at "/" and the layout's indexable robots.
    // Mirror the [slug] 404 branch: noindex, nofollow — and canonical:null so
    // the layout default canonical does NOT leak onto the 404 either.
    return {
      title: 'Page not found · ShareOnWeb',
      robots: { index: false, follow: false },
      alternates: { canonical: null },
    }
  }
  const url = `${SITE_URL}/blog/${post.slug}`
  // blog.ts copy is the source of truth; the metadata layer clamps only the
  // SERP length (same budget as pageMeta) — the on-page article text and the
  // Article JSON-LD keep the full description untouched.
  const description = clampDescription(post.description)
  return {
    title: `${post.title} · ${SITE_NAME}`,
    description,
    alternates: { canonical: url, types: SITE_FEED_ALTERNATE_TYPES },
    openGraph: {
      title: post.title,
      description,
      siteName: SITE_NAME,
      type: 'article',
      url,
      locale: 'en_US',
      publishedTime: post.date,
      authors: [GITHUB_PROFILE_URL],
      images: [{ url: '/og.png', width: 1200, height: 630, alt: post.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description,
      images: ['/og.png'],
    },
  }
}

export default async function BlogPostPage({ params }: { params: Params }) {
  const { post: slug } = await params
  const post = getPost(slug)
  if (!post) notFound()
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: articleJsonLd(post) }}
      />
      <AppShell initialView={{ name: 'post', slug: post.slug }} />
    </>
  )
}
