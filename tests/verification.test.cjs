const { test } = require('node:test');
const assert = require('node:assert/strict');
const { checkVerification, secondsLeft } = require('../utils/verification.js');
const { shareText, profileLink } = require('../utils/calendar.js');
test('returning from email reloads the user and requires a fresh verified claim', async () => {
  const calls = [];
  const user = {
    emailVerified: false,
    async reload() {
      calls.push('reload');
      this.emailVerified = true;
    },
    async getIdTokenResult(force) {
      calls.push(force);
      return { claims: { email_verified: true } };
    },
  };
  assert.equal(await checkVerification(user, () => true), 'verified');
  assert.deepEqual(calls, ['reload', true]);
  user.getIdTokenResult = async () => ({ claims: { email_verified: false } });
  assert.equal(await checkVerification(user, () => true), 'refresh');
});
test('a pending address, sign out or connection loss cannot grant access', async () => {
  const user = { emailVerified: false, async reload() {} };
  assert.equal(await checkVerification(user, () => true), 'pending');
  let active = true;
  user.reload = async () => {
    active = false;
  };
  assert.equal(await checkVerification(user, () => active), 'changed');
  user.reload = async () => {
    throw Error('offline');
  };
  await assert.rejects(
    checkVerification(user, () => true),
    /offline/,
  );
});
test('resend cooldown uses elapsed time including background time', () => {
  assert.equal(secondsLeft(60000, 0), 60);
  assert.equal(secondsLeft(60000, 59250), 1);
  assert.equal(secondsLeft(60000, 65000), 0);
});
test('share text omits signed image URLs and accepts only IMDb name pages', () => {
  const url = 'https://www.imdb.com/name/nm7417584/';
  assert.equal(profileLink(url), url);
  for (const other of [
    url + '?redirect=1',
    'https://www.imdb.com.example.org/name/nm1234567/',
    'javascript:1',
  ])
    assert.equal(profileLink(other), undefined);
  const text = shareText(
    {
      name: 'A',
      description: 'Bio',
      imageUrl: 'private-signed-url',
      imdbUrl: url,
    },
    true,
  );
  assert(text.includes(url));
  assert(!text.includes('private-signed-url'));
});
