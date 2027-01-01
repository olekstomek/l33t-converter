const test = require('node:test');
const assert = require('node:assert/strict');
const { wrap, layout } = require('../shirt.js');
const { encode, split } = require('../converter.js');

const byLength = (text) => text.length;
const measureAt = (font, text) => text.length * font * 0.7;

test('wraps at spaces, keeps own line breaks and splits words that are too long', () => {
  assert.deepEqual(wrap('7H3 C47\n\n547', 20, byLength), ['7H3 C47', '', '547']);
  assert.deepEqual(wrap('7H3 C47 547 D0WN', 8, byLength), ['7H3 C47', '547 D0WN']);
  assert.deepEqual(wrap('0H 1234567890', 4, byLength), ['0H', '1234', '5678', '90']);
});

test('short text gets the largest font and long text a taller picture', () => {
  assert.deepEqual(layout('808', measureAt), { font: 96, lines: ['808'], height: 1200 });
  const long = layout('W0RD '.repeat(1000), measureAt);
  assert.equal(long.font, 24);
  assert.ok(long.height > 1200);
  assert.equal(layout('W0RD '.repeat(100000), measureAt), null);
});

test('text that does not fit at the smallest font is measured only at that size', () => {
  const sizes = new Set();
  layout('W0RD '.repeat(1000), (font, text) => {
    sizes.add(font);
    return measureAt(font, text);
  });
  assert.deepEqual([...sizes], [24]);
});

test('a word that is too long is never split inside an extended symbol', () => {
  const pieces = (word) => split(word, { extended: true });
  const word = encode('kxbdfhklmnpqruvwxy', { extended: true });
  for (let width = 4; width < word.length; width += 1) {
    const lines = wrap(word, width, byLength, pieces);
    assert.ok(lines.every((line) => line.length <= width));
    assert.deepEqual(lines.flatMap(pieces), pieces(word), `width ${width}`);
  }
  assert.deepEqual(wrap('|<|<', 3, byLength, pieces), ['|<', '|<']);
  assert.deepEqual(layout(word, (font, text) => text.length * font, pieces).lines.flatMap(pieces), pieces(word));
});
