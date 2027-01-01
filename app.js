{
  const $ = (id) => document.getElementById(id);
  const SAMPLE = 'The measure\nof intelligence\nis the ability\nto change.\n\nAlbert Einstein';
  const STORE = 'litery-na-cyfry';
  const source = $('source');
  const result = $('result');
  const keep = new Set(); // digit-only words the user wants left as numbers
  let copyTimer;
  let lang = navigator.language.toLowerCase().startsWith('pl') ? 'pl' : 'en';

  const decoding = () => $('mode-decode').checked;

  function save() {
    try {
      localStorage.setItem(STORE, JSON.stringify({
        lang, text: source.value, decode: decoding(), upper: $('upper').checked, polish: $('polish').checked, keep: [...keep],
      }));
    } catch { /* storage may be blocked; the page works without it */ }
  }

  function restore() {
    source.value = SAMPLE;
    try {
      const saved = JSON.parse(localStorage.getItem(STORE));
      if (!saved) return;
      if (Object.hasOwn(STRINGS, saved.lang)) lang = saved.lang;
      source.value = saved.text;
      $(saved.decode ? 'mode-decode' : 'mode-encode').checked = true;
      $('upper').checked = saved.upper;
      $('polish').checked = saved.polish;
      saved.keep.forEach((word) => keep.add(word));
    } catch { /* same as above */ }
  }

  function translate() {
    const strings = STRINGS[lang];
    document.documentElement.lang = lang;
    document.title = strings.title;
    document.querySelector('meta[name=description]').content = strings.description;
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = strings[el.dataset.i18n]; });
    document.querySelectorAll('[data-i18n-label]').forEach((el) => el.setAttribute('aria-label', strings[el.dataset.i18nLabel]));
    source.placeholder = strings[source.dataset.i18nPlaceholder];
    document.querySelectorAll('[data-lang]').forEach((el) => el.setAttribute('aria-pressed', el.dataset.lang === lang));
    $('copied').textContent = '';
  }

  function renderNumbers(numbers) {
    $('numbers').hidden = numbers.size === 0;
    const focused = document.activeElement?.dataset?.word;
    $('chips').replaceChildren(...[...numbers].map(([word, letters]) => {
      const chip = document.createElement('button');
      const kept = keep.has(word);
      chip.type = 'button';
      chip.dataset.word = word;
      chip.textContent = kept ? `${word} ${STRINGS[lang].kept}` : `${word} = ${letters}`;
      chip.setAttribute('aria-pressed', kept);
      return chip;
    }));
    if (focused) [...$('chips').children].find((chip) => chip.dataset.word === focused)?.focus();
  }

  function render() {
    const upper = $('upper').checked;
    const converted = decoding()
      ? Converter.decode(source.value, { upper, keep })
      : { text: Converter.encode(source.value, { upper, polish: $('polish').checked }), numbers: new Map() };
    result.textContent = converted.text;
    result.classList.toggle('long', converted.text.length > 160);
    $('copy').disabled = !converted.text;
    $('polish-option').hidden = decoding();
    renderNumbers(converted.numbers);
    save();
  }

  // Changing direction moves the result into the input, so the text can be converted straight back.
  function changeMode() {
    source.value = result.textContent;
    keep.clear();
    render();
  }

  async function copy() {
    clearTimeout(copyTimer);
    try {
      await navigator.clipboard.writeText(result.textContent);
      $('copied').textContent = STRINGS[lang].copied;
    } catch {
      $('copied').textContent = STRINGS[lang].copyFailed;
    }
    copyTimer = setTimeout(() => { $('copied').textContent = ''; }, 3000);
  }

  $('pairs').replaceChildren(...Converter.PAIRS.map(([letter, digit]) => {
    const item = document.createElement('li');
    const from = document.createElement('span');
    const to = document.createElement('b');
    from.textContent = letter;
    to.textContent = digit;
    item.append(from, ' ', to);
    return item;
  }));

  source.addEventListener('input', render);
  $('upper').addEventListener('change', render);
  $('polish').addEventListener('change', render);
  $('mode-encode').addEventListener('change', changeMode);
  $('mode-decode').addEventListener('change', changeMode);
  $('copy').addEventListener('click', copy);
  $('clear').addEventListener('click', () => {
    source.value = '';
    keep.clear();
    render();
    source.focus();
  });
  $('chips').addEventListener('click', (event) => {
    const word = event.target.dataset.word;
    if (!word) return;
    if (!keep.delete(word)) keep.add(word);
    render();
  });

  document.querySelectorAll('[data-lang]').forEach((button) => button.addEventListener('click', () => {
    lang = button.dataset.lang;
    translate();
    render();
  }));

  restore();
  translate();
  render();
}
