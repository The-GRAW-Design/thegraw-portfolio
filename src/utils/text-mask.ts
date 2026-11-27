export type TextMask = {
  url: string;
  width: number;
  height: number;
  /** Room around the element box for glyphs that overflow its line box. */
  bleed: number;
};

/**
 * Where each character of the element's text starts, from the page's own
 * layout: kerning between every pair and the letter spacing included (the
 * canvas measures the r–v pair of "Serviços" 3px tighter than the page).
 * Null when the element holds more than its one text node.
 */
function characterOffsets(element: HTMLElement, length: number) {
  const node = element.firstChild;
  if (!(node instanceof Text) || node.length !== length || node.nextSibling)
    return null;
  const left = element.getBoundingClientRect().left;
  const range = document.createRange();
  return Array.from({ length }, (_, index) => {
    range.setStart(node, index);
    range.setEnd(node, index + 1);
    return range.getBoundingClientRect().left - left;
  });
}

/**
 * Draws an element's single line of text, opaque on transparent, as an image
 * for a CSS mask. Mirrors the CSS layout: glyphs sit on the line box
 * baseline, each where the page draws it, so the cut-out word matches the
 * word it replaces letter for letter.
 */
export function createTextMask(element: HTMLElement): TextMask | null {
  const style = getComputedStyle(element);
  // The text as shown: CSS case transforms included.
  const raw = element.textContent ?? "";
  const text =
    style.textTransform === "lowercase"
      ? raw.toLocaleLowerCase()
      : style.textTransform === "uppercase"
        ? raw.toLocaleUpperCase()
        : raw;
  const fontSize = parseFloat(style.fontSize);
  const bleed = Math.ceil(fontSize * 0.3);
  const width = element.offsetWidth + bleed * 2;
  const height = element.offsetHeight + bleed * 2;
  const ratio = Math.min(window.devicePixelRatio, 2);

  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(width * ratio);
  canvas.height = Math.ceil(height * ratio);
  const context = canvas.getContext("2d");
  if (!context) return null;

  context.scale(ratio, ratio);
  context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } =
    context.measureText(text);
  const lineHeight = parseFloat(style.lineHeight) || element.offsetHeight;
  const baseline = bleed + (lineHeight - ascent - descent) / 2 + ascent;
  const spacing = parseFloat(style.letterSpacing) || 0;

  // One glyph at a time, where the page puts it; without the page's
  // measures, at the canvas's kerned advance plus the CSS letter spacing.
  const offsets = characterOffsets(element, text.length);
  for (let index = 0; index < text.length; index++) {
    const x =
      offsets?.[index] ??
      context.measureText(text.slice(0, index)).width + index * spacing;
    context.fillText(text[index], bleed + x, baseline);
  }

  return { url: canvas.toDataURL(), width, height, bleed };
}
