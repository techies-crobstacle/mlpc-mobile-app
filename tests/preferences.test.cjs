const { test } = require('node:test');
const assert = require('node:assert/strict');
const { clockLabel, initials } = require('../utils/preferences.js');
test('local reminder times include midnight and noon', () => {
  assert.equal(clockLabel(0, 5), '12:05 AM');
  assert.equal(clockLabel(13, 30), '1:30 PM');
  assert.equal(clockLabel(12, 0), '12:00 PM');
  assert.equal(clockLabel(23, 59), '11:59 PM');
});
test('initials use the first and last names and handle missing photos', () => {
  assert.equal(initials('mary jane watson'), 'MW');
  assert.equal(initials('  '), '?');
  assert.equal(initials('alice'), 'A');
});
