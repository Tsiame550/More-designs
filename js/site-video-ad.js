/* One optional video ad per top-level More page. */
(async function () {
  'use strict';

  if (window.top !== window.self || !('HTMLDialogElement' in window)) return;

  function webUrl(value) {
    if (typeof value !== 'string' || !value.trim()) return null;
    try {
      const url = new URL(value, location.origin);
      return ['http:', 'https:'].includes(url.protocol) ? url : null;
    } catch (_) {
      return null;
    }
  }

  function playerFor(url) {
    const host = url.hostname.replace(/^www\./, '');
    let embed;
    if (['youtube.com', 'm.youtube.com', 'youtube-nocookie.com', 'youtu.be'].includes(host)) {
      const id = host === 'youtu.be' ? url.pathname.slice(1)
        : (url.searchParams.get('v') || url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1]);
      if (id && /^[\w-]{11}$/.test(id)) embed = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1';
    } else if (['vimeo.com', 'player.vimeo.com'].includes(host)) {
      const id = url.pathname.match(/^\/(?:video\/)?(\d+)\/?$/)?.[1];
      if (id) embed = 'https://player.vimeo.com/video/' + id + '?autoplay=1&dnt=1';
    }
    if (embed) {
      const frame = document.createElement('iframe');
      frame.src = embed;
      frame.title = 'Video advertisement';
      frame.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture';
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.allowFullscreen = true;
      return frame;
    }
    const video = document.createElement('video');
    video.controls = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.src = url.href;
    return video;
  }

  try {
    const response = await fetch('/advertisements?slot=site-video', {
      credentials: 'omit',
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return;
    const { advertisements = [] } = await response.json();
    const ad = advertisements.find(item => item.active && item.type === 'video' && webUrl(item.video_url));
    if (!ad) return;

    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = '/css/site-video-ad.css';
    await new Promise((resolve, reject) => {
      stylesheet.onload = resolve;
      stylesheet.onerror = reject;
      document.head.append(stylesheet);
    });

    const dialog = document.createElement('dialog');
    dialog.className = 'site-video-ad-dialog';
    dialog.setAttribute('aria-labelledby', 'site-video-ad-title');
    dialog.innerHTML = '<header><h2 id="site-video-ad-title">Sponsored video</h2>' +
      '<form method="dialog"><button type="submit" autofocus>Close</button></form></header>' +
      '<div class="site-video-ad-player"></div><footer hidden></footer>';
    const stage = dialog.querySelector('.site-video-ad-player');
    const destination = webUrl(ad.link_url);
    if (destination) {
      const footer = dialog.querySelector('footer');
      const link = document.createElement('a');
      link.href = destination.href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer sponsored';
      link.textContent = 'Visit sponsor';
      footer.append(link);
      footer.hidden = false;
    }

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'site-video-ad-trigger';
    trigger.innerHTML = '<span aria-hidden="true">▶</span> Sponsored video';
    trigger.addEventListener('click', () => {
      if (dialog.open) return;
      const player = playerFor(webUrl(ad.video_url));
      player.addEventListener('error', () => {
        const status = document.createElement('p');
        status.setAttribute('role', 'status');
        status.textContent = 'This video is unavailable.';
        stage.replaceChildren(status);
      }, { once: true });
      stage.replaceChildren(player);
      dialog.showModal();
      if (player instanceof HTMLVideoElement) player.play().catch(() => {});
    });
    dialog.addEventListener('close', () => stage.replaceChildren());
    document.body.append(dialog);

    const placement = document.getElementById('site-video-ad-placement');
    if (placement) {
      placement.append(trigger);
      placement.hidden = false;
    } else {
      trigger.classList.add('site-video-ad-float');
      document.body.append(trigger);
    }
  } catch (_) {
    // The page remains usable when the ad catalog is unavailable.
  }
})();
