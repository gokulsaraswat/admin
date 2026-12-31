import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const root = new URL("..", import.meta.url).pathname;

function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(entry.name) ? [path] : [];
  });
}

test("no cacheComponents-incompatible route segment config under src/app", () => {
  const config = readFileSync(join(root, "next.config.ts"), "utf8");
  assert.match(config, /cacheComponents:\s*true/);
  // `dynamic`/`fetchCache`/`revalidate` segment configs fail the
  // Turbopack build when cacheComponents is on; use connection() /
  // 'use cache' instead.
  const banned = /^\s*export\s+const\s+(dynamic|fetchCache|revalidate)\b/m;
  for (const file of sourceFiles(join(root, "src/app"))) {
    assert.doesNotMatch(readFileSync(file, "utf8"), banned, file);
  }
});

test("health probe stays per-request and reports booleans only", () => {
  const route = readFileSync(join(root, "src/app/api/health/route.ts"), "utf8");
  assert.match(route, /await connection\(\)/);
  assert.match(route, /supabase:\s*Boolean\(process\.env\./);
  assert.doesNotMatch(route, /:\s*process\.env\./);
  assert.match(route, /'Cache-Control':\s*'no-store'/);
});
