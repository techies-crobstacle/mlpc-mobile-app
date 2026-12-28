// Metro 0.83 calls image-size synchronously with a path or buffer.
// v2 accepts bytes only. Read build assets here, outside the app bundle.
const { readFileSync } = require('node:fs');
const { imageSize } = require('image-size-core');
module.exports = (input) =>
  imageSize(typeof input === 'string' ? readFileSync(input) : input);
