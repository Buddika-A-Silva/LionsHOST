'use strict';
const { app } = require('@azure/functions');
const { checkAdmin } = require('../lib/auth');
const { readContent, writeContent, writeImage, useGitHub } = require('../lib/store');
const { json } = require('../lib/http');

// NOTE: Azure Functions reserves routes starting with "admin", so the CMS lives under /api/manage/*.

app.http('manage-me', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'manage/me',
  handler: async (request) => {
    const auth = checkAdmin(request);
    return json(200, { authorized: auth.ok, email: auth.email || null, mode: useGitHub() ? 'github' : 'local', reason: auth.ok ? null : auth.error });
  },
});

app.http('manage-content', {
  methods: ['GET', 'PUT'],
  authLevel: 'anonymous',
  route: 'manage/content',
  handler: async (request, context) => {
    const auth = checkAdmin(request);
    if (!auth.ok) return json(auth.status, { error: auth.error });
    try {
      if (request.method === 'GET') {
        return json(200, await readContent());
      }
      const body = await request.json();
      if (!body || typeof body.content !== 'object' || Array.isArray(body.content)) return json(400, { error: 'Invalid content.' });
      const size = Buffer.byteLength(JSON.stringify(body.content));
      if (size > 1_500_000) return json(413, { error: 'Content is too large.' });
      body.content._meta = { updatedAt: new Date().toISOString(), updatedBy: auth.email };
      const result = await writeContent(body.content, body.sha, auth.email);
      return json(200, { ok: true, ...result });
    } catch (err) {
      context.error(err);
      if (err.status === 409 || err.status === 422) return json(409, { error: 'Someone else published changes meanwhile. Reload to get the latest version, then re-apply your edits.' });
      return json(500, { error: err.message || 'Could not save.' });
    }
  },
});

const MAX_IMAGE_BYTES = 6 * 1024 * 1024;
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };

app.http('manage-upload', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'manage/upload',
  handler: async (request, context) => {
    const auth = checkAdmin(request);
    if (!auth.ok) return json(auth.status, { error: auth.error });
    try {
      const { name, dataUrl } = await request.json();
      const m = /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl || '');
      if (!m) return json(400, { error: 'Only JPG, PNG, WEBP or GIF images are allowed.' });
      const buffer = Buffer.from(m[2], 'base64');
      if (buffer.length > MAX_IMAGE_BYTES) return json(413, { error: 'Image is larger than 6 MB.' });
      const slug = String(name || 'image').toLowerCase().replace(/\.[a-z0-9]+$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'image';
      const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
      const url = await writeImage(`${stamp}-${slug}.${EXT[m[1]]}`, buffer, auth.email);
      return json(200, { ok: true, url });
    } catch (err) {
      context.error(err);
      return json(500, { error: err.message || 'Upload failed.' });
    }
  },
});
