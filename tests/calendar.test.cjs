const { test } = require('node:test');
const assert = require('node:assert/strict');
const { localDay, prompts, shareText } = require('../utils/calendar.js');
test('the date sent to the API is the phone calendar day', () => {
  assert.equal(localDay(new Date(2026, 0, 2, 0, 1)), '2026-01-02');
  assert.equal(localDay(new Date(2026, 11, 31, 23, 59)), '2026-12-31');
});
test('prayer points follow the selected person and category', () => {
  for (const isMedia of [true, false]) {
    const prayer = prompts('Alex', isMedia);
    assert.equal(prayer.opening, 'Pray that Alex will:');
    assert.equal(prayer.points.length, 4);
    assert.ok(
      prayer.closing.includes(
        isMedia ? 'Christian Media Leaders' : 'Christian Cultural Influencers',
      ),
    );
    assert.ok(
      prayer.closing.endsWith(
        isMedia
          ? 'boldly uphold their faith and moral convictions.'
          : 'boldly express their faith and moral convictions.',
      ),
    );
    const message = shareText(
      { name: 'Alex', birthDate: '1974-02-02', notes: 'secret' },
      isMedia,
    );
    assert.ok(message.startsWith(prayer.opening));
    prayer.points.forEach((p, i) =>
      assert.ok(message.includes('0' + (i + 1) + '. ' + p)),
    );
    assert.ok(message.includes(prayer.closing));
    assert.doesNotMatch(message, /1974|secret|undefined/);
  }
  assert.notDeepEqual(
    prompts('Alex', true).points,
    prompts('Alex', false).points,
  );
});
test('offline entries preserve only the scheduled birthday marker', () => {
  const { safeSnapshot } = require('../utils/notebook.js');
  const cached = safeSnapshot({
    birthdayOn: '2027-01-01',
    birthDate: '1982-01-01',
  });
  assert.equal(cached.birthdayOn, '2027-01-01');
  assert.equal(cached.birthDate, undefined);
});
test('month and day stay meaningful before, on and after a birthday', () => {
  const { birthdayLabel, calendarTitle } = require('../utils/calendar.js');
  assert.equal(calendarTitle, 'India Media Leader Prayer Calendar');
  for (const [value, day, expected] of [
    ['01-06', '2027-01-06', 'Birthday today'],
    ['01-06', '2027-01-05', 'Birthday Jan 06'],
    ['01-06', '2027-01-07', 'Birthday Jan 06'],
    ['09-29', '2027-02-01', 'Birthday Sep 29'],
    ['02-29', '2024-02-29', 'Birthday today'],
    ['02-29', '2027-03-01', 'Birthday Feb 29'],
    ['02-30', '2027-01-01', null],
    ['', '2027-01-01', null],
    [undefined, '2027-01-01', null],
    ['2000-05-02', '2027-01-01', null],
  ])
    assert.equal(birthdayLabel(value, day), expected);
  const { safeSnapshot } = require('../utils/notebook.js');
  assert.equal(
    safeSnapshot({ birthdayMonthDay: '01-06' }).birthdayMonthDay,
    '01-06',
  );
});
