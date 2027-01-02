const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { JSDOM } = require('jsdom');

const read = (file) => readFileSync(join(__dirname, '..', file), 'utf8');
const html = read('index.html');
const scripts = ['converter.js', 'i18n.js', 'shirt.js', 'app.js'].map(read).join('\n');
const STORE = 'litery-na-cyfry';

function open(stored, hash = '') {
  const { window } = new JSDOM(html, { url: `https://example.test/${hash}`, runScripts: 'outside-only' });
  if (stored !== undefined) window.localStorage.setItem(STORE, stored);
  let copied;
  window.navigator.clipboard = { writeText: async (text) => { copied = text; } };
  window.eval(scripts);
  const $ = (id) => window.document.getElementById(id);
  return {
    $,
    click: (id) => $(id).click(),
    chip: (word) => [...$('chips').children].find((chip) => chip.dataset.word === word),
    type: (text) => {
      $('source').value = text;
      $('source').dispatchEvent(new window.Event('input'));
    },
    input: () => $('source').value,
    result: () => $('result').textContent,
    hash: () => window.location.hash,
    goTo: (hash) => new Promise((resolve) => {
      window.addEventListener('hashchange', resolve, { once: true });
      window.location.hash = hash;
    }),
    copyLink: () => {
      $('share').click();
      return copied.slice(copied.indexOf('#'));
    },
    stored: () => window.localStorage.getItem(STORE),
  };
}

test('changing direction and back restores the original text', () => {
  const page = open();
  page.type('Bob has 15 cats');
  page.click('mode-decode');
  assert.equal(page.input(), '808 H45 15 C475');
  page.click('mode-encode');
  assert.equal(page.input(), 'Bob has 15 cats');
});

test('the original text and the number choices survive a reload and repeated changes', () => {
  let page = open();
  page.type('Bob has 15 cats');
  page.click('mode-decode');
  page.chip('15').click();
  assert.equal(page.result(), 'BOB HAS 15 CATS');
  page = open(page.stored());
  page.click('mode-encode');
  assert.equal(page.input(), 'Bob has 15 cats');
  page.click('mode-decode');
  assert.equal(page.result(), 'BOB HAS 15 CATS');
});

test('a number choice made after changing direction back and forth is not lost', () => {
  const page = open();
  page.click('mode-decode');
  page.type('15 C475');
  page.click('mode-encode');
  page.click('mode-decode');
  page.chip('15').click();
  page.click('mode-encode');
  assert.equal(page.input(), '15 CATS');
  page.click('mode-decode');
  assert.equal(page.input(), '15 C475');
  assert.equal(page.result(), '15 CATS');
});

test('edited text is converted instead of restored', () => {
  const page = open();
  page.type('Bob');
  page.click('mode-decode');
  page.type('C47');
  page.click('mode-encode');
  assert.equal(page.input(), 'CAT');
});

test('options changed in between apply to the next change of direction', () => {
  const page = open();
  page.type('Mądrość');
  page.click('mode-decode');
  page.click('mode-encode');
  page.click('polish');
  page.click('mode-decode');
  assert.equal(page.input(), 'M4DR05Ć');
});

test('replaced text does not stay in storage', () => {
  const page = open();
  page.type('secret');
  page.click('mode-decode');
  page.type('');
  assert.doesNotMatch(page.stored(), /secret|53CR37/i);
});

test('number choices for replaced text do not stay in storage or in a link', () => {
  const page = open();
  page.click('mode-decode');
  page.type('1985-04-13');
  page.chip('1985-04-13').click();
  page.type('7H3 C47');
  assert.doesNotMatch(page.stored(), /1985/);
  assert.doesNotMatch(page.copyLink(), /1985/);
});

test('clear removes the text from storage', () => {
  const page = open();
  page.type('secret');
  page.click('mode-decode');
  page.click('clear');
  assert.doesNotMatch(page.stored(), /secret|53CR37/i);
});

test('a date stays a number until it is clicked', () => {
  const page = open();
  page.click('mode-decode');
  page.type('2027-01-15');
  assert.equal(page.result(), '2027-01-15');
  page.chip('2027-01-15').click();
  assert.equal(page.result(), '2027-OI-IS');
});

test('incomplete or broken stored data falls back to defaults', () => {
  const sample = open().input();
  for (const stored of ['{"lang":"pl"}', 'null', '5', '{', '{"text":1,"flip":[1],"link":{}}']) {
    const page = open(stored);
    assert.equal(page.input(), sample, stored);
    assert.equal(page.$('upper').checked, true, stored);
  }
  assert.equal(open('{"lang":"pl"}').$('copy').textContent, 'Kopiuj wynik');
});

test('the result is not announced on every keystroke', () => {
  assert.equal(open().$('result').getAttribute('aria-live'), 'off');
});

test('a link reproduces the text, options and number choices', () => {
  const sender = open();
  sender.click('mode-decode');
  sender.click('upper');
  sender.type('15 c475 & 70 d065 + 100%\n#zażółć 👋.');
  sender.chip('15').click();
  const reader = open(undefined, sender.copyLink());
  assert.equal(reader.input(), sender.input());
  assert.equal(reader.result(), sender.result());
  assert.match(reader.result(), /^15 cats & to dogs/);

  sender.click('mode-encode');
  sender.click('polish');
  sender.type('Mądrość');
  assert.equal(open(undefined, sender.copyLink()).result(), sender.result());
});

test('a link does not end with punctuation that chat apps cut off', () => {
  const page = open();
  page.type('To change.');
  assert.match(page.copyLink(), /\w$/);
});

test('opening a link keeps the saved text until something changes', () => {
  const own = open();
  own.type('my own text');
  const page = open(own.stored(), '#text=Bob&mode=encode');
  assert.equal(page.result(), '808');
  assert.equal(page.stored(), own.stored());
  page.type('Bobby');
  assert.match(page.stored(), /Bobby/);
  assert.equal(page.hash(), '');
});

test('the language chosen on a page opened from a link is remembered', () => {
  const own = open();
  own.type('my own text');
  const page = open(own.stored(), '#text=Bob&mode=encode');
  page.click('lang-pl');
  const next = open(page.stored());
  assert.equal(next.$('lang-pl').getAttribute('aria-pressed'), 'true');
  assert.equal(next.input(), 'my own text');

  const first = open(undefined, '#text=Bob&mode=encode');
  first.click('lang-pl');
  assert.equal(open(first.stored()).$('lang-pl').getAttribute('aria-pressed'), 'true');
});

test('clearing text from a link brings back own text, clearing again removes it', () => {
  const own = open();
  own.click('mode-decode');
  own.type('15 c475');
  own.chip('15').click();
  const page = open(own.stored(), '#text=70&flip=70&mode=decode');
  page.click('clear');
  assert.equal(page.result(), own.result());
  assert.equal(page.stored(), own.stored());
  assert.equal(page.hash(), '');
  page.click('clear');
  assert.equal(page.input(), '');

  const first = open(undefined, '#text=Bob&mode=encode');
  first.click('clear');
  assert.equal(first.input(), '');
});

test('going back from a link brings back own text', async () => {
  const page = open();
  page.click('mode-decode');
  page.type('15 c475');
  page.chip('15').click();
  const stored = page.stored();
  await page.goTo('#text=70&flip=70&mode=decode');
  assert.equal(page.input(), '70');
  await page.goTo('');
  assert.equal(page.result(), '15 CATS');
  assert.equal(page.stored(), stored);
});

test('an address without text is ignored', () => {
  const own = open();
  own.type('my own text');
  for (const hash of ['#', '#top', '#text=', '#%']) assert.equal(open(own.stored(), hash).input(), 'my own text', hash);
});

test('extended mode is off by default and is kept in storage and in a link', () => {
  const page = open();
  assert.equal(page.$('key-extended').hidden, true);
  page.type('Zoo club');
  assert.equal(page.result(), 'Z00 CLU8');
  page.click('extended');
  assert.equal(page.result(), '200 [|_[_]|3');
  assert.equal(page.$('key-basic').hidden, true);
  assert.equal(open(page.stored()).result(), page.result());
  page.click('mode-decode');
  page.chip('200').click();
  assert.equal(page.result(), '200 CLUB');
  assert.equal(open(undefined, page.copyLink()).result(), '200 CLUB');
  page.click('mode-encode');
  assert.equal(page.input(), 'Zoo club');
  assert.equal(open(page.stored(), '#text=Bob&mode=encode').result(), '808');
});

test('every extended symbol in the result is kept on one line', () => {
  const page = open();
  const symbols = () => [...page.$('result').querySelectorAll('.symbol')].map((el) => el.textContent);
  page.click('extended');
  page.type('Kod fox_1');
  assert.deepEqual(symbols(), ['|<', '|)', '|=', '><']);
  assert.equal(page.result(), '|<0|) |=0><_1');
  assert.match(read('style.css'), /\.symbol \{ white-space: nowrap; \}/);
  page.click('mode-decode');
  assert.deepEqual(symbols(), []);
});

test('the sample can be loaded again in both directions', () => {
  const page = open();
  const sample = page.input();
  page.type('my own text');
  page.click('sample');
  assert.equal(page.input(), sample);
  assert.doesNotMatch(page.stored(), /my own text/);

  for (const extended of [false, true]) {
    if (extended) page.click('extended');
    page.click('mode-decode');
    page.type('70');
    page.chip('70').click();
    page.click('sample');
    assert.match(page.input(), /^7.*3 /);
    assert.equal(page.result(), sample.toUpperCase());
    page.click('mode-encode');
    assert.equal(page.input(), sample);
  }
});

test('restoring default settings keeps the text, direction and language', () => {
  const page = open();
  page.click('lang-pl');
  page.click('mode-decode');
  page.type('7h3 c47');
  ['upper', 'polish', 'extended', 'reset'].forEach(page.click);
  for (const at of [page, open(page.stored())]) {
    assert.deepEqual(['upper', 'polish', 'extended'].map((id) => at.$(id).checked), [true, false, false]);
    assert.equal(at.input(), '7h3 c47');
    assert.equal(at.result(), 'THE CAT');
    assert.equal(at.$('mode-decode').checked, true);
    assert.equal(at.$('lang-pl').getAttribute('aria-pressed'), 'true');
  }
});

test('restoring settings that are already default does not replace own text with text from a link', () => {
  const own = open();
  own.type('my own text');
  const page = open(own.stored(), '#text=Bob&mode=encode');
  page.click('reset');
  assert.equal(page.stored(), own.stored());
  assert.notEqual(page.hash(), '');
});

test('loading the sample over text from a link keeps the own saved text', () => {
  const own = open();
  own.type('my own text');
  const sample = open().input();
  const page = open(own.stored(), '#text=Bob&mode=encode');
  page.click('sample');
  assert.equal(page.input(), sample);
  assert.equal(page.hash(), '');
  assert.equal(page.stored(), own.stored());
  page.click('clear');
  assert.equal(page.input(), 'my own text');
});

test('restoring only the hidden Polish letters option does not replace own text with text from a link', () => {
  const own = open();
  own.type('my own text');
  const page = open(own.stored(), '#text=808&polish=1&mode=decode');
  page.click('reset');
  assert.equal(page.$('polish').checked, false);
  assert.equal(page.stored(), own.stored());
  assert.notEqual(page.hash(), '');
});
