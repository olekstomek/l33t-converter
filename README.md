# Litery na cyfry

Strona, która zamienia litery na podobne do nich cyfry i odczytuje taki tekst z powrotem:
`THE MEASURE` ↔ `7H3 M345UR3`.

| A | B | E | G | I | O | S | T |
|---|---|---|---|---|---|---|---|
| 4 | 8 | 3 | 6 | 1 | 0 | 5 | 7 |

## Zamiana cyfr na litery

- Ciąg cyfr zawierający 2 lub 9 (np. `2027`) zostaje liczbą, bo te cyfry nie mają litery.
- Słowo złożone z samych cyfr jest niejednoznaczne (`15` to `IS` albo piętnaście). Domyślnie staje się słowem, a na stronie można je jednym kliknięciem zostawić jako liczbę.
- Zamiana Ą, Ę, Ó, Ś jest domyślnie wyłączona, bo gubi znaki diakrytyczne.

## Uruchomienie

Bez budowania i zależności: wystarczy otworzyć `index.html`. Testy: `node --test`.

## GitHub Pages

Settings → Pages → Deploy from a branch → `master`, katalog `/ (root)`.
