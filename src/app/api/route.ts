import { NextResponse } from "next/server";

// R33 6-d finding 4: the API root used to return scaffold output. It now
// honestly indexes what actually exists under /api. Keep it in sync with the
// subroutes. Search engines never see this: robots.txt already disallows
// /api and that disallow stays as-is.
export async function GET() {
  return NextResponse.json({
    name: "ShareOnWeb API",
    note: "Internal API powering ShareOnWeb's live sessions and AI tools. Not a public API; it can change without notice.",
    endpoints: [
      {
        method: "POST",
        path: "/api/sessions",
        purpose:
          "Create a session for a live tool (appId + optional title); returns the session with its digit-first code.",
      },
      {
        method: "GET",
        path: "/api/sessions/[code]",
        purpose:
          "Look up one session by code (404 unknown, 410 closed or expired after 24h).",
      },
      {
        method: "PATCH",
        path: "/api/sessions/[code]",
        purpose:
          "Rename a session; the title is cosmetic metadata for My Sessions and share dialogs.",
      },
      {
        method: "POST",
        path: "/api/sessions/[code]/close",
        purpose:
          "End a session and drop every connected participant (also nudges the relay).",
      },
      {
        method: "GET",
        path: "/api/relay-config",
        purpose:
          "Relay URL and session-store kind the browser socket should use; read at request time, no-store.",
      },
      {
        method: "POST",
        path: "/api/ai/[task]",
        purpose:
          "AI tools gateway (summarize, chat-doc, email, meeting-notes, translate, grammar, flashcards, quiz, math); input-capped, rate-limited, X-RateLimit headers.",
      },
      {
        method: "GET",
        path: "/api/ai/status",
        purpose:
          "AI availability and limit meter (configured flag, per-IP/burst quotas, reset time) — verify a deploy without spending a real call.",
      },
      {
        method: "POST",
        path: "/api/translate",
        purpose:
          "Batch caption translation for Live Captions; returns originals in order on any failure so the feed degrades gracefully.",
      },
      {
        method: "GET",
        path: "/api/og-preview?url=…",
        purpose:
          "SSRF-guarded fetcher returning only a URL's Open Graph/social-card tags for the OG Preview Tester.",
      },
    ],
  });
}
