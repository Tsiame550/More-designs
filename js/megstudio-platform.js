/* megstudio-platform.js — Phase 11: hosted editions, analytics, newsletter, access, schedules */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  async function apiFetch(ctx, path, opts) {
    opts = opts || {};
    if (!ctx.fileId) throw new Error('Save the magazine first');
    const base = (ctx.api || '').replace(/\/$/, '');
    const filesBase = base.indexOf('/files') >= 0 ? base : base + '/files';
    const url = filesBase + '/' + encodeURIComponent(ctx.fileId) + '/editions' + path;
    const res = await fetch(url, Object.assign({
      headers: {
        Authorization: 'Bearer ' + ctx.token,
        'Content-Type': 'application/json',
      },
    }, opts));
    const data = await res.json().catch(function () { return {}; });
    if (!res.ok) throw new Error(data.error || ('HTTP ' + res.status));
    return data;
  }

  async function publishEdition(ctx) {
    return apiFetch(ctx, '/publish', { method: 'POST', body: '{}' });
  }

  async function fetchAnalytics(ctx) {
    return apiFetch(ctx, '/analytics', { method: 'GET' });
  }

  async function sendNewsletter(ctx, to, subject) {
    return apiFetch(ctx, '/newsletter', {
      method: 'POST',
      body: JSON.stringify({ to: to, subject: subject || undefined }),
    });
  }

  async function createSubscriberCode(ctx, label) {
    return apiFetch(ctx, '/subscriber-codes', {
      method: 'POST',
      body: JSON.stringify({ label: label || 'Subscriber' }),
    });
  }

  async function startPaidCheckout(ctx) {
    return apiFetch(ctx, '/checkout', { method: 'POST', body: '{}' });
  }

  async function createSchedule(ctx, slot, feedUrl) {
    return apiFetch(ctx, '/schedules', {
      method: 'POST',
      body: JSON.stringify({
        slot: slot,
        template_action: 'wire-rss',
        config: { feedUrl: feedUrl },
      }),
    });
  }

  async function runSchedule(ctx, scheduleId, publish) {
    return apiFetch(ctx, '/schedules/' + encodeURIComponent(scheduleId) + '/run', {
      method: 'POST',
      body: JSON.stringify({ publish: !!publish }),
    });
  }

  function showAnalyticsModal(ctx, data) {
    const overlay = global.document.createElement('div');
    overlay.className = 'meg-mag-overlay';
    const editions = (data.editions || []);
    const rows = editions.length
      ? editions.map(function (e) {
        return '<div class="meg-preflight-row"><strong>' + esc(e.title || e.edition_slug) + '</strong>' +
          '<span style="float:right;color:#6b7280">' + (e.view_count || 0) + ' views</span>' +
          '<div style="font-size:11px;color:#9ca3af;margin-top:4px">' + esc(e.hosted_url || e.reader_url || '') + '</div></div>';
      }).join('')
      : '<div class="meg-preflight-ok">No hosted editions yet — publish a web edition first.</div>';
    overlay.innerHTML =
      '<div class="meg-mag-modal meg-preflight-modal"><div class="meg-mag-head"><strong>Edition analytics</strong>' +
      '<button type="button" class="meg-mag-close">×</button></div>' +
      '<p class="meg-onboard-lead">Total views: <strong>' + (data.total_views || 0) + '</strong></p>' +
      '<div class="meg-preflight-body">' + rows + '</div>' +
      '<div class="meg-mag-actions"><button type="button" class="tb-btn primary meg-mag-close-btn">Close</button></div></div>';
    global.document.body.appendChild(overlay);
    function close() { overlay.remove(); }
    overlay.querySelectorAll('.meg-mag-close, .meg-mag-close-btn').forEach(function (b) {
      b.addEventListener('click', close);
    });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
  }

  function platformTools() {
    return [
      {
        id: 'plat-analytics',
        label: 'Hosted analytics',
        category: 'Distribute',
        desc: 'View counts for published hosted editions.',
        run: async function (ctx) {
          fetchAnalytics(ctx).then(function (data) {
            showAnalyticsModal(ctx, data);
          }).catch(function (err) {
            ctx.toast(err.message || 'Analytics unavailable');
          });
        },
      },
      {
        id: 'plat-newsletter-send',
        label: 'Send newsletter',
        category: 'Distribute',
        desc: 'Email the latest published edition to a subscriber.',
        run: async function (ctx) {
          const to = await ctx.prompt('Recipient email');
          if (!to) return;
          const subj = await ctx.prompt('Email subject (optional)', (ctx.doc.distribution && ctx.doc.distribution.newsletterSubject) || '');
          if (subj == null) return;
          sendNewsletter(ctx, to.trim(), subj.trim() || undefined).then(function () {
            ctx.toast('Newsletter sent to ' + to.trim());
          }).catch(function (err) {
            ctx.toast(err.message || 'Send failed');
          });
        },
      },
      {
        id: 'plat-subscriber-code',
        label: 'Issue subscriber code',
        category: 'Distribute',
        desc: 'Create a server-validated subscriber code for this publication.',
        run: async function (ctx) {
          const label = await ctx.prompt('Code label', 'Subscriber');
          if (label == null) return;
          try {
            const data = await createSubscriberCode(ctx, label.trim());
            if (global.navigator && global.navigator.clipboard) {
              await global.navigator.clipboard.writeText(data.code);
              ctx.toast('Subscriber code copied: ' + data.code);
            } else if (ctx.copyPrompt) {
              await ctx.copyPrompt('Subscriber code', data.code);
            } else {
              await ctx.prompt('Subscriber code', data.code, { kind: 'copy' });
            }
          } catch (err) {
            ctx.toast(err.message || 'Could not create code');
          }
        },
      },
      {
        id: 'plat-paid-checkout',
        label: 'Paid edition checkout',
        category: 'Distribute',
        desc: 'Open Stripe checkout for paid reader access (requires Stripe + paid tier).',
        run: async function (ctx) {
          startPaidCheckout(ctx).then(function (data) {
            if (data.url) global.open(data.url, '_blank');
            else ctx.toast('Checkout preview — Stripe not configured');
          }).catch(function (err) {
            ctx.toast(err.message || 'Checkout unavailable');
          });
        },
      },
      {
        id: 'plat-schedule-wire',
        label: 'Schedule wire ingest',
        category: 'Operations',
        desc: 'Save a wire RSS schedule and run ingest into page 1.',
        run: async function (ctx) {
          const feedUrl = await ctx.prompt('Wire RSS feed URL', (ctx.doc.ops && ctx.doc.ops.wireFeed) || '');
          if (!feedUrl) return;
          const slot = await ctx.prompt('Edition slot (morning/evening/weekend/special)', 'morning');
          if (!slot) return;
          createSchedule(ctx, slot.trim(), feedUrl.trim()).then(function (data) {
            const id = data.schedule && data.schedule.id;
            if (!id) { ctx.toast('Schedule saved'); return; }
            runSchedule(ctx, id, false).then(function (run) {
              const n = run.result && run.result.wire_items;
              ctx.toast('Wire ingest: ' + (n || 0) + ' items · reload to see changes');
              if (ctx.reload) ctx.reload();
            }).catch(function (err) {
              ctx.toast(err.message || 'Run failed');
            });
          }).catch(function (err) {
            ctx.toast(err.message || 'Schedule failed');
          });
        },
      },
      {
        id: 'plat-schedule-publish',
        label: 'Run edition & publish',
        category: 'Operations',
        desc: 'Run the latest wire schedule and publish a hosted edition.',
        run: async function (ctx) {
          apiFetch(ctx, '/schedules', { method: 'GET' }).then(function (data) {
            const schedules = data.schedules || [];
            if (!schedules.length) { ctx.toast('Create a wire schedule first'); return; }
            const sched = schedules[0];
            runSchedule(ctx, sched.id, true).then(function (run) {
              if (run.result && run.result.edition) {
                ctx.doc.publish = ctx.doc.publish || {};
                ctx.doc.publish.readerUrl = run.result.edition.reader_url;
                ctx.doc.publish.hostedUrl = run.result.edition.hosted_url;
                ctx.commit();
              }
              ctx.toast('Edition run complete' + (run.result && run.result.published ? ' · published' : ''));
              if (ctx.reload) ctx.reload();
            }).catch(function (err) {
              ctx.toast(err.message || 'Run failed');
            });
          }).catch(function (err) {
            ctx.toast(err.message || 'No schedules');
          });
        },
      },
    ];
  }

  global.MegstudioPlatform = {
    publishEdition: publishEdition,
    fetchAnalytics: fetchAnalytics,
    sendNewsletter: sendNewsletter,
    createSubscriberCode: createSubscriberCode,
    startPaidCheckout: startPaidCheckout,
    createSchedule: createSchedule,
    runSchedule: runSchedule,
    showAnalyticsModal: showAnalyticsModal,
    platformTools: platformTools,
  };
})(typeof window !== 'undefined' ? window : globalThis);
