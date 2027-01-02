import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const care = await import("../src/lib/care.ts");
const { platformLinks } = await import("../src/lib/platform-nav.ts");

test("resume Overleaf link strictly validated, no builder", () => {
  assert.equal(care.validOverleaf("https://www.overleaf.com/project/abc"), "https://www.overleaf.com/project/abc");
  assert.equal(care.validOverleaf("https://evil.example/overleaf.com"), null);
  assert.equal(care.validOverleaf("http://www.overleaf.com/project/abc"), null);
  assert.equal(care.validOverleaf("https://www.overleaf.com/"), null);
  assert.match(read("../src/features/care.tsx"), /no builder/);
});

test("case + reply templates parse, fill, junk dropped", () => {
  const t = care.parseTemplates(JSON.stringify([{ name: "Case", body: "# {name}" }, { name: "", body: "x" }, "junk"]));
  assert.equal(t.length, 1);
  assert.equal(care.fillTemplate("Hi {name}, re {topic}", { name: " Ft " }), "Hi Ft, re {topic}");
  assert.match(care.CASE_STARTER, /## Result/);
});

test("course progress clamped + overall", () => {
  const c = care.parseCourses([{ title: "Spring", done: 99, total: 10 }, { title: "Kafka", done: 1, total: 10 }, { title: "Bad", done: 1, total: 0 }]);
  assert.equal(c.length, 2);
  assert.equal(care.coursePct(c[0]), 100);
  assert.equal(care.overallPct(c), 55);
});

test("inactive policy: opt-in off by default, 15 warn / 30 delete / 45 export", () => {
  assert.deepEqual(care.parsePolicy(null), { optIn: false, warnDays: 15, deleteDays: 30, exportDays: 45 });
  assert.equal(care.inactiveStage(999, care.parsePolicy(null)), "off");
  const on = care.parsePolicy({ optIn: true });
  assert.equal(care.inactiveStage(14, on), "active");
  assert.equal(care.inactiveStage(15, on), "warn");
  assert.equal(care.inactiveStage(30, on), "delete");
  assert.equal(care.inactiveStage(45, on), "export-only");
  // inverted numbers are normalised, never delete before warn
  const fixed = care.parsePolicy({ optIn: true, warnDays: 40, deleteDays: 10, exportDays: 5 });
  assert.ok(fixed.warnDays <= fixed.deleteDays && fixed.deleteDays <= fixed.exportDays);
});

test("testimonial approval states + GSpace directory first + perf grades", () => {
  const q = care.parseTestimonials([{ name: "A", quote: "Great", state: "approved" }, { name: "B", quote: "Ok", state: "weird" }, { name: "", quote: "x" }]);
  assert.deepEqual(q.map((x) => x.state), ["approved", "pending"]);
  assert.equal(care.GSPACE_DIRECTORY[0].name, "GSpace");
  assert.deepEqual([...care.SYNC_SOURCES], ["GitHub", "LinkedIn", "YouTube", "X"]);
  assert.equal(care.perfGrade(100), "fast");
  assert.equal(care.perfGrade(5000), "very slow");
  assert.equal(care.perfGrade(NaN), "unknown");
});

test("care nav + page sections, no quiz, no Admin word in UI copy", () => {
  assert.ok(platformLinks({ superAdmin: false, roles: [] }).some((l) => l.href === "/care"));
  const ui = read("../src/features/care.tsx");
  for (const s of ["Resume — LaTeX", "Case-study templates", "Course progress", "Inactive accounts", "Contact inbox", "Testimonials — approval", "auto-sync status", "GSpace directory", "Performance checks"]) assert.ok(ui.includes(s), s);
  assert.doesNotMatch(ui, /quiz/i);
  assert.doesNotMatch(ui, />[^<]*\bAdmin\b/);
  assert.match(read("../public/sw.js"), /super-admin-v26/);
});
