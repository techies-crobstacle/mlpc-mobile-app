export function localDay(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}
const media = {
  points: [
    'Seek a personal relationship with God and experience His peace, healing and hope.',
    'Be guided by godly wisdom and values in their leadership and decision making.',
    'Uphold truth, accuracy, fairness and decency in the stories they tell and the content they produce.',
    'Exercise their leadership responsibly, mindful of the power of media to shape society.',
  ],
  closing:
    'Pray also for Christian Media Leaders, that they will lead godly, exemplary lives, bear witness to Christ and boldly uphold their faith and moral convictions.',
};
const cultural = {
  points: [
    'Seek a personal relationship with God and find lasting peace, healing, hope and purpose in Him.',
    'Reflect godly values through their creativity, lifestyle and public expressions.',
    'Demonstrate truthfulness, integrity and decency in the messages they communicate.',
    'Use their influence responsibly, mindful of their impact on hearts, minds and culture.',
  ],
  closing:
    'Pray also for Christian Cultural Influencers, that they will lead godly, exemplary lives, bear witness to Christ and boldly express their faith and moral convictions.',
};
export function prompts(name, isMedia) {
  return {
    opening: 'Pray that ' + name + ' will:',
    ...(isMedia ? media : cultural),
  };
}

export function profileLink(url) {
  return typeof url === 'string' &&
    /^https:\/\/www\.imdb\.com\/name\/nm\d{5,12}\/?$/.test(url)
    ? url
    : undefined;
}
export function shareText(person, isMedia) {
  const { opening, points, closing } = prompts(person.name, isMedia);
  return [
    opening,
    points.map((point, i) => '0' + (i + 1) + '. ' + point).join('\n'),
    closing,
    profileLink(person.imdbUrl),
    'Media Leader Prayer Calendar',
  ]
    .filter(Boolean)
    .join('\n\n');
}
