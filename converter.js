/* Pure conversion logic, shared by the page and the Node tests. */
const Converter = (() => {
  const PAIRS = [['A', '4'], ['B', '8'], ['E', '3'], ['G', '6'], ['I', '1'], ['O', '0'], ['S', '5'], ['T', '7']];
  const POLISH = { Ą: 'A', Ę: 'E', Ó: 'O', Ś: 'S' };
  const toDigit = new Map(PAIRS);
  const toLetter = new Map(PAIRS.map(([letter, digit]) => [digit, letter]));

  function encode(text, { polish = false, upper = true } = {}) {
    const source = text.normalize('NFC');
    return [...(upper ? source.toUpperCase() : source)]
      .map((char) => {
        const key = char.toUpperCase();
        return toDigit.get(polish ? POLISH[key] ?? key : key) ?? char;
      })
      .join('');
  }

  // A run of digits containing one without a letter (2 or 9) is a real number, e.g. 2027.
  const decodeRun = (run) =>
    [...run].every((digit) => toLetter.has(digit)) ? [...run].map((digit) => toLetter.get(digit)).join('') : run;

  const WORD = /[\p{L}\p{M}\p{N}]+/gu;

  // Dates, times and amounts. Kept narrow, so that 3.6. is still read as E.G.
  const WHOLE = String.raw`(?:\d{1,3}(?:[ \u00a0.,]\d{3}){1,4}|\d+)`;
  const FORMATTED = [
    String.raw`\d{4}-\d{2}-\d{2}`,
    String.raw`\d{1,2}(?<sep>[./-])\d{1,2}\k<sep>\d{4}`,
    String.raw`(?:[01]?\d|2[0-3]):[0-5]\d(?::[0-5]\d)?`,
    String.raw`[$€£][ \u00a0]?${WHOLE}(?:[.,]\d{1,2})?`,
    String.raw`${WHOLE}(?:[.,]\d{1,2})?[ \u00a0]?(?:zł|PLN|EUR|USD|GBP|[$€£%])`,
    String.raw`${WHOLE}[.,]\d{2}`,
  ].join('|');
  const TOKEN = new RegExp(
    String.raw`(?<![\p{L}\p{M}\p{N}]|\p{N}[.,:/])(?<formatted>${FORMATTED})(?![\p{L}\p{M}\p{N}]|[.,:/]\p{N})|${WORD.source}`, 'giu');

  /* Words made only of digits are ambiguous ("15" is IS or fifteen) and become
     words by default; dates, times and amounts stay numbers by default. Both are
     returned in `numbers`; list one in `flip` to get the opposite of its default. */
  function decode(text, { upper = true, flip = new Set() } = {}) {
    const source = text.normalize('NFC');
    const textIsLower = !upper && /\p{Ll}/u.test(source);
    const numbers = new Map();
    const decodeWord = (word) => {
      const lower = /^[0-9]+$/.test(word) ? textIsLower : !upper && /\p{Ll}/u.test(word);
      return word.replace(/[0-9]+/g, (run) => (lower ? decodeRun(run).toLowerCase() : decodeRun(run)));
    };
    const result = source.replace(TOKEN, (token, ...args) => {
      const { formatted } = args.at(-1);
      const letters = token.replace(WORD, decodeWord);
      if (letters === token || !(formatted || /^[0-9]+$/.test(token))) return letters;
      const kept = Boolean(formatted) !== flip.has(token);
      numbers.set(token, { letters, kept });
      return kept ? token : letters;
    });
    return { text: upper ? result.toUpperCase() : result, numbers };
  }

  return { PAIRS, encode, decode };
})();

if (typeof module !== 'undefined') module.exports = Converter;
