const test = require('node:test');
const assert = require('node:assert/strict');
const { EXTENDED_PAIRS, encode, decode, split } = require('../converter.js');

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
  const { text, numbers } = decode('15 7H3 70', { flip: new Set(['15']) });
  assert.equal(text, '15 THE TO');
  assert.deepEqual([...numbers], [['15', { letters: 'IS', kept: true }], ['70', { letters: 'TO', kept: false }]]);
});

test('dates, times and amounts stay numbers unless flipped', () => {
  for (const text of [
    '2027-01-15', '15.01.2027', '1/5/2027', '10:45', '10:45-11:30', '10:45:00', '15.00', '1 500,00', '1,500.00',
    '15 ZŁ', '1 500 PLN', '$15', '100%', '(15.00).', '15,5%', '$1.5', '1 500,5 PLN',
  ]) assert.equal(decode(text).text, text);
  const { text, numbers } = decode('2027-01-15, 10:45', { flip: new Set(['10:45']) });
  assert.equal(text, '2027-01-15, IO:AS');
  assert.deepEqual(numbers.get('2027-01-15'), { letters: '2027-OI-IS', kept: true });
  assert.deepEqual(numbers.get('10:45'), { letters: 'IO:AS', kept: false });
});

test('amounts stay numbers when their currency code was converted too', () => {
  const text = '15 EUR, 1 500 USD, 15.00 GBP, 15 PLN, 15 ZŁ (29 EUR)';
  for (const extended of [false, true]) {
    assert.equal(decode(encode(text, { extended }), { extended }).text, text);
    assert.equal(decode(encode('15 eur', { extended, upper: false }) + ' x', { extended, upper: false }).text, '15 eur x');
  }
  assert.equal(decode(encode('15 zł', { extended: true, polish: true }), { extended: true }).text, '15 ZL');
  assert.equal(decode(encode('SIEUR')).text, 'SIEUR');
  const { text: flipped, numbers } = decode('15 3UR 29 3UR', { flip: new Set(['15 3UR']) });
  assert.equal(flipped, 'IS EUR 29 EUR');
  assert.deepEqual([...numbers], [['15 3UR', { letters: 'IS EUR', kept: false }]]);
  assert.equal(decode('15 3UR0P3').text, 'IS EUROPE');
});

test('words next to punctuation are not mistaken for dates, times or amounts', () => {
  assert.equal(decode('3.5').text, 'E.S');
  assert.equal(decode(encode('E.G. SO-SO, IS IT? TO BEE: GO. BIG:BOSS')).text, 'E.G. SO-SO, IS IT? TO BEE: GO. BIG:BOSS');
});

test('empty text, emoji and markup pass through', () => {
  assert.equal(encode(''), '');
  assert.equal(decode('').text, '');
  assert.equal(encode('<b>👋</b>'), '<8>👋</8>');
});

const extended = { extended: true };

test('extended mode has a symbol for every letter', () => {
  assert.equal(encode('Jack, whip my dog', extended), '_|4[|<, \\^/(-)1|> |\\/|`/ |)06');
  assert.equal(encode('Żółć', extended), 'ŻÓŁĆ');
  assert.equal(encode('Żółć', { ...extended, polish: true }), '20|_[');
  assert.equal(EXTENDED_PAIRS.map(([letter]) => letter).join(''), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ');
});

// If no symbol starts another, every sequence of letters has one reading. C and U are the
// exception, safe because what follows [ in [_] is never a symbol: _] can't come from letters.
test('extended symbols are unambiguous in any order', () => {
  const overlaps = EXTENDED_PAIRS.flatMap(([a, x]) => EXTENDED_PAIRS.filter(([b, y]) => a !== b && y.startsWith(x)).map(([b]) => a + b));
  assert.deepEqual(overlaps, ['CU']);
  const letters = EXTENDED_PAIRS.map(([letter]) => letter);
  for (const a of letters) for (const b of letters) for (const c of letters) {
    const word = a + b + c;
    assert.equal(decode(encode(word, extended), extended).text, word);
  }
});

test('extended text with punctuation reads back', () => {
  const text = 'PCHNĄĆ W TĘ ŁÓDŹ JEŻA (LUB OŚM) :( SKRZYŃ, FIG.\nQUICK BROWN FOX: E.SOD, B.SO, A/B - "C-)"!';
  assert.equal(decode(encode(text, extended), extended).text, text);
});

test('extended mode reads 2 as Z and still keeps numbers', () => {
  const { text, numbers } = decode('2 2027 1999 2027-01-15 10:45 15.00', { extended: true, flip: new Set(['2027']) });
  assert.equal(text, 'Z 2027 1999 2027-01-15 10:45 15.00');
  assert.deepEqual(numbers.get('2027'), { letters: 'ZOZT', kept: true });
  assert.deepEqual([...decode('|22 1|)', extended).numbers], []);
});

test('basic mode leaves extended symbols alone', () => {
  assert.equal(decode('|3 [_] (-)').text, '|E [_] (-)');
});

// Known limits, described on the page and in the README.
test('punctuation that looks like a part of a symbol is read as a letter', () => {
  const back = (text) => decode(encode(text, extended), extended).text;
  assert.equal(back('A[B'), 'ACB');
  assert.equal(back('A_B'), 'AJE');
  assert.equal(back('MAX_RETRY'), 'MAXJZETRY');
  assert.equal(back('SNAKE_CASE'), 'SNAKE_CASE');
});

test('splitting keeps extended symbols whole', () => {
  assert.deepEqual(split(encode('kg fox\n👋u', extended), extended), ['|<', '6', ' ', '|=', '0', '><', '\n', '👋', '[_]']);
  assert.deepEqual(split('|<👋'), ['|', '<', '👋']);
  assert.deepEqual(split('', extended), []);
  for (const [, symbol] of EXTENDED_PAIRS) assert.deepEqual(split(symbol, extended), [symbol]);
});
