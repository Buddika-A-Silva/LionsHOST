'use strict';
const { app } = require('@azure/functions');
const { sendEmail } = require('../lib/email');
const { json } = require('../lib/http');

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clean = (s, max = 2000) => String(s ?? '').replace(/\r/g, '').trim().slice(0, max);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const LABELS = {
  name: 'Name', email: 'Email', phone: 'Phone', subject: 'Subject', message: 'Message',
  occupation: 'Occupation', address: 'Address / Area', referredBy: 'Referred by an existing Lion',
  interests: 'Service interests', why: 'Why I want to be a Lion',
};

app.http('contact', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'contact',
  handler: async (request, context) => {
    let data;
    try { data = await request.json(); } catch { return json(400, { error: 'Invalid request.' }); }

    // Spam protection: hidden honeypot field + "too fast" human check.
    if (data.website) return json(200, { ok: true });
    if (data.startedAt && Date.now() - Number(data.startedAt) < 2500) return json(200, { ok: true });

    const type = data.type === 'membership' ? 'membership' : 'contact';
    const fields = {};
    for (const k of Object.keys(LABELS)) if (data[k] != null) fields[k] = clean(data[k], k === 'message' || k === 'why' ? 4000 : 300);
    if (Array.isArray(data.interests)) fields.interests = data.interests.map((x) => clean(x, 60)).join(', ');

    if (!fields.name || fields.name.length < 2) return json(400, { error: 'Please enter your name.' });
    if (!EMAIL_RE.test(fields.email || '')) return json(400, { error: 'Please enter a valid email address.' });
    if (type === 'contact' && (!fields.message || fields.message.length < 5)) return json(400, { error: 'Please write a short message.' });

    const inbox = (process.env.CLUB_INBOX || '').split(/[,;\s]+/).filter(Boolean);
    if (!inbox.length && process.env.ACS_CONNECTION_STRING) {
      context.error('CLUB_INBOX is not configured');
      return json(500, { error: 'The mailbox is not configured yet. Please try again later.' });
    }

    const title = type === 'membership' ? '🦁 New membership application' : `✉️ Website message: ${fields.subject || 'General enquiry'}`;
    const rows = Object.entries(fields)
      .map(([k, v]) => `<tr><td style="padding:8px 12px;color:#6b5a8e;font-weight:600;vertical-align:top;white-space:nowrap">${esc(LABELS[k])}</td><td style="padding:8px 12px;color:#1d1530">${esc(v).replace(/\n/g, '<br>')}</td></tr>`)
      .join('');
    const html = `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:620px;margin:auto;border:1px solid #e8dcb5;border-radius:12px;overflow:hidden">
      <div style="background:#1a0f2e;color:#f5d27a;padding:18px 22px;font-size:18px;font-weight:700">${esc(title)}</div>
      <table style="width:100%;border-collapse:collapse;font-size:14px">${rows}</table>
      <div style="padding:12px 22px;color:#8a7fa3;font-size:12px;background:#faf6ea">Sent from the Lions Club of Colombo Host website. Reply directly to this email to respond.</div></div>`;
    const text = `${title}\n\n` + Object.entries(fields).map(([k, v]) => `${LABELS[k]}: ${v}`).join('\n');

    try {
      await sendEmail({
        to: inbox.length ? inbox : ['dev@localhost'],
        subject: type === 'membership' ? `Membership application – ${fields.name}` : `[Website] ${fields.subject || 'Enquiry'} – ${fields.name}`,
        text, html,
        replyTo: { address: fields.email, displayName: fields.name },
      });
      if (process.env.SEND_CONFIRMATION === 'true') {
        await sendEmail({
          to: [fields.email],
          subject: 'Thank you for reaching out – Lions Club of Colombo Host',
          text: `Dear ${fields.name},\n\nThank you for contacting the Lions Club of Colombo Host. A member of our club will get back to you soon.\n\nWe Serve.\nLions Club of Colombo Host`,
          html: `<p>Dear ${esc(fields.name)},</p><p>Thank you for contacting the <b>Lions Club of Colombo Host</b>. A member of our club will get back to you soon.</p><p><i>We Serve.</i></p>`,
        });
      }
      return json(200, { ok: true });
    } catch (err) {
      context.error(err);
      return json(502, { error: 'We could not send your message right now. Please try again or reach us on social media.' });
    }
  },
});
