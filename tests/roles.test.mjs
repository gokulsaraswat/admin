import assert from "node:assert/strict";
import { test } from "node:test";
const { parseBossEmails, isBossEmail, canGrant } = await import("../src/lib/roles.ts");
test("boss is email-defined only, junk-safe", () => {
  assert.deepEqual(parseBossEmails(" Boss@Example.com, junk, a@b.co ; boss@example.com"), ["boss@example.com", "a@b.co"]);
  assert.deepEqual(parseBossEmails(undefined), []);
  assert.equal(isBossEmail("BOSS@example.com", ["boss@example.com"]), true);
  assert.equal(isBossEmail("x@y.co", ["boss@example.com"]), false);
  assert.equal(isBossEmail(null, ["boss@example.com"]), false);
});
test("who gives whom: boss makes leads, leads add members, nobody grants boss", () => {
  assert.equal(canGrant("boss", "lead"), true);
  assert.equal(canGrant("boss", "member"), true);
  assert.equal(canGrant("boss", "boss"), false);
  assert.equal(canGrant("lead", "member"), true);
  assert.equal(canGrant("lead", "lead"), false);
  assert.equal(canGrant("member", "member"), false);
});
