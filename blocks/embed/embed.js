import { moveInstrumentation } from '../../scripts/scripts.js';

function getCellText(cell) {
  if (!cell) return '';
  const clone = cell.cloneNode(true);
  clone.querySelectorAll('br').forEach((br) => br.replaceWith('\n'));
  clone.querySelectorAll('p').forEach((p) => p.append('\n'));
  return clone.textContent.trim();
}

// Legacy CSS targets body/:root/* and generic classes (.hero, .columns ...). A shadow root keeps it
// from restyling the EDS page, and keeps EDS styles out of the legacy markup.
function renderIsolated(wrapper, doc, css) {
  const root = wrapper.attachShadow({ mode: 'open' });
  const host = document.createElement('style');
  host.textContent = ':host { display: block; }';
  root.append(host);

  const sheets = [css];
  doc.querySelectorAll('style').forEach((style) => {
    sheets.push(style.textContent);
    style.remove();
  });
  sheets.filter(Boolean).forEach((rules) => {
    const style = document.createElement('style');
    style.textContent = rules.replace(/(^|[\s,{}])(?:html|body|:root)(?=[\s,{])/g, '$1:host');
    root.append(style);
  });
  root.append(...doc.body.childNodes);
}

/**
 * Embed Block
 * Renders legacy HTML directly into the page DOM (no iframe), pasted inline or loaded from a URL.
 * Row 1: HTML code (or a URL to an HTML file). Row 2 (optional): CSS code for that HTML.
 * @param {Element} block The block element
 */
export default async function decorate(block) {
  const [htmlRow, cssRow] = block.children;
  const cell = htmlRow?.firstElementChild;
  if (!cell) return;

  const css = getCellText(cssRow?.firstElementChild);
  const text = cell.textContent.trim();
  const link = cell.querySelector('a');
  let url = '';
  if (link && link.textContent.trim() === text) url = link.href;
  else if (/^(https?:\/\/|\/)\S+$/.test(text)) url = text;

  const wrapper = document.createElement('div');
  wrapper.className = 'embed-content';
  moveInstrumentation(block, wrapper);

  let source = '';
  if (url) {
    try {
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`Failed to fetch: ${resp.status}`);
      source = await resp.text();
    } catch (e) {
      wrapper.textContent = `Could not load HTML from: ${url}`;
    }
  } else {
    // Raw HTML pasted as text arrives escaped; rebuilding the text restores the markup.
    // Anything else (already-rendered rich content) is used as delivered.
    const html = getCellText(cell);
    source = /<[a-z!]/i.test(html) ? html : cell.innerHTML;
  }

  if (source) {
    const doc = new DOMParser().parseFromString(source, 'text/html');
    if (css || doc.querySelector('style')) renderIsolated(wrapper, doc, css);
    else wrapper.innerHTML = source;
  }

  block.replaceChildren(wrapper);
}
