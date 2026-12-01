/**
 * mailer.js — more Backend
 * Sends emails via SMTP. Falls back to console.log in dev when SMTP is not configured.
 */

const nodemailer = require('nodemailer');

let _transport = null;
let _verified  = false;

/** Read transport. Returns transport. */
function _getTransport() {
  if (_transport) return _transport;

  const host = process.env.SMTP_HOST;
  if (!host) return null; // dev fallback — prints to console

  _transport = nodemailer.createTransport({
    host,
    port:   parseInt(process.env.SMTP_PORT || '587', 10),
    secure: parseInt(process.env.SMTP_PORT || '587', 10) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
  return _transport;
}

// Call once on startup to surface credential errors immediately.
/** Verify transport. */
async function verifyTransport() {
  const t = _getTransport();
  if (!t) {
    console.log('[mailer] No SMTP_HOST set — emails will print to console.');
    return;
  }
  try {
    await t.verify();
    _verified = true;
    console.log(`[mailer] ✅ SMTP connected — ${process.env.SMTP_HOST}:${process.env.SMTP_PORT} as ${process.env.SMTP_USER}`);
  } catch (err) {
    console.error(`[mailer] ❌ SMTP verify failed: ${err.message}`);
    console.error('[mailer]    Check SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS in .env');
    // Reset so every send attempt still tries (in case it was a transient error)
    _transport = null;
  }
}

async function _send({ to, subject, html, text, replyTo }) {
  const transport = _getTransport();

  if (!transport) {
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📧 EMAIL (dev — no SMTP configured)');
    console.log('   To:     ', to);
    console.log('   Subject:', subject);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    return;
  }

  try {
    const info = await transport.sendMail({
      from: process.env.EMAIL_FROM || 'more <noreply@more.app>',
      to,
      replyTo: replyTo || undefined,
      subject,
      html,
      text,
    });
    console.log(`[mailer] ✅ Email sent to ${to} — messageId: ${info.messageId}`);
  } catch (err) {
    console.error(`[mailer] ❌ Failed to send to ${to}: ${err.message}`);
    throw err; // re-throw so the route returns 500 instead of silently failing
  }
}

function sendVerificationEmail(email, code, minutes) {
  return sendEmailCode(email, code, minutes, 'Verify your email', 'Your More verification code', 'verify your email');
}

function sendPasswordResetCode(email, code, minutes) {
  return sendEmailCode(email, code, minutes, 'Reset your password', 'Your More password reset code', 'reset your password');
}

async function sendEmailCode(email, code, expiresInMinutes, title, subject, action) {
  if (!_getTransport()) throw new Error('SMTP is required to send verification codes');
  const instructions = `Enter this code in More to ${action}. It expires in ${expiresInMinutes} minutes.`;
  await _send({
    to: email,
    subject,
    text: `${code}\n\n${instructions}\n\nIf you did not request this code, you can ignore this email.`,
    html: `
<!DOCTYPE html>
<html>
<body style="font-family:system-ui,sans-serif;background:#f9fafb;padding:40px 0;margin:0">
  <div style="max-width:480px;margin:0 auto;background:#fff;border-radius:12px;padding:40px;border:1px solid #e5e7eb">
    <h1 style="margin:0 0 12px;font-size:24px;color:#111827">${title}</h1>
    <p style="color:#374151">${instructions}</p>
    <p style="font-size:28px;font-weight:700;letter-spacing:4px;color:#111827">${code}</p>
    <p style="color:#6b7280;font-size:13px">If you did not request this code, you can ignore this email.</p>
  </div>
</body>
</html>`,
  });
}

/** Send magic link. */
async function sendMagicLink(email, link) {
  await _send({
    to: email,
    subject: 'Your more sign-in link',
    html: `
<!DOCTYPE html>
<html>
<body style="font-family:system-ui,sans-serif;background:#f9fafb;padding:40px 0;margin:0">
  <div style="max-width:480px;margin:0 auto;background:#fff;border-radius:12px;padding:40px;border:1px solid #e5e7eb">
    <h1 style="margin:0 0 8px;font-size:24px;color:#111827">Sign in to more</h1>
    <p style="color:#6b7280;margin:0 0 32px;font-size:15px">Click the button below to sign in. This link expires in 15 minutes.</p>
    <a href="${link}" style="display:inline-block;background:#1a56db;color:#fff;padding:14px 28px;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px">Sign in to more</a>
    <p style="color:#9ca3af;font-size:13px;margin:32px 0 0">Or copy this link:<br><span style="color:#6b7280;word-break:break-all">${link}</span></p>
    <p style="color:#d1d5db;font-size:12px;margin:24px 0 0">If you didn't request this, you can safely ignore this email.</p>
  </div>
</body>
</html>`,
  });
}

/** Send invite email. */
async function sendInviteEmail(toEmail, inviterName, teamName, inviteLink) {
  await _send({
    to: toEmail,
    subject: `${inviterName} invited you to join ${teamName} on more`,
    html: `
<!DOCTYPE html>
<html>
<body style="font-family:system-ui,sans-serif;background:#f9fafb;padding:40px 0;margin:0">
  <div style="max-width:480px;margin:0 auto;background:#fff;border-radius:12px;padding:40px;border:1px solid #e5e7eb">
    <h1 style="margin:0 0 8px;font-size:24px;color:#111827">You're invited to join ${teamName}</h1>
    <p style="color:#6b7280;margin:0 0 32px;font-size:15px">${inviterName} has invited you to collaborate on the <strong>${teamName}</strong> team in more.</p>
    <a href="${inviteLink}" style="display:inline-block;background:#1a56db;color:#fff;padding:14px 28px;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px">Accept Invitation</a>
    <p style="color:#9ca3af;font-size:13px;margin:32px 0 0">Or copy this link:<br><span style="color:#6b7280;word-break:break-all">${inviteLink}</span></p>
    <p style="color:#d1d5db;font-size:12px;margin:24px 0 0">This invitation expires in 7 days. If you didn't expect this, you can safely ignore it.</p>
  </div>
</body>
</html>`,
  });
}

/** Send share link email. */
async function sendShareLinkEmail(toEmail, senderName, fileName, shareLink, opts) {
  opts = opts || {};
  const subject = opts.subjectOverride || `${senderName} shared "${fileName}" with you on more`;
  const html = opts.htmlOverride || `
<!DOCTYPE html>
<html>
<body style="font-family:system-ui,sans-serif;background:#f9fafb;padding:40px 0;margin:0">
  <div style="max-width:480px;margin:0 auto;background:#fff;border-radius:12px;padding:40px;border:1px solid #e5e7eb">
    <h1 style="margin:0 0 8px;font-size:24px;color:#111827">${senderName} shared a file with you</h1>
    <p style="color:#6b7280;margin:0 0 32px;font-size:15px"><strong>${senderName}</strong> has given you access to <strong>${fileName}</strong> on more.</p>
    <a href="${shareLink}" style="display:inline-block;background:#1a56db;color:#fff;padding:14px 28px;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px">Open File</a>
    <p style="color:#9ca3af;font-size:13px;margin:32px 0 0">Or copy this link:<br><span style="color:#6b7280;word-break:break-all">${shareLink}</span></p>
    <p style="color:#d1d5db;font-size:12px;margin:24px 0 0">If you didn't expect this, you can safely ignore it.</p>
  </div>
</body>
</html>`;
  await _send({ to: toEmail, subject, html });
}

/** Send admin otp email. */
async function sendAdminOtpEmail(email, code) {
  await _send({
    to: email,
    subject: 'Your more admin verification code',
    html: `
<!DOCTYPE html>
<html>
<body style="font-family:system-ui,sans-serif;background:#f9fafb;padding:40px 0;margin:0">
  <div style="max-width:480px;margin:0 auto;background:#fff;border-radius:12px;padding:40px;border:1px solid #e5e7eb">
    <h1 style="margin:0 0 8px;font-size:24px;color:#111827">Admin sign-in code</h1>
    <p style="color:#6b7280;margin:0 0 24px;font-size:15px">Use this one-time code to complete admin sign-in. It expires in 10 minutes.</p>
    <p style="font-size:32px;font-weight:700;letter-spacing:0.2em;color:#1a56db;margin:0 0 24px">${code}</p>
    <p style="color:#d1d5db;font-size:12px;margin:0">If you didn't attempt to sign in, change your admin credentials immediately.</p>
  </div>
</body>
</html>`,
  });
}

/** Send admin alert email. */
async function sendAdminAlertEmail(email, { subject, body }) {
  const htmlBody = String(body)
    .split('\n')
    .map(/** Build the formatted text. */ line => `<p style="color:#374151;margin:0 0 8px;font-size:14px">${line.replace(/</g, '&lt;')}</p>`)
    .join('');
  await _send({
    to: email,
    subject,
    html: `
<!DOCTYPE html>
<html>
<body style="font-family:system-ui,sans-serif;background:#f9fafb;padding:40px 0;margin:0">
  <div style="max-width:520px;margin:0 auto;background:#fff;border-radius:12px;padding:40px;border:1px solid #e5e7eb">
    <h1 style="margin:0 0 16px;font-size:20px;color:#b91c1c">Security alert</h1>
    ${htmlBody}
  </div>
</body>
</html>`,
  });
}

/** Compute support inbox. */
function supportInbox() {
  return (
    process.env.SUPPORT_EMAIL ||
    process.env.ADMIN_EMAIL ||
    process.env.SMTP_USER ||
    null
  );
}

/** Send support email. */
async function sendSupportEmail(fromEmail, subject, message) {
  const to = supportInbox();
  if (!to) {
    console.warn('[mailer] SUPPORT_EMAIL not set — support message logged only');
    console.log('[mailer] Support from', fromEmail, '—', subject || 'Request');
    return;
  }
  await _send({
    to,
    replyTo: fromEmail,
    subject: `[more Support] ${subject || 'Request'}`,
    html: `<p><strong>From:</strong> ${fromEmail}</p><p>${String(message).replace(/</g, '&lt;').replace(/\n/g, '<br>')}</p>`,
  });
}

/** Send form submission email. */
async function sendFormSubmissionEmail(to, opts) {
  opts = opts || {};
  const answers = opts.answers || {};
  const rows = Object.keys(answers).map(/** Build the formatted text. */ function (k) {
    const v = answers[k];
    const shown = Array.isArray(v) ? v.join(', ') : String(v == null ? '' : v);
    return `<tr><td style="padding:6px 10px;border-bottom:1px solid #f3f4f6;font-weight:600">${String(k).replace(/</g, '&lt;')}</td><td style="padding:6px 10px;border-bottom:1px solid #f3f4f6">${shown.replace(/</g, '&lt;').slice(0, 2000)}</td></tr>`;
  }).join('');
  await _send({
    to,
    subject: 'New response: ' + (opts.formTitle || 'Form'),
    html: `
<!DOCTYPE html>
<html><body style="font-family:system-ui,sans-serif;background:#fdf2f8;padding:32px 0;margin:0">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;padding:28px;border:1px solid #f9a8d4">
    <h1 style="margin:0 0 8px;font-size:18px;color:#831843">${String(opts.formTitle || 'Form').replace(/</g, '&lt;')}</h1>
    <p style="margin:0 0 16px;color:#9d174d;font-size:13px">Submission ${String(opts.submissionId || '').replace(/</g, '&lt;')} · ${String(opts.createdAt || '').replace(/</g, '&lt;')}</p>
    <table style="width:100%;border-collapse:collapse;font-size:14px;color:#111827">${rows || '<tr><td>Empty</td></tr>'}</table>
  </div>
</body></html>`,
  });
}

/**
 * Operational Flow alert message. Only predefined titles/details are passed
 * from the alert detector; never include workflow data or API credentials.
 */
async function sendFlowAlertEmail(to, alert) {
  const escape = text => String(text || '').replace(/[&<>"']/g,
    c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  await _send({
    to,
    subject: 'MORE Flow alert: ' + String(alert.title || 'Automation warning').slice(0,100),
    html: '<div style="font:14px/1.6 system-ui,sans-serif;color:#29333d">' +
      '<h2>MORE Flow operational alert</h2><p><strong>' +
      escape(alert.title) + '</strong></p><p>' + escape(alert.detail) +
      '</p><p>Open MORE Flow to inspect the affected automation.</p>' +
      '<p>You can disable email alerts in the automation Operations dashboard.</p></div>'
  });
}

module.exports = {
  verifyTransport,
  sendFlowAlertEmail,
  sendMagicLink,
  sendVerificationEmail,
  sendPasswordResetCode,
  sendInviteEmail,
  sendShareLinkEmail,
  sendAdminOtpEmail,
  sendAdminAlertEmail,
  sendSupportEmail,
  sendFormSubmissionEmail,
};