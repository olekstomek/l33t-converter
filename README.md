# l33t-converter

A small web page that swaps letters for look-alike digits (leetspeak) and reads such text back: `THE MEASURE` ↔ `7H3 M345UR3`.

![The converter with a quote typed on the left and its digit version printed on a black T-shirt on the right](docs/screenshot.png)

## Features

- Converts as you type, in both directions. Changing the direction moves the result into the input.
- Copies the result with one click.
- Turning off "Uppercase" leaves the case of unconverted letters as typed.
- Available in Polish and English. The first visit follows the browser language.
- Remembers your text and settings in the browser. Nothing is sent to a server.

## Mapping

| A | B | E | G | I | O | S | T |
|---|---|---|---|---|---|---|---|
| 4 | 8 | 3 | 6 | 1 | 0 | 5 | 7 |

## Digits to letters

- A run of digits containing 2 or 9 (e.g. `2027`) stays a number, because those digits have no letter.
- A word made only of digits is ambiguous (`15` is `IS` or fifteen). It becomes a word by default, and one click on the page keeps it as a number.
- Digits carry no letter case (`TS` and `ts` both become `75`). With "Uppercase" off, a word that contains letters follows its own letters, and a word made only of digits follows the whole text: lowercase if the text has any lowercase letter (`75 h` → `ts h`), uppercase otherwise (`75` → `TS`).
- Converting Polish Ą, Ę, Ó, Ś is off by default, because it loses the diacritics.

## Running

No build step or dependencies: open `index.html`. Tests: `node --test`.

Interface texts for both languages are in `i18n.js`.

## GitHub Pages

Settings → Pages → Deploy from a branch → `master`, folder `/ (root)`.

The page is then served at `https://olekstomek.github.io/l33t-converter/`.

## Feedback

Report problems in [Issues](https://github.com/olekstomek/l33t-converter/issues).
