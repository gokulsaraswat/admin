import assert from "node:assert/strict";
import test from "node:test";
import { accountErrorMessage } from "../src/features/account/messages.ts";

test("known codes map, unknown and prototype keys fall back", () => {
  assert.match(accountErrorMessage("provider_disabled"), /not enabled/);
  assert.equal(accountErrorMessage("whatever"), "Linking did not finish. Try again in a minute.");
  // ?error=constructor used to return the Object constructor function,
  // which crashed the account page when rendered as a React child.
  for (const code of ["constructor", "__proto__", "toString", "hasOwnProperty"]) {
    assert.equal(typeof accountErrorMessage(code), "string");
    assert.equal(accountErrorMessage(code, "fb"), "fb");
  }
  assert.equal(accountErrorMessage(null, "fb"), "fb");
});
