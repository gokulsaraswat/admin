import assert from "node:assert/strict";
import { test } from "node:test";
import { safeNext } from "../src/app/auth/callback/safe-next.ts";

const origin = "https://admin.example.com";
const fromQuery = (raw) => safeNext(new URL(`${origin}/auth/callback?code=x&next=${raw}`).searchParams.get("next"), origin);

test("keeps same-origin paths", () => {
  assert.equal(fromQuery("/"), "/");
  assert.equal(fromQuery("/account"), "/account");
  assert.equal(fromQuery("/account?error=oauth"), "/account?error=oauth");
  assert.equal(fromQuery("%2Faccount%3Ferror%3Doauth"), "/account?error=oauth");
  assert.equal(fromQuery("/hub/config"), "/hub/config");
});

test("missing, empty or absolute values fall back to /", () => {
  assert.equal(safeNext(null, origin), "/");
  assert.equal(fromQuery(""), "/");
  assert.equal(fromQuery("https://evil.com"), "/");
  assert.equal(fromQuery("evil.com"), "/");
  assert.equal(fromQuery("javascript:alert(1)"), "/");
});

test("protocol-relative and backslash forms fall back to /", () => {
  for (const raw of ["//evil.com", "/%5Cevil.com", "%5C%5Cevil.com", "/%2F/evil.com"]) assert.equal(fromQuery(raw), "/", raw);
});

test("tab, CR and LF tricks the URL parser strips fall back to /", () => {
  for (const raw of ["/%09/evil.com", "/%0A/evil.com", "/%0D/evil.com", "/%09%5Cevil.com", "%2F%09%2Fevil.com", "/%09%09/evil.com"]) {
    assert.equal(fromQuery(raw), "/", raw);
  }
});

test("an invalid host or port after stripping does not throw", () => {
  assert.equal(fromQuery("/%09/evil.com:99999"), "/");
  assert.equal(fromQuery("/%09/%5B"), "/");
});

test("every result resolves on the same origin", () => {
  const inputs = ["/", "/account", "//evil.com", "/%09/evil.com", "/%0A%0D/x.y", "/%5C%09evil.com", "/.%09/evil.com", "/a/../../evil.com"];
  for (const raw of inputs) assert.equal(new URL(fromQuery(raw), origin).origin, origin, raw);
});

test("login and auth-callback returns fall back to / instead of looping", () => {
  for (const raw of ["/login", "/login?next=/hub", "/auth/callback?code=spent", "/auth/anything"]) {
    assert.equal(safeNext(raw, origin), "/", raw);
  }
  assert.equal(safeNext(`/${"a".repeat(3000)}`, origin), "/");
});

test("encoded and trailing-slash login/auth spellings fall back to /", () => {
  for (const raw of ["/%6cogin", "/%6Cogin?next=/hub", "/login/", "/login/extra", "/%256cogin", "/auth", "/%61uth/callback?code=spent"]) {
    assert.equal(safeNext(raw, origin), "/", raw);
  }
  // A merely similar real path still passes.
  assert.equal(safeNext("/login-help", origin), "/login-help");
});

test("direct encoded-separator paths fall back to /", () => {
  for (const raw of ["/%2f%2fevil.com", "/%5cevil.com", "/%252f%252fevil.com", "/%00/admin"]) {
    assert.equal(safeNext(raw, origin), "/", raw);
  }
  assert.equal(safeNext("/hub?next=%2fhome", origin), "/hub?next=%2fhome");
});
