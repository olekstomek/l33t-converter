const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { JSDOM } = require('jsdom');

const read = (file) => readFileSync(join(__dirname, '..', file), 'utf8');
const html = read('index.html');
const scripts = ['converter.js', 'i18n.js', 'app.js'].map(read).join('\n');
const STORE = 'litery-na-cyfry';

function open(stored) {
  const { window } = new JSDOM(html, { url: 'https://example.test/', runScripts: 'outside-only' });
  if (stored !== undefined) window.localStorage.setItem(STORE, stored);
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
