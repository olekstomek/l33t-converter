/* Pure conversion logic, shared by the page and the Node tests. */
const Converter = (() => {
  const PAIRS = [['A', '4'], ['B', '8'], ['E', '3'], ['G', '6'], ['I', '1'], ['O', '0'], ['S', '5'], ['T', '7']];
  /* Every letter has a symbol. No symbol is the beginning of another one, except C and U,
     so text made of letters can always be read back. A new symbol must keep it that way. */
  const EXTENDED_PAIRS = [
    ['A', '4'], ['B', '|3'], ['C', '['], ['D', '|)'], ['E', '3'], ['F', '|='], ['G', '6'], ['H', '(-)'], ['I', '1'],
    ['J', '_|'], ['K', '|<'], ['L', '|_'], ['M', '|\\/|'], ['N', '|\\|'], ['O', '0'], ['P', '|>'], ['Q', '(,)'], ['R', '|2'],
    ['S', '5'], ['T', '7'], ['U', '[_]'], ['V', '\\/'], ['W', '\\^/'], ['X', '><'], ['Y', '`/'], ['Z', '2'],
  ];
  const POLISH = { Ą: 'A', Ć: 'C', Ę: 'E', Ł: 'L', Ń: 'N', Ó: 'O', Ś: 'S', Ź: 'Z', Ż: 'Z' };

  function encode(text, { polish = false, upper = true, extended = false } = {}) {
    const { toSymbol } = extended ? EXTENDED : BASIC;
    const source = text.normalize('NFC');
    return [...(upper ? source.toUpperCase() : source)]
      .map((char) => {
        const key = char.toUpperCase();
        return toSymbol.get(polish ? POLISH[key] ?? key : key) ?? char;
      })
      .join('');
  }

  const CHAR = String.raw`[\p{L}\p{M}\p{N}]`;

  // Dates, times and amounts. Kept narrow, so that 3.6. is still read as E.G.
  const WHOLE = String.raw`(?:\d{1,3}(?:[ \u00a0.,]\d{3}){1,4}|\d+)`;
  const CURRENCIES = ['ZŁ', 'ZL', 'PLN', 'EUR', 'USD', 'GBP'];
  const formats = (currency) => [
    String.raw`\d{4}-\d{2}-\d{2}`,
    String.raw`\d{1,2}(?<sep>[./-])\d{1,2}\k<sep>\d{4}`,
    String.raw`(?:[01]?\d|2[0-3]):[0-5]\d(?::[0-5]\d)?`,
    String.raw`[$€£][ \u00a0]?${WHOLE}(?:[.,]\d{1,2})?`,
    String.raw`${WHOLE}(?:[.,]\d{1,2})?[ \u00a0]?(?<currency>${currency}|[$€£%])`,
    String.raw`${WHOLE}[.,]\d{2}`,
  ].join('|');

  const escape = (symbol) => symbol.replace(/[\\^|()[\]]/g, String.raw`\$&`);

  function alphabet(pairs) {
    const toSymbol = new Map(pairs);
    const toLetter = new Map(pairs.map(([letter, symbol]) => [symbol, letter]));
    // Symbols other than digits, longest first, so that [_] is read as U and not as C.
    const symbols = [...toLetter.keys()]
      .filter((symbol) => !/^[0-9]$/.test(symbol))
      .sort((a, b) => b.length - a.length)
      .map(escape);
    const unit = [...symbols, CHAR].join('|');
    // Converted text has converted currency codes too: 15 EUR becomes 15 3UR. They count only
    // after a space, because without it they could be the end of a word.
    const converted = CURRENCIES.map((code) => escape([...code].map((char) => toSymbol.get(char) ?? char).join('')));
    const currency = [...CURRENCIES, String.raw`(?<=[ \u00a0])(?:${converted.join('|')})`].join('|');
    return {
      toSymbol,
      toLetter,
      pieces: new RegExp([...symbols, String.raw`[\s\S]`].join('|'), 'gu'),
      coded: new RegExp([...symbols, '[0-9]+'].join('|'), 'g'),
      word: new RegExp(`(?:${unit})+`, 'gu'),
      token: new RegExp(
        String.raw`(?<!${CHAR}|\p{N}[.,:/])(?<formatted>${formats(currency)})(?!${unit}|[.,:/]\p{N})|(?:${unit})+`, 'giu'),
    };
  }

  const BASIC = alphabet(PAIRS);
  const EXTENDED = alphabet(EXTENDED_PAIRS);

  /* Words made only of digits are ambiguous ("15" is IS or fifteen) and become
     words by default; dates, times and amounts stay numbers by default. Both are
     returned in `numbers`; list one in `flip` to get the opposite of its default. */
  function decode(text, { upper = true, flip = new Set(), extended = false } = {}) {
    const { toLetter, coded, word: WORD, token: TOKEN } = extended ? EXTENDED : BASIC;
    const source = text.normalize('NFC');
    const textIsLower = !upper && /\p{Ll}/u.test(source);
    const numbers = new Map();
    // A run of digits containing one without a letter (9, and 2 in the basic alphabet) is a real number.
    const decodeRun = (run) => toLetter.get(run)
      ?? ([...run].every((digit) => toLetter.has(digit)) ? [...run].map((digit) => toLetter.get(digit)).join('') : run);
    const decodeWord = (word) => {
      const lower = /\p{L}/u.test(word) ? !upper && /\p{Ll}/u.test(word) : textIsLower;
      return word.replace(coded, (run) => (lower ? decodeRun(run).toLowerCase() : decodeRun(run)));
    };
    const result = source.replace(TOKEN, (token, ...args) => {
      const { formatted, currency } = args.at(-1);
      const letters = token.replace(WORD, decodeWord);
      // In an amount only the number is kept; its currency code is still read as letters.
      const number = currency ? token.slice(0, -currency.length) + currency.replace(WORD, decodeWord) : token;
      if (letters === number || !(formatted || /^[0-9]+$/.test(token))) return letters;
      const kept = Boolean(formatted) !== flip.has(token);
      numbers.set(token, { letters, kept });
      return kept ? number : letters;
    });
    return { text: upper ? result.toUpperCase() : result, numbers };
  }

  // Encoded text cut into symbols and other characters, none of which may be split between lines.
  const split = (text, { extended = false } = {}) => text.match((extended ? EXTENDED : BASIC).pieces) ?? [];

  return { PAIRS, EXTENDED_PAIRS, encode, decode, split };
})();

if (typeof module !== 'undefined') module.exports = Converter;
