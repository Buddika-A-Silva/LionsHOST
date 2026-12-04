'use strict';
/**
 * Sends e-mail through Azure Communication Services Email using its REST API
 * (HMAC-SHA256 signed) — no SDK, no extra dependencies.
 * https://learn.microsoft.com/rest/api/communication/dataplane/email/send
 */
const crypto = require('crypto');

function parseConnectionString(cs) {
  const parts = Object.fromEntries(
    cs.split(';').filter(Boolean).map((p) => {
      const i = p.indexOf('=');
      return [p.slice(0, i).trim().toLowerCase(), p.slice(i + 1).trim()];
    })
  );
  if (!parts.endpoint || !parts.accesskey) throw new Error('Invalid ACS_CONNECTION_STRING');
  return { endpoint: parts.endpoint.replace(/\/+$/, ''), accessKey: parts.accesskey };
}

async function sendEmail({ to, subject, text, html, replyTo }) {
  const cs = process.env.ACS_CONNECTION_STRING;
  const sender = process.env.ACS_SENDER;
  if (!cs || !sender) {
    // Local development: just log it.
    console.log('[email:dev] would send →', { to, subject, replyTo, text });
    return { dev: true };
  }
  const { endpoint, accessKey } = parseConnectionString(cs);
  const url = new URL(`${endpoint}/emails:send?api-version=2023-03-31`);
  const payload = {
    senderAddress: sender,
    recipients: { to: to.map((address) => ({ address })) },
    content: { subject, plainText: text, html },
  };
  if (replyTo) payload.replyTo = [replyTo];
  const body = JSON.stringify(payload);

  const date = new Date().toUTCString();
  const contentHash = crypto.createHash('sha256').update(body, 'utf8').digest('base64');
  const stringToSign = `POST\n${url.pathname}${url.search}\n${date};${url.host};${contentHash}`;
  const signature = crypto
    .createHmac('sha256', Buffer.from(accessKey, 'base64'))
    .update(stringToSign, 'utf8')
    .digest('base64');

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-ms-date': date,
      'x-ms-content-sha256': contentHash,
      Authorization: `HMAC-SHA256 SignedHeaders=x-ms-date;host;x-ms-content-sha256&Signature=${signature}`,
    },
    body,
  });
  if (res.status !== 202 && !res.ok) {
    const detail = await res.text();
    throw new Error(`ACS email failed (${res.status}): ${detail.slice(0, 300)}`);
  }
  return { id: res.headers.get('operation-location') };
}

module.exports = { sendEmail, parseConnectionString };
