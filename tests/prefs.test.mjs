import assert from "node:assert/strict";
import { test } from "node:test";

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, v),
};
const { DEFAULT_PREFS, PREFS_KEY, readPrefs } = await import("../src/lib/prefs.ts");

test("defaults are dark soft-green normal contrast", () => {
  store.clear();
  assert.deepEqual(readPrefs(), DEFAULT_PREFS);
  assert.equal(DEFAULT_PREFS.accent, "green");
  assert.equal(DEFAULT_PREFS.contrast, "normal");
  assert.equal(DEFAULT_PREFS.hideInstall, false);
});

test("saved accent/contrast round-trip, junk falls back", () => {
  store.set(PREFS_KEY, JSON.stringify({ accent: "violet", contrast: "high", theme: "light" }));
  const prefs = readPrefs();
  assert.equal(prefs.accent, "violet");
  assert.equal(prefs.contrast, "high");
  assert.equal(prefs.theme, "light");
  store.set(PREFS_KEY, JSON.stringify({ accent: "hotpink", contrast: "ultra", hideInstall: "yes" }));
  assert.equal(readPrefs().hideInstall, false);
  assert.equal(readPrefs().accent, "green");
  assert.equal(readPrefs().contrast, "normal");
  store.set(PREFS_KEY, "not json");
  assert.deepEqual(readPrefs(), DEFAULT_PREFS);
});

test("non-object stored prefs fall back, legacy theme honoured", () => {
  store.set("theme", "light");
  for (const junk of ["null", "[]", '"dark"', "42"]) {
    store.set(PREFS_KEY, junk);
    assert.equal(readPrefs().theme, "light", junk);
  }
  store.delete("theme");
  store.set(PREFS_KEY, "null");
  assert.deepEqual(readPrefs(), DEFAULT_PREFS);
});

test("corrupt prefs JSON still honours the legacy theme", () => {
  store.set("theme", "light");
  store.set(PREFS_KEY, "not json{");
  assert.equal(readPrefs().theme, "light");
  store.clear();
});
