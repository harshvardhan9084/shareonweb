# ShareOnWeb brand assets

## Current mark (v7b, 2026-11-30) — "the mirrored share S"

Adopted with the return to the ShareOnWeb name (fifth brand event: ShareOnWeb →
Toolhive → Kontivo → ToolDock → ShareOnWeb). The first v7 attempt (11-node
diamond + browser window) was rejected by the owner as unfaithful to the
concept; v7b follows the directive literally: **two standard 2-line/3-dot
share icons, mirrored and staggered, forming an S — with a globe (🌐) as the
top glyph's target node**, the web everything shares through.

Geometry (512 viewBox): top glyph — globe at (160,158) r46 (green ring
stroke 16, cyan meridian ellipse rx20 + equator, stroke 13), source dots
(300,84)/(300,232) r30, connectors trimmed to the globe edge; bottom glyph —
source dots (212,296)/(212,428) r30, target dot (372,362) r30. All connectors
28px round-cap green. The stagger (top mass left, bottom mass right) is what
makes the S read.

**The permanent palette** (owner directive 2026-11-30: define once, never
drift — also documented in `src/app/tokens.css`):

- **brand cyan** `#079fc2` — the share nodes
- **brand green** `#00866d` — connectors, browser window outline, wordmark
- **brand tint** `#f2f9fb` — icon tile / OG background
- **theme green** `#009966` — viewport themeColor / PWA
- **UI signal** emerald `oklch(0.55 0.145 163.225)` — interface accent, kept
  separate from the mark (identity colours never leak into UI chrome)

UI chrome does NOT use the brand family; the interface keeps the emerald
signal from `src/app/tokens.css`. The mark exposes them through tokens
(`--brand-node`, `--brand-edge`, `--brand-tint`, `--brand-wordmark`),
brightened in dark mode so the mark keeps its contrast.

Sources of truth (geometry identical across all of them — keep in sync):

- `brand/brandmark.svg` — full-colour glyph on transparent
- `brand/brandmark-mono.svg` — every element `currentColor` (mono variant)
- `brand/logo.svg` — tile version (rounded tint tile + glyph at 78%):
  favicon.svg, icon.svg, logo.svg in `public/`
- `brand/maskable.svg` — full-bleed tint, glyph at 66% (Android safe zone)
- `brand/apple-touch.svg` — full-bleed tint, glyph at 80%
- `src/components/platform/app-icon.tsx` — `BrandMark` (inline SVG,
  `variant="color" | "mono"`) and `BrandLockup` (mark + wordmark in the app
  display face)

Historical note: the ToolDock v6 "dock" mark (2×2 blocks, one open slot) was
replaced wholesale in this rename; its geometry lives in git history
(commit before 2026-11-30).

Where each variant is respected:

| Surface | Variant |
| --- | --- |
| favicon / PWA icons / iOS icon | tint tile + colour glyph (`logo.svg` family) |
| header + footer wordmark pairing | colour glyph, no tile, `size-6/7` |
| install banner | mono glyph in white on the primary tile |
| small in-app chips (QR dialog title) | mono glyph in `text-primary` |
| OG / social card | `public/og.png` (lockup sheet, see below) |

Rebuild the raster icons and the OG card:

```
bun brand/build-icons.mjs   # public/icons/*.png + legibility previews
bun brand/build-og.mjs      # public/og.png + public/og/<appId>.png — one branded
                            #   card per live tool (needs Bricolage Grotesque in
                            #   ~/.fonts: ofl/bricolagegrotesque variable TTF from
                            #   the google/fonts repo, then fc-cache -f)
```

## Previous marks (rollback)

- `brand/v2/` — the 2026-11-21 "relay" tile (green tile #009966, white origin
  node → 45° shaft → arrowhead). Restore notes in `brand/v2/RESTORE.md`.
- `brand/v1/` — the original favicon (gradient triangle share), the lucide
  stock `Waypoints` app logo, and the broken mislabeled PNG; restore snippet in
  `brand/README` notes inside that folder.
- v5 "focus frame" (Kontivo) and v6 "dock" (ToolDock) — geometry in git
  history; no files kept on disk.
