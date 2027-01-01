export function localDay(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}
export function prompts(name, isMedia) {
  return isMedia
    ? [
        'Pray for ' + name + ' to work with integrity, courage and compassion.',
        'Ask God to bring overlooked voices to their attention and to help them listen with patience.',
        'Pray for rest and wise counsel in demanding seasons of work.',
      ]
    : [
        'Ask God to help ' +
          name +
          ' use their influence with humility and kindness.',
        'Pray that their work gives hope to people who feel unseen or alone.',
        'Pray for trusted friends who can speak honestly with them, even when it is difficult.',
      ];
}

export function profileLink(url) {
  return typeof url === 'string' &&
    /^https:\/\/www\.imdb\.com\/name\/nm\d{5,12}\/?$/.test(url)
    ? url
    : undefined;
}
export function shareText(person, isMedia) {
  return [
    'Please join me in praying for ' + person.name + '.',
    person.description,
    prompts(person.name, isMedia)[0],
    profileLink(person.imdbUrl),
    'Media Leader Prayer Calendar',
  ]
    .filter(Boolean)
    .join('\n\n');
}
