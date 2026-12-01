# ShareOnWeb brand assets

## Current mark (v10, 2026-11-30) — "the S+W share network", left arm off

Seventh brand event. v9 was "almost good but with a very little flaw", per
the owner: the bottom shape read as a full V. The owner's instruction: remove
the LEFT arm of that bottom V completely (the two parallel strokes from the
lower-left satellite LL(104,336) to the bottom node BC(256,432)). With that
arm gone the left side spells S cleanly — one continuous serpentine
TC → UL → C → LL — and the right side keeps the W half (C → LR → BC). Seven
edges remain, not eight. Geometry, palette and paint order are otherwise v9's.

## Previous mark (v9, 2026-11-30) — "the S+W share network"

Sixth brand event. v8 ("the share-path S": two mirrored 2-line/3-dot share
icons forming one continuous S, globe as the top terminal) was accepted by
the owner — "the current logo is really good" — but read as "so empty". The
owner supplied an outline sketch (SW_logo_outline_inspiration.png) that
contains, in their words, "S and W and the globe icon in very center", and
asked for the inspiration to be adopted with the brand colours filling it.

v9 redraws the sketch faithfully: **seven share nodes joined by DOUBLE
parallel lines** (the 2-line/3-dot share-glyph DNA, repeated across eight
edges), arranged as two diamonds sharing the central hub — the serpentine
trace reads S, the mirrored lower pair reads W — and the **globe sits at the
very center of the canvas**, behind the hub node, exactly as in the sketch.
Paint order matches the sketch: globe first, connectors over it (they pass
through the ring band and terminate at the hub), nodes on top. Filled with
the permanent palette: six satellites Pool Cyan, the hub Signal Green,
connectors and ring Signal Green, meridians Pool Cyan.

Geometry (512 viewBox, symmetric about the centre): satellites r28 at
TC(256,80) · UL(104,176) · UR(408,176) · LL(104,336) · LR(408,336) ·
BC(256,432); hub r40 at C(256,256); globe ring r66 (13px green stroke) with
cyan meridian ellipse (rx26) + cyan equator; connectors are PAIRS of 13px
round-cap green strokes offset ±10 perpendicular, running node-centre to
node-centre across edges TC-UL, TC-UR, UL-C, UR-C, C-LL, C-LR, LL-BC,
LR-BC. Legibility eyeballed at 512/128/96/64/32/16 px (at 16 the double
lines merge into single strokes — the seven dots + ring carry the shape,
same as v8).

**The permanent palette** (owner directive 2026-11-30, deduplicated in the
same pass: the five look-alike greens collapsed into ONE green family —
full table in `src/app/tokens.css` and `DESIGN.md`):

- **Signal Green** `#00866d` · oklch(0.553 0.106 173.5) — THE green: the
  mark's hub, connectors and ring, the wordmark, filled controls, links,
  focus, positive status, the browser theme colour (was `#009966`), and the
  UI signal (was oklch(0.55 0.145 163)). Dark siblings `#1cab8d`, `#3cc9a9`.
- **Pool Cyan** `#079fc2` · oklch(0.651 0.118 221.1) — the mark's satellites
  and meridians. Dark sibling `#2ab3d6`.
- **Mist Tint** `#f2f9fb` — icon tile / OG background.
- Paper & Ink, Caution Amber, Alert Red — see tokens.css.

UI chrome reads the same tokens file through theme utilities; the mark
exposes the identity colours through `--brand-node`, `--brand-edge`,
`--brand-tint`, `--brand-wordmark`, brightened in dark mode within the same
hues.

Sources of truth (geometry identical across all of them — keep in sync):

- `brand/brandmark.svg` — full-colour glyph on transparent
- `brand/brandmark-mono.svg` — every element `currentColor` (mono variant)
- `brand/logo.svg` — tile version (rounded tint tile + glyph at 95%,
  globe on the tile centre: translate = 256*(1-s) both axes):
  favicon.svg, icon.svg, logo.svg in `public/`
- `brand/maskable.svg` — full-bleed tint, glyph at 95% (193.8 < 204.8, inside
  the Android safe-zone circle at every mask)
- `brand/apple-touch.svg` — full-bleed tint, glyph at 90%
- `src/components/platform/app-icon.tsx` — `BrandMark` (inline SVG,
  `variant="color" | "mono"`) and `BrandLockup` (mark + wordmark in the app
  display face)

Historical note: v8's geometry (4 nodes + 3 strokes, globe top terminal)
lives in git history and is described in worklog 24; the v6 "dock" (ToolDock)
mark lives in the commit before 2026-11-30.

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
