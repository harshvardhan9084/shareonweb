# The per-tool accessibility gate (WCAG 2.2 AA)

Written 2026-12-10 as part of the Q4 "polish and proof" round. This is the
ten-point checklist from docs/vision-1-year.md, Pillar 10, made concrete: every
new tool proves all ten before it ships, and existing tools get an uncapped
audit pass each quarter. The accessibility statement (/accessibility) links
here so the AA claim is checkable rather than asserted.

Each point names what to check and where the honest evidence lives.

1. **Name, role, value on every control.** Every interactive element has an
   accessible name (text content or aria-label), the right role (real
   `<button>`/`<input>`/`<a>` first; ARIA roles only where semantics are
   genuinely custom), and a value screen readers can read (sliders expose
   aria-valuenow plus a unit-bearing aria-label — shadcn's `ui/slider.tsx`
   forwards `aria-label` to the Radix thumb, which is where `role="slider"`
   actually lives).

2. **Results announced.** Every async result region carries `role="status"`
   (aria-live polite), every error region carries `role="alert"`, and no
   state change (processing, done, failed) is conveyed visually only. Sonner
   toasts are polite live regions and count as announcements.

3. **Focus order.** Tab order follows the visual/logical order — no
   positive tabIndex anywhere, no focus trap without an Escape hatch,
   dialogs move focus in on open and restore it on close (Radix does this;
   custom popovers must prove it).

4. **Visible focus.** Nothing suppresses the outline without a replacement:
   the global `:focus-visible` ring (globals.css) must survive in every
   component; `outline-none` without a ring class is a bug.

5. **24px targets minimum** (WCAG 2.2, 2.5.8). Interactive elements are at
   least 24x24 CSS px; house convention pushes primary touch targets to
   44px (`min-h-[44px]`). Shared primitives that render small (switches,
   icon buttons) must still clear 24px.

6. **Contrast on the tinted surfaces.** Body-size text against its real
   background reaches 4.5:1, large text and UI indicator fills 3:1. Check
   against the actual composited pair, not the token name — tinted cards
   (`bg-amber-500/10` and friends) and the always-dark session stage are
   the classic failures. Never pair a light-mode foreground token with the
   stage; use the bright shades and say why in a comment.

7. **Reduced motion.** Every animation and transition is guarded by
   `prefers-reduced-motion` (globals.css carries the global clamp; custom
   keyframe utilities carry their own guards), and programmatic scrolling
   honors the setting (src/lib/scroll.ts).

8. **Errors are not color-only.** Validation and failure states pair the
   color with text (and usually an icon). A red border alone is a bug; so
   is a diff that only colors its rows.

9. **Keyboard-complete.** Every action reachable and operable from the
   keyboard alone — including the pointer-only-looking ones: drag features
   need an arrow-key or numeric alternative (2.5.7 dragging movements;
   proof-pair's range-input divider, mind-map and flowchart node nudges,
   the scanner corner nudges, and blur-region's "Add a region" button are
   the reference implementations). Space/Enter handlers on global keys must
   not fight focused buttons.

10. **Zoom 200%.** At 200% browser zoom the page reflows without horizontal
    scrolling or clipped controls: no fixed-px widths on content, no
    overflow-hidden on text containers, scroll panes grow.

## The audit ritual (quarterly)

- A keyboard-only walk of the highest-traffic tools (Tab / Shift+Tab /
  Enter / Space / Escape / arrows only).
- A screen-reader pass (VoiceOver + NVDA) of the ten most-used tools.
- A computed contrast scan of every hardcoded text/background pair in the
  components (real ratios, not eyeballed), plus the token pairs in
  tokens.css.
- Findings are fixed in the same round — never parked in a backlog file.

What the Q4 pass covered: the whole Q2/Q3 surface (video, data, image and
scanner tools, the live-room panels, share-target consumer), the contrast
scan platform-wide, and the 2.5.7/2.5.8/2.4.11 criteria. What it did not
cover: VoiceOver/NVDA hardware passes (no screen reader in the build
sandbox — the patterns above are the discipline that stands in), and
dynamically drawn chart colors whose values depend on user data.
