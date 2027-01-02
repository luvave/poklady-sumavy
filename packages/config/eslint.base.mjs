import js from "@eslint/js";
import jsxA11y from "eslint-plugin-jsx-a11y";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

/**
 * Shared ESLint 9 flat config enforcing strict TypeScript, accessibility,
 * React hooks, and low-coupling wrapper boundaries across the monorepo.
 */
export const baseConfig = tseslint.config(
  {
    ignores: [
      "**/node_modules/**",
      "**/.next/**",
      "**/.turbo/**",
      "**/dist/**",
      "**/src/generated/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    plugins: {
      "jsx-a11y": jsxA11y,
      "react-hooks": reactHooks,
    },
    rules: {
      ...jsxA11y.flatConfigs.recommended.rules,
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "inline-type-imports" },
      ],
      "@typescript-eslint/no-explicit-any": "error",
    },
  },
);

/**
 * Low-coupling architectural boundary rule for apps/web feature & route code:
 * External UI, data, map, auth, and i18n libraries MUST only be imported
 * inside dedicated wrapper layers (packages/ui or apps/web/src/lib/*).
 */
export const webWrapperBoundaryConfig = {
  files: ["src/app/**/*.{ts,tsx}", "src/features/**/*.{ts,tsx}"],
  rules: {
    "no-restricted-imports": [
      "error",
      {
        patterns: [
          {
            group: ["@mantine/*"],
            message:
              "Import UI primitives from '@poklady/ui' wrapper instead of '@mantine/*' directly.",
          },
          {
            group: ["@tanstack/*"],
            message:
              "Import query/table/virtual utilities from '@/lib/query' or '@poklady/ui' wrappers instead of '@tanstack/*' directly.",
          },
          {
            group: ["maplibre-gl", "react-map-gl", "react-map-gl/*"],
            message: "Import map components from '@/lib/map' wrapper instead of MapLibre directly.",
          },
          {
            group: ["@clerk/*"],
            message:
              "Import auth hooks/guards from '@/lib/auth' wrapper instead of '@clerk/*' directly.",
          },
        ],
      },
    ],
  },
};
