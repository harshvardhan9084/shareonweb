import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { AppShell } from '@/components/platform/app-shell'
import { SITE_NAME, SITE_URL } from '@/lib/site'
import { POSTS, getPost } from '@/lib/blog'

// One blog post at /blog/<slug> — statically generated from src/lib/blog.ts,
// Article JSON-LD on the server so the first HTML carries the full schema.

type Params = Promise<{ post: string }>

export function generateStaticParams(): Array<{ post: string }> {
  return POSTS.map((p) => ({ post: p.slug }))
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { post: slug } = await params
  const post = getPost(slug)
  if (!post) return {}
  const url = `${SITE_URL}/blog/${post.slug}`
  return {
    title: `${post.title} · ${SITE_NAME}`,
    description: post.description,
    alternates: { canonical: url },
    openGraph: {
      title: post.title,
      description: post.description,
      siteName: SITE_NAME,
      type: 'article',
      url,
      locale: 'en_US',
      publishedTime: post.date,
      authors: [`${SITE_URL}/about`],
      images: [{ url: '/og.png', width: 1200, height: 630, alt: post.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.description,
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
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'Article',
                '@id': `${SITE_URL}/blog/${post.slug}#article`,
                headline: post.title,
                description: post.description,
                datePublished: post.date,
                author: {
                  '@type': 'Person',
                  name: 'Harsh Vardhan',
                  url: `${SITE_URL}/about`,
                },
                mainEntityOfPage: `${SITE_URL}/blog/${post.slug}`,
                isPartOf: { '@id': `${SITE_URL}/#website` },
                inLanguage: 'en',
              },
              {
                '@type': 'BreadcrumbList',
                itemListElement: [
                  { '@type': 'ListItem', position: 1, name: SITE_NAME, item: `${SITE_URL}/` },
                  { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_URL}/blog` },
                  { '@type': 'ListItem', position: 3, name: post.title, item: `${SITE_URL}/blog/${post.slug}` },
                ],
              },
            ],
          }),
        }}
      />
      <AppShell initialView={{ name: 'post', slug: post.slug }} />
    </>
  )
}
