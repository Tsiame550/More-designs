/**
 * studioNewsletter.js — server-side newsletter HTML builder
 */

'use strict';

/** Escape text before inserting it into generated markup. Returns the transformed text. */
function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Build newsletter html. */
function buildNewsletterHtml(doc, readerUrl) {
  const dist = (doc && doc.distribution) || {};
  const title = dist.newsletterSubject
    || (doc.issue && doc.issue.coverLine)
    || doc.mastheadText
    || 'New issue';
  const deck = (doc.publish && doc.publish.seoDescription)
    || (doc.issue && doc.issue.coverLine)
    || '';
  const pub = doc.mastheadText || (doc.issue && doc.issue.publication) || '';
  const date = (doc.issue && doc.issue.date) || '';
  const cta = readerUrl
    ? '<p style="margin:24px 0"><a href="' + esc(readerUrl) + '" style="display:inline-block;padding:12px 20px;background:#7B1FA2;color:#fff;text-decoration:none;border-radius:8px;font-weight:600">Read the full edition</a></p>'
    : '';

  return (
    '<!DOCTYPE html><html><body style="font-family:system-ui,sans-serif;color:#111;max-width:560px;margin:0 auto;padding:24px">' +
    '<p style="font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:#9c9a91">' + esc(pub) + (date ? ' · ' + esc(date) : '') + '</p>' +
    '<h1 style="font-size:28px;font-weight:600;line-height:1.2;margin:8px 0 12px">' + esc(title) + '</h1>' +
    (deck ? '<p style="font-size:16px;color:#4b5563;line-height:1.5">' + esc(deck) + '</p>' : '') +
    cta +
    '<p style="font-size:12px;color:#9ca3af;margin-top:32px">Sent from Studio</p></body></html>'
  );
}

module.exports = { buildNewsletterHtml };
