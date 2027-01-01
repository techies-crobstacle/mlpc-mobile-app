// Do not rely on the cached email flag alone. The API verifies the token claim.
export async function checkVerification(user, isCurrent) {
  if (!isCurrent()) return 'changed';
  await user.reload();
  if (!isCurrent()) return 'changed';
  if (!user.emailVerified) return 'pending';
  const { claims } = await user.getIdTokenResult(true);
  if (!isCurrent()) return 'changed';
  return claims.email_verified === true ? 'verified' : 'refresh';
}

export function secondsLeft(until, now = Date.now()) {
  return Math.max(0, Math.ceil((until - now) / 1000));
}
