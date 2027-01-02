---
name: add-bilingual-feature
description: Scaffold a bilingual (CS/EN) frontend feature in apps/web using @poklady/ui and apps/web/src/lib/* wrappers with loading skeletons, error boundaries, and accessibility checks. Trigger when creating new UI screens or components.
---

# Add Bilingual Frontend Feature

## Rules

1. **Strict Wrapper Boundary:** NEVER import `@mantine/*`, `@tanstack/*`, `maplibre-gl`, `react-map-gl`, or `@clerk/*` inside `src/app/` or `src/features/`. Import exclusively from `@poklady/ui` and `@/lib/*`.
2. **Localization:** Add every user-facing string to both `apps/web/src/messages/cs.json` and `apps/web/src/messages/en.json` using matching English keys.
3. **Resilient UX:** Every data-driven component must ship with:
   - A layout-matched `DataSkeleton` (zero CLS)
   - A graceful `ErrorState` with retry action
   - An explicit `EmptyState`
4. **Performance:** Keep route files as React Server Components; push `"use client"` down to the smallest interactive leaf.
5. Verify with `pnpm lint`, `pnpm typecheck`, and `pnpm format:check`.
