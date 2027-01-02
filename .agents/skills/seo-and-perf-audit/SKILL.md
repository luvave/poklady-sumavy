---
name: seo-and-perf-audit
description: Audit public pages in apps/web for Google & Seznam SEO readiness (JSON-LD, hreflang, canonical, sitemap, next/og) and NextFaster performance (SSR/ISR, prefetching, bundle size, Core Web Vitals). Trigger before merging changes to public routes.
---

# SEO & NextFaster Performance Audit

## Checklist

1. **SSR HTML:** Confirm `curl` against `/cs/mista/[slug]`, `/cs/farmy/[slug]`, and `/cs/kategorie/[slug]` returns full `<h1>`, copy, nearby farm links, and `<script type="application/ld+json">` without client JS.
2. **Structured Data:** Verify valid Schema.org `TouristAttraction` (attractions), `LocalBusiness` (farms/crafts), `ItemList` (categories), and `BreadcrumbList`.
3. **Internationalization:** Confirm `<link rel="canonical">` and bidirectional `<link rel="alternate" hreflang="cs|en|x-default">` on every public route.
4. **Index Control:** Verify `/sitemap.xml` includes all curated/synced places, farms, and categories, and `/cs/pas` / `/en/passport` emit `noindex, nofollow`.
5. **Performance:** Confirm MapLibre GL is dynamically imported only on map routes, images use `next/image` with explicit dimensions (CLS `0.00`), and `<AppLink>` prefetches detail pages.
