import assert from "node:assert/strict";
import test from "node:test";
import { buildApiUrl } from "./api-client";

test("buildApiUrl normalizes paths against default /api base", () => {
  assert.equal(buildApiUrl("/api/dashboard"), "/api/dashboard");
  assert.equal(buildApiUrl("/dashboard?year=2026"), "/api/dashboard?year=2026");
  assert.equal(buildApiUrl("locations"), "/api/locations");
});
