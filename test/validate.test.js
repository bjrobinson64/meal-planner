const test = require("node:test");
const assert = require("node:assert/strict");
const { isValidDate, isValidName } = require("../validate");

test("isValidName accepts a normal name", () => {
  assert.strictEqual(isValidName("Pizza"), true);
});

test("isValidName rejects blank names", () => {
  assert.strictEqual(isValidName(""), false);
  assert.strictEqual(isValidName("  "), false);
});

test("isValidName rejects a non-string", () => {
  assert.strictEqual(isValidName(42), false);
  assert.strictEqual(isValidName(undefined), false);
});

test('isValidDate accepts "2026-12-21"', () => {
  assert.strictEqual(isValidDate("2026-12-21"), true);
});

test('isValidDate rejects "12/21/2026" and undefined', () => {
  assert.strictEqual(isValidDate("12/21/2026"), false);
  assert.strictEqual(isValidDate(undefined), false);
});

test('isValidDate rejects an impossible date, "2026-02-30"', () => {
  assert.strictEqual(isValidDate("2026-02-30"), false);
});

test('isValidDate rejects an impossible date, "2026-13-01"', () => {
  assert.strictEqual(isValidDate("2026-13-01"), false);
});
