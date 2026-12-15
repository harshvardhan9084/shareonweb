# ShareOnWeb

Practical tools that run in your browser, built by me — Harsh Vardhan.

**Live site:** https://shareonweb.vercel.app
**Repository:** https://github.com/harshvardhan9084/shareonweb

ShareOnWeb is a hub of 213 live tools organized around human intentions, not
around web capabilities. Nobody searches for a DataChannel — they search for
"send a file from my phone to my laptop without uploading it." Every entry in
the catalog starts from that intention, and every tool opens at its own real
URL (`/share`, `/compress-pdf`, `/7K2T29` for a live session) — no query-param
orphan links, no accounts, no install.

## The honest pitch

Most tool sites ask you to upload your file to their server so the server can
do the work and you can wait. Mine is the opposite on purpose:

- **Instant tools do the work in your tab.** Compression, conversion,
  redaction, OCR, background removal — the bytes never leave your device. The
  tool pages say this in plain language, and the code backs it up: the
  processing is ffmpeg.wasm, canvas, JSZip, and friends running locally.
- **The exceptions say so everywhere.** A handful of tools (the AI lane)
  genuinely need a gateway run. Those pages carry the `serverAssisted`
  register and state "the picture bytes leave this tab for the one run you
  approved and nothing is stored" — before you use them, not buried in a
  policy.
- **Live rooms pair devices without touching content.** Share, call, screen
  cast, and remote sessions run over WebRTC with a signaling relay that only
  ever sees the join code, never the payload.

## What is in the catalog

- **213 live tools** across 18 categories (live, ai, pdf, images, video,
  audio, documents, viewers, data, developer, design, text, converters,
  calculators, security, codes, business, everyday) — the count you see on
  the site is derived live from the registry, never hardcoded.
- **Related tools are submerged into one tool with modes.** Share is one tool
  that sends text, files, folders, and pairs devices — not four separate
  apps — and inside a session every mode is reachable with the same code.
- **22 short essays** at `/blog`, one per day since launch (2026-11-22),
  written in the same first-person voice as the product, with claims that
  mirror actual behavior.
- **Machine surfaces:** `sitemap.xml`, RSS (`/feed.xml`, `/atom.xml`),
  `llms.txt`, JSON-LD, OG images — the catalog is legible to humans, search
  engines, and AI crawlers alike.

## Tech stack

| Layer      | Choice                                            |
| ---------- | ------------------------------------------------- |
| Framework  | Next.js 16, App Router, TypeScript (strict)       |
| Styling    | Tailwind CSS 4 + shadcn/ui (New York), Lucide     |
| Database   | Prisma with SQLite (link shortening, rate records)|
| Realtime   | WebRTC + socket.io relay (`mini-services/`)       |
| Media      | ffmpeg.wasm, Canvas, JSZip, pdf-lib, Tesseract    |
| Runtime    | Bun for dev, scripts, and the relay service       |
| Hosting    | Vercel (web) — every push to `main` deploys       |

## Getting started

```sh
bun install
bun run db:push     # create the SQLite database from prisma/schema.prisma
bun run dev         # http://localhost:3000
```

Quality gates before you push:

```sh
bun run lint        # eslint over the whole repo
bun run typecheck   # tsc --noEmit
```

There is no production build required for development — the dev server is the
whole app. Useful scripts:

| Script              | What it does                                    |
| ------------------- | ----------------------------------------------- |
| `bun run lint`      | ESLint over the repo                            |
| `bun run typecheck` | TypeScript, no emit                             |
| `bun run db:push`   | Sync the Prisma schema to SQLite                |
| `bun run titles`    | Title/heading consistency check (`scripts/`)    |
| `bun run perf`      | Perf gate against `public/perf-gate.json`       |

## Repository layout

The full annotated tree lives in [FILE_STRUCTURE.md](FILE_STRUCTURE.md). The
short version:

- `src/lib/registry.ts` — the catalog: categories, the `AppDef` shape, and
  the spread of every category fragment.
- `src/lib/registry-fragments/*.ts` — one file per category (images stays two
  ship-batch files on purpose: raw `APPS` order feeds palette, sitemap, and
  search tie-breaks, and merging would reorder it).
- `src/app/` — App Router routes, including the machine surfaces (sitemaps,
  feeds, `llms.txt`).
- `src/components/instant/` — the instant tools; one component file per tool.
- `src/lib/blog.ts` — the entire blog: one `POSTS` array, one post per day.
- `mini-services/` — the WebRTC relay, an independent Bun service.
- `scripts/` — ten maintenance scripts (icons, OG images, perf gate, QA).
- `DESIGN.md` — the locked design system; `docs/` — the a11y checklist,
  benchmarks, and the one-year vision.

## Contributing

I keep the bar low and the voice law high. Read
[CONTRIBUTING.md](CONTRIBUTING.md) for the whole story — the two-minute
version:

- Adding a tool means adding an entry to the right
  `registry-fragments/<category>.ts` file and its component; the site derives
  counts, sitemaps, and search from the registry, so there is nothing else to
  update by hand.
- Adding a blog post means adding an entry to the one `POSTS` array in
  `src/lib/blog.ts` — scripts are not part of the blog pipeline anymore, and
  I intend to keep it that way.
- Every page speaks as "I" (me, Harsh) to the visitor. Never "we", never the
  corporate we, never AI copy. Claims mirror actual behavior.

## Security

Found a way to make a tool read files it shouldn't, or the relay leak room
metadata? Please read [SECURITY.md](SECURITY.md) and report privately — do
not open a public issue for anything that looks exploitable.

## License

[MIT](LICENSE) — Copyright (c) 2026 Harsh Vardhan. Fork it, self-host it,
learn from it; the only thing I ask is what the license already gives you.
