---
name: sync-sumava-data
description: Guidelines for querying Wikidata SPARQL, Wikimedia Commons, and OpenStreetMap Overpass API for the Šumava region while preserving rate limits and open-source license compliance. Trigger when modifying data ingestion or seed pipelines.
---

# Šumava Semantic Web & OSM Data Sync

## Bounding Box

Šumava region approximate WGS84 bounding box: `south=48.55, west=13.05, north=49.30, east=14.35`.

## Mandatory Rules

1. **Never query Wikidata/Overpass on user request paths.** All external ingestion runs inside `.NET` `BackgroundService` sync jobs or offline seed routines and persists into PostgreSQL + PostGIS.
2. **Polite HTTP headers:** Always send a descriptive `User-Agent: PokladySumavy/1.0 (+https://pokladysumavy.cz)`.
3. **Wikimedia Commons License Gate:** Every imported image MUST record `image_author`, `image_license`, and `image_source_url`. Skip any media asset whose license is not explicitly `CC0`, `CC BY`, `CC BY-SA`, or `Public Domain`.
4. **OSM Attribution:** Any route rendering OSM/OpenFreeMap data must preserve visible `© OpenStreetMap contributors` (ODbL) attribution.
