import assert from "node:assert/strict";
import { test } from "node:test";

const { parseDecideInput } = await import("../src/features/access-requests/decide-input.ts");
const { validatedOrigin } = await import("../src/lib/oauth-origin.ts");

const form = (entries) => { const f = new FormData(); for (const [k, v] of Object.entries(entries)) f.set(k, v); return f; };
const id = "123e4567-e89b-12d3-a456-426614174000";

test("decide input: only exact decision/role/uuid pass, nothing defaults to deny", () => {
  assert.deepEqual(parseDecideInput(form({ id, decision: "approve", role: "admin" })), { id, approve: true, role: "admin" });
  assert.deepEqual(parseDecideInput(form({ id, decision: "deny", role: "member" })), { id, approve: false, role: "member" });
  assert.ok("error" in parseDecideInput(form({ id, role: "member" })));
  assert.ok("error" in parseDecideInput(form({ id, decision: "maybe", role: "member" })));
  assert.ok("error" in parseDecideInput(form({ id, decision: "approve", role: "owner" })));
  assert.ok("error" in parseDecideInput(form({ id: "nope", decision: "approve", role: "member" })));
});

test("oauth origin: https/localhost only, credentials and spoofed proto rejected", () => {
  assert.equal(validatedOrigin("https://admin.example.com", null, null, null), "https://admin.example.com");
  assert.equal(validatedOrigin("http://localhost:3000", null, null, null), "http://localhost:3000");
  assert.equal(validatedOrigin("http://evil.example.com", "admin.example.com", null, "https"), "https://admin.example.com");
  assert.equal(validatedOrigin("https://user:pass@evil.example.com", null, "admin.example.com", "javascript"), "https://admin.example.com");
  assert.throws(() => validatedOrigin(null, null, null, null));
});

test("oauth origin: a foreign https Origin does not override the request host", () => {
  assert.equal(validatedOrigin("https://evil.example.com", null, "admin.example.com", "https"), "https://admin.example.com");
  assert.equal(validatedOrigin("https://admin.example.com", null, "admin.example.com", "https"), "https://admin.example.com");
  assert.equal(validatedOrigin(null, "admin.example.com, proxy.internal", null, "https, http"), "https://admin.example.com");
});

test("oauth origin: unusable host + foreign Origin throws instead of trusting Origin", () => {
  assert.throws(() => validatedOrigin("https://evil.example.com", null, "admin.example.com", "http"));
  assert.throws(() => validatedOrigin("https://evil.example.com", "bad host!", null, "https"));
  assert.equal(validatedOrigin("http://localhost:3000", null, "localhost:3000", "http"), "http://localhost:3000");
});

test("oauth origin: a Host carrying a path/query/fragment is not a foreign origin", () => {
  for (const bad of ["evil.example/path", "evil.example?x=1", "evil.example#x", "evil.example\\@admin.example.com", "admin.example.com:99999", "-bad-.example.com", "bad_host.example.com"]) {
    assert.throws(() => validatedOrigin("https://evil.example", bad, null, "https"), bad);
  }
  assert.equal(validatedOrigin(null, "admin.example.com:8443", null, "https"), "https://admin.example.com:8443");
});

test("oauth origin: localhost http origin, trailing-dot host, ::1 dev", () => {
  // No x-forwarded-proto in local dev: https guess must not override the
  // browser's http Origin on the same localhost host:port.
  assert.equal(validatedOrigin("http://localhost:3000", null, "localhost:3000", null), "http://localhost:3000");
  assert.equal(validatedOrigin("http://[::1]:3000", null, "[::1]:3000", null), "http://[::1]:3000");
  assert.equal(validatedOrigin("https://admin.example.com", null, "admin.example.com.", "https"), "https://admin.example.com");
  assert.equal(validatedOrigin(null, null, "admin.example.com.:8443", "https"), "https://admin.example.com:8443");
});
