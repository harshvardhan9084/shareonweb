// The ShareOnWeb blog: long, personal essays about how the product works and
// why, written by the owner (Harsh) in first person. The corpus lives in
// src/lib/blog-posts/* fragments (privacy-core, media, utilities,
// developer-meta, workflows, owner, repeat-rank) and this file assembles them. Claims
// mirror actual behavior (the same rule that governs seo.ts).
// Dates follow the owner's daily-calendar rule (R30): one post per day since
// launch day 2026-11-22, no gaps. The four sibling-project essays are spread
// by exchange: Web Scope holds Dec 16, and Strip (Nov 24), Repeat Rank
// (Dec 6) and LLM API Playground (Dec 10) sit on dates swapped with regular
// posts (move-files, writing-tools, web-syntax-cheat-sheet), so the series
// surfaces at wide, irregular intervals and never reads as a batch.
// The four Repeat Rank follow-ups (blog-posts/repeat-rank.ts) continue the
// same exchange pattern: Nov 26, Dec 2 and Dec 13 were swapped from
// the-image-pile-problem, the-developer-bench and q7-the-thin-shelves, which
// moved to the former tail (Dec 18, Dec 20 and Dec 21), and Dec 19 closes the
// calendar through Dec 21 — every day from launch to Dec 21 carries a post.
// The calendar then rolls forward one day per ship: Dec 22 carries the
// sibling-project essay for Webdrifter (webdrifter-a-drift-game-in-a-browser-
// tab, owner fragment), and the Q12, Q13 and Q15 batch essays moved one day
// later in the same exchange (five-more-tools Dec 23, the-seed-first-five
// Dec 24, five-jobs-nobody-owned Dec 25 — slugs unchanged, dates swapped).
// Dec 26 continues it with the Q16 batch essay (the-fourth-five), also in the
// owner fragment, and Dec 27 carries the Q17 batch essay (the-fifth-five) the
// same way. From the Q19 batch the launch essays run one tool per story per
// day — the format the Dec 28 verdict essay promised: Q19's five run Dec 29
// through Jan 2, and Q20's five (book-builder, screenplay-studio,
// schema-studio, type-specimen, newsletter-builder) run Jan 3 through Jan 7 —
// the calendar runs launch day through Jan 7 without a gap.
// Rendered at /blog/<slug> with Article JSON-LD.
//
// Inline links: any paragraph, list item or intro may carry Markdown-style
// [label](/path) links. Site-relative paths (tools, /themes/<id>, /blog/<slug>,
// /search/<q>, /privacy, …) resolve through parsePath in the SPA, and full
// https:// links (repeatrank.app, the GitHub profile, the sibling projects)
// open in a new tab.

import type { BlogPost, BlogSection } from './blog-types'
import { privacyCorePosts } from './blog-posts/privacy-core'
import { mediaPosts } from './blog-posts/media'
import { utilitiesPosts } from './blog-posts/utilities'
import { developerMetaPosts } from './blog-posts/developer-meta'
import { workflowsPosts } from './blog-posts/workflows'
import { ownerPosts } from './blog-posts/owner'
import { repeatRankPosts } from './blog-posts/repeat-rank'

export type { BlogPost, BlogSection } from './blog-types'

const POST_DATA: BlogPost[] = [
  ...privacyCorePosts,
  ...mediaPosts,
  ...utilitiesPosts,
  ...developerMetaPosts,
  ...workflowsPosts,
  ...ownerPosts,
  ...repeatRankPosts,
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
