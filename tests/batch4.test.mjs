import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const { classifyError, retryCooldownMs, probeProvesBack, honestCopy, safeDigest, safeDiagnostics, embeddableUrl, EXCLUDED } = await import("../src/lib/error-state.ts");

test("offline only claimed when browser says so; copy honest", () => {
  assert.equal(classifyError(false), "offline");
  assert.equal(classifyError(true), "error");
  assert.match(honestCopy("offline").body, /no connection/);
  assert.match(honestCopy("offline").works, /no fake/);
  assert.match(honestCopy("not-found").body, /data is untouched/);
});

test("retry cooldown backs off and caps; probe must really succeed", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 99].map(retryCooldownMs), [0, 2000, 5000, 10000, 15000, 15000]);
  assert.equal(retryCooldownMs(NaN), 0);
  assert.equal(probeProvesBack(200), true);
  assert.equal(probeProvesBack(404), true);
  assert.equal(probeProvesBack(503), false);
  assert.equal(probeProvesBack(null), false);
});

test("diagnostics safe: no raw error text, digest charset-gated", () => {
  assert.equal(safeDigest("abc_123-XYZ"), "abc_123-XYZ");
  assert.equal(safeDigest("<script>"), null);
  assert.equal(safeDigest("x".repeat(65)), null);
  const d = safeDiagnostics("offline", 2, false, "bad digest!");
  assert.match(d, /online: no/);
  assert.doesNotMatch(d, /bad/);
  assert.ok(EXCLUDED.includes("blind-auto-reload") && EXCLUDED.includes("fake-back-online"));
});

test("crazy party on error + 404 + global, calm/reduce/contrast still it", () => {
  const party = read("../src/components/error-party.tsx");
  assert.match(party, /data-error-orbs/);
  assert.match(party, /data-error-chips/);
  assert.match(party, /Connection: offline — live data paused/);
  assert.match(party, /Retry in/);
  assert.match(party, /Copy diagnostics/);
  assert.match(read("../src/app/(admin)/error.tsx"), /ErrorParty/);
  assert.match(read("../src/app/not-found.tsx"), /kind="not-found" code="404"/);
  const css = read("../src/app/globals.css");
  for (const k of ["error-drift", "error-float", "forced-colors", 'data-error-style="calm"] [data-error-orbs]']) assert.ok(css.includes(k), k);
  const global = read("../src/app/global-error.tsx");
  assert.match(global, /ge-bounce/);
  assert.match(global, /Reload page/);
  assert.doesNotMatch(global, /error\.message/);
});

test("offline page probes for real, auto-probe backoff, honesty kept", () => {
  const off = read("../public/offline.html");
  assert.match(off, /G Crew needs a connection/);
  assert.match(off, /method:"HEAD", cache:"no-store"/);
  assert.match(off, /res\.status>=200 && res\.status<500/);
  assert.match(off, /no fake/);
  assert.match(off, /addEventListener\("online"/);
  assert.doesNotMatch(off.replace(/<script>[\s\S]*?<\/script>/g, ""), /\badmin\b/i);
  assert.match(read("../public/sw.js"), /super-admin-v2[5-9]/);
});

test("live offline banner in shell, back only on real online event", () => {
  const pwa = read("../src/components/pwa.tsx");
  assert.match(pwa, /data-conn-banner/);
  assert.match(pwa, /Offline — live data paused, device drafts safe/);
  assert.match(pwa, /addEventListener\("offline", onOffline\)/);
});

test("eye embed preview + tiny info, honest fallback", () => {
  assert.equal(embeddableUrl("https://g-space-mauve.vercel.app/"), "https://g-space-mauve.vercel.app/");
  assert.equal(embeddableUrl("http://example.com/"), null);
  assert.equal(embeddableUrl("javascript:alert(1)"), null);
  const overview = read("../src/components/overview-apps.tsx");
  assert.match(overview, /Preview \$\{app\.name\} \(eye\)/);
  assert.match(overview, /loading="lazy"/);
  assert.match(overview, /embedding blocked/);
  assert.match(read("../src/components/error-party.tsx"), /Show tiny info/);
});
