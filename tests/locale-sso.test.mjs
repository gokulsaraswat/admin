import assert from "node:assert/strict";
import { test } from "node:test";
const { LANGUAGES, detectLanguage, languageForCountry } = await import("../src/lib/locale.ts");
const { SSO_APPS, ssoLoginUrl } = await import("../src/lib/sso.ts");
const { parsePrefs } = await import("../src/lib/prefs.ts");
test("languages: 10+ Indian + major world, IP/browser detect", () => {
  assert.ok(LANGUAGES.length >= 20);
  for (const c of ["hi","bn","ta","te","mr","gu","kn","ml","pa","ur"]) assert.ok(LANGUAGES.some(([v])=>v===c), c);
  assert.equal(languageForCountry("IN"), "hi");
  assert.equal(detectLanguage("ta-IN", "IN"), "ta");
  assert.equal(detectLanguage("xx", "JP"), "ja");
  assert.equal(detectLanguage(null, null), "en");
});
test("SSO: one login, safe return only", () => {
  assert.equal(SSO_APPS.length, 4);
  assert.equal(ssoLoginUrl("/settings"), "/login?next=%2Fsettings");
  assert.equal(ssoLoginUrl("//evil.example"), "/login?next=%2F");
  assert.equal(ssoLoginUrl("https://evil.example"), "/login?next=%2F");
});
test("prefs: 12 accents, language, social/analytics on, notify off", () => {
  assert.equal(parsePrefs({accent:"rose"}).accent, "rose");
  assert.equal(parsePrefs({accent:"hotpink"}).accent, "green");
  assert.equal(parsePrefs({}).language, "auto");
  assert.equal(parsePrefs({language:"hi"}).language, "hi");
  assert.equal(parsePrefs({language:"../../x"}).language, "auto");
  assert.equal(parsePrefs({}).socialSync, true);
  assert.equal(parsePrefs({}).analytics, true);
  assert.equal(parsePrefs({}).notifications, false);
  assert.equal(parsePrefs({fontFamily:"serif",cursorStyle:"grab",transitionStyle:"fade",errorStyle:"calm"}).errorStyle, "calm");
  assert.equal(parsePrefs({fontFamily:"comic"}).fontFamily, "system");
  assert.equal(parsePrefs({}).errorStyle, "crazy");
});
