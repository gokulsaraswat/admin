import assert from "node:assert/strict";
import { test } from "node:test";
import { supabaseSqlEditorUrl } from "../src/lib/supabase/dashboard.ts";

test("derives the SQL editor URL from a Supabase project URL", () => {
  assert.equal(
    supabaseSqlEditorUrl("https://abcdefghijklmnopqrst.supabase.co"),
    "https://supabase.com/dashboard/project/abcdefghijklmnopqrst/sql/new",
  );
  assert.equal(
    supabaseSqlEditorUrl("https://abcdefghijklmnopqrst.supabase.co/"),
    "https://supabase.com/dashboard/project/abcdefghijklmnopqrst/sql/new",
  );
});

test("anything else gives no link instead of a wrong one", () => {
  assert.equal(supabaseSqlEditorUrl(undefined), null);
  assert.equal(supabaseSqlEditorUrl(""), null);
  assert.equal(supabaseSqlEditorUrl("not a url"), null);
  assert.equal(supabaseSqlEditorUrl("https://example.com"), null);
  assert.equal(supabaseSqlEditorUrl("http://abcdefghijklmnopqrst.supabase.co"), null);
  assert.equal(supabaseSqlEditorUrl("https://evil.supabase.co.example.com"), null);
});
