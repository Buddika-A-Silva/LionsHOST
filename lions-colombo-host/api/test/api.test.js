// Zero-dependency API tests:  node api/test/api.test.js
'use strict';
const assert = require('assert');
const http = require('http');
const crypto = require('crypto');
const Module = require('module');
const path = require('path');

const routes = {};
const orig = Module._resolveFilename;
Module._resolveFilename = function (r, ...a) { return r === '@azure/functions' ? r : orig.call(this, r, ...a); };
require.cache['@azure/functions'] = { id: 'x', filename: 'x', loaded: true, exports: { app: { http: (n, o) => (routes[o.route] = o) } } };
['contact', 'manage'].forEach((f) => require(path.join(__dirname, '../src/functions', f + '.js')));

const req = (method, body, principal) => ({
  method, headers: { get: (k) => (k === 'x-ms-client-principal' && principal ? Buffer.from(JSON.stringify(principal)).toString('base64') : null) },
  json: async () => body,
});
const ctx = { log() {}, error() {}, warn() {} };

(async () => {
  process.env.ADMIN_EMAILS = 'President@Club.lk, secretary@club.lk';
  // --- auth ---
  let r = await routes['manage/content'].handler(req('GET'), ctx);
  assert.strictEqual(r.status, 401, 'no principal → 401');
  r = await routes['manage/content'].handler(req('GET', null, { userDetails: 'stranger@x.com' }), ctx);
  assert.strictEqual(r.status, 403, 'not on list → 403');
  r = await routes['manage/me'].handler(req('GET', null, { userDetails: 'president@club.lk' }), ctx);
  assert.strictEqual(r.jsonBody.authorized, true, 'case-insensitive admin match');
  r = await routes['manage/upload'].handler(req('POST', { name: 'x.svg', dataUrl: 'data:image/svg+xml;base64,PHN2Zz4=' }, { userDetails: 'president@club.lk' }), ctx);
  assert.strictEqual(r.status, 400, 'svg uploads rejected');

  // --- contact validation ---
  r = await routes['contact'].handler(req('POST', { name: 'A', email: 'bad' }), ctx);
  assert.strictEqual(r.status, 400);
  r = await routes['contact'].handler(req('POST', { name: 'Bot', email: 'b@b.com', message: 'hi there', website: 'spam' }), ctx);
  assert.strictEqual(r.status, 200, 'honeypot silently accepted');

  // --- ACS signing against a mock server that verifies the HMAC like ACS does ---
  const key = crypto.randomBytes(32).toString('base64');
  let seen;
  const srv = http.createServer((q, s) => {
    let b = ''; q.on('data', (c) => (b += c)); q.on('end', () => {
      const hash = crypto.createHash('sha256').update(b).digest('base64');
      const sts = `POST\n${q.url}\n${q.headers['x-ms-date']};${q.headers.host};${hash}`;
      const sig = crypto.createHmac('sha256', Buffer.from(key, 'base64')).update(sts).digest('base64');
      seen = { ok: q.headers.authorization === `HMAC-SHA256 SignedHeaders=x-ms-date;host;x-ms-content-sha256&Signature=${sig}` && q.headers['x-ms-content-sha256'] === hash, url: q.url, body: JSON.parse(b) };
      s.writeHead(seen.ok ? 202 : 401); s.end();
    });
  }).listen(0);
  await new Promise((res) => srv.on('listening', res));
  process.env.ACS_CONNECTION_STRING = `endpoint=http://127.0.0.1:${srv.address().port}/;accesskey=${key}`;
  process.env.ACS_SENDER = 'DoNotReply@test.azurecomm.net';
  process.env.CLUB_INBOX = 'club@test.lk';
  r = await routes['contact'].handler(req('POST', { type: 'membership', name: 'Nimal <b>Perera</b>', email: 'nimal@test.lk', interests: ['Vision', 'Children'], why: 'To serve' }), ctx);
  srv.close();
  assert.strictEqual(r.status, 200, JSON.stringify(r.jsonBody));
  assert.ok(seen.ok, 'HMAC signature verified');
  assert.strictEqual(seen.url, '/emails:send?api-version=2023-03-31');
  assert.deepStrictEqual(seen.body.recipients.to, [{ address: 'club@test.lk' }]);
  assert.strictEqual(seen.body.replyTo[0].address, 'nimal@test.lk');
  assert.ok(seen.body.content.html.includes('&lt;b&gt;Perera'), 'user input HTML-escaped');
  assert.ok(seen.body.content.plainText.includes('Vision, Children'));
  console.log('✔ all API tests passed');
})().catch((e) => { console.error('✘', e.message); process.exit(1); });
