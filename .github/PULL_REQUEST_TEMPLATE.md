<!--
Thanks for building on ShareOnWeb. The full rules live in CONTRIBUTING.md;
this checklist is the short version. A PR that cannot tick the boxes tells
me what to fix, not whether to close it.
-->

## What this changes

<!-- One or two sentences: the job this PR does. -->

## The checklist

- [ ] `bun run lint` clean
- [ ] `bun run typecheck` clean
- [ ] Verified in the browser at 390 and 1280, light and dark
- [ ] No new hardcoded counts where the registry derives them
- [ ] No one-off scripts added; if a harness was needed, it was deleted
- [ ] New copy passes the voice law (first-person, no corporate we) and
      mirrors actual behavior
- [ ] For tool additions: the tool runs end to end locally at its own URL
