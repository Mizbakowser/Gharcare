const SKIP_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'SVG',
  'NAV',
  'INPUT',
  'SELECT',
  'TEXTAREA',
  'OPTION',
  'AUDIO',
  'VIDEO',
  'CANVAS',
  'IFRAME',
]);

const BLOCK_TAGS = new Set([
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'P',
  'LI',
  'DT',
  'DD',
  'TR',
  'BLOCKQUOTE',
  'ARTICLE',
  'SECTION',
  'HEADER',
  'DIV',
  'FIGCAPTION',
]);

function isElementHidden(el: HTMLElement): boolean {
  if (el.hidden) return true;
  if (el.getAttribute('aria-hidden') === 'true') return true;
  if (el.classList.contains('no-read-aloud') || el.classList.contains('sr-only')) {
    return true;
  }
  const style = window.getComputedStyle(el);
  return style.display === 'none' || style.visibility === 'hidden';
}

/**
 * Extracts clean, natural spoken text from the currently rendered page container.
 * Skips pure UI action buttons, hidden elements, modals, and `.no-read-aloud` regions
 * while preserving headings, instructions, medicine names, doses, lists, and alerts.
 */
export function extractReadablePageText(
  root: HTMLElement | null,
  maxChars = 2800
): string {
  if (!root) return '';

  const segments: string[] = [];
  let totalChars = 0;

  const pushSegment = (raw: string) => {
    const cleaned = raw.replace(/\s+/g, ' ').trim();
    if (!cleaned || cleaned.length < 2) return;
    // Avoid immediate duplicate lines
    if (segments.length > 0 && segments[segments.length - 1] === cleaned) return;
    const withPunct = /[.!?।:;]$/.test(cleaned) ? cleaned : `${cleaned}.`;
    segments.push(withPunct);
    totalChars += withPunct.length + 1;
  };

  const walk = (node: Node) => {
    if (totalChars >= maxChars) return;

    if (node.nodeType === Node.TEXT_NODE) {
      const val = (node.textContent || '').replace(/\s+/g, ' ').trim();
      if (val) pushSegment(val);
      return;
    }

    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;

    if (SKIP_TAGS.has(el.tagName)) return;
    if (isElementHidden(el)) return;

    // Skip standalone dialog/drawer portals if mounted inside
    if (el.getAttribute('role') === 'dialog') return;

    // Keep text inside list/timeline option buttons (e.g. Today's Timeline & 2 AM Drill options),
    // but skip short utility action buttons so Read Aloud doesn't recite "Upload summary. Print. Edit."
    if (el.tagName === 'BUTTON' || el.tagName === 'A') {
      const insideContentList = Boolean(
        el.closest('ol, ul, [data-read-aloud="include"]')
      );
      if (!insideContentList) return;
    }

    // If this is a leaf-ish semantic text block (heading, paragraph, list item with mostly text),
    // extract its innerText cleanly as one fluent sentence so inline spans don't get fragmented.
    if (
      (el.tagName === 'H1' ||
        el.tagName === 'H2' ||
        el.tagName === 'H3' ||
        el.tagName === 'H4' ||
        el.tagName === 'P' ||
        el.tagName === 'DT' ||
        el.tagName === 'DD' ||
        el.tagName === 'BLOCKQUOTE') &&
      !el.querySelector('.no-read-aloud, button, input, select, textarea')
    ) {
      const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
      if (text) {
        pushSegment(text);
        return;
      }
    }

    // For LI elements with nested interactive buttons (like timeline check rows),
    // gather their text while still respecting hidden/skip tags.
    if (el.tagName === 'LI' && !el.querySelector('ul, ol')) {
      const clone = el.cloneNode(true) as HTMLElement;
      clone
        .querySelectorAll('.no-read-aloud, .sr-only, svg, [aria-hidden="true"], input, select, textarea')
        .forEach((n) => n.remove());
      const text = (clone.textContent || '').replace(/\s+/g, ' ').trim();
      if (text) {
        pushSegment(text);
        return;
      }
    }

    for (const child of Array.from(el.childNodes)) {
      walk(child);
      if (totalChars >= maxChars) break;
    }

    if (BLOCK_TAGS.has(el.tagName) && segments.length > 0) {
      const last = segments[segments.length - 1];
      if (last && !/[.!?।]$/.test(last)) {
        segments[segments.length - 1] = `${last}.`;
      }
    }
  };

  walk(root);

  const combined = segments.join(' ').replace(/\s+/g, ' ').trim();
  if (combined.length <= maxChars) return combined;
  const sliced = combined.slice(0, maxChars);
  const lastStop = Math.max(
    sliced.lastIndexOf('.'),
    sliced.lastIndexOf('!'),
    sliced.lastIndexOf('?'),
    sliced.lastIndexOf('।')
  );
  return lastStop > maxChars * 0.65 ? sliced.slice(0, lastStop + 1) : sliced;
}
