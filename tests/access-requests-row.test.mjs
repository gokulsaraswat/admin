import assert from "node:assert/strict";
import { test } from "node:test";
import { ACCESS_REQUESTS_CAP, toAccessRequests } from "../src/features/access-requests/requests-row.ts";

const row = (i, over = {}) => ({
  id: `id-${i}`, email: `u${i}@example.com`, name: null, app: "hub",
  requested_role: "member", status: "approved", created_at: "2026-12-01T00:00:00Z", ...over,
});

test("capped is judged on the raw fetch, malformed rows included", () => {
  const data = Array.from({ length: ACCESS_REQUESTS_CAP + 1 }, (_, i) => row(i));
  data[0] = { junk: true };
  const { requests, capped } = toAccessRequests(data);
  assert.equal(capped, true);
  assert.equal(requests.length, ACCESS_REQUESTS_CAP);
});

test("duplicate ids keep first, pending sorts first, junk skipped", () => {
  const { requests, capped } = toAccessRequests([
    row(1), row(1, { email: "dupe@example.com" }), null,
    row(2, { status: "pending" }), row(3, { id: "" }),
  ]);
  assert.equal(capped, false);
  assert.deepEqual(requests.map((r) => r.id), ["id-2", "id-1"]);
  assert.equal(requests[1].email, "u1@example.com");
});

test("pending past the cap survives; long names truncate instead of dropping the request", () => {
  const data = Array.from({ length: ACCESS_REQUESTS_CAP }, (_, i) => row(i));
  data.push(row(999, { status: "pending", name: "x".repeat(500) }));
  const { requests } = toAccessRequests(data);
  assert.equal(requests[0].id, "id-999");
  assert.equal(requests[0].name.length, 200);
});

test("requester bidi/control text is cleaned before admins see it", () => {
  const { requests } = toAccessRequests([row(1, { name: "Evil\u202egnp.exe", email: "a\u2066@b.example.com" })]);
  assert.ok(!/[\u202a-\u202e\u2066-\u2069]/.test(requests[0].name));
  assert.ok(!/[\u202a-\u202e\u2066-\u2069]/.test(requests[0].email));
});

test("blank email/app rows are skipped instead of rendering empty cells", () => {
  const { requests } = toAccessRequests([row(1, { email: "  " }), row(2, { app: "" }), row(3)]);
  assert.deepEqual(requests.map((r) => r.id), ["id-3"]);
});

test("unknown app / requested_role rows are skipped, every known app kept", () => {
  const { requests } = toAccessRequests([
    row(1, { app: "converter" }), row(2, { app: "evil\u202eapp" }),
    row(3, { app: "constructor" }), row(4, { requested_role: "super_admin" }),
    row(5, { app: "gym", requested_role: "admin" }),
  ]);
  assert.deepEqual(requests.map((r) => r.id), ["id-1", "id-5"]);
});
