# CI workflow — parked until a workflow-scoped token can install it

This file holds the exact CI workflow for this repository. GitHub refuses to
accept workflow files pushed by a personal access token without the
`workflow` scope, so it lives here instead of at its real home:

**Install it by moving this content to `.github/workflows/ci.yml`** with any
credential that has the `workflow` scope (the owner's account, or a PAT with
`workflow` added). Nothing else needs to change — the scripts it calls
(`db:generate`, `lint`, `typecheck`) all exist in `package.json` today.

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:

jobs:
  quality:
    name: Lint + typecheck
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: oven-sh/setup-bun@v2

      - name: Install dependencies
        run: bun install --frozen-lockfile

      - name: Prisma client
        run: bun run db:generate

      - name: Lint
        run: bun run lint

      - name: Typecheck
        run: bun run typecheck
```
