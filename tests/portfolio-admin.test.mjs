import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_PORTFOLIO_ADMIN_URL, portfolioAdminUrl } from "../src/lib/portfolio-admin.ts";
import { classifyHubStorageError } from "../src/features/hub/config/storage-error.ts";

test("portfolio admin URL defaults and only honours https overrides", () => {
  assert.equal(portfolioAdminUrl(undefined), DEFAULT_PORTFOLIO_ADMIN_URL);
  assert.equal(portfolioAdminUrl("  "), DEFAULT_PORTFOLIO_ADMIN_URL);
  assert.equal(portfolioAdminUrl("https://example.com/admin"), "https://example.com/admin");
  assert.equal(portfolioAdminUrl("http://example.com/admin"), DEFAULT_PORTFOLIO_ADMIN_URL);
  assert.equal(portfolioAdminUrl("javascript:alert(1)"), DEFAULT_PORTFOLIO_ADMIN_URL);
  assert.equal(portfolioAdminUrl("not a url"), DEFAULT_PORTFOLIO_ADMIN_URL);
  assert.equal(portfolioAdminUrl("https://user:pass@example.com/admin"), DEFAULT_PORTFOLIO_ADMIN_URL);
});

test("hub storage errors classify bucket-missing vs not-published vs other", () => {
  assert.equal(classifyHubStorageError("Bucket not found"), "bucket-missing");
  assert.equal(classifyHubStorageError("Object not found"), "not-published");
  assert.equal(classifyHubStorageError("new row violates row-level security policy"), "other");
  assert.equal(classifyHubStorageError(undefined), "other");
});
