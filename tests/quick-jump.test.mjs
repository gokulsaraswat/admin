import assert from "node:assert/strict";
import { test } from "node:test";

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, v),
};

const { buildJumpEntries, filterJumpEntries, orderWithRecents, parseRecents, pushRecent } =
  await import("../src/lib/quick-jump.ts");
const { DEFAULT_PREFS, PREFS_KEY, readPrefs } = await import("../src/lib/prefs.ts");

const apps = [
  {
    id: "portfolio",
    name: "Portfolio",
    shortName: "Portfolio",
    mark: "P",
    ready: true,
    liveUrl: "https://bestportofolio.vercel.app/",
    sections: [{ slug: "posts", label: "Posts", description: "Blog posts pipeline" }],
  },
  {
    id: "gspace",
    name: "GSpace",
    shortName: "GSpace",
    mark: "S",
    ready: false,
    liveUrl: "https://g-space-mauve.vercel.app/",
    sections: [],
  },
];

test("entries cover platform, ready sections and live sites only", () => {
  const entries = buildJumpEntries(
    [{ href: "/", label: "Overview" }, { href: "/settings", label: "Settings" }],
    apps,
    "https://bestportofolio.vercel.app/admin",
  );
  const hrefs = entries.map((e) => e.href);
  assert.ok(hrefs.includes("/portfolio/posts"));
  assert.ok(hrefs.includes("https://g-space-mauve.vercel.app/"));
  assert.ok(!hrefs.includes("/gspace")); // not ready: no dead internal route
  assert.equal(new Set(entries.map((e) => e.id)).size, entries.length);
});

test("filter is token-AND with label matches first", () => {
  const entries = buildJumpEntries([{ href: "/settings", label: "Settings" }], apps, "https://x.example/admin");
  assert.equal(filterJumpEntries(entries, "posts")[0].href, "/portfolio/posts");
  assert.equal(filterJumpEntries(entries, "portfolio posts")[0].href, "/portfolio/posts");
  assert.deepEqual(filterJumpEntries(entries, "nope"), []);
  assert.equal(filterJumpEntries(entries, "  ").length, entries.length);
});

test("recents parse junk, dedupe, cap and order first", () => {
  assert.deepEqual(parseRecents("not json"), []);
  assert.deepEqual(parseRecents(JSON.stringify(["a", "a", 3, "b"])), ["a", "b"]);
  assert.deepEqual(pushRecent(["a", "b"], "b"), ["b", "a"]);
  const entries = buildJumpEntries([], apps, "https://x.example/admin");
  const ordered = orderWithRecents(entries, ["live:gspace", "gone"]);
  assert.equal(ordered[0].id, "live:gspace");
  assert.equal(ordered.length, entries.length);
});

test("quick jump prefs default shown + new tab, junk falls back", () => {
  assert.equal(DEFAULT_PREFS.hideQuickJump, false);
  assert.equal(DEFAULT_PREFS.quickJumpNewTab, true);
  store.set(PREFS_KEY, JSON.stringify({ hideQuickJump: true, quickJumpNewTab: false }));
  assert.equal(readPrefs().hideQuickJump, true);
  assert.equal(readPrefs().quickJumpNewTab, false);
  store.set(PREFS_KEY, JSON.stringify({ hideQuickJump: "yes", quickJumpNewTab: "no" }));
  assert.equal(readPrefs().hideQuickJump, false);
  assert.equal(readPrefs().quickJumpNewTab, true);
  store.clear();
});

test("smart search: subsequence + spaceless typing still finds entries", () => {
  const entries = buildJumpEntries([{ href: "/settings", label: "Settings" }], apps, "https://x.example/admin");
  assert.equal(filterJumpEntries(entries, "gspc")[0].href, "https://g-space-mauve.vercel.app/");
  assert.equal(filterJumpEntries(entries, "sttngs")[0].href, "/settings");
  assert.deepEqual(filterJumpEntries(entries, "zzzz"), []);
});
