import assert from "node:assert/strict";
import { test } from "node:test";

const { parseSupabaseEnv } = await import("../src/lib/supabase/env.ts");
const { themeScript } = await import("../src/lib/theme.ts");

test("supabase env: missing, blank or malformed is not-connected (null), never a throw", () => {
  assert.equal(parseSupabaseEnv({}), null);
  assert.equal(parseSupabaseEnv({ NEXT_PUBLIC_SUPABASE_URL: " ", NEXT_PUBLIC_SUPABASE_ANON_KEY: "k" }), null);
  assert.equal(parseSupabaseEnv({ NEXT_PUBLIC_SUPABASE_URL: "not a url", NEXT_PUBLIC_SUPABASE_ANON_KEY: "k" }), null);
  assert.equal(parseSupabaseEnv({ NEXT_PUBLIC_SUPABASE_URL: "http://x.supabase.co", NEXT_PUBLIC_SUPABASE_ANON_KEY: "k" }), null);
  assert.equal(parseSupabaseEnv({ NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co", NEXT_PUBLIC_SUPABASE_ANON_KEY: " " }), null);
  assert.equal(parseSupabaseEnv({ NEXT_PUBLIC_SUPABASE_URL: "https://user:pass@x.supabase.co", NEXT_PUBLIC_SUPABASE_ANON_KEY: "k" }), null);
  assert.equal(parseSupabaseEnv({ NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co/auth/v1", NEXT_PUBLIC_SUPABASE_ANON_KEY: "k" }), null);
  assert.equal(parseSupabaseEnv({ NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co?x=1", NEXT_PUBLIC_SUPABASE_ANON_KEY: "k" }), null);
  assert.equal(parseSupabaseEnv({ NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co", NEXT_PUBLIC_SUPABASE_ANON_KEY: "a b" }), null);
});

test("supabase env: a secret/service-role key in the public anon slot is refused", () => {
  const jwt = (role) => `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ role })).toString("base64url")}.sig`;
  const env = (key) => parseSupabaseEnv({ NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co", NEXT_PUBLIC_SUPABASE_ANON_KEY: key });
  assert.equal(env("sb_secret_abc123"), null);
  assert.equal(env(jwt("service_role")), null);
  assert.equal(env("k".repeat(4097)), null);
  assert.deepEqual(env(jwt("anon")), { url: "https://x.supabase.co", anonKey: jwt("anon") });
  assert.deepEqual(env("sb_publishable_abc123"), { url: "https://x.supabase.co", anonKey: "sb_publishable_abc123" });
});

test("supabase env: https and localhost http connect, trailing slash trimmed", () => {
  assert.deepEqual(
    parseSupabaseEnv({ NEXT_PUBLIC_SUPABASE_URL: " https://x.supabase.co/ ", NEXT_PUBLIC_SUPABASE_ANON_KEY: " k " }),
    { url: "https://x.supabase.co", anonKey: "k" },
  );
  assert.deepEqual(
    parseSupabaseEnv({ NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321", NEXT_PUBLIC_SUPABASE_ANON_KEY: "k" }),
    { url: "http://127.0.0.1:54321", anonKey: "k" },
  );
});

function runThemeScript(prefs, { osDark = false, legacy = null, raw = null, storageThrows = false } = {}) {
  const classes = new Set();
  const dataset = {};
  const store = new Map([["admin-prefs", raw ?? JSON.stringify(prefs)]]);
  if (legacy !== null) store.set("theme", legacy);
  const fn = new Function("localStorage", "document", "matchMedia", themeScript);
  fn(
    { getItem: (k) => { if (storageThrows) throw new Error("blocked"); return store.get(k) ?? null; } },
    {
      documentElement: { classList: { add: (c) => classes.add(c) }, dataset },
      querySelector: () => null,
    },
    () => ({ matches: osDark }),
  );
  return { dark: classes.has("dark"), dataset };
}

test("pre-paint prefs: junk booleans/theme cannot half-apply settings", () => {
  const junk = runThemeScript({ theme: "junk", reduceMotion: "false", hideNotReady: "yes", hideInstall: 1 }, { osDark: false });
  assert.equal(junk.dark, true); // default theme is dark
  assert.equal(junk.dataset.reduceMotion, undefined);
  assert.equal(junk.dataset.hideNotReady, undefined);
  assert.equal(junk.dataset.hideInstall, undefined);
  assert.equal(runThemeScript({ theme: "system" }, { osDark: false }).dark, false);
  assert.equal(runThemeScript({ theme: "system" }, { osDark: true }).dark, true);
  assert.equal(runThemeScript({ theme: "light", reduceMotion: true }).dataset.reduceMotion, "true");
});

test("pre-paint: corrupt prefs JSON still honours legacy; blocked storage still defaults dark", () => {
  assert.equal(runThemeScript({}, { raw: "{corrupt", legacy: "light" }).dark, false);
  assert.equal(runThemeScript({}, { raw: "{corrupt" }).dark, true);
  assert.equal(runThemeScript({}, { storageThrows: true }).dark, true);
});

test("pre-paint: first visit (no prefs, no legacy) is dark, matching DEFAULT_PREFS", () => {
  assert.equal(runThemeScript({}, { osDark: false }).dark, true);
  assert.equal(runThemeScript({}, { osDark: false, legacy: "light" }).dark, false);
  assert.equal(runThemeScript({}, { osDark: true, legacy: "light" }).dark, false);
});

test("supabase env: http on [::1] connects like localhost/127.0.0.1 (oauth-origin parity)", () => {
  assert.deepEqual(
    parseSupabaseEnv({ NEXT_PUBLIC_SUPABASE_URL: "http://[::1]:54321", NEXT_PUBLIC_SUPABASE_ANON_KEY: "k" }),
    { url: "http://[::1]:54321", anonKey: "k" },
  );
});

test("pre-paint: font/cursor/transition/error/language survive reload, junk cannot", () => {
  const ok = runThemeScript({ theme: "dark", fontFamily: "serif", cursorStyle: "grab", transitionStyle: "none", errorStyle: "calm", notifications: true, language: "ar" });
  assert.equal(ok.dataset.fontFamily, "serif");
  assert.equal(ok.dataset.cursorStyle, "grab");
  assert.equal(ok.dataset.transitionStyle, "none");
  assert.equal(ok.dataset.errorStyle, "calm");
  assert.equal(ok.dataset.notifications, "on");
  assert.equal(ok.dataset.language, "ar");
  const junk = runThemeScript({ theme: "dark", fontFamily: "comic", cursorStyle: "x", transitionStyle: "x", errorStyle: "x", language: "x\" onload=\"y" });
  assert.equal(junk.dataset.fontFamily, undefined);
  assert.equal(junk.dataset.errorStyle, undefined);
  assert.equal(junk.dataset.language, undefined);
});
