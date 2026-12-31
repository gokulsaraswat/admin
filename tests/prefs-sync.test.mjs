import assert from "node:assert/strict";
import { test } from "node:test";

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, v),
};
let schemeDark = true;
const schemeListeners = new Set();
globalThis.matchMedia = () => ({
  get matches() { return schemeDark; },
  addEventListener: (_t, fn) => schemeListeners.add(fn),
  removeEventListener: (_t, fn) => schemeListeners.delete(fn),
});
const classes = new Set();
globalThis.document = {
  documentElement: {
    classList: { toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)), contains: (c) => classes.has(c) },
    dataset: {},
  },
  querySelector: () => null,
};
globalThis.window = new EventTarget();
globalThis.window.dispatchEvent = globalThis.window.dispatchEvent.bind(globalThis.window);

const { DEFAULT_PREFS, PREFS_KEY, applyPrefs, isDarkTheme, subscribePrefs } = await import("../src/lib/prefs.ts");

test("system theme follows the OS scheme", () => {
  schemeDark = true;
  assert.equal(isDarkTheme({ ...DEFAULT_PREFS, theme: "system" }), true);
  schemeDark = false;
  assert.equal(isDarkTheme({ ...DEFAULT_PREFS, theme: "system" }), false);
  assert.equal(isDarkTheme({ ...DEFAULT_PREFS, theme: "dark" }), true);
  assert.equal(isDarkTheme({ ...DEFAULT_PREFS, theme: "light" }), false);
});

test("cross-tab storage change is applied, not just mirrored", () => {
  const seen = [];
  const off = subscribePrefs((p) => seen.push(p.theme));
  applyPrefs({ ...DEFAULT_PREFS, theme: "dark" });
  assert.equal(classes.has("dark"), true);
  // Another tab writes light, then this tab gets the storage event.
  store.set(PREFS_KEY, JSON.stringify({ ...DEFAULT_PREFS, theme: "light" }));
  window.dispatchEvent(Object.assign(new Event("storage"), { key: PREFS_KEY, newValue: store.get(PREFS_KEY) }));
  assert.equal(classes.has("dark"), false);
  assert.equal(seen.at(-1), "light");
  off();
});

test("OS scheme flip re-applies only in system theme", () => {
  store.set(PREFS_KEY, JSON.stringify({ ...DEFAULT_PREFS, theme: "system" }));
  const off = subscribePrefs(() => {});
  schemeDark = true;
  schemeListeners.forEach((fn) => fn());
  assert.equal(classes.has("dark"), true);
  schemeDark = false;
  schemeListeners.forEach((fn) => fn());
  assert.equal(classes.has("dark"), false);
  off();
  assert.equal(schemeListeners.size, 0);
});

test("unrelated storage keys ignored; removal applies without resurrecting prefs", () => {
  const off = subscribePrefs(() => {});
  applyPrefs({ ...DEFAULT_PREFS, theme: "dark" });
  store.set(PREFS_KEY, JSON.stringify({ ...DEFAULT_PREFS, theme: "light" }));
  window.dispatchEvent(Object.assign(new Event("storage"), { key: "other-app", newValue: "x" }));
  assert.equal(classes.has("dark"), true);
  store.delete(PREFS_KEY);
  store.delete("theme");
  window.dispatchEvent(Object.assign(new Event("storage"), { key: PREFS_KEY, newValue: null }));
  assert.equal(store.has(PREFS_KEY), false);
  off();
});
