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
        'Pray for ' +
          name +
          ' to seek the truth, check the facts and have the courage to correct mistakes.',
        'Ask God to bring overlooked voices to their attention and to help them listen with patience.',
        'Pray for rest and wise counsel when the pressure to publish is high.',
      ]
    : [
        'Ask God to help ' +
          name +
          ' use their influence with humility and kindness.',
        'Pray that their work gives hope to people who feel unseen or alone.',
        'Pray for trusted friends who can speak honestly with them, even when it is difficult.',
      ];
}
