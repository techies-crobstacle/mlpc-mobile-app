const { test } = require('node:test');
const assert = require('node:assert/strict');
const { localDay, prompts } = require('../utils/calendar.js');
test('the date sent to the API is the phone calendar day', () => {
  assert.equal(localDay(new Date(2026, 0, 2, 0, 1)), '2026-01-02');
  assert.equal(localDay(new Date(2026, 11, 31, 23, 59)), '2026-12-31');
});
test('prayer points follow the selected person and category', () => {
  assert.match(prompts('Alex', true)[0], /Alex/);
  assert.match(prompts('Ash', false)[0], /Ash/);
  assert.notDeepEqual(prompts('Alex', true), prompts('Alex', false));
});
