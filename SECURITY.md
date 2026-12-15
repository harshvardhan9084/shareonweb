# Security Policy

ShareOnWeb's core promise is a privacy one: instant tools process your files
inside your own tab, and live rooms pair devices over WebRTC without a server
ever holding the payload. If you find that promise broken in practice — or any
other security defect — I want to hear it privately, not in a public issue.

## Reporting a vulnerability

- **Email:** use the contact form at https://shareonweb.vercel.app/contact —
  it reaches me directly and is not a public surface.
- **GitHub:** if you have a private channel to
  [harshvardhan9084](https://github.com/harshvardhan9084), a direct message
  works too.
- Please include: the affected URL or file, a repro (steps or a small proof of
  concept), the browser/OS, and what data you believe was exposed. Keep the
  repro minimal — if it involves someone's real files, use your own fixtures.

## What is in scope

- **The device-only claim.** Any instant tool whose bytes leave the tab
  without the page saying so first — that is the highest-severity class of
  bug this project has.
- **The relay (`mini-services/`).** Room metadata leaks, join-code collisions
  or enumeration, signaling messages that reach rooms they shouldn't.
- **The API routes** under `src/app/api/` — injection, broken limits, abuse
  of the link/rate/feature-request endpoints.
- **Client-side code execution** across origins, unsafe file handling
  (zip/path traversal in folder tools, worker sandbox escapes).
- **The machine surfaces** — sitemap/feed/llms.txt generation reading data it
  should not.

## What is out of scope

- Missing rate limits on purely local, no-backend interactions.
- Reports from automated scanners with no working repro.
- Social engineering, phishing, or attacks against people using the site.
- Vercel/GitHub infrastructure outside this repository — report those to the
  respective programs.

## The safe harbor

I will not pursue or complain about good-faith research that respects users:
no data exfiltration beyond a proof, no degradation of service, no privacy
violations of real visitors. If you follow that line, you have my thanks and
credit (unless you prefer to stay unnamed).

## Commitments

- I acknowledge reports within a few days and give a real assessment.
- Fixes ship to `main` and deploy automatically to Vercel; I will tell you
  when your report is live-fixed.
- The `/security` page on the site describes, in plain language, where data
  goes for every server-assisted tool. If you find that page lying, that is a
  security report too.
