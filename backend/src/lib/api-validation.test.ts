import assert from "node:assert/strict";
import test from "node:test";
import {
  validateCategoryParam,
  validateLocationModeParam,
  validateProvinceCodeParam,
  validateYearParam,
} from "./api-validation";

test("validateYearParam accepts valid years and rejects invalid ones", () => {
  assert.deepEqual(validateYearParam("2026"), { ok: true, value: "2026" });
  assert.deepEqual(validateYearParam(undefined), { ok: true, value: undefined });
  assert.equal(validateYearParam("1999").ok, false);
  assert.equal(validateYearParam("abcd").ok, false);
});

test("validateProvinceCodeParam pads single digit and rejects unknown codes", () => {
  assert.deepEqual(validateProvinceCodeParam("1"), { ok: true, value: "01" });
  assert.deepEqual(validateProvinceCodeParam("38"), { ok: true, value: "38" });
  assert.equal(validateProvinceCodeParam("99").ok, false);
  assert.equal(validateProvinceCodeParam("xx").ok, false);
});

test("validateCategoryParam accepts known categories", () => {
  assert.deepEqual(validateCategoryParam("public_services"), {
    ok: true,
    value: "public_services",
  });
  assert.equal(validateCategoryParam("invalid_cat").ok, false);
});

test("validateLocationModeParam defaults to office and accepts field", () => {
  assert.deepEqual(validateLocationModeParam(undefined), {
    ok: true,
    value: "office",
  });
  assert.deepEqual(validateLocationModeParam("field"), {
    ok: true,
    value: "field",
  });
  assert.equal(validateLocationModeParam("other").ok, false);
});
