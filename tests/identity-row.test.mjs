import assert from "node:assert/strict";
import { test } from "node:test";
import { toIdentityRows } from "../src/features/account/identity-row.ts";

test("identity rows: bad dates and malformed rows never throw or render", () => {
  const rows = toIdentityRows([
    { identityId: "a", provider: "google", email: "g@example.com", createdAt: "not-a-date" },
    { identityId: "b", provider: "github", email: 42, createdAt: "2026-01-02T00:00:00Z" },
    { identityId: "", provider: "google" },
    null,
    { identityId: "c", provider: { evil: true } },
  ]);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].linkedOn, null);
  assert.equal(rows[1].email, null);
  assert.match(rows[1].linkedOn, /2026/);
});

test("duplicate identity ids keep one row (only-way-in count stays honest)", () => {
  const row = { identityId: "a", provider: "google", email: "g@example.com" };
  assert.equal(toIdentityRows([row, { ...row }]).length, 1);
});

test("identity provider/email bidi text is cleaned", () => {
  const rows = toIdentityRows([{ identityId: "a", provider: "goo\u202egle", email: "g\u2066@example.com" }]);
  assert.ok(!/[\u202a-\u202e\u2066-\u2069]/.test(rows[0].provider + rows[0].email));
});

test("bidi-only provider labels generically; huge lists are capped", () => {
  const rows = toIdentityRows([{ identityId: "a", provider: "\u202e\u2066", email: "g@example.com" }]);
  assert.equal(rows[0].provider, "account");
  const many = Array.from({ length: 80 }, (_, i) => ({ identityId: `id-${i}`, provider: "google" }));
  assert.equal(toIdentityRows(many).length, 50);
});
