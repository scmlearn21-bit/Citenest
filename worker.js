// cloudflare worker for citenest
// handles the /api stuff (schools, code runner, metadata)
/* Citenest site worker.
   Serves the static site, plus one helper: /api/meta?url=... reads a web page's citation info
   (title, authors, date, site, DOI…) so the citation generator can fill in the boxes. */
const NEWS = /(^|\.)(nytimes|washingtonpost|wsj|cnn|bbc|npr|theguardian|reuters|apnews|nbcnews|cbsnews|abcnews|usatoday|latimes|bloomberg|politico|axios|time|theatlantic|newyorker|nj|northjersey|vox|forbes|economist|aljazeera|foxnews|msnbc)\.(com|org|co\.uk|net)$/i;
const BLOCK = /^(localhost|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.|\[?::1\]?|.*\.local$|.*\.internal$)/i;
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': s == 200 ? 'public, max-age=86400' : 'no-store', 'access-control-allow-origin': '*', 'x-content-type-options': 'nosniff' } });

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


/* Code lab: compile and run code on Wandbox (free, open-source compiler service) */
const WB = 'https://wandbox.org/api';
async function langs() {
  const cache = caches.default, key = new Request('https://citenest.org/__wb_langs_v1');
  let hit = await cache.match(key);
  if (hit) return hit;
  const r = await fetch(WB + '/list.json', { cf: { cacheTtl: 86400 } });
  if (!r.ok) return J({ error: 'compiler list unavailable' }, 502);
  const list = await r.json();
  const head = n => /head|nightly|dev/i.test(n);
  const out = list.filter(x => x && x.language && x.name).map(x => ({ n: x.name, l: x.language, v: x.version || '', d: (x['display-name'] || x.name) + (x.version && !String(x['display-name'] || '').includes(x.version) ? ' ' + x.version : ''), tp: (x.templates || [])[0] || '' }))
    .sort((a, b) => a.l.localeCompare(b.l) || (head(a.n) - head(b.n)) || b.v.localeCompare(a.v, undefined, { numeric: true }));
  const res = J(out);
  await cache.put(key, res.clone());
  return res;
}
async function template(name) {
  if (!/^[\w.+-]{1,80}$/.test(name || '')) return J({ error: 'bad name' }, 400);
  const r = await fetch(WB + '/template/' + encodeURIComponent(name), { cf: { cacheTtl: 86400 } });
  if (!r.ok) return J({ error: 'no template' }, 404);
  const j = await r.json();
  return J({ code: j.code || '' });
}
async function run(req) {
  let b;
  try { b = await req.json(); } catch (_) { return J({ error: 'Bad request' }, 400); }
  const code = String(b.code || ''), compiler = String(b.compiler || '');
  if (!/^[\w.+-]{1,80}$/.test(compiler)) return J({ error: 'Pick a language' }, 400);
  if (code.length > 200000) return J({ error: 'That program is too long to run here (200 KB max).' }, 413);
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 45000);
  try {
    const r = await fetch(WB + '/compile.json', { method: 'POST', signal: ctrl.signal, headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ compiler, code, stdin: String(b.stdin || '').slice(0, 100000), 'compiler-option-raw': String(b.opt || '').slice(0, 2000).split(/\s+/).filter(Boolean).join('\n'), 'runtime-option-raw': String(b.args || '').slice(0, 2000).split(/\s+/).filter(Boolean).join('\n'), save: false }) });
    const txt = await r.text();
    if (!r.ok) return J({ error: 'The compiler server had a problem (' + r.status + '). Try again in a bit.' }, 502);
    const j = JSON.parse(txt);
    return new Response(JSON.stringify({ status: j.status, signal: j.signal, compiler_message: j.compiler_message || '', program_output: j.program_output || '', program_error: j.program_error || '' }), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  } catch (e) {
    return J({ error: e.name === 'AbortError' ? 'It ran too long (45 s limit). Check for a loop that never ends.' : 'Couldn’t reach the compiler server.' }, 504);
  } finally { clearTimeout(t); }
}


/* ---- school finder: official NCES directory (public + private K-12, colleges) ---- */
const NCES = 'https://nces.ed.gov/opengis/rest/services/';
const SCH_LAYERS = {
  hs: [
    { tag: 'nces', idf: ['NCESSCH'], urls: ['K12_School_Locations/EDGE_GEOCODE_PUBLICSCH_2425/MapServer/0', 'K12_School_Locations/EDGE_GEOCODE_PUBLICSCH_2324/MapServer/0', 'K12_School_Locations/EDGE_GEOCODE_PUBLICSCH_2223/MapServer/0'] },
    { tag: 'pss', idf: ['PPIN', 'SCHID', 'NCESSCH'], urls: ['K12_School_Locations/EDGE_GEOCODE_PRIVATESCH_2324/MapServer/0', 'K12_School_Locations/EDGE_GEOCODE_PRIVATESCH_2122/MapServer/0'] }],
  college: [
    { tag: 'ipeds', idf: ['UNITID'], urls: ['Postsecondary_School_Locations/EDGE_GEOCODE_POSTSECONDARYSCH_2425/MapServer/0', 'Postsecondary_School_Locations/EDGE_GEOCODE_POSTSECONDARYSCH_2324/MapServer/0', 'Postsecondary_School_Locations/EDGE_GEOCODE_POSTSECONDARYSCH_2223/MapServer/0'] }]
};
const NOT_HS = ['ELEMENTARY', 'MIDDLE SCHOOL', 'PRIMARY', 'INTERMEDIATE', 'PRESCHOOL', 'PRE-K', 'PRE K', 'EARLY CHILDHOOD', 'KINDERGARTEN', 'NURSERY', 'DAY CARE', 'DAYCARE', 'LEARNING CENTER', 'MONTESSORI', 'LOWER SCHOOL', 'GRAMMAR SCHOOL'];
async function arc(layer, params) {
  let last;
  for (const path of layer.urls) {
    try {
      const r = await fetch(NCES + path + '/query?' + new URLSearchParams({ f: 'json', outSR: '4326', returnGeometry: 'true', outFields: '*', ...params }), { cf: { cacheTtl: 86400, cacheEverything: true } });
      if (!r.ok) { last = 'HTTP ' + r.status; continue }
      const j = await r.json();
      if (j.error) { last = j.error.message || 'error'; continue }
      return j.features || [];
    } catch (e) { last = e.message }
  }
  throw new Error(last || 'directory unavailable');
}
const tcase = s => /[a-z]/.test(s) ? s : s.toLowerCase().replace(/\b([a-z])/g, m => m.toUpperCase()).replace(/\b(Of|And|The|For|At|In)\b/g, m => m.toLowerCase()).replace(/^./, m => m.toUpperCase()).replace(/\b(Hs|Ms|Jhs|Usd|Isd|Cuny|Suny|Mit)\b/gi, m => m.toUpperCase());
function milesBetween(a, b, c, d) { const R = 3958.8, r = x => x * Math.PI / 180; const h = Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)) }
async function schools(u) {
  const kind = u.searchParams.get('kind') == 'college' ? 'college' : 'hs';
  const zip = (u.searchParams.get('zip') || '').replace(/\D/g, '').slice(0, 5);
  const q = (u.searchParams.get('q') || '').toUpperCase().replace(/[^A-Z0-9 &.\-']/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
  if (zip.length !== 5 && q.length < 3) return J({ error: 'Type a 5-digit ZIP code or at least 3 letters of the name.' }, 400);
  const cache = caches.default, key = new Request('https://citenest.org/__schools_v2?' + kind + '|' + zip + '|' + q);
  const hit = await cache.match(key); if (hit) return hit;
  const conds = [];
  if (q) conds.push(`UPPER(NAME) LIKE '%${q.replace(/'/g, "''")}%'`);
  if (kind == 'hs') NOT_HS.forEach(w => conds.push(`UPPER(NAME) NOT LIKE '%${w}%'`));
  const where = conds.length ? conds.join(' AND ') : '1=1';
  let center = null;
  if (zip.length === 5) {
    for (const L of [SCH_LAYERS.hs[0], SCH_LAYERS.college[0]]) {
      try { const f = await arc(L, { where: `ZIP LIKE '${zip}%'`, resultRecordCount: '1', outFields: 'ZIP' }); if (f[0] && f[0].geometry) { center = { y: f[0].geometry.y, x: f[0].geometry.x }; break } } catch (_) {}
    }
  }
  const out = [], seen = new Set();
  for (const L of SCH_LAYERS[kind]) {
    let feats = [];
    try {
      if (center) {
        const near = d => arc(L, { where, geometry: `${center.x},${center.y}`, geometryType: 'esriGeometryPoint', inSR: '4326', spatialRel: 'esriSpatialRelIntersects', distance: String(d), units: 'esriSRUnit_StatuteMile', resultRecordCount: '1000' });
        feats = await near(q ? 60 : 15);
        if (!q && feats.length < 4) feats = await near(35);
        if (q && !feats.length) feats = await arc(L, { where, resultRecordCount: '200' });
      }
      else if (zip.length === 5) feats = await arc(L, { where: `ZIP LIKE '${zip.slice(0, 3)}%'` + (where != '1=1' ? ' AND ' + where : ''), resultRecordCount: '1000' });
      else feats = await arc(L, { where, resultRecordCount: '200' });
    } catch (e) { if (L === SCH_LAYERS[kind][0]) return J({ error: 'The school directory isn’t answering right now. Try again in a minute.' }, 502); continue }
    for (const f of feats) {
      const a = f.attributes || {}, g = f.geometry || {};
      const idv = L.idf.map(k => a[k]).find(v => v != null && String(v).trim());
      if (!idv || !a.NAME) continue;
      const id = L.tag + ':' + String(idv).trim().toUpperCase();
      if (seen.has(id)) continue; seen.add(id);
      const lat = g.y ?? a.LAT, lon = g.x ?? a.LON;
      out.push({ id, name: tcase(String(a.NAME).trim()), city: a.CITY ? tcase(String(a.CITY).trim()) : '', state: a.STATE || '', zip: String(a.ZIP || '').slice(0, 5), kind: L.tag == 'ipeds' ? 'college' : 'hs', private: L.tag == 'pss',
        mi: center && lat != null && lon != null ? Math.round(milesBetween(center.y, center.x, lat, lon) * 10) / 10 : null });
    }
  }
  const hi = s => /\b(HIGH|SECONDARY|ACADEMY|PREP|REGIONAL|VOCATIONAL|TECHNICAL|EARLY COLLEGE)\b/i.test(s.name) ? 0 : 1;
  const qq = q.toLowerCase(), qm = s => !qq ? 0 : s.name.toLowerCase().startsWith(qq) ? 0 : 1;
  out.sort((a, b) => qm(a) - qm(b) || (kind == 'hs' ? hi(a) - hi(b) : 0) || ((a.mi ?? 1e9) - (b.mi ?? 1e9)) || a.name.localeCompare(b.name));
  const res = J({ results: out.slice(0, 60), center: !!center });
  await cache.put(key, res.clone());
  return res;
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname === '/api/schools') return schools(u);
    if (u.pathname === '/api/langs') return langs();
    if (u.pathname === '/api/template') return template(u.searchParams.get('name'));
    if (u.pathname === '/api/run' && req.method === 'POST') {
      /* only our own pages may use the code runner */
      const o = req.headers.get('origin');
      if (o && o !== u.origin) return J({ error: 'not allowed' }, 403);
      return run(req);
    }
    if (u.pathname === '/api/meta') {
      if (req.method === 'OPTIONS') return new Response(null, { headers: { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET' } });
      return meta(u.searchParams.get('url') || '');
    }
    return env.ASSETS.fetch(req);
  }
};
