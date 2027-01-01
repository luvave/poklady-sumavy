---
name: verify-pr
description: Run the complete pre-PR quality gate across the Poklady Šumavy monorepo (Prettier, ESLint + wrapper boundaries, TypeScript strict, open-source license audit, dotnet format, dotnet test, and production build). Trigger before opening or updating any PR.
---

# Pre-PR Verification Gate

Run all checks from repository root and fix every failure before pushing:

```bash
pnpm format:check
pnpm lint
pnpm typecheck
pnpm licenses:check
pnpm build
pnpm dotnet:format:check
pnpm dotnet:test
```

Confirm Conventional Commit format on all commits (`feat:`, `fix:`, `refactor:`, `perf:`, `docs:`, `test:`, `ci:`, `chore:`).
