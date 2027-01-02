export function toggleSaved(entries, key) {
  return entries.map((item) =>
    item.key === key ? { ...item, saved: !item.saved } : item,
  );
}
export function visibleEntries(entries, filter, query) {
  const term = query.trim().toLowerCase();
  return entries.filter(
    (item) =>
      (filter === 'all' ||
        (filter === 'saved' ? item.saved : item.text.trim())) &&
      [item.name, item.text].some((s) => s.toLowerCase().includes(term)),
  );
}
export function safeSnapshot(person) {
  const { id, name, description, imdbUrl } = person;
  return {
    id,
    name,
    description,
    imdbUrl,
    ...(person.birthdayMonthDay
      ? { birthdayMonthDay: person.birthdayMonthDay }
      : {}),
    ...(person.birthdayOn ? { birthdayOn: person.birthdayOn } : {}),
  };
}
export function sameDay(snapshot, day) {
  return snapshot?.day === day &&
    Array.isArray(snapshot.groups) &&
    snapshot.groups.length === 2
    ? snapshot.groups
    : null;
}
export function mergeDay(fresh, previous) {
  return fresh.map((rows, i) => rows ?? previous?.[i] ?? null);
}
export function scheduleDays(repeat) {
  return repeat === 'weekdays'
    ? [2, 3, 4, 5, 6]
    : repeat === 'weekends'
      ? [1, 7]
      : [0];
}
