const test = require('node:test');
const assert = require('node:assert/strict');
const { encode, decode } = require('../converter.js');

const PLAIN = 'THE MEASURE\nOF INTELLIGENCE\nIS THE ABILITY\nTO CHANGE.\n\nALBERT EINSTEIN';
const PRINT = '7H3 M345UR3\n0F 1N73LL163NC3\n15 7H3 481L17Y\n70 CH4N63.\n\n4L83R7 31N5731N';

test('matches the T-shirt print in both directions', () => {
  assert.equal(encode(PLAIN), PRINT);
  assert.equal(encode(PLAIN.toLowerCase()), PRINT);
  assert.equal(decode(PRINT).text, PLAIN);
});

test('keeps case when upper is off', () => {
  assert.equal(encode('Measure it', { upper: false }), 'M345ur3 17');
  assert.equal(decode('M345ur3 17', { upper: false }).text, 'Measure it');
});

test('digit-only words take their case from the whole text when upper is off', () => {
  const decodeText = (text) => decode(text, { upper: false }).text;
  assert.equal(decodeText('75'), 'TS');
  assert.equal(decodeText('75 H'), 'TS H');
  assert.equal(decodeText('75 h'), 'ts h');
  assert.equal(decodeText('15 7H3 m3'), 'is THE me');
});

test('Polish letters change only on request', () => {
  assert.equal(encode('Mądrość'), 'MĄDR0ŚĆ');
  assert.equal(encode('Mądrość', { polish: true }), 'M4DR05Ć');
  assert.equal(encode('o\u0301', { polish: true }), '0');
  assert.equal(decode(encode('ZAŻÓŁĆ GĘŚLĄ JAŹŃ')).text, 'ZAŻÓŁĆ GĘŚLĄ JAŹŃ');
});

test('numbers containing 2 or 9 stay numbers', () => {
  assert.equal(decode('R0K 2027, C0V1D19').text, 'ROK 2027, COVID19');
});

test('ambiguous numbers are reported and can be kept', () => {
  const { text, numbers } = decode('15 7H3 70', { keep: new Set(['15']) });
  assert.equal(text, '15 THE TO');
  assert.deepEqual([...numbers], [['15', 'IS'], ['70', 'TO']]);
});

test('empty text, emoji and markup pass through', () => {
  assert.equal(encode(''), '');
  assert.equal(decode('').text, '');
  assert.equal(encode('<b>👋</b>'), '<8>👋</8>');
});
