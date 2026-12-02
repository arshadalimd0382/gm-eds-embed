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

  const link = cell.querySelector('a');
  const url = link ? link.href : cell.textContent.trim();
  const wrapper = document.createElement('div');
  wrapper.className = 'html-embed-content';
  moveInstrumentation(block, wrapper);

  if (url && (url.startsWith('http') || url.startsWith('/'))) {
    // URL mode: fetch the HTML file and inject its content
    try {
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`Failed to fetch: ${resp.status}`);
      wrapper.innerHTML = await resp.text();
    } catch (e) {
      wrapper.textContent = `Could not load HTML from: ${url}`;
    }
  } else {
    // Inline mode: author pastes raw HTML as text in the block cell.
    // EDS delivers it as escaped entities; textContent gives back the raw HTML string.
    wrapper.innerHTML = cell.textContent.trim();
  }

  block.replaceChildren(wrapper);
}
