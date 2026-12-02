import { moveInstrumentation } from '../../scripts/scripts.js';

/**
 * HTML Embed Block
 * Fetches raw HTML from a URL or renders inline HTML directly into the page DOM.
 * Used for migrating legacy SharePoint/GlobalConnect HTML content as-is.
 * @param {Element} block The block element
 */
export default async function decorate(block) {
  const row = block.firstElementChild;
  const cell = row?.firstElementChild;
  if (!cell) return;

  const text = cell.textContent.trim();
  const link = cell.querySelector('a');
  let url = '';
  if (link && link.textContent.trim() === text) url = link.href;
  else if (/^(https?:\/\/|\/)\S+$/.test(text)) url = text;
  const wrapper = document.createElement('div');
  wrapper.className = 'embed-content';
  moveInstrumentation(block, wrapper);

  if (url) {
    // URL mode: fetch the HTML file and inject its content
    try {
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`Failed to fetch: ${resp.status}`);
      wrapper.innerHTML = await resp.text();
    } catch (e) {
      wrapper.textContent = `Could not load HTML from: ${url}`;
    }
  } else {
    // Inline mode: raw HTML pasted as text arrives escaped, so textContent restores the markup;
    // anything else (already-rendered rich content) is used as delivered.
    wrapper.innerHTML = /<[a-z][\s\S]*>/i.test(text) ? text : cell.innerHTML;
  }

  block.replaceChildren(wrapper);
}
