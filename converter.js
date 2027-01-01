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

  /* Words made only of digits are ambiguous ("15" is IS or fifteen), so they are
     also returned in `numbers`; list one in `keep` to leave it as a number. */
  function decode(text, { upper = true, keep = new Set() } = {}) {
    const source = text.normalize('NFC');
    const textIsLower = !upper && /\p{Ll}/u.test(source);
    const numbers = new Map();
    const result = source.replace(/[\p{L}\p{M}\p{N}]+/gu, (word) => {
      const onlyDigits = /^[0-9]+$/.test(word);
      const lower = onlyDigits ? textIsLower : !upper && /\p{Ll}/u.test(word);
      const converted = word.replace(/[0-9]+/g, (run) => (lower ? decodeRun(run).toLowerCase() : decodeRun(run)));
      if (onlyDigits && converted !== word) {
        numbers.set(word, converted);
        if (keep.has(word)) return word;
      }
      return converted;
    });
    return { text: upper ? result.toUpperCase() : result, numbers };
  }

  return { PAIRS, encode, decode };
})();

if (typeof module !== 'undefined') module.exports = Converter;
