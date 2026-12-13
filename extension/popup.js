// Reads the page's citation info (title, authors, date, site, DOI) and the text you selected,
// then opens Citenest so you can pick which paper to save it to.
const SITE = 'https://citenest.org/';

function grab() {
  const m = n => { const el = document.querySelector(`meta[name="${n}"],meta[property="${n}"]`); return el ? el.content.trim() : ''; };
  const all = n => [...document.querySelectorAll(`meta[name="${n}"]`)].map(e => e.content.trim()).filter(Boolean);
  let ld = {};
  for (const s of document.querySelectorAll('script[type="application/ld+json"]')) {
    try { const j = JSON.parse(s.textContent); const o = Array.isArray(j) ? j[0] : (j['@graph'] ? j['@graph'].find(x => /Article|Book|Report/.test(x['@type'])) || j['@graph'][0] : j); if (o && (o.headline || o.name)) { ld = o; break; } } catch (_) {}
  }
  const ldAuth = a => (Array.isArray(a) ? a : a ? [a] : []).map(x => typeof x == 'string' ? x : x && x.name).filter(Boolean);
  const authors = all('citation_author').length ? all('citation_author') : ldAuth(ld.author).length ? ldAuth(ld.author) : [m('author') || m('article:author') || m('parsely-author')].filter(a => a && !/^https?:/.test(a));
  const date = m('citation_publication_date') || m('citation_date') || m('article:published_time') || ld.datePublished || m('date') || m('dc.date') || '';
  const year = (String(date).match(/(19|20)\d\d/) || [''])[0];
  const doi = (m('citation_doi') || m('dc.identifier') || '').replace(/^doi:/i, '').replace(/^https?:\/\/doi\.org\//, '');
  const isBook = !!m('citation_isbn') || /Book/.test(ld['@type'] || '');
  const isJournal = !!m('citation_journal_title');
  return {
    title: m('citation_title') || ld.headline || ld.name || m('og:title') || document.title,
    authors: authors.slice(0, 3).join('\n'),
    site: m('citation_journal_title') || m('og:site_name') || (ld.publisher && ld.publisher.name) || location.hostname.replace(/^www\./, ''),
    publisher: m('citation_publisher') || m('dc.publisher') || '',
    year, doi: /^10\./.test(doi) ? doi : '',
    type: isBook ? 'book' : isJournal ? 'journal' : 'website',
    url: location.href,
    quote: String(getSelection() || '').trim().slice(0, 2000)
  };
}

const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

chrome.tabs.query({ active: true, currentWindow: true }, async ([tab]) => {
  const m = document.getElementById('m');
  let d = { title: tab.title || '', url: tab.url || '', authors: '', site: '', year: '', type: 'website', quote: '' };
  try {
    const [r] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: grab });
    if (r && r.result) d = r.result;
  } catch (_) { /* some pages (like the Chrome Web Store) block this; we still have the title and link */ }
  m.innerHTML = `
    <label for="t">Title</label><input id="t" value="${esc(d.title)}">
    <label for="a">Authors (one per line)</label><textarea id="a" rows="2">${esc(d.authors)}</textarea>
    <div class="row"><div><label for="s">Website or journal</label><input id="s" value="${esc(d.site)}"></div><div><label for="y">Year</label><input id="y" value="${esc(d.year)}"></div></div>
    ${d.quote ? `<label for="q">Quote you selected</label><textarea id="q" rows="3">${esc(d.quote)}</textarea>` : ''}
    <button id="go">Save to Citenest</button>
    <p class="mute">Citenest opens so you can pick which paper it goes in.</p>`;
  document.getElementById('go').onclick = () => {
    const v = id => (document.getElementById(id) || {}).value || '';
    const out = { ...d, title: v('t'), authors: v('a'), site: v('s'), year: v('y'), quote: v('q') };
    const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(out)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    chrome.tabs.create({ url: SITE + '#clip/' + b64 });
    window.close();
  };
});
