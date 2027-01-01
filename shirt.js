/* Draws the result as a picture of the T-shirt print. */
const Shirt = (() => {
  const SIZE = 1200;
  const TEXT = { top: 230, bottom: 90, width: 1040 };
  const LINE = 1.25;
  // Above this font size lines are never wrapped, so short texts keep their own line breaks.
  const WRAP_BELOW = 56;
  const FONT = { max: 96, min: 24, step: 4 };
  const MAX_HEIGHT = 13000; // mobile Safari limits a canvas to about 16.7 million pixels

  // `split` cuts a word too long for a line into the pieces that must stay whole.
  function wrap(text, width, measure, split = Array.from) {
    return text.split('\n').flatMap((paragraph) => {
      const lines = [];
      let line = '';
      for (const word of paragraph.match(/\s*\S+/g) ?? []) {
        if (measure(line + word) <= width) {
          line += word;
          continue;
        }
        if (line) lines.push(line);
        line = '';
        for (const piece of split(word.trimStart())) {
          if (line && measure(line + piece) > width) {
            lines.push(line);
            line = '';
          }
          line += piece;
        }
      }
      return [...lines, line];
    });
  }

  /* The largest font that fits the square picture. Text too long even for the
     smallest font makes the picture taller; null means it would be too tall. */
  function layout(text, measureAt, split) {
    const room = SIZE - TEXT.top - TEXT.bottom;
    const ownLines = text.split('\n').length;
    const fit = (font) => {
      const lines = wrap(text, TEXT.width, (part) => measureAt(font, part), split);
      return { font, lines, needed: lines.length * font * LINE };
    };
    // The smallest font goes first: if it does not fit, no other size has to be tried.
    const { lines: smallest, needed: least } = fit(FONT.min);
    if (least > room) {
      const height = Math.ceil(least) + TEXT.top + TEXT.bottom;
      return height <= MAX_HEIGHT ? { font: FONT.min, lines: smallest, height } : null;
    }
    for (let size = FONT.max; size > FONT.min; size -= FONT.step) {
      const { font, lines, needed } = fit(size);
      const wrapped = lines.length > ownLines;
      if (needed <= room && (!wrapped || font <= WRAP_BELOW)) return { font, lines, height: SIZE };
    }
    return { font: FONT.min, lines: smallest, height: SIZE };
  }

  // Colors, font and collar come from the shirt on the page, so both always look the same.
  function draw(text, shirt, split) {
    const style = getComputedStyle(shirt);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const setFont = (size) => { ctx.font = `700 ${size}px ${style.fontFamily}`; };
    const plan = layout(text, (size, part) => {
      setFont(size);
      return ctx.measureText(part).width;
    }, split);
    if (!plan) return null;

    canvas.width = SIZE;
    canvas.height = plan.height;
    ctx.fillStyle = style.backgroundColor;
    ctx.fillRect(0, 0, SIZE, plan.height);

    const hole = shirt.querySelector('.hole');
    const rib = shirt.querySelector('.rib');
    const scale = 3;
    ctx.save();
    ctx.translate(SIZE / 2 - 150 * scale, 0); // the collar drawing is 300 wide
    ctx.scale(scale, scale);
    ctx.fillStyle = getComputedStyle(hole).fill;
    ctx.fill(new Path2D(hole.getAttribute('d')));
    ctx.strokeStyle = getComputedStyle(rib).stroke;
    ctx.lineWidth = parseFloat(getComputedStyle(rib).strokeWidth);
    ctx.stroke(new Path2D(rib.getAttribute('d')));
    ctx.restore();

    setFont(plan.font);
    ctx.fillStyle = style.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const middle = (TEXT.top + plan.height - TEXT.bottom) / 2;
    plan.lines.forEach((line, i) => {
      ctx.fillText(line, SIZE / 2, middle + (i - (plan.lines.length - 1) / 2) * plan.font * LINE);
    });
    return canvas;
  }

  return { wrap, layout, draw };
})();

if (typeof module !== 'undefined') module.exports = Shirt;
