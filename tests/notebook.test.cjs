const test = require('node:test');
const assert = require('node:assert/strict');
const { toggleSaved, visibleEntries } = require('../utils/notebook.js');

test('toggleSaved toggles saved flag without mutating originals', () => {
  const entries = [
    { key: 'a', name: 'Alpha', text: 'Hello', saved: false },
    { key: 'b', name: 'Beta', text: 'World', saved: true },
  ];
  const result = toggleSaved(entries, 'a');
  assert.deepEqual(result[0], {
    key: 'a',
    name: 'Alpha',
    text: 'Hello',
    saved: true,
  });
  assert.deepEqual(result[1], {
    key: 'b',
    name: 'Beta',
    text: 'World',
    saved: true,
  });
  assert.equal(entries[0].saved, false);
  assert.equal(entries[1].saved, true);
});

test('visibleEntries filters by saved status', () => {
  const entries = [
    { key: '1', name: 'Note One', text: 'Content', saved: true },
    { key: '2', name: 'Note Two', text: 'More', saved: false },
  ];
  assert.deepEqual(visibleEntries(entries, 'saved', ''), [entries[0]]);
  assert.deepEqual(visibleEntries(entries, 'all', ''), entries);
});

test('visibleEntries filters by notes with non-empty text', () => {
  const entries = [
    { key: '1', name: 'Empty', text: '   ', saved: false },
    { key: '2', name: 'Filled', text: 'Data', saved: false },
  ];
  assert.deepEqual(visibleEntries(entries, 'notes', ''), [entries[1]]);
});

test('visibleEntries performs case-insensitive search on name or text', () => {
  const entries = [
    { key: '1', name: 'Project Alpha', text: 'Details here', saved: false },
    { key: '2', name: 'Beta', text: 'alpha content', saved: false },
  ];
  const result = visibleEntries(entries, 'all', 'ALPHA');
  assert.equal(result.length, 2);
  assert.deepEqual(result, entries);
});

const {
  safeSnapshot,
  sameDay,
  mergeDay,
  scheduleDays,
} = require('../utils/notebook.js');
test('cache strips signed URLs, private notes and unrelated metadata', () => {
  const item = safeSnapshot({
    name: 'Test',
    id: 'one',
    imageUrl: 'sensitive',
    notes: 'private',
    description: 'Bio',
  });
  assert.deepEqual(Object.keys(item).sort(), [
    'description',
    'id',
    'imdbUrl',
    'name',
  ]);
});
test('no stale days, no reviving removed entries, preserve only missing sections', () => {
  const groups = [[{ name: 'A' }], [{ name: 'B' }]],
    day = '2027-01-01';
  assert.equal(sameDay({ groups, day }, '2027-01-02'), null);
  assert.deepEqual(mergeDay([[], null], sameDay({ groups, day }, day)), [
    [],
    groups[1],
  ]);
});
test('weekday schedules and weekends have no overlapping triggers', () => {
  assert.deepEqual(scheduleDays('daily'), [0]);
  assert.deepEqual(scheduleDays('weekdays'), [2, 3, 4, 5, 6]);
  assert.deepEqual(scheduleDays('weekends'), [1, 7]);
});
