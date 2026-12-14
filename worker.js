/* Citenest site worker.
   Serves the static site, plus one helper: /api/meta?url=... reads a web page's citation info
   (title, authors, date, site, DOI…) so the citation generator can fill in the boxes. */
const NEWS = /(^|\.)(nytimes|washingtonpost|wsj|cnn|bbc|npr|theguardian|reuters|apnews|nbcnews|cbsnews|abcnews|usatoday|latimes|bloomberg|politico|axios|time|theatlantic|newyorker|nj|northjersey|vox|forbes|economist|aljazeera|foxnews|msnbc)\.(com|org|co\.uk|net)$/i;
const BLOCK = /^(localhost|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.|\[?::1\]?|.*\.local$|.*\.internal$)/i;
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': s == 200 ? 'public, max-age=86400' : 'no-store', 'access-control-allow-origin': '*' } });

async function meta(raw) {
  let u;
  try { u = new URL(raw); } catch (_) { return J({ error: 'bad url' }, 400); }
  if (!/^https?:$/.test(u.protocol) || BLOCK.test(u.hostname)) return J({ error: 'not allowed' }, 400);
  const out = { url: u.href, host: u.hostname.replace(/^www\./, '') };
  /* YouTube: the official oEmbed has the title and channel */
  if (/(^|\.)youtube\.com$|(^|\.)youtu\.be$/.test(u.hostname)) {
    out.type = 'video';
    try {
      const r = await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(u.href), { cf: { cacheTtl: 86400 } });
      if (r.ok) { const j = await r.json(); out.title = j.title; out.channel = j.author_name; }
    } catch (_) {}
  }
  const m = {}; const add = (k, v) => { v = String(v || '').trim(); if (!v) return; (m[k] = m[k] || []).push(v); };
  let title = '', ld = [], cur = '';
  try {
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 8000);
    const r = await fetch(u.href, { signal: ctrl.signal, redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 (compatible; CitenestBot/1.0; +https://citenest.org)', accept: 'text/html,application/xhtml+xml' }, cf: { cacheTtl: 3600 } });
    clearTimeout(t);
    out.status = r.status;
    if (r.ok && /html/i.test(r.headers.get('content-type') || '')) {
      await new HTMLRewriter()
        .on('meta', { element(e) { const k = (e.getAttribute('name') || e.getAttribute('property') || e.getAttribute('itemprop') || '').toLowerCase(); if (k) add(k, e.getAttribute('content')); } })
        .on('title', { text(x) { if (title.length < 400) title += x.text; } })
        .on('script[type="application/ld+json"]', { element() { cur = ''; ld.push(''); }, text(x) { if (ld.length && ld[ld.length - 1].length < 200000) ld[ld.length - 1] += x.text; } })
        .transform(new Response(r.body)).text();
    }
  } catch (_) { if (out.status == null && !out.title) out.status = 0; }
  const g = k => (m[k] || [])[0] || '';
  /* JSON-LD (most news sites and blogs) */
  let L = {};
  for (const s of ld) {
    try {
      let j = JSON.parse(s); const list = Array.isArray(j) ? j : j['@graph'] ? j['@graph'] : [j];
      const hit = list.find(x => x && /Article|BlogPosting|Report|Book|ScholarlyArticle|VideoObject|WebPage/i.test([].concat(x['@type'] || []).join(' ')) && (x.headline || x.name));
      if (hit) { L = hit; break; }
    } catch (_) {}
  }
  const names = a => [].concat(a || []).map(x => typeof x == 'string' ? x : x && x.name).filter(Boolean);
  const authors = (m['citation_author'] && m['citation_author'].length ? m['citation_author'] : names(L.author).length ? names(L.author) : [g('author'), g('article:author'), g('parsely-author'), g('sailthru.author'), g('dc.creator')].filter(a => a && !/^https?:/.test(a)).slice(0, 1))
    .map(a => a.includes(',') && !/,\s*(jr|sr|ii|iii)\.?$/i.test(a) ? a.split(',').map(s => s.trim()).reverse().join(' ') : a)
    .filter(a => a.length < 80 && !/staff|editor(ial)? board|news desk/i.test(a)).slice(0, 12);
  out.title = out.title || g('citation_title') || L.headline || L.name || g('og:title') || g('twitter:title') || title.trim();
  { const site = g('og:site_name'); let t = String(out.title || '').trim();
    if (site) { const re = new RegExp('\\s*[|–—:-]\\s*' + site.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$', 'i'); t = t.replace(re, ''); }
    out.title = t; }
  if (authors.length) out.authors = authors;
  out.date = g('citation_publication_date') || g('citation_date') || g('article:published_time') || L.datePublished || g('datepublished') || g('date') || g('dc.date') || g('uploaddate') || '';
  out.site = g('citation_journal_title') || g('og:site_name') || (L.publisher && (L.publisher.name || L.publisher)) || '';
  if (typeof out.site != 'string') out.site = '';
  out.publisher = g('citation_publisher') || g('dc.publisher') || '';
  const doi = (g('citation_doi') || g('dc.identifier') || '').replace(/^doi:\s*/i, '').replace(/^https?:\/\/(dx\.)?doi\.org\//, '');
  if (/^10\./.test(doi)) out.doi = doi;
  if (g('citation_volume')) out.volume = g('citation_volume');
  if (g('citation_issue')) out.issue = g('citation_issue');
  if (g('citation_firstpage')) out.pages = g('citation_firstpage') + (g('citation_lastpage') ? '-' + g('citation_lastpage') : '');
  if (g('citation_isbn')) out.isbn = g('citation_isbn');
  if (!out.type) out.type = g('citation_journal_title') ? 'journal' : (g('citation_isbn') || /Book/.test([].concat(L['@type'] || []).join())) ? 'book' : (NEWS.test(out.host) || /NewsArticle/.test([].concat(L['@type'] || []).join())) ? 'news' : 'website';
  for (const k of Object.keys(out)) if (k !== 'status' && (out[k] === '' || out[k] == null)) delete out[k];
  return J(out);
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname === '/api/meta') {
      if (req.method === 'OPTIONS') return new Response(null, { headers: { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET' } });
      return meta(u.searchParams.get('url') || '');
    }
    return env.ASSETS.fetch(req);
  }
};
