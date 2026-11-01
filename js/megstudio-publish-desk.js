/* megstudio-publish-desk.js — Unified publish flow → Readly + customer-owned deploy */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function slugify(text) {
    return String(text || 'publication')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'publication';
  }

  function runChecklist(doc) {
    if (!global.MegstudioPublish) return [];
    return MegstudioPublish.publishChecklist(doc);
  }

  async function publishToReadly(ctx) {
    if (!ctx.fileId) throw new Error('Save the magazine first');
    if (global.MegstudioPublish) {
      const issues = runChecklist(ctx.doc);
      const errors = issues.filter(function (i) { return i.level === 'error'; });
      if (errors.length) throw new Error(errors[0].msg);
      MegstudioPublish.prepareForPublish(ctx.doc);
    }
    if (ctx.save) await ctx.save();

    let edition = null;
    if (global.MegstudioPlatform) {
      const pub = await MegstudioPlatform.publishEdition(ctx);
      edition = pub.edition || null;
    } else {
      const base = (ctx.api || '').replace(/\/$/, '');
      const res = await fetch(base + '/files/' + encodeURIComponent(ctx.fileId) + '/editions/publish', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + ctx.token, 'Content-Type': 'application/json' },
        body: '{}',
      });
      const data = await res.json().catch(function () { return {}; });
      if (!res.ok) throw new Error(data.error || 'Publish failed');
      edition = data.edition;
    }

    if (!edition) throw new Error('No edition returned');

    const pubSlug = edition.publication_slug || slugify(ctx.doc.mastheadText || (ctx.doc.issue && ctx.doc.issue.publication));
    const hubPath = global.MegstudioWorkspace
      ? MegstudioWorkspace.readlyHubPath(pubSlug)
      : '/readly/p/' + encodeURIComponent(pubSlug);
    const readUrl = edition.hosted_url || edition.reader_url || '';
    const hubUrl = edition.hub_url || ((location.origin || '') + hubPath);

    if (!ctx.doc.publish) ctx.doc.publish = {};
    ctx.doc.publish.readerUrl = readUrl;
    ctx.doc.publish.hostedUrl = readUrl;
    ctx.doc.publish.readlyHubUrl = hubUrl;
    ctx.doc.publish.readlyEditionId = edition.id;
    if (edition.feed_url) ctx.doc.publish.feedUrl = edition.feed_url;
    if (ctx.commit) ctx.commit();

    return { edition: edition, readUrl: readUrl, hubUrl: hubUrl };
  }

  async function fetchEditionSiteZip(ctx) {
    if (!ctx.fileId) throw new Error('Save the magazine first');
    if (ctx.save) await ctx.save();
    const base = (ctx.api || (global.Deploy && Deploy.apiBase && Deploy.apiBase()) || '').replace(/\/$/, '');
    const token = ctx.token || (global.Deploy && Deploy.token && Deploy.token()) || localStorage.getItem('more_api_token') || '';
    const res = await fetch(base + '/files/' + encodeURIComponent(ctx.fileId) + '/export/site-zip', {
      headers: { Authorization: 'Bearer ' + token },
    });
    if (!res.ok) {
      const data = await res.json().catch(function () { return {}; });
      throw new Error(data.error || 'Could not build site ZIP');
    }
    return res.blob();
  }

  async function deployEditionToProvider(ctx, provider) {
    if (!global.Deploy || !Deploy.deployZipBlob) {
      throw new Error('Deploy module not loaded');
    }
    const zip = await fetchEditionSiteZip(ctx);
    const data = await Deploy.deployZipBlob(provider, zip, {
      format: 'html',
      scope: 'full',
      fileId: ctx.fileId,
    });
    if (data && data.url) {
      if (!ctx.doc.publish) ctx.doc.publish = {};
      ctx.doc.publish.customerDeployUrl = data.url;
      ctx.doc.publish.customerDeployProvider = provider;
      ctx.doc.publish.customerDeployedAt = new Date().toISOString();
      if (ctx.commit) ctx.commit();
    }
    return data;
  }

  function openPublishDesk(ctx) {
    const doc = ctx.doc;
    const issues = runChecklist(doc);
    const errors = issues.filter(function (i) { return i.level === 'error'; });
    const warns = issues.filter(function (i) { return i.level === 'warn'; });
    const pubName = doc.mastheadText || (doc.issue && doc.issue.publication) || 'Publication';
    const pubSlug = slugify(pubName);
    const hubPreview = global.MegstudioWorkspace
      ? MegstudioWorkspace.readlyHubUrl(pubSlug)
      : (location.origin + '/readly/p/' + encodeURIComponent(pubSlug));
    const ownedUrl = doc.publish && doc.publish.customerDeployUrl;

    const overlay = document.createElement('div');
    overlay.className = 'meg-mag-overlay meg-publish-desk';
    overlay.innerHTML =
      '<div class="meg-mag-modal meg-publish-desk-modal" role="dialog" aria-labelledby="meg-publish-desk-title">' +
        '<div class="meg-mag-head meg-publish-desk-head">' +
          '<div class="meg-publish-desk-title">' +
            '<strong id="meg-publish-desk-title">Publish to Readly</strong>' +
            '<span class="meg-publish-desk-badge">Ship it · Own it</span>' +
          '</div>' +
          '<button type="button" class="meg-mag-close" aria-label="Close">×</button>' +
        '</div>' +
        '<div class="meg-publish-desk-body">' +
          '<p class="meg-publish-desk-lead">MegStudio editions ship to <strong>Readly</strong> (not the Design Library). Optional: deploy a static copy to your own host.</p>' +
          '<div class="meg-preflight-list">' +
            (errors.length
              ? errors.map(function (e) {
                return '<div class="meg-preflight-row meg-preflight-error">' + esc(e.msg) + '</div>';
              }).join('')
              : '<div class="meg-preflight-row meg-preflight-ok">Ready to publish</div>') +
            warns.map(function (w) {
              return '<div class="meg-preflight-row meg-preflight-warn">' + esc(w.msg) + '</div>';
            }).join('') +
          '</div>' +
          '<div class="meg-publish-desk-preview">' +
            '<span class="meg-publish-desk-label">Readly hub preview</span>' +
            '<a class="meg-publish-desk-link" href="' + esc(hubPreview) + '" target="_blank" rel="noopener">' + esc(hubPreview) + '</a>' +
          '</div>' +
          '<div class="meg-publish-desk-own">' +
            '<span class="meg-publish-desk-label">Deploy to your infra</span>' +
            '<p class="meg-publish-desk-own-hint">Exports a reader <code>index.html</code> ZIP and pushes to a connected provider. Connect tokens in Settings → Deploy.</p>' +
            '<div class="meg-publish-desk-own-grid" id="meg-desk-deploy-grid">' +
              '<button type="button" class="meg-desk-deploy" data-provider="netlify"' + (errors.length ? ' disabled' : '') + '>Netlify</button>' +
              '<button type="button" class="meg-desk-deploy" data-provider="vercel"' + (errors.length ? ' disabled' : '') + '>Vercel</button>' +
              '<button type="button" class="meg-desk-deploy" data-provider="ftp"' + (errors.length ? ' disabled' : '') + '>FTP</button>' +
              '<a class="meg-desk-deploy meg-desk-deploy-link" href="settings.html#deploy-overview" target="_blank" rel="noopener">Connect…</a>' +
            '</div>' +
            '<div class="meg-publish-desk-deploy-status" id="meg-desk-deploy-status" hidden></div>' +
            (ownedUrl
              ? '<a class="meg-publish-desk-link" id="meg-desk-owned-url" href="' + esc(ownedUrl) + '" target="_blank" rel="noopener">' + esc(ownedUrl) + '</a>'
              : '<a class="meg-publish-desk-link" id="meg-desk-owned-url" hidden href="#" target="_blank" rel="noopener"></a>') +
          '</div>' +
          '<details class="meg-publish-desk-advanced">' +
            '<summary>Advanced distribution</summary>' +
            '<div class="meg-publish-desk-adv-grid">' +
              '<button type="button" class="meg-desk-adv" data-adv="access">Access tier</button>' +
              '<button type="button" class="meg-desk-adv" data-adv="code">Subscriber code</button>' +
              '<button type="button" class="meg-desk-adv" data-adv="paid">Paid checkout</button>' +
              '<button type="button" class="meg-desk-adv" data-adv="newsletter">Newsletter</button>' +
              '<button type="button" class="meg-desk-adv" data-adv="analytics">Analytics</button>' +
              '<button type="button" class="meg-desk-adv" data-adv="rss">RSS feed</button>' +
            '</div>' +
          '</details>' +
        '</div>' +
        '<div class="meg-mag-actions meg-publish-desk-actions">' +
          '<button type="button" class="tb-btn meg-mag-close-btn">Cancel</button>' +
          '<button type="button" class="tb-btn primary" id="meg-desk-publish"' + (errors.length ? ' disabled' : '') + '>Publish to Readly</button>' +
        '</div>' +
      '</div>';

    function close() { overlay.remove(); }

    overlay.querySelectorAll('.meg-mag-close, .meg-mag-close-btn').forEach(function (b) {
      b.addEventListener('click', close);
    });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });

    const advMap = {
      access: 'dist-access',
      code: 'plat-subscriber-code',
      paid: 'plat-paid-checkout',
      newsletter: 'plat-newsletter-send',
      analytics: 'plat-analytics',
      rss: 'dist-rss',
    };
    overlay.querySelectorAll('.meg-desk-adv').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const tid = advMap[btn.dataset.adv];
        if (!tid || !global.MegstudioTools) return;
        const tool = MegstudioTools.TOOLS.find(function (t) { return t.id === tid; });
        if (tool && tool.run) tool.run(ctx);
      });
    });

    const statusEl = overlay.querySelector('#meg-desk-deploy-status');
    const ownedLink = overlay.querySelector('#meg-desk-owned-url');

    function setDeployStatus(msg, isError) {
      if (!statusEl) return;
      statusEl.hidden = !msg;
      statusEl.textContent = msg || '';
      statusEl.classList.toggle('is-error', !!isError);
    }

    async function markConnectedProviders() {
      if (!global.Deploy || !Deploy.listCredentials) return;
      try {
        const creds = await Deploy.listCredentials();
        const set = {};
        (creds || []).forEach(function (c) { set[c.provider] = true; });
        overlay.querySelectorAll('.meg-desk-deploy[data-provider]').forEach(function (btn) {
          const p = btn.dataset.provider;
          btn.classList.toggle('is-connected', !!set[p]);
          btn.title = set[p] ? ('Deploy to ' + p) : (p + ' — connect in Settings first');
        });
      } catch (_) { /* ignore */ }
    }
    markConnectedProviders();

    overlay.querySelectorAll('.meg-desk-deploy[data-provider]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        const provider = btn.dataset.provider;
        if (!provider || errors.length) return;
        overlay.querySelectorAll('.meg-desk-deploy[data-provider]').forEach(function (b) { b.disabled = true; });
        if (global.moreLoad) moreLoad.action(btn, true, 'Deploying…');
        else btn.disabled = true;
        setDeployStatus('Building site ZIP & deploying to ' + provider + '…');
        try {
          const data = await deployEditionToProvider(ctx, provider);
          if (data && data.url) {
            setDeployStatus('Live on ' + provider);
            if (ownedLink) {
              ownedLink.hidden = false;
              ownedLink.href = data.url;
              ownedLink.textContent = data.url;
            }
            if (global.navigator && global.navigator.clipboard) {
              try { await global.navigator.clipboard.writeText(data.url); } catch (_) { /* ignore */ }
            }
            ctx.toast('Deployed to ' + provider + ' · link copied');
          } else {
            setDeployStatus('Deploy finished — check Settings → Deploy history');
            ctx.toast('Deploy accepted');
          }
        } catch (err) {
          const failMsg = global.moreLoad
            ? moreLoad.say(err.message || 'Deploy failed')
            : (err.message || 'Deploy failed');
          setDeployStatus(failMsg, true);
          ctx.toast(failMsg);
        } finally {
          overlay.querySelectorAll('.meg-desk-deploy[data-provider]').forEach(function (b) {
            b.disabled = !!errors.length;
          });
          if (global.moreLoad) moreLoad.action(btn, false);
        }
      });
    });

    const pubBtn = overlay.querySelector('#meg-desk-publish');
    if (pubBtn) {
      pubBtn.addEventListener('click', async function () {
        if (global.moreLoad) moreLoad.action(pubBtn, true, 'Publishing…');
        else {
          pubBtn.disabled = true;
          pubBtn.textContent = 'Publishing…';
        }
        try {
          const result = await publishToReadly(ctx);
          close();
          const dest = result.readUrl || result.hubUrl;
          if (dest && global.navigator && global.navigator.clipboard) {
            try { await global.navigator.clipboard.writeText(dest); } catch (_) { /* ignore */ }
          }
          if (dest) {
            global.open(dest, '_blank', 'noopener');
            ctx.toast('Published on Readly · opening reader');
          } else {
            ctx.toast('Published on Readly');
          }
          if (result.hubUrl && ctx.doc.publish) {
            ctx.doc.publish.readlyHubUrl = result.hubUrl;
          }
        } catch (err) {
          ctx.toast(global.moreLoad ? moreLoad.say(err.message || 'Publish failed') : (err.message || 'Publish failed'));
          if (global.moreLoad) moreLoad.action(pubBtn, false);
          else {
            pubBtn.disabled = false;
            pubBtn.textContent = 'Publish to Readly';
          }
        }
      });
    }

    document.body.appendChild(overlay);
  }

  global.MegstudioPublishDesk = {
    openPublishDesk: openPublishDesk,
    publishToReadly: publishToReadly,
    deployEditionToProvider: deployEditionToProvider,
    fetchEditionSiteZip: fetchEditionSiteZip,
    runChecklist: runChecklist,
  };
})(typeof window !== 'undefined' ? window : globalThis);
