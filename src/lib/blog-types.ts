// Shared types for the blog corpus. The post data lives in src/lib/blog-posts/*
// fragments; src/lib/blog.ts assembles them into the sorted POSTS array. The
// interfaces live here so fragments can import them without a runtime cycle.

export interface BlogSection {
  heading?: string
  paragraphs?: string[]
  /** Optional pull quote: rendered as a serif blockquote above the section
   * body. At most one per section, and only when the line earns it. */
  quote?: string
  list?: string[]
  /** R30: 'mono' keeps the fixed-width rendering the shortcut lists use;
   * 'plain' renders prose bullets with inline links. Default 'mono'. */
  listStyle?: 'mono' | 'plain'
  /** R30: code samples, one rendered <pre> block per entry. */
  code?: string[]
}

export interface BlogPost {
  slug: string
  title: string
  description: string
  /** ISO date, the day the post occupies on the one-post-per-day calendar
   * (launch 2026-11-22 → today). */
  date: string
  readingMinutes: number
  intro: string
  sections: BlogSection[]
}
