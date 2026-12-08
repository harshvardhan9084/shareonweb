import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  /* R33: the type gate is back on — type regressions ship no more. The
     pre-existing tsc errors live in scripts/ and skills/ (dev tooling, not
     the app); tsconfig.json excludes them so the app typecheck is clean. */
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        // The service worker must never be served stale, or update checks
        // (byte-diff install) can lag behind the deployed file.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        ],
      },
      {
        // R17 tool embeds: anyone may iframe /embed/<slug> (the owner's
        // "allow embeddings of our tools for others"). Next.js sets no
        // X-Frame-Options by default; this makes the allowance explicit.
        source: "/embed/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors *",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
