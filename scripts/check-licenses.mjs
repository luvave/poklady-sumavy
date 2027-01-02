#!/usr/bin/env node
import { execSync } from "node:child_process";

/**
 * CI License Compliance Gate.
 * Fails the build if any workspace dependency uses a copyleft (GPL/AGPL/SSPL)
 * or unapproved proprietary license.
 */
const ALLOWED_LICENSES = new Set([
  "MIT",
  "Apache-2.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "ISC",
  "0BSD",
  "MPL-2.0",
  "CC0-1.0",
  "CC-BY-4.0",
  "CC-BY-3.0",
  "Unlicense",
  "BlueOak-1.0.0",
  "Python-2.0",
  "Zlib",
  "LGPL-3.0-or-later",
]);

function isAllowedExpression(expr) {
  if (!expr || expr === "UNKNOWN") return false;
  const cleaned = expr.replace(/[()]/g, "").trim();
  if (ALLOWED_LICENSES.has(cleaned)) return true;

  // Allow OR expressions if at least one branch is permissive (e.g. "MIT OR Apache-2.0")
  if (cleaned.includes(" OR ")) {
    return cleaned.split(" OR ").some((part) => isAllowedExpression(part.trim()));
  }
  // Allow AND expressions only if every branch is permissive
  if (cleaned.includes(" AND ")) {
    return cleaned.split(" AND ").every((part) => isAllowedExpression(part.trim()));
  }
  return false;
}

try {
  const output = execSync("pnpm licenses list --recursive --json --prod", {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  const parsed = JSON.parse(output);
  const violations = [];

  for (const [license, packages] of Object.entries(parsed)) {
    if (!isAllowedExpression(license)) {
      for (const pkg of packages) {
        violations.push(`${pkg.name}@${pkg.versions?.join(",") ?? "?"} (${license})`);
      }
    }
  }

  if (violations.length > 0) {
    console.error("License audit FAILED — disallowed production dependency licenses found:");
    for (const v of violations) {
      console.error(`  - ${v}`);
    }
    process.exit(1);
  }

  console.log(
    "License audit PASSED — all production JS/TS dependencies use approved permissive licenses.",
  );
} catch (error) {
  console.error("License audit error:", error instanceof Error ? error.message : String(error));
  process.exit(1);
}
