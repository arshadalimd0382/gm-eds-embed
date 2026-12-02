/**
 * HTML Embed Block
 * Fetches raw HTML from a URL or renders inline HTML directly into the page DOM.
 * Used for migrating legacy SharePoint/GlobalConnect HTML content as-is.
 * @param {Element} block The block element
 */
export default async function decorate(block) {
  const cell = block.querySelector('div > div');
  if (!cell) return;

  const link = cell.querySelector('a');
  const url = link ? link.href : cell.textContent.trim();

  if (url && (url.startsWith('http') || url.startsWith('/'))) {
    // URL mode: fetch the HTML file and inject its content
    try {
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`Failed to fetch: ${resp.status}`);
      const html = await resp.text();
      const wrapper = document.createElement('div');
      wrapper.className = 'html-embed-content';
      wrapper.innerHTML = html;
      block.replaceChildren(wrapper);
    } catch (e) {
      block.textContent = `Could not load HTML from: ${url}`;
    }
  } else {
    // Inline mode: author pastes raw HTML as text in the block cell.
    // EDS delivers it as escaped entities; textContent gives back the raw HTML string.
    const raw = cell.textContent.trim();
    const wrapper = document.createElement('div');
    wrapper.className = 'html-embed-content';
    wrapper.innerHTML = raw;
    block.replaceChildren(wrapper);
  }
}
