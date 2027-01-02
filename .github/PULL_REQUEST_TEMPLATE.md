## Summary

<!-- Briefly describe what changed and why. -->

## Type of Change

- [ ] `feat`: New feature
- [ ] `fix`: Bug fix
- [ ] `refactor`: Code refactoring (no behavior change)
- [ ] `perf`: Performance or SEO improvement
- [ ] `docs` / `chore` / `ci`: Documentation, tooling, or CI

## Checklist

- [ ] All code, identifiers, types, and comments are in English
- [ ] External libraries are accessed only through internal wrappers (`@poklady/ui`, `apps/web/src/lib/*`, `Infrastructure/*`)
- [ ] Bilingual UI strings updated in both `cs.json` and `en.json` (if UI changed)
- [ ] SEO metadata / JSON-LD / attributions verified (if public routes changed)
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm licenses:check`, `dotnet format --verify-no-changes`, and tests pass
