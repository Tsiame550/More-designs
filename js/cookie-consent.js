/** cookie-consent.js — GDPR cookie banner (marketing + essential) */
(/** Initialize the cookie consent module in its private scope. */ function () {
  const KEY = 'more_cookie_consent';
  if (localStorage.getItem(KEY)) return;

  /** Set consent. Updates browser storage. */
  function setConsent(level) {
    localStorage.setItem(KEY, level);
    bar.remove();
    window.dispatchEvent(new CustomEvent('more:cookie-consent', { detail: { level } }));
  }

  const bar = document.createElement('div');
  bar.id = 'cookie-consent';
  bar.innerHTML =
    '<span style="flex:1;min-width:200px">We use essential cookies to keep you signed in. ' +
    'With your consent we also use analytics to improve more. ' +
    '<a href="/cookies.html">Cookie policy</a></span>' +
    '<button type="button" id="cc-accept">Accept all</button>' +
    '<button type="button" id="cc-essential">Essential only</button>';
  document.body.appendChild(bar);
  document.getElementById('cc-accept').onclick = /** Compute document.get element by id.onclick. */ function () { setConsent('all'); };
  document.getElementById('cc-essential').onclick = /** Compute document.get element by id.onclick. */ function () { setConsent('essential'); };
})();
