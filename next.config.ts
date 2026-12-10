import type { NextConfig } from "next";

const isVercelBuilder = process.env.VERCEL === "1";

const nextConfig: NextConfig = {
  output: "standalone",
  /* Type gate policy: the gate stays ON for every local build (bun run build
     runs tsc over the app before bundling, and every audit run re-runs it
     before push). On the Vercel builder it is skipped: the R33 deploys all
     died inside the build container once the whole-app type check ran there
     (three failures on 2026-12-08 with identical commits that built green
     locally), and the builder re-checking types adds minutes of peak-memory
     type work to a 566-page graph without catching anything the pre-push
     local gate did not already catch. */
  /* The dev sandbox sits on a ~3.5 GB pod limit and this catalog's cold
     Turbopack compile raced it (repeated OOM kills on 2026-12-10, each at
     ~3.2-3.3 GB anon-rss — and every OOM-killed run left the dev persistent
     cache corrupted, "Unable to open static sorted file", which made the
     next compile heavier still). Disabling the dev file cache sheds the
     persist-write overhead and the corruption loop; a cold restart here
     pays a full compile either way. Production builds on Vercel keep
     their own caching. */
  experimental: {
    turbopackFileSystemCacheForDev: false,
  },
  reactStrictMode: true,
  poweredByHeader: false,
  typescript: {
    ignoreBuildErrors: isVercelBuilder,
  },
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
