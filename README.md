# l33t-converter

A page that swaps letters for look-alike digits and reads such text back:
`THE MEASURE` ↔ `7H3 M345UR3`. Available in Polish and English.

| A | B | E | G | I | O | S | T |
|---|---|---|---|---|---|---|---|
| 4 | 8 | 3 | 6 | 1 | 0 | 5 | 7 |

## Digits to letters

- A run of digits containing 2 or 9 (e.g. `2027`) stays a number, because those digits have no letter.
- A word made only of digits is ambiguous (`15` is `IS` or fifteen). It becomes a word by default, and one click on the page keeps it as a number.
- Converting Polish Ą, Ę, Ó, Ś is off by default, because it loses the diacritics.

## Running

No build step or dependencies: open `index.html`. Tests: `node --test`.

Interface texts for both languages are in `i18n.js`.

## GitHub Pages

Settings → Pages → Deploy from a branch → `master`, folder `/ (root)`.
