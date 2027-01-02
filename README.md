# l33t-converter

A small web page that swaps letters for look-alike digits (leetspeak) and reads such text back: `THE MEASURE` ↔ `7H3 M345UR3`.

![The converter with a quote typed on the left and its digit version printed on a black T-shirt on the right](docs/screenshot.png)

## Features

- Converts as you type, in both directions. Changing the direction moves the result into the input; changing back without editing restores your original text.
- Has an optional extended mode, where every letter gets a symbol: `DOG` ↔ `|)06`.
- Copies the result with one click.
- Copies a link that opens the page with the same text, options and result. The text sits after `#` in the address, so it never reaches the server, but anyone with the link can read it. Opening a link does not replace your own saved text until you change something, and "Clear" brings your own text back.
- Downloads the result as a PNG with the T-shirt print, drawn in the browser.
- Turning off "Uppercase" leaves the case of unconverted letters as typed.
- "Load sample" puts the example quote back in the input, already converted when you are reading digits. It replaces the current text, but while you are viewing text from a link, your own saved text stays until you change something.
- "Restore default settings" resets the three options under the input. The text, direction and language stay as they are.
- Available in Polish and English. The first visit follows the browser language.
- Remembers your text and settings in the browser (`localStorage`). Nothing is sent to a server, but other pages on the same domain (such as other projects under the same `github.io` address) can read it. "Clear" removes the saved text.

## Mapping

| A | B | E | G | I | O | S | T |
|---|---|---|---|---|---|---|---|
| 4 | 8 | 3 | 6 | 1 | 0 | 5 | 7 |

### Extended mode

| A | B | C | D | E | F | G | H | I | J | K | L | M |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `4` | `\|3` | `[` | `\|)` | `3` | `\|=` | `6` | `(-)` | `1` | `_\|` | `\|<` | `\|_` | `\|\/\|` |

| N | O | P | Q | R | S | T | U | V | W | X | Y | Z |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `\|\\|` | `0` | `\|>` | `(,)` | `\|2` | `5` | `7` | `[_]` | `\/` | `\^/` | `><` | `` `/ `` | `2` |

Based on the alphabet of [pBouillon/l33t_Converter](https://github.com/pBouillon/l33t_Converter), with C, I, L, M, P, W and X changed so that text made of letters can always be read back and two symbols are not mistaken for one. The result and the PNG never split a symbol between lines.

## Digits to letters

- A run of digits containing 2 or 9 (e.g. `2027`) stays a number, because those digits have no letter. In extended mode 2 is Z, so only 9 does that.
- In extended mode, punctuation in the original text that looks like a symbol is read as a letter, for example `[` as C. An underscore can also join the next symbol: `MAX_RETRY` is read back as `MAXJZETRY`, because `_` and the `|` of R look like J.
- A word made only of digits is ambiguous (`15` is `IS` or fifteen). It becomes a word by default, and one click on the page keeps it as a number.
- Dates (`2027-01-15`), times (`10:45`) and amounts (`15.00`, `15 zł`, `15,5%`) stay numbers by default, and one click converts them. This includes amounts whose currency code was converted too: `15 3UR` is read as `15 EUR`, as long as there is a space before the code.
- Digits carry no letter case (`TS` and `ts` both become `75`). With "Uppercase" off, a word that contains letters follows its own letters, and a word made only of digits follows the whole text: lowercase if the text has any lowercase letter (`75 h` → `ts h`), uppercase otherwise (`75` → `TS`).
- Converting Polish letters (Ą as A) is off by default, because it loses the diacritics.

## Running

No build step or runtime dependencies: open `index.html`.

Tests use jsdom: `npm ci`, then `npm test`. GitHub Actions runs them on every pull request and push to `master`.

Interface texts for both languages are in `i18n.js`.

## GitHub Pages

Settings → Pages → Deploy from a branch → `master`, folder `/ (root)`.

The page is then served at `https://olekstomek.github.io/l33t-converter/`.

## Feedback

Report problems in [Issues](https://github.com/olekstomek/l33t-converter/issues).

## License

[MIT](LICENSE). The corner ribbon comes from [GitHub Corners](https://github.com/tholman/github-corners), also under MIT: see [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
