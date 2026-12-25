// Rebuilds _headers. Run `node update-headers.mjs` after changing any inline <script> in an .html file or the slides script in app.js,
// otherwise the browser will refuse to run it. Not published to the site (see .assetsignore).
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto';
const skip = new Set(['.git', 'backups', 'extension', 'node_modules', '.wrangler', '.github']);
const files = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => skip.has(e.name) ? [] : e.isDirectory() ? files(path.join(d, e.name)) : e.name.endsWith('.html') ? [path.join(d, e.name)] : []);
const hashes = new Set();
const add = t => { for (const v of [t.replace(/\r\n/g, '\n')]) hashes.add(`'sha256-${createHash('sha256').update(v).digest('base64')}'`) };
for (const f of files('.')) { if (f.replace(/\\/g, '/') === 'code/frame.html') continue;
  for (const [, a, b] of fs.readFileSync(f, 'utf8').matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) if (!/\bsrc=|ld\+json/.test(a)) add(b); }
const app = fs.readFileSync('app.js', 'utf8'), i = app.indexOf('<div id="n"></div><script>');
if (i < 0) throw new Error('slides script not found in app.js');
const st = app.indexOf('<script>', i) + 8; add(new Function('return `' + app.slice(st, app.indexOf('<\\/script>', st)) + '`')());
const csp = ["default-src 'self'", `script-src 'self' 'wasm-unsafe-eval' ${[...hashes].join(' ')} https://cdn.jsdelivr.net/npm/ https://cdn.jsdelivr.net/pyodide/ https://cdnjs.cloudflare.com/ajax/libs/ https://accounts.google.com/gsi/`,
  "style-src 'self' 'unsafe-inline' https:", "img-src 'self' data: blob: https:", "font-src 'self' data: https:", "media-src 'self' data: blob: https:", "connect-src 'self' data: blob: https: wss:",
  "worker-src 'self' blob:", "frame-src 'self' blob: https://www.youtube-nocookie.com https://accounts.google.com", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'self'"].join('; ');
if (csp.length > 1900) throw new Error('policy is too long for Cloudflare: ' + csp.length);
fs.writeFileSync('_headers', `# Security rules for every page. Made by update-headers.mjs, don't edit by hand.
/*
  Content-Security-Policy: ${csp}
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Referrer-Policy: strict-origin-when-cross-origin
  Strict-Transport-Security: max-age=31536000
  Cross-Origin-Opener-Policy: same-origin-allow-popups
  Permissions-Policy: camera=(), geolocation=(), payment=(), usb=(), microphone=(self)

# where people's own programs run: cut off from the rest of the site
/code/frame
  ! Content-Security-Policy
  Content-Security-Policy: sandbox allow-scripts allow-modals; frame-ancestors 'self'
`); console.log('ok', hashes.size, 'scripts,', csp.length, 'characters');
