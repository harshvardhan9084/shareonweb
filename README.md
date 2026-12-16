# ShareOnWeb

213 free tools that run in your browser. No accounts, no uploads, nothing to
install — and the file you just dropped into a tool never leaves your device
unless the page says exactly where it goes.

**The product is the site:** https://shareonweb.vercel.app

I built it around intentions, not capabilities. Nobody searches for a
DataChannel — they search for "send a file from my phone to my laptop without
uploading it." So every tool starts from the job, works the moment it opens,
and keeps your bytes local.

## What you can do right now

- **Move things between devices** — send files, folders, or text with a
  6-character code; call, cast your screen, or leave a webhook inbox for
  Stripe and cron to hit, all over WebRTC with a relay that only ever sees
  the join code.
- **Fix a PDF without uploading it** — compress for the email limit, merge,
  split, rotate, extract pages, or redact black-boxes the text permanently.
- **Do the image chore** — convert, crop, resize, strip metadata, remove a
  background, write alt text.
- **Media on your own CPU** — Video Studio runs a real ffmpeg engine in the
  tab (~32 MB, fetched once, cached): compress, trim, cut. Audio bench cuts,
  joins, and normalizes. No watermark, no queue, no file-size gate.
- **Small jobs that keep interrupting** — QR codes, JSON and CSV fixes,
  unit and currency conversion, hash and base64, a checklist that lives in
  your browser, timers, counters.

## Why it stays fast and private

- **Instant tools do the work in your tab** — ffmpeg.wasm, Canvas, JSZip,
  pdf-lib, Tesseract running locally. Close the tab and the evidence is
  gone; most tools even work offline once installed as an app.
- **The exceptions say so before you use them.** The AI lane genuinely needs
  a gateway run, and those pages state plainly that the bytes leave the tab
  for the one run you approved and nothing is stored.
- **No accounts, no sync, no server copies.** What a tool remembers, it
  remembers in your browser, and the deletion story is spelled out on the
  page.
- **Counts and claims are derived, not vibes.** The 213 you see comes live
  from the catalog code; the blog's claims mirror actual behavior because
  both read from the same registry.

## Open source, as proof

This repo is open source under MIT — not because I want you to fork it and
run your own, but because **trust is earned in the open**: every privacy
claim on the site is a claim about code you can read right here. If you
really need the code, it's all here — the Next.js app, the relay service,
the QA scripts. If you just need the tools, the site is the product, and it
is where everything lands first.

## For developers

The full rules live in [CONTRIBUTING.md](CONTRIBUTING.md) — the short
version: add a tool by adding an entry to a
`src/lib/registry-fragments/<category>.ts` file plus its component (counts,
sitemaps, search, and related links all derive from the registry; nothing
else is hand-edited), add blog posts to the one `POSTS` array in
`src/lib/blog.ts`, write copy as "I" (Harsh) speaking to one person, and
never claim what the code doesn't do.

```sh
bun install
bun run db:push     # create the SQLite database from prisma/schema.prisma
bun run dev         # http://localhost:3000
bun run lint && bun run typecheck   # gates; CI runs both on every push
```

| Layer     | Choice                                             |
| --------- | -------------------------------------------------- |
| Framework | Next.js 16, App Router, TypeScript (strict)        |
| Styling   | Tailwind CSS 4 + shadcn/ui (New York), Lucide      |
| Database  | Prisma with SQLite                                 |
| Realtime  | WebRTC + socket.io relay (`mini-services/`)        |
| Media     | ffmpeg.wasm, Canvas, JSZip, pdf-lib, Tesseract     |
| Runtime   | Bun for dev, scripts, and the relay service        |
| Hosting   | Vercel — every push to `main` deploys              |

The annotated tree is in [FILE_STRUCTURE.md](FILE_STRUCTURE.md). Found a
security issue? [SECURITY.md](SECURITY.md) — private report, not a public
issue.

## License

[MIT](LICENSE) — Copyright (c) 2026 Harsh Vardhan.
