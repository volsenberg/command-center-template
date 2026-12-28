import assert from "node:assert/strict";
import test from "node:test";
import { sanitizeExternalUrl } from "./safe-url";

test("sanitizeExternalUrl allows http/https and blocks dangerous schemes", () => {
  assert.equal(
    sanitizeExternalUrl("https://example.com/photo.jpg"),
    "https://example.com/photo.jpg",
  );
  assert.equal(sanitizeExternalUrl("javascript:alert(1)"), null);
  assert.equal(sanitizeExternalUrl("data:text/html,hello"), null);
  assert.equal(sanitizeExternalUrl("file:///etc/passwd"), null);
  assert.equal(sanitizeExternalUrl(""), null);
});
