# Contributing to ShareOnWeb

Thanks for wanting to build on this. The project stays healthy because every
change keeps three promises at once: the site stays honest, the catalog stays
derived (nothing hardcoded twice), and the code stays one place per job.

## The ground rules

1. **Voice law.** Every visitor-facing page speaks as "I" — me, Harsh — to
   the person reading. Never "we", never "the team", never AI-shaped filler.
   If a PR rewrites copy into corporate voice, I will ask for it back.
2. **Claims mirror actual behavior.** If a page says "your file never leaves
   this tab", the code must make that true, and the reverse: if a tool uses
   the AI gateway, the page must say so before use (the `serverAssisted`
   register). No aspirational copy.
3. **Derived, not duplicated.** Counts, sitemaps, search, related links, and
   category pages are all derived from the registry at runtime. Never hardcode
   a number or a list that the registry already knows.
4. **One place per job.** One `POSTS` array for the blog, one download helper
   (`src/lib/download.ts`), one SEO map per tool. If you find yourself
   writing a second script or a second helper that duplicates a first, merge
   instead. One-off scripts that exist for a single commit are not welcome in
   `scripts/` — do the work, delete the harness, keep the git history.

## Adding a tool

The catalog is data-driven end to end. Nothing else on the site needs to be
touched by hand when you add a tool.

1. **Pick the category fragment.** One of
   `src/lib/registry-fragments/{ai,audio,codes,converters,data,images,images-q5,scan,security,text,video,viewers}.ts`.
   The images category is two files on purpose (raw `APPS` order feeds
   palette, sitemap, and search tie-breaks — do not merge them).
2. **Add an `AppDef` entry** in that fragment following the shape used by its
   neighbors: `id`, `name`, `kind` (`'instant'` for a no-session tool,
   otherwise a live-room variant), `category`, `status: 'live'`, `tagline`,
   `description` (first-person voice, honest about where bytes go), `icon`,
   `intents` (the real search phrases a person would type), plus the SEO
   strings the registry and `src/lib/seo.ts` consume.
3. **Build the component.** Instant tools live in
   `src/components/instant/<tool>.tsx`. Use the shared kit (`src/lib/*-kit`,
   shadcn/ui components, the shared dropzone, `downloadBlob` from
   `@/lib/download`). The tool must work in the dev server at its own URL
   before you commit.
4. **Register the route** the way its fragment neighbors do (instant tools
   render through the shared instant surface at `/tools/<id>`).
5. **Verify:** `bun run lint`, `bun run typecheck`, then open the tool at
   localhost, run it with a real file, and read your own copy as a visitor
   would. The catalog counts, search index, sitemaps, and related-links
   update themselves.

For a live-room tool (a mode of Share/Call/etc.), the variant joins the
existing tool's mode list and keeps its own legacy session id — read the
design principles at the top of `src/lib/registry.ts` before deciding.

## Adding a blog post

There is exactly one place: the `POSTS` array in `src/lib/blog.ts`.

- Dates follow the one-post-per-day calendar since launch (2026-11-22): new
  posts fill empty days; never move an old post's date.
- Sections support `paragraphs`, `list` (with `listStyle: 'mono' | 'plain'`),
  and `code` blocks. Any paragraph or list item may carry inline
  `[label](/path)` links — site-relative paths resolve through the SPA.
- Write it like you talk. The blog's claims mirror actual behavior; if the
  essay says a tool works offline, it must.

## Code style

- TypeScript strict, ES modules, no `any` without a comment that earns it.
- shadcn/ui components over hand-rolled equivalents; Tailwind tokens
  (`bg-background`, `text-muted-foreground`, …) over raw colors. No indigo or
  blue unless the owner asks.
- Responsive is mandatory: every change works at 390px and 1280px, in light
  and dark. Touch targets are at least 44px on mobile.
- Client state in Zustand, server state via TanStack Query, API work through
  route handlers under `src/app/api/`.
- Accessibility is not a round: semantic HTML, labels, `sr-only` where
  needed, keyboard paths. `docs/a11y-checklist.md` is the bar.

## Pull request checklist

- [ ] `bun run lint` clean
- [ ] `bun run typecheck` clean
- [ ] Verified in the browser at 390 and 1280, light and dark
- [ ] No new hardcoded counts where the registry derives them
- [ ] No one-off scripts added; if a harness was needed, it was deleted
- [ ] New copy passes the voice law and mirrors actual behavior
- [ ] For tool additions: the tool runs end to end locally

A CI workflow (`docs/ci-workflow.md`) runs lint and typecheck on every push
and PR — it is written and waiting for a workflow-scoped credential to park
it at `.github/workflows/ci.yml`. Until it lands, run both gates by hand and
keep them green so review moves to what actually matters — honesty and feel.

## Bugs and tool requests

- Tool request: open a "Tool request" issue, or use the `Request a tool`
  door on the site itself (a search miss is exactly the moment to tell me
  the job).
- Bug: open a "Bug report" issue with the URL, viewport, theme, and what you
  saw versus what you expected.
- Security: **do not open an issue** — follow [SECURITY.md](SECURITY.md).
