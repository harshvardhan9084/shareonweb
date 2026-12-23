import type { AppDef } from '@/lib/registry'

// Q22's tool: the content calendar builder. The round checked the full
// 279-tool catalog before anything was written, and the month-planning job
// came back unclaimed. The neighbors were checked and named: Hashtag
// Generator makes tags for one post, OG Preview shows how one link unfurls
// when shared, Email Newsletter Builder builds the issue that survives the
// inbox, and Meta Tags writes one page's share markup — nothing here plans
// the month across platforms, day by day, post by post, so the job was free
// and the tool moved in.

export const Q22_CALENDAR_APPS: AppDef[] = [
  {
    id: 'content-calendar',
    name: 'Content Calendar Builder',
    category: 'business',
    status: 'live',
    kind: 'instant',
    tagline:
      'Plan a month of posts across platforms — board, pipeline, export — and never wonder what ships on Thursday.',
    description:
      'Content Calendar Builder plans the month across platforms, in one tab. The month header names the title, the month as free text (\u201CJanuary\u201D or \u201CSpring term\u201D \u2014 no picker, you type exactly what you mean and every export prints it as typed), a handles line like \u201C@yourshop everywhere\u201D, and an optional footer contact line; a select sets the board to 28, 29, 30 or 31 days, and posts on days past the chosen count stay in the data, flagged beyond the month, never dropped. A post is a day (1\u201331), one of eight platforms \u2014 Instagram, YouTube, X, LinkedIn, Facebook, Newsletter, Blog, Other, each with its fixed color dot \u2014 one of four statuses, a title, a caption, a hashtag line rendered as individual #tags, and an optional link that renders only after https validation, with the refusal naming the reason. Up to sixty-two posts \u2014 two per day at a 31-day month, the cap named where it binds; rows sort by day, expand to edit, and delete in place. The board lays the month out as a seven-column grid, Monday first by design, each day a cell of compact chips (platform dot, status-colored edge, truncated title); two selects above it filter the view by platform and status \u2014 the data is untouched, and the caption says so; empty days say so, and a day whose posts are all filtered out says \u201Chidden by filter\u201D. The pipeline counts posts per status (idea \u2192 drafting \u2192 scheduled \u2192 published) and per platform, computed live from the data, never stored. One renderer draws the month and feeds the live preview, the export and the print path, so the month you look at is the month you get. The export is one standalone HTML file with zero JavaScript: the month header with the handles line, the board, the platform index, every post as a card with its tags and its link, the pipeline counts, and a footer that says the file carries no script. Print is A4 landscape through the browser\u2019s own dialog. The month persists under kontivo-content-calendar-v1 in this browser: no account, no sync, nothing posts anywhere \u2014 published is a status you set by hand. A 31-day January sample \u2014 the workshop launch, fourteen posts, one deliberately invalid link \u2014 loads on first visit so the shape is visible before you type. The neighbors are named: Hashtag Generator makes tags for one post, OG Preview shows how one link unfurls when shared, Email Newsletter Builder builds the issue that survives the inbox, and Meta Tags writes one page\u2019s share markup \u2014 this one plans the month across platforms.',
    icon: 'calendar-days',
    intents: [
      'content calendar template',
      'social media posting schedule maker',
      'monthly content planner free',
      'instagram content planner no signup',
      'social media calendar html export',
      'printable post schedule planner',
      'plan a month of social posts in browser',
    ],
    features: [
      'A month header: title, the month as free text \u2014 no picker, you type exactly what you mean \u2014 plus a handles line and an optional footer contact line; a select resizes the board to 28, 29, 30 or 31 days',
      'Up to sixty-two posts \u2014 two per day at a 31-day month, the cap named where it binds; rows sort by day, expand to edit and delete in place',
      'A post is a day (1\u201331), one of eight platforms each with its fixed color dot, one of four statuses, a title, a caption, a hashtag line rendered as individual #tags, and an optional link that renders only after https validation \u2014 the refusal names the reason',
      'The month board: seven columns, Monday first by design, each day a cell of compact chips with platform dot and status-colored edge; two selects filter the view only \u2014 the data is untouched, empty days say so, and filtered-out days say \u201Chidden by filter\u201D',
      'Posts on days past the chosen count stay in the data, flagged beyond the month in the list, the board note and the export \u2014 never dropped',
      'The pipeline: counts per status (idea \u2192 drafting \u2192 scheduled \u2192 published) and per platform, computed live from the data on every render, never stored',
      'One renderer feeds the live preview, the export and the print path \u2014 the month you look at is the month you get',
      'One standalone HTML export with zero JavaScript (header, board, platform index, every post card, pipeline counts) and an A4 landscape print path; the month persists under kontivo-content-calendar-v1 in this browser only, with a two-step Clear everything; a fourteen-post January sample loads on first visit',
    ],
  },
]

export const Q22_CALENDAR_SEO_TITLES: Record<string, string> = {
  'content-calendar': 'Content Calendar Builder — plan a month of posts across platforms',
}

export const Q22_CALENDAR_SEO_DESCRIPTIONS: Record<string, string> = {
  'content-calendar':
    'Plan a month of posts across eight platforms with a status pipeline, view-only filters and one script-free HTML export. No account; the month saves in this browser.',
}
