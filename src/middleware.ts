import { NextResponse, type NextRequest } from "next/server";

// R33 6-d finding 3: mixed-case URLs (e.g. /Percentage) were served as 200
// with an in-stream NEXT_REDIRECT, so a no-JS crawler saw a not-found shell
// at the mixed-case URL. Middleware canonicalizes case with a REAL 308
// before any app code runs, preserving the query string (fragments never
// reach the server — browsers re-attach them across redirects).
//
// Runtime-cheap by design: one uppercase probe + two small regexes, and NO
// imports from src/lib — the alias map lives in the heavy registry and would
// bloat every request. Alias→canonical redirects already work in-app via
// NEXT_REDIRECT, and the sitemap lists canonical URLs only.
//
// Session codes are UPPERCASE BY DESIGN (R13: digit-first, 6–8 characters
// from the unambiguous alphabet ABCDEFGHJKMNPQRSTUVWXYZ23456789 — no I, L,
// O, 0, 1). The skip patterns below mirror src/lib/code.ts (CODE_PATH_RE /
// formatCode) exactly, without importing it: plain codes (/7K2T29) and the
// hyphenated display form (/7K2-T29). The character class [A-HJKM-NP-Z2-9]
// is that alphabet verbatim — note it EXCLUDES L (unlike [A-HJ-NP-Z], which
// would wrongly admit it).
const CODE_PLAIN_RE = /^[2-9][A-HJKM-NP-Z2-9]{5,7}$/;
const CODE_HYPHEN_RE = /^[2-9][A-HJKM-NP-Z2-9]{2}-[A-HJKM-NP-Z2-9]{3}$/;

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Session paths: uppercase by design, never touch. The check runs on the
  // last segment so any nesting depth is covered.
  const lastSegment = pathname.slice(pathname.lastIndexOf("/") + 1);
  if (CODE_PLAIN_RE.test(lastSegment) || CODE_HYPHEN_RE.test(lastSegment)) {
    return NextResponse.next();
  }

  // Only paths containing an uppercase ASCII letter need canonicalizing.
  if (!/[A-Z]/.test(pathname)) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = pathname.toLowerCase();
  // 308 (Permanent): preserves the method so POSTs survive canonicalization.
  return NextResponse.redirect(url, 308);
}

export const config = {
  // Keep it cheap: skip /api, skip /_next internals, and skip anything that
  // looks like a static asset (a dot in the path — covers .png/.css/.js/
  // .txt/.xml/.webmanifest/.ico/.svg in the last segment). Embeds are
  // deliberately INCLUDED: /embed/Beam 308s to /embed/beam like everything
  // else (embed routes normalize their ids).
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
