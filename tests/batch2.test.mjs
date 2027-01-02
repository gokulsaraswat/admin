import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const { ASK_AI_URL, MUSIC_URL, validCalLink, parseCalendar, topCounts } = await import("../src/lib/entries.ts");
const { buildJumpEntries } = await import("../src/lib/quick-jump.ts");
const { platformLinks } = await import("../src/lib/platform-nav.ts");

test("Ask AI + Music entries point at Portfolio entry hashes, in palette + shell", () => {
  assert.equal(ASK_AI_URL, "https://bestportofolio.vercel.app/#ask-ai");
  assert.equal(MUSIC_URL, "https://bestportofolio.vercel.app/#music");
  const entries = buildJumpEntries([], [], "https://bestportofolio.vercel.app/admin");
  assert.ok(entries.some((e) => e.label === "Ask AI" && e.external));
  assert.ok(entries.some((e) => e.label === "Music" && e.external));
  assert.match(read("../src/components/shell/shell.tsx"), /<AskMusic \/>/);
  assert.match(read("../src/components/ask-music.tsx"), /aria-label="Ask AI on Portfolio \(opens in new tab\)"/);
});

test("calendar nav for signed-in, Cal.com link strictly validated", () => {
  assert.ok(platformLinks({ superAdmin: false, roles: [] }).some((l) => l.href === "/calendar"));
  assert.equal(validCalLink("https://cal.com/gokul"), "https://cal.com/gokul");
  assert.equal(validCalLink("https://evil.example/cal.com"), null);
  assert.equal(validCalLink("http://cal.com/gokul"), null);
  assert.equal(validCalLink("https://cal.com/"), null);
  assert.equal(validCalLink("javascript:alert(1)"), null);
});

test("calendar items parsed, capped, sorted; junk dropped", () => {
  const items = parseCalendar(JSON.stringify([
    { date: "2027-02-01", title: "B post", kind: "Post" },
    { date: "2027-01-01", title: "A", kind: "Nope" },
    { date: "bad", title: "x" }, { date: "2027-01-02", title: "  " }, "junk",
  ]));
  assert.deepEqual(items.map((i) => i.title), ["A", "B post"]);
  assert.equal(items[0].kind, "Personal");
  assert.deepEqual(parseCalendar("not json"), []);
});

test("analytics top counts: device-only summary, junk filtered", () => {
  assert.deepEqual(topCounts('{"portfolio":3,"hub":9,"bad id!":99,"x":-1}'), [
    { id: "hub", count: 9 }, { id: "portfolio", count: 3 },
  ]);
  assert.deepEqual(topCounts(null), []);
});

test("hub draft-preview-publish steps + preview widths + explicit save", () => {
  const editor = read("../src/features/hub/config/editor.tsx");
  assert.match(editor, /Draft, preview, publish/);
  assert.match(editor, /Save draft/);
  assert.match(editor, /previewWidth === "phone" \? "24rem"/);
});

test("SEO/social auto card while crew home stays noindex; manifest shortcuts", () => {
  const layout = read("../src/app/layout.tsx");
  assert.match(layout, /index: false/);
  assert.match(layout, /openGraph:/);
  assert.match(layout, /twitter:/);
  const manifest = JSON.parse(read("../public/manifest.webmanifest"));
  assert.ok(manifest.shortcuts.some((s) => s.name === "Ask AI"));
  assert.ok(manifest.shortcuts.some((s) => s.name === "Calendar"));
  assert.match(read("../public/sw.js"), /super-admin-v24/);
});
