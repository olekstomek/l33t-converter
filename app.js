{
  const $ = (id) => document.getElementById(id);
  const SAMPLE = 'The measure\nof intelligence\nis the ability\nto change.\n\nAlbert Einstein';
  const STORE = 'litery-na-cyfry';
  const source = $('source');
  const result = $('result');
  const flip = new Set(); // numbers the user switched from their default reading
  let numbers = new Map(); // ambiguous numbers in the current text
  // Both sides of the last direction change, so that changing back restores the original text.
  // Editing the text drops it. `derived` marks letters that came from the digits, not from the user.
  let link = null;
  // True while showing text from a link, which must not replace the reader's own saved text.
  let fromUrl = false;
  let copyTimer;
  let lang = navigator.language.toLowerCase().startsWith('pl') ? 'pl' : 'en';

  const OPTIONS = ['upper', 'polish', 'extended'];
  const options = () => OPTIONS.map((id) => $(id).checked).join(' ');
  const setFlip = (words) => {
    flip.clear();
    words.forEach((word) => flip.add(word));
  };
  // Choices for numbers no longer in the text wait in `flip` in case the user retypes them,
  // but must not be saved or shared.
  const currentFlip = () => [...flip].filter((word) => numbers.has(word));
  const decoding = () => $('mode-decode').checked;

  function load() {
    try {
      return JSON.parse(localStorage.getItem(STORE));
    } catch { /* storage may be blocked or broken; the page works without it */ }
  }

  // Text from a link is not saved, only the language.
  function save() {
    try {
      localStorage.setItem(STORE, JSON.stringify(fromUrl ? { ...load(), lang } : {
        lang, text: source.value, decode: decoding(), upper: $('upper').checked, polish: $('polish').checked, extended: $('extended').checked, flip: currentFlip(), link,
      }));
    } catch { /* same as above */ }
  }

  const isWords = (value) => Array.isArray(value) && value.every((word) => typeof word === 'string');
  const isLink = (value) => ['letters', 'digits', 'options'].every((key) => typeof value?.[key] === 'string') && isWords(value.flip);

  // Stored data may be incomplete or come from another version, so every field is checked.
  function restore() {
    const saved = load();
    source.value = typeof saved?.text === 'string' ? saved.text : SAMPLE;
    if (Object.hasOwn(STRINGS, saved?.lang)) lang = saved.lang;
    $(saved?.decode === true ? 'mode-decode' : 'mode-encode').checked = true;
    $('upper').checked = saved?.upper !== false;
    $('polish').checked = saved?.polish === true;
    $('extended').checked = saved?.extended === true;
    setFlip(isWords(saved?.flip) ? saved.flip : []);
    link = isLink(saved?.link) ? saved.link : null;
  }

  const page = () => location.href.split('#')[0];

  // The part after # never reaches the server. `mode` goes last, because chat apps
  // tend to cut punctuation off the end of a link and the text often ends with a dot.
  function shareUrl() {
    const params = new URLSearchParams({ text: source.value });
    if (!$('upper').checked) params.set('upper', '0');
    if ($('polish').checked) params.set('polish', '1');
    if ($('extended').checked) params.set('extended', '1');
    if (decoding()) currentFlip().forEach((word) => params.append('flip', word));
    params.set('mode', decoding() ? 'decode' : 'encode');
    return `${page()}#${params}`;
  }

  function openUrl() {
    const params = new URLSearchParams(location.hash.slice(1));
    if (!params.get('text')) {
      // Going back from a link brings back the reader's own text.
      if (fromUrl) restore();
      fromUrl = false;
      return;
    }
    fromUrl = true;
    link = null;
    source.value = params.get('text');
    $(params.get('mode') === 'decode' ? 'mode-decode' : 'mode-encode').checked = true;
    $('upper').checked = params.get('upper') !== '0';
    $('polish').checked = params.get('polish') === '1';
    $('extended').checked = params.get('extended') === '1';
    setFlip(params.getAll('flip'));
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

  function renderNumbers() {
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

  // Only letters turned into extended symbols have pieces longer than one character.
  const split = (text) => Converter.split(text, { extended: $('extended').checked && !decoding() });

  // The stylesheet keeps each symbol on one line. All of it sits in one element, because #result is a grid.
  function renderResult(text) {
    const print = document.createElement('span');
    let plain = '';
    split(text).forEach((piece) => {
      if ([...piece].length === 1) {
        plain += piece;
        return;
      }
      const symbol = document.createElement('span');
      symbol.className = 'symbol';
      symbol.textContent = piece;
      print.append(plain, symbol);
      plain = '';
    });
    print.append(plain);
    result.replaceChildren(print);
  }

  function render() {
    const upper = $('upper').checked;
    const extended = $('extended').checked;
    const converted = decoding()
      ? Converter.decode(source.value, { upper, flip, extended })
      : { text: Converter.encode(source.value, { upper, polish: $('polish').checked, extended }), numbers: new Map() };
    renderResult(converted.text);
    result.classList.toggle('long', converted.text.length > 160);
    ['copy', 'share', 'download'].forEach((id) => { $(id).disabled = !converted.text; });
    $('polish-option').hidden = decoding();
    $('key-basic').hidden = extended;
    $('key-extended').hidden = !extended;
    numbers = converted.numbers;
    renderNumbers();
    save();
  }

  // After a change the address no longer matches the text, and a reload would bring the old one back.
  function update() {
    fromUrl = false;
    if (location.hash) history.replaceState(null, '', page());
    render();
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
      if (!link || link.derived) link = { letters: to, digits: from, options: options(), derived: true };
      link.flip = currentFlip();
      source.value = link.letters;
      flip.clear();
    }
    update();
  }

  // When reading digits, the sample comes already converted, with its letters kept for changing direction.
  function loadSample() {
    flip.clear();
    link = null;
    source.value = SAMPLE;
    if (decoding()) {
      const [upper, polish, extended] = OPTIONS.map((id) => $(id).checked);
      source.value = Converter.encode(SAMPLE, { upper, polish, extended });
      link = { letters: SAMPLE, digits: source.value, flip: [], options: options() };
    }
    // Not update(): over text from a link, the sample must not replace the reader's own saved text.
    if (location.hash) history.replaceState(null, '', page());
    render();
  }

  // The defaults are the `checked` attributes in index.html. The text, direction and language stay.
  function resetOptions() {
    const changed = OPTIONS.map($).filter((box) => box.checked !== box.defaultChecked);
    changed.forEach((box) => { box.checked = box.defaultChecked; });
    // Without a visible change, text from a link must not replace the reader's own.
    if (changed.some((box) => !box.closest('[hidden]'))) update();
    else render();
  }

  function say(key) {
    clearTimeout(copyTimer);
    $('copied').textContent = STRINGS[lang][key];
    copyTimer = setTimeout(() => { $('copied').textContent = ''; }, 3000);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(result.textContent);
      say('copied');
    } catch {
      say('copyFailed');
    }
  }

  async function share() {
    const url = shareUrl();
    try {
      await navigator.clipboard.writeText(url);
      say('shared');
    } catch {
      history.replaceState(null, '', url);
      say('shareFailed');
    }
  }

  async function download() {
    const canvas = Shirt.draw(result.textContent, document.querySelector('.shirt'), split);
    const blob = canvas && await new Promise((resolve) => { canvas.toBlob(resolve); });
    if (!blob) {
      say('downloadFailed');
      return;
    }
    const anchor = document.createElement('a');
    anchor.href = URL.createObjectURL(blob);
    anchor.download = 'l33t.png';
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(anchor.href), 60000);
  }

  const listPairs = (pairs) => pairs.map(([letter, symbol]) => {
    const item = document.createElement('li');
    const from = document.createElement('span');
    const to = document.createElement('b');
    from.textContent = letter;
    to.textContent = symbol;
    item.append(from, ' ', to);
    return item;
  });
  $('pairs').replaceChildren(...listPairs(Converter.PAIRS));
  $('pairs-extended').replaceChildren(...listPairs(Converter.EXTENDED_PAIRS));

  source.addEventListener('input', () => {
    link = null;
    update();
  });
  OPTIONS.forEach((id) => $(id).addEventListener('change', update));
  $('reset').addEventListener('click', resetOptions);
  $('sample').addEventListener('click', loadSample);
  $('mode-encode').addEventListener('change', changeMode);
  $('mode-decode').addEventListener('change', changeMode);
  $('copy').addEventListener('click', copy);
  $('share').addEventListener('click', share);
  $('download').addEventListener('click', download);
  window.addEventListener('hashchange', () => {
    openUrl();
    render();
  });
  $('clear').addEventListener('click', () => {
    source.value = '';
    flip.clear();
    link = null;
    // Clearing text from a link brings back the reader's own text, if there is any.
    if (fromUrl && typeof load()?.text === 'string') restore();
    update();
    source.focus();
  });
  $('chips').addEventListener('click', (event) => {
    const word = event.target.dataset.word;
    if (!word) return;
    if (!flip.delete(word)) flip.add(word);
    update();
  });

  document.querySelectorAll('[data-lang]').forEach((button) => button.addEventListener('click', () => {
    lang = button.dataset.lang;
    translate();
    render();
  }));

  restore();
  openUrl();
  translate();
  render();
}
