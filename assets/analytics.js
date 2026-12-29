/* The Diggers Play: cookie consent and Google Analytics.
   Analytics loads only after the visitor clicks "Accept".
   Advertising storage is always denied. */
(function () {
  'use strict';
  var TAG_ID = 'GTM-PGBM2HWJ';
  var KEY = 'tdp-cookie-choice';
  var loaded = false;

  function getChoice() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function setChoice(v) {
    try { localStorage.setItem(KEY, v); } catch (e) { /* storage blocked */ }
  }

  function loadAnalytics() {
    if (loaded) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
    window.gtag('js', new Date());
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtm.js?id=' + TAG_ID;
    document.head.appendChild(s);
  }

  function clearGaCookies() {
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (name === '_ga' || name.indexOf('_ga_') === 0 || name === '_gid') {
        var host = location.hostname.replace(/^www\./, '');
        ['', '; domain=' + host, '; domain=.' + host].forEach(function (d) {
          document.cookie = name + '=; Max-Age=0; path=/' + d;
        });
      }
    });
  }

  var banner = null;
  function hideBanner() {
    if (banner) { banner.remove(); banner = null; }
  }
  function showBanner() {
    if (banner) return;
    banner = document.createElement('div');
    banner.className = 'cookie-bar';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Cookie choice');
    banner.innerHTML =
      '<p>We use Google Analytics cookies to see how people find and use this site. ' +
      'Nothing is used for advertising. <a href="/privacy/#cookies">How we use cookies</a></p>' +
      '<div class="cookie-actions">' +
      '<button type="button" class="btn btn-line" data-choice="denied">Reject</button>' +
      '<button type="button" class="btn btn-yellow" data-choice="granted">Accept</button>' +
      '</div>';
    banner.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-choice]');
      if (!btn) return;
      var v = btn.getAttribute('data-choice');
      setChoice(v);
      if (v === 'granted') {
        loadAnalytics();
      } else {
        if (window.gtag) window.gtag('consent', 'update', { analytics_storage: 'denied' });
        clearGaCookies();
      }
      hideBanner();
    });
    document.body.appendChild(banner);
  }

  function init() {
    var choice = getChoice();
    if (choice === 'granted') loadAnalytics();
    else if (choice !== 'denied') showBanner();

    document.addEventListener('click', function (e) {
      var link = e.target.closest('[data-cookie-settings]');
      if (!link) return;
      e.preventDefault();
      showBanner();
      var first = banner && banner.querySelector('button');
      if (first) first.focus();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
