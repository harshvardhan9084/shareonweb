// The ShareOnWeb blog: long, personal essays about how the product works and
// why, written by the owner (Harsh) in first person. The corpus lives in
// src/lib/blog-posts/* fragments (privacy-core, media, utilities,
// developer-meta, workflows, owner) and this file assembles them. Claims
// mirror actual behavior (the same rule that governs seo.ts).
// Dates follow the owner's daily-calendar rule (R30): one post per day since
// launch day 2026-11-22, no gaps. The four sibling-project essays are spread
// by exchange: Web Scope holds Dec 16, and Strip (Nov 24), Repeat Rank
// (Dec 6) and LLM API Playground (Dec 10) sit on dates swapped with regular
// posts (move-files, writing-tools, web-syntax-cheat-sheet), so the series
// surfaces at wide, irregular intervals and never reads as a batch.
// Rendered at /blog/<slug> with Article JSON-LD.
//
// Inline links: any paragraph, list item or intro may carry Markdown-style
// [label](/path) links. Site-relative paths (tools, /themes/<id>, /blog/<slug>,
// /search/<q>, /privacy, …) resolve through parsePath in the SPA, and full
// https:// links (repeatrank.com, the GitHub profile, the sibling projects)
// open in a new tab.

import type { BlogPost, BlogSection } from './blog-types'
import { privacyCorePosts } from './blog-posts/privacy-core'
import { mediaPosts } from './blog-posts/media'
import { utilitiesPosts } from './blog-posts/utilities'
import { developerMetaPosts } from './blog-posts/developer-meta'
import { workflowsPosts } from './blog-posts/workflows'
import { ownerPosts } from './blog-posts/owner'

export type { BlogPost, BlogSection } from './blog-types'

const POST_DATA: BlogPost[] = [
  ...privacyCorePosts,
  ...mediaPosts,
  ...utilitiesPosts,
  ...developerMetaPosts,
  ...workflowsPosts,
  ...ownerPosts,
]

// Newest first, computed once: every consumer (blog index, ItemList JSON-LD,
// llms.txt, the next-post chain, both feeds) derives order from this array;
// the fragments are in discovery order, not date order.
export const POSTS: BlogPost[] = [...POST_DATA].sort(
  (a, b) => Date.parse(b.date) - Date.parse(a.date),
)

export function getPost(slug: string): BlogPost | undefined {
  return POSTS.find((p) => p.slug === slug)
}
