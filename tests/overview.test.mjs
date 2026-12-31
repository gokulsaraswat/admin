import assert from "node:assert/strict";
import { test } from "node:test";

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, v),
};

const { applyOverviewFilter, copyLinksText, filterApps, matchesSearch, orderApps, parsePins, quickOpenApp, statusReportText, statusSummary, togglePin } =
  await import("../src/lib/overview.ts");
const { DEFAULT_PREFS, parsePrefs } = await import("../src/lib/prefs.ts");

const apps = [
  { id: "portfolio", name: "Portfolio", shortName: "Portfolio", mark: "P", ready: true, liveUrl: "https://bestportofolio.vercel.app/", sections: [{ slug: "posts", label: "Posts", description: "" }] },
  { id: "hub", name: "G Mobilize", shortName: "Mobilize", mark: "M", ready: true, liveUrl: "https://gokulmobilize.vercel.app/apps/", sections: [{ slug: "config", label: "Config", description: "" }] },
  { id: "gspace", name: "GSpace", shortName: "GSpace", mark: "S", ready: false, liveUrl: "https://g-space-mauve.vercel.app/", sections: [] },
  { id: "studio", name: "InkForge (Markdown Studio)", shortName: "InkForge", mark: "I", ready: false, sections: [] },
];

test("pins: junk dropped, toggle, pinned first in pin order", () => {
  assert.deepEqual(parsePins(null), []);
  assert.deepEqual(parsePins("not json"), []);
  assert.deepEqual(parsePins('{"a":1}'), []);
  assert.deepEqual(parsePins('["hub", 42, "hub", "BAD ID", "gspace"]'), ["hub", "gspace"]);
  assert.deepEqual(togglePin(["hub"], "gspace"), ["hub", "gspace"]);
  assert.deepEqual(togglePin(["hub", "gspace"], "hub"), ["gspace"]);
  assert.deepEqual(orderApps(apps, ["gspace", "hub", "missing"]).map((a) => a.id), ["gspace", "hub", "portfolio", "studio"]);
  assert.deepEqual(orderApps(apps, []).map((a) => a.id), apps.map((a) => a.id));
});

test("search: token-AND, accent-folded, section labels match", () => {
  assert.equal(matchesSearch("", "anything"), true);
  assert.equal(matchesSearch("hide live", "Hide live status dots"), true);
  assert.equal(matchesSearch("hide dots", "Hide live status"), false);
  assert.equal(matchesSearch("cafe", "Café settings"), true);
  assert.deepEqual(filterApps(apps, "mobilize config").map((a) => a.id), ["hub"]);
  assert.deepEqual(filterApps(apps, "posts").map((a) => a.id), ["portfolio"]);
  assert.deepEqual(filterApps(apps, "  ").map((a) => a.id), apps.map((a) => a.id));
  assert.deepEqual(filterApps(apps, "nope"), []);
});

test("copy links: live apps only, name — url lines", () => {
  const text = copyLinksText(apps);
  assert.equal(text.split("\n").length, 3);
  assert.match(text, /^Portfolio — https:\/\/bestportofolio\.vercel\.app\/$/m);
  assert.doesNotMatch(text, /InkForge/);
});

test("parsePrefs: import validation, new overview prefs round-trip, junk falls back", () => {
  const imported = parsePrefs({ theme: "light", overviewLayout: "grid", hideDescriptions: true, hideLiveStatus: true, hideContinue: true, accent: "teal" });
  assert.equal(imported.theme, "light");
  assert.equal(imported.overviewLayout, "grid");
  assert.equal(imported.hideDescriptions, true);
  assert.equal(imported.hideLiveStatus, true);
  assert.equal(imported.hideContinue, true);
  assert.deepEqual(parsePrefs(null), DEFAULT_PREFS);
  assert.deepEqual(parsePrefs([1, 2]), DEFAULT_PREFS);
  const junk = parsePrefs({ overviewLayout: "masonry", hideDescriptions: "yes", theme: "blue" });
  assert.equal(junk.overviewLayout, "list");
  assert.equal(junk.hideDescriptions, false);
  assert.equal(junk.theme, "dark");
  // Export shape re-imports identically.
  assert.deepEqual(parsePrefs(JSON.parse(JSON.stringify(imported))), imported);
});

test("status summary/report: counts, unknown = checking, no-site app honest", () => {
  const live = { portfolio: "reachable", hub: "unreachable" };
  assert.deepEqual(statusSummary(apps, live), { total: 4, ready: 2, liveSites: 3, reachable: 1, unreachable: 1, checking: 1 });
  const report = statusReportText(apps, live);
  assert.match(report, /^Super Admin status: 2\/4 apps admin-ready, 1\/3 live sites reachable, 1 unreachable, 1 checking\./m);
  assert.match(report, /- InkForge \(Markdown Studio\): live only, no live site$/m);
  assert.equal(parsePrefs({ hideStatusSummary: true }).hideStatusSummary, true);
  assert.equal(parsePrefs({ hideStatusSummary: "yes" }).hideStatusSummary, false);
  assert.equal(parsePrefs({}).slashSearch, true);
  assert.equal(parsePrefs({ slashSearch: false }).slashSearch, false);
  assert.equal(parsePrefs({ slashSearch: "no" }).slashSearch, true);
});

test("overview sort: az/ready order the rest, pins always on top, junk pref falls back", () => {
  assert.deepEqual(orderApps(apps, [], "az").map((a) => a.id), ["hub", "gspace", "studio", "portfolio"]);
  assert.deepEqual(orderApps(apps, [], "ready").map((a) => a.id), ["portfolio", "hub", "gspace", "studio"]);
  assert.deepEqual(orderApps(apps, ["studio"], "az").map((a) => a.id), ["studio", "hub", "gspace", "portfolio"]);
  assert.deepEqual(orderApps(apps, [], "default").map((a) => a.id), apps.map((a) => a.id));
  assert.equal(parsePrefs({ overviewSort: "az" }).overviewSort, "az");
  assert.equal(parsePrefs({ overviewSort: "ready" }).overviewSort, "ready");
  assert.equal(parsePrefs({ overviewSort: "newest" }).overviewSort, "default");
  assert.equal(parsePrefs({}).overviewSort, "default");
});

test("number keys: 1-9 pick visible app, junk/out-of-range null, pref defaults on", () => {
  assert.equal(quickOpenApp(apps, "1")?.id, "portfolio");
  assert.equal(quickOpenApp(apps, "4")?.id, "studio");
  assert.equal(quickOpenApp(apps, "5"), null);
  assert.equal(quickOpenApp(apps, "0"), null);
  assert.equal(quickOpenApp(apps, "a"), null);
  assert.equal(quickOpenApp([], "1"), null);
  assert.equal(parsePrefs({}).numberKeys, true);
  assert.equal(parsePrefs({ numberKeys: false }).numberKeys, false);
  assert.equal(parsePrefs({ numberKeys: "no" }).numberKeys, true);
});

test("filter chips: all/ready/live/pinned narrow without dropping search order", () => {
  assert.deepEqual(applyOverviewFilter(apps, "all", []).map((a) => a.id), apps.map((a) => a.id));
  assert.deepEqual(applyOverviewFilter(apps, "ready", []).map((a) => a.id), ["portfolio", "hub"]);
  assert.deepEqual(applyOverviewFilter(apps, "live", []).map((a) => a.id), ["portfolio", "hub", "gspace"]);
  assert.deepEqual(applyOverviewFilter(apps, "pinned", ["gspace"]).map((a) => a.id), ["gspace"]);
  assert.deepEqual(applyOverviewFilter(apps, "pinned", []), []);
  assert.equal(parsePrefs({}).hideOverviewFilters, false);
  assert.equal(parsePrefs({ hideOverviewFilters: true }).hideOverviewFilters, true);
  assert.equal(parsePrefs({}).ambientGlow, true);
  assert.equal(parsePrefs({ ambientGlow: false }).ambientGlow, false);
  assert.equal(parsePrefs({ ambientGlow: "no" }).ambientGlow, true);
});
