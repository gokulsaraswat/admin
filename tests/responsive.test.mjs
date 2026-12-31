import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("back-to-top follows the shell scroll region and clears dock/install", () => {
  const button = read("../src/components/back-to-top.tsx");
  assert.match(button, /capture: true/);
  assert.match(button, /data-scroll-region/);
  assert.match(button, /data-install-pill/);
  assert.match(read("../src/components/shell/app-area.tsx"), /data-scroll-region/);
  assert.match(read("../src/app/(admin)/(platform)/layout.tsx"), /data-scroll-region/);
});

test("install pill clears the dock on every shell route and the publish bar", () => {
  const pwa = read("../src/components/pwa.tsx");
  assert.match(pwa, /access-requests\|vault/);
  assert.match(pwa, /\/hub\/config/);
});

test("access-requests stay stacked through tablet; table scrolls, never crushes", () => {
  const table = read("../src/features/access-requests/requests-table.tsx");
  assert.match(table, /lg:hidden/);
  assert.match(table, /hidden overflow-x-auto[^"]*lg:block/);
  assert.match(table, /min-w-\[46rem\]/);
});

test("settings search counts language/font/cursor rows as visible", () => {
  const form = read("../src/features/settings/settings-form.tsx");
  const anyVisible = form.slice(form.indexOf("const anyVisible"), form.indexOf("return (", form.indexOf("const anyVisible")));
  for (const word of ["language", "cursor", "transitions", "error"]) assert.match(anyVisible, new RegExp(word));
});
