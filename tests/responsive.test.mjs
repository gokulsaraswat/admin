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

test("vault page has the same padded max-width main as every other page", () => {
  const page = read("../src/app/(admin)/(platform)/vault/page.tsx");
  assert.match(page, /<main className="mx-auto w-full max-w-3xl px-4 py-5 safe-bottom/);
  const vault = read("../src/features/vault.tsx");
  assert.match(vault, /overflow-x-auto[^"]*\[scrollbar-width:none\]/); // kind chips one line
  assert.match(vault, /min-h-11 w-full min-w-0 rounded-full bg-accent\/50/); // inputs shrink, never overflow
});

test("settings chips/swatches are one-line scroll rows, export box cannot crush the title", () => {
  const form = read("../src/features/settings/settings-form.tsx");
  assert.match(form, /aria-label=\{label\} className="flex min-w-0 max-w-full gap-1 overflow-x-auto/);
  assert.match(form, /aria-label="Accent" className="flex min-w-0 max-w-full gap-1\.5 overflow-x-auto/);
  assert.match(form, /sm:w-\[min\(24rem,55%\)\]/);
  assert.doesNotMatch(form, /flex flex-wrap gap-1"/);
});

test("overlays fit short landscape and landscape-notch safe areas", () => {
  assert.match(read("../src/components/shell/quick-jump.tsx"), /sm:max-h-\[min\(34rem,calc\(88dvh/);
  assert.match(read("../src/components/shell/quick-jump.tsx"), /100dvh-1\.5rem-env\(safe-area-inset-bottom\)/);
  assert.match(read("../src/components/shell/mobile-menu.tsx"), /env\(safe-area-inset-left\)\+0\.75rem/);
});

test("dock items keep 44px tap width and scroll instead of crushing", () => {
  const dock = read("../src/components/shell/mobile-dock.tsx");
  assert.match(dock, /overflow-x-auto/);
  assert.match(dock, /min-w-11 flex-1 shrink-0 basis-11/);
  assert.match(dock, /aria-label=\{item\.external/);
});

test("centred screens do not clip their top on short viewports", () => {
  for (const path of ["../src/app/login/page.tsx", "../src/app/not-found.tsx", "../src/app/(admin)/error.tsx", "../src/components/shell/app-area.tsx"]) {
    const src = read(path);
    assert.match(src, /my-auto w-full max-w-sm/, path);
    assert.doesNotMatch(src, /items-center justify-center/, path);
  }
});

test("offline screen honours font/error/language settings, SW bumped", async () => {
  const { readFileSync } = await import("node:fs");
  const offline = readFileSync(new URL("../public/offline.html", import.meta.url), "utf8");
  assert.match(offline, /data-error-style="calm"/);
  assert.match(offline, /data-font-family="serif"/);
  assert.match(offline, /prefers-reduced-motion: reduce/);
  assert.match(read("../public/sw.js"), /super-admin-v24/);
  assert.match(read("../src/components/shell/quick-jump.tsx"), /PageDown/);
  assert.match(read("../src/lib/prefs.ts"), /dir = prefs\.language === "ar"/);
});

test("hidden admin wording: visible UI says G Crew / Employee / Crew lead, values unchanged", () => {
  const decide = read("../src/features/access-requests/decide-form.tsx");
  assert.match(decide, /<option value="member">Employee<\/option>/);
  assert.match(decide, /<option value="admin">Crew lead<\/option>/);
  assert.match(read("../src/app/layout.tsx"), /title: "G Crew"/);
  assert.match(read("../public/manifest.webmanifest"), /"short_name": "G Crew"/);
  assert.match(read("../public/offline.html"), /Offline · G Crew/);
  assert.match(read("../public/sw.js"), /super-admin-v24/);
  const form = read("../src/features/settings/settings-form.tsx");
  assert.doesNotMatch(form, /Admin-ready|Install Admin|admin area/);
  assert.match(form, /sticky top-\[calc\(max\(3\.75rem/); // pinned below phone top bar, never over it
});

test("phone dock: GSpace first cross-link, every live app reachable, login email-link + show password", () => {
  const dock = read("../src/components/shell/mobile-dock.tsx");
  assert.ok(dock.indexOf('...external("gspace")') < dock.indexOf(".filter((app) => app.ready)"), "GSpace before crew areas");
  assert.match(dock, /external\("studio"\)/);
  assert.match(dock, /opens in new tab/);
  const form = read("../src/app/login/login-form.tsx");
  assert.match(form, /Show password/);
  assert.match(form, /Email me a sign-in link/);
  const actions = read("../src/app/login/actions.ts");
  assert.match(actions, /signInWithOtp/);
  assert.match(actions, /shouldCreateUser: true/);
});

test("notifications/analytics/social are working switches, voice answers, hidden-match empty state", () => {
  const form = read("../src/features/settings/settings-form.tsx");
  assert.match(form, /Notification\.requestPermission/);
  assert.match(form, /showNotification\("G Crew notifications on"/);
  assert.match(form, /gcrew-open-counts/); // analytics off clears counts
  assert.match(form, /accent colour color green teal/); // accent names searchable
  const sw = read("../public/sw.js");
  assert.match(sw, /notificationclick/);
  assert.match(sw, /super-admin-v24/);
  const overview = read("../src/components/overview-apps.tsx");
  assert.match(overview, /Voice search is not supported/);
  assert.match(overview, /Listening… say an app name/);
  assert.match(overview, /quickList\.length === 0/);
  assert.match(overview, /countOpen\(app\.id\)/);
  const vault = read("../src/features/vault.tsx");
  assert.ok(vault.indexOf("GSpace — notes") < vault.indexOf("Blog — write"), "GSpace first in vault sync");
  assert.match(vault, /const restored = parsePrefs\(data\.prefs\)/);
  const login = read("../src/app/login/login-form.tsx");
  assert.match(login, /Caps Lock is on/);
  assert.match(login, /EmailForms/); // one shared email across password + link forms
});

test("no-role customers keep live cross-links in rail/menu/quick-jump/overview, GSpace first defaults", () => {
  assert.match(read("../src/components/shell/rail.tsx"), /managedApps\.filter\(\(app\) => !app\.ready/);
  assert.match(read("../src/components/shell/mobile-menu.tsx"), /managedApps\.filter/);
  assert.match(read("../src/lib/quick-jump.ts"), /liveApps/);
  const page = read("../src/app/(admin)/(platform)/page.tsx");
  assert.match(page, /sessionApps\.length === 0 &&/);
  assert.match(page, /<OverviewApps/);
  const editor = read("../src/features/hub/config/editor.tsx");
  assert.ok(editor.indexOf('id: "gspace"') < editor.indexOf('id: "portfolio"'), "GSpace first tile default");
});

test("vault kind chips filter the list; imported links https-only; toggle one line", () => {
  const vault = read("../src/features/vault.tsx");
  assert.match(vault, /const visible = items\.filter\(\(i\) => i\.kind === kind\)/);
  assert.match(vault, /visible\.map/);
  assert.match(vault, /cleanItems/);
  assert.match(vault, /e\.target\.value=""/); // same backup re-importable
  const toggle = read("../src/app/login/audience-toggle.tsx");
  assert.match(toggle, /flex-nowrap/);
  assert.match(toggle, /Customer/); assert.match(toggle, /Employee/);
  assert.doesNotMatch(toggle, />[^<]*Admin/); // no Admin word in UI
  const overview = read("../src/components/overview-apps.tsx");
  assert.match(overview, /whitespace-nowrap rounded-full px-4/); // filter chips one line
});

test("boss-by-email sees every app + can decide; vault restore progress/honest/dedupe", () => {
  const session = read("../src/lib/session.ts");
  assert.match(session, /apps: superAdmin \? \[\.\.\.managedApps\]/);
  const table = read("../src/features/access-requests/requests-table.tsx");
  assert.equal((table.match(/const canDecide = superAdmin \|\|/g) || []).length, 2);
  const vault = read("../src/features/vault.tsx");
  assert.match(vault, /hasProgress/);
  assert.match(vault, /gcrew-progress", String\(v\)/);
  assert.match(vault, /if \(!hasVault && !hasPrefs && !hasProgress\)/);
  assert.match(vault, /seen\.has\(id\)/);
  assert.match(read("../public/sw.js"), /super-admin-v24/);
});

test("settings async/import/reset honesty; voice stops; vault trim/enter; SW v19", () => {
  const form = read("../src/features/settings/settings-form.tsx");
  assert.match(form, /prefsRef\.current/);
  assert.match(form, /\.\.\.prefsRef\.current, \.\.\.\(parsed/);
  assert.match(form, /setTimeout\(\(\) => setConfirmingReset\(false\), 5000\)/);
  assert.match(form, /searchRef\.current\?\.focus\(\)/);
  const overview = read("../src/components/overview-apps.tsx");
  assert.match(overview, /voiceRec\.current\?\.stop/);
  assert.match(overview, /!app\.ready && !app\.liveUrl/);
  const vault = read("../src/features/vault.tsx");
  assert.match(vault, /url\.trim\(\)/);
  assert.match(vault, /setTimeout\(\(\) => URL\.revokeObjectURL/);
  assert.match(read("../public/sw.js"), /super-admin-v24/);
});

test("human-eye 03:20: no Admin word on offline/health; SW v19", () => {
  assert.doesNotMatch(read("../public/offline.html").replace(/<script>[\s\S]*?<\/script>/g, ""), /\badmin\b/i); // visible text, storage key excluded
  assert.match(read("../public/offline.html"), /G Crew needs a connection/);
  const health = read("../src/app/api/health/route.ts");
  assert.match(health, /service: 'g-crew'/);
  assert.doesNotMatch(health, /super-admin|Super Admin/);
  assert.match(read("../public/sw.js"), /super-admin-v24/);
});

test("access-requests show cute app/role labels, never raw admin ids (Ft)", () => {
  const table = read("../src/features/access-requests/requests-table.tsx");
  assert.match(table, /admin: "G Crew"/);
  assert.match(table, /admin: "Crew lead"/);
  assert.match(table, /member: "Employee"/);
  assert.doesNotMatch(table, /\{r\.app\}|\{r\.requested_role\}|r\.app, r\.requested_role/);
});

test("vault save honesty, cross-tab sync, IME-safe Enter", () => {
  const vault = read("../src/features/vault.tsx");
  assert.match(vault, /const save = \(next: Item\[\]\): boolean/);
  assert.match(vault, /refused to save/);
  assert.match(vault, /addEventListener\("storage", onStorage\)/);
  assert.match(vault, /!e\.nativeEvent\.isComposing/);
});

test("voice generation guard, quick-jump trap/IME, install prompt kept while hidden", () => {
  assert.match(read("../src/components/overview-apps.tsx"), /voiceGen/);
  const jump = read("../src/components/shell/quick-jump.tsx");
  assert.match(jump, /event\.key !== "Tab"/);
  assert.match(jump, /!event\.nativeEvent\.isComposing/);
  assert.match(read("../src/components/pwa.tsx"), /unhiding in Settings later this session/);
  assert.match(read("../src/features/settings/settings-form.tsx"), /notifBlocked/);
});

test("orientation: tablet portrait mobile-like dock, landscape laptop-like rail", () => {
  const css = read("../src/app/globals.css");
  assert.match(css, /@media \(min-width: 768px\) and \(max-width: 1024px\) and \(orientation: portrait\)/);
  assert.match(css, /\[data-shell-rail\], \[data-shell-sidebar\] \{ display: none !important; \}/);
  assert.match(css, /\[data-shell-dock\] \{[\s\S]*?translateX\(-50%\)/);
  assert.match(css, /@media \(min-width: 768px\) and \(max-height: 30rem\) and \(orientation: landscape\)/);
  assert.match(read("../src/components/shell/mobile-dock.tsx"), /data-shell-dock/);
  assert.match(read("../public/sw.js"), /super-admin-v24/);
});

test("picked YES: live preview, offline draft, dated backup preview, keyboard-safe, magic resend", () => {
  const editor = read("../src/features/hub/config/editor.tsx");
  assert.match(editor, /Live preview/);
  assert.match(editor, /gcrew-hub-config-draft/);
  assert.match(editor, /Restore draft/);
  assert.match(editor, /g-mobilize-tiles-\$\{stamp\}\.json/);
  const vault = read("../src/features/vault.tsx");
  assert.match(vault, /gcrew-backup-\$\{new Date\(\)\.toISOString\(\)\.slice\(0, 10\)\}\.json/);
  assert.match(vault, /pendingRestore/);
  assert.match(vault, /nothing is overwritten until Restore/);
  const css = read("../src/app/globals.css");
  assert.match(css, /Keyboard-safe typing/);
  assert.match(css, /scroll-margin-bottom/);
  assert.match(read("../src/app/login/login-form.tsx"), /Send again/);
  assert.match(read("../src/app/login/audience-toggle.tsx"), /addEventListener\("storage"/);
});
