export function clockLabel(hour, minute) {
  return (
    (hour % 12 || 12) +
    ':' +
    String(minute).padStart(2, '0') +
    (hour < 12 ? ' AM' : ' PM')
  );
}
export function initials(name) {
  const parts = name.trim().split(/\s+/);
  return (
    parts.length > 1 ? parts[0][0] + parts.at(-1)[0] : parts[0][0] || '?'
  ).toUpperCase();
}
