import assert from "node:assert/strict";
import { test } from "node:test";
import { isAccessRequestsTableMissing } from "../src/features/access-requests/load-error.ts";

test("missing-table errors are recognised", () => {
  assert.equal(isAccessRequestsTableMissing({ code: "PGRST205", message: "Could not find the table 'public.access_requests' in the schema cache" }), true);
  assert.equal(isAccessRequestsTableMissing({ code: "42P01", message: 'relation "public.access_requests" does not exist' }), true);
  assert.equal(isAccessRequestsTableMissing({ message: "Could not find the table 'public.access_requests' in the schema cache" }), true);
});

test("other errors are not swallowed", () => {
  assert.equal(isAccessRequestsTableMissing(null), false);
  assert.equal(isAccessRequestsTableMissing(undefined), false);
  assert.equal(isAccessRequestsTableMissing({ code: "42501", message: "permission denied for table access_requests" }), false);
  assert.equal(isAccessRequestsTableMissing({ code: "PGRST301", message: "JWT expired" }), false);
});
