#!/usr/bin/env node
/**
 * Zero-dependency local preview server (no npm install needed).
 *   node dev-server.js            → http://localhost:4280
 * - Serves ./src like Azure Static Web Apps does
 * - Fakes /.auth/me as a signed-in admin (DEV_USER env or the first ADMIN_EMAILS entry)
 * - Runs the real Azure Functions handlers in ./api with a tiny @azure/functions shim
 * - Without GITHUB_TOKEN, admin saves write straight to ./src (local mode)
 * For a 1:1 emulation of the cloud you can also use the official SWA CLI: `swa start src --api-location api`.
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const Module = require('module');

const ROOT = path.join(__dirname, 'src');
const PORT = +process.env.PORT || 4280;
process.env.ADMIN_EMAILS = process.env.ADMIN_EMAILS || 'admin@localhost';
process.env.LOCAL_REPO_DIR = __dirname;
const DEV_USER = process.env.DEV_USER || process.env.ADMIN_EMAILS.split(',')[0].trim();

// ---- @azure/functions shim ----
const routes = [];
const shim = { app: { http: (name, opts) => routes.push({ name, ...opts }) } };
const origResolve = Module._resolveFilename;
Module._resolveFilename = function (req, ...rest) {
  if (req === '@azure/functions') return '@azure/functions';
  return origResolve.call(this, req, ...rest);
};
require.cache['@azure/functions'] = { id: '@azure/functions', filename: '@azure/functions', loaded: true, exports: shim };
const fnDir = path.join(__dirname, 'api', 'src', 'functions');
fs.readdirSync(fnDir).filter((f) => f.endsWith('.js')).forEach((f) => require(path.join(fnDir, f)));

const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon', '.txt': 'text/plain', '.mp4': 'video/mp4', '.webm': 'video/webm' };

const principal = { identityProvider: 'aad', userId: 'dev', userDetails: DEV_USER, userRoles: ['anonymous', 'authenticated'] };

function readBody(req) {
  return new Promise((resolve) => { const chunks = []; req.on('data', (c) => chunks.push(c)); req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8'))); });
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const p = decodeURIComponent(url.pathname);

  if (p === '/.auth/me') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ clientPrincipal: principal })); }
  if (p.startsWith('/.auth/login')) { res.writeHead(302, { Location: url.searchParams.get('post_login_redirect_uri') || '/admin/' }); return res.end(); }
  if (p.startsWith('/.auth/logout')) { res.writeHead(302, { Location: '/' }); return res.end(); }

  if (p.startsWith('/api/')) {
    const sub = p.slice(5);
    const route = routes.find((r) => r.route === sub && r.methods.includes(req.method));
    if (!route) { res.writeHead(404); return res.end('Not found'); }
    const body = await readBody(req);
    const headers = new Map(Object.entries(req.headers));
    if (sub.startsWith('manage/')) headers.set('x-ms-client-principal', Buffer.from(JSON.stringify(principal)).toString('base64'));
    const request = { method: req.method, url: url.href, query: url.searchParams, headers: { get: (k) => headers.get(k.toLowerCase()) ?? null }, json: async () => JSON.parse(body), text: async () => body };
    const ctx = { log: console.log, error: console.error, warn: console.warn };
    try {
      const out = await route.handler(request, ctx);
      res.writeHead(out.status || 200, { 'Content-Type': 'application/json', ...(out.headers || {}) });
      return res.end(out.jsonBody !== undefined ? JSON.stringify(out.jsonBody) : out.body || '');
    } catch (e) { console.error(e); res.writeHead(500); return res.end(JSON.stringify({ error: e.message })); }
  }

  let file = path.join(ROOT, p);
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  if (p === '/admin') { res.writeHead(301, { Location: '/admin/' }); return res.end(); }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) { res.writeHead(404, { 'Content-Type': MIME['.html'] }); return fs.createReadStream(path.join(ROOT, '404.html')).pipe(res); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  fs.createReadStream(file).pipe(res);
}).listen(PORT, () => console.log(`🦁 Lions Club of Colombo Host — preview on http://localhost:${PORT}  (admin: http://localhost:${PORT}/admin/ as ${DEV_USER})`));
