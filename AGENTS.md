# AGENTS.md — Poklady Šumavy Engineering Guide

## Overview

**Poklady Šumavy** (`poklady-sumavy`) is a bilingual (`cs` / `en`) Šumava tourist, history, and local-food discovery platform and production portfolio built as a Turborepo monorepo:

- `apps/web` — Next.js 16 (App Router, React 19, TypeScript), `next-intl` 4, SEO-first SSR/ISR.
- `apps/api` — .NET 11 Minimal APIs (Vertical Slice Architecture), EF Core + Npgsql + PostGIS, `HybridCache`, FluentValidation, RFC 7807 `ProblemDetails`.
- `packages/ui` — Single design-system wrapper around Mantine 9, TanStack Table v9, and TanStack Virtual v3.
- `packages/api-client` — OpenAPI-generated TypeScript client from the `.NET 11` OpenAPI specification.
- `packages/config` — Shared ESLint 9 flat config, Prettier, and TypeScript presets.

## Non-Negotiable Engineering Standards

1. **English-only code:** All identifiers, types, constants, DB columns, API routes, comments, commit messages, and technical docs MUST be in English. Czech text lives strictly in localization bundles (`messages/cs.json`) and localized content fields (`*_cs`).
2. **Low Coupling via Strict Wrappers:** Feature and route code MUST NOT import `@mantine/*`, `@tanstack/*`, `maplibre-gl`, `react-map-gl`, or `@clerk/*` directly. Always import from `@poklady/ui` or `apps/web/src/lib/*`. Enforced automatically by ESLint `no-restricted-imports`.
3. **SRP & DRY:** Keep route files thin; put business logic in `features/*` (FE) and Vertical Slice `Handler.cs` (BE). Derive frontend API types from `.NET` OpenAPI (`pnpm gen:api`) instead of duplicating DTOs.
4. **SEO & Performance First:** Public pages (`/`, `/objevuj`, `/mista/[slug]`, `/farmy/[slug]`, `/kategorie/[slug]`) MUST render semantic SSR/ISR HTML with `JSON-LD`, `canonical`, and bidirectional `hreflang` (`cs` / `en`). Never call slow upstream APIs (Wikidata/OSM) on user request paths.
5. **License & GDPR Compliance:** Only permissive open-source dependencies (MIT/Apache-2.0/BSD/ISC/MPL-2.0) are permitted (`pnpm licenses:check`). Every Wikimedia Commons image must display its author and license; maps must display `© OpenStreetMap contributors` (ODbL).
6. **Conventional Commits & Branching:** Commits are enforced by Husky + Commitlint (`feat:`, `fix:`, `refactor:`, `perf:`, `docs:`, `test:`, `ci:`, `chore:`). Use standardized branch names (`feat/<slug>`, `fix/<slug>`, `chore/<slug>`, `docs/<slug>`) and submit all changes via pull requests.

## Key Commands

- `pnpm dev` — Run workspace dev servers
- `pnpm lint` — ESLint across all packages/apps
- `pnpm typecheck` — Strict TypeScript check
- `pnpm format:check` — Prettier verification
- `pnpm licenses:check` — Production dependency license audit
- `pnpm dotnet:format:check` — Verify C# formatting
- `pnpm dotnet:test` — Run .NET 11 xUnit test suite
- `pnpm gen:api` — Regenerate `@poklady/api-client` from `.NET` OpenAPI spec

## Repository Skills (`.agents/skills/`)

- `add-api-endpoint` — Scaffold a .NET 11 Vertical Slice + validator + test + regenerate TS client.
- `add-bilingual-feature` — Scaffold a CS/EN feature using `@poklady/ui` wrappers, loading skeletons, and error boundaries.
- `sync-sumava-data` — Safe Wikidata SPARQL & OSM Overpass sync rules with license filtering.
- `seo-and-perf-audit` — Verify JSON-LD, `hreflang`, sitemap, Core Web Vitals, and NextFaster prefetching.
- `verify-pr` — Full pre-PR verification gate (lint, typecheck, format, licenses, tests, build).
