const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const STRINGS = require('../i18n.js');

test('both languages cover every key used in the page', () => {
  const html = readFileSync(join(__dirname, '../index.html'), 'utf8');
  const used = [...html.matchAll(/data-i18n(?:-\w+)?="(\w+)"/g)].map((match) => match[1]);
  assert.ok(used.length > 0);
  assert.deepEqual(Object.keys(STRINGS.en).sort(), Object.keys(STRINGS.pl).sort());
  for (const key of used) assert.ok(STRINGS.pl[key] && STRINGS.en[key], key);
});
