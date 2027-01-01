{
  const $ = (id) => document.getElementById(id);
  const SAMPLE = 'The measure\nof intelligence\nis the ability\nto change.\n\nAlbert Einstein';
  const STORE = 'litery-na-cyfry';
  const source = $('source');
  const result = $('result');
  const flip = new Set(); // numbers the user switched from their default reading
  // Both sides of the last direction change, so that changing back restores the original text.
  // Editing the text drops it.
  let link = null;
  let copyTimer;
  let lang = navigator.language.toLowerCase().startsWith('pl') ? 'pl' : 'en';

  const options = () => `${$('upper').checked} ${$('polish').checked}`;
  const setFlip = (words) => {
    flip.clear();
    words.forEach((word) => flip.add(word));
  };
  const decoding = () => $('mode-decode').checked;

  function save() {
    try {
      localStorage.setItem(STORE, JSON.stringify({
        lang, text: source.value, decode: decoding(), upper: $('upper').checked, polish: $('polish').checked, flip: [...flip], link,
      }));
    } catch { /* storage may be blocked; the page works without it */ }
  }

  const isWords = (value) => Array.isArray(value) && value.every((word) => typeof word === 'string');
  const isLink = (value) => ['letters', 'digits', 'options'].every((key) => typeof value?.[key] === 'string') && isWords(value.flip);

  // Stored data may be incomplete or come from another version, so every field is checked.
  function restore() {
    let saved;
    try {
      saved = JSON.parse(localStorage.getItem(STORE));
    } catch { /* same as above */ }
    source.value = typeof saved?.text === 'string' ? saved.text : SAMPLE;
    if (Object.hasOwn(STRINGS, saved?.lang)) lang = saved.lang;
    $(saved?.decode === true ? 'mode-decode' : 'mode-encode').checked = true;
    $('upper').checked = saved?.upper !== false;
    $('polish').checked = saved?.polish === true;
    if (isWords(saved?.flip)) setFlip(saved.flip);
    if (isLink(saved?.link)) link = saved.link;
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
    $('chips').replaceChildren(...[...numbers].map(([word, { letters, kept }]) => {
      const chip = document.createElement('button');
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
      ? Converter.decode(source.value, { upper, flip })
      : { text: Converter.encode(source.value, { upper, polish: $('polish').checked }), numbers: new Map() };
    result.textContent = converted.text;
    result.classList.toggle('long', converted.text.length > 160);
    $('copy').disabled = !converted.text;
    $('polish-option').hidden = decoding();
    renderNumbers(converted.numbers);
    save();
  }

  /* Changing direction moves the result into the input. If that text is not edited,
     changing back restores the original, which the conversion alone can't do. */
  function changeMode() {
    const from = source.value;
    const to = result.textContent;
    if (decoding()) {
      if (link?.options !== options()) {
        link = { letters: from, digits: to, flip: [], options: options() };
      }
      source.value = link.digits;
      setFlip(link.flip);
    } else {
      if (!link) link = { letters: to, digits: from, options: options() };
      link.flip = [...flip];
      source.value = link.letters;
      flip.clear();
    }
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

  source.addEventListener('input', () => {
    link = null;
    render();
  });
  $('upper').addEventListener('change', render);
  $('polish').addEventListener('change', render);
  $('mode-encode').addEventListener('change', changeMode);
  $('mode-decode').addEventListener('change', changeMode);
  $('copy').addEventListener('click', copy);
  $('clear').addEventListener('click', () => {
    source.value = '';
    flip.clear();
    link = null;
    render();
    source.focus();
  });
  $('chips').addEventListener('click', (event) => {
    const word = event.target.dataset.word;
    if (!word) return;
    if (!flip.delete(word)) flip.add(word);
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
