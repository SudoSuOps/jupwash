// Conversion tracking: call, text, email clicks and successful lead forms.
// First party, no cookies, no personal data: sends the event name, the page path
// and the first-touch utm_source (e.g. a local domain forward) to the site API,
// where it lands in the Worker logs. Also pushes to window.dataLayer, so a
// GA4 / Google Ads tag can pick the same events up later without page changes.
(function () {
  var API = 'https://jupwash-api.dm-6ab.workers.dev/api/event';
  var KEY = 'jpw_src';

  function source() {
    try {
      var s = new URLSearchParams(location.search).get('utm_source');
      if (!sessionStorage.getItem(KEY) && s && /^[a-z0-9_-]{1,40}$/i.test(s)) sessionStorage.setItem(KEY, s.toLowerCase());
      return sessionStorage.getItem(KEY) || '';
    } catch (_) { return ''; }
  }
  var src = source();

  function track(name) {
    var ev = { event: name, page: location.pathname, source: src };
    (window.dataLayer = window.dataLayer || []).push(ev);
    try {
      var body = JSON.stringify(ev);
      // text/plain keeps this a simple CORS request (no preflight).
      if (!(navigator.sendBeacon && navigator.sendBeacon(API, new Blob([body], { type: 'text/plain' })))) {
        fetch(API, { method: 'POST', body: body, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(function () {});
      }
    } catch (_) {}
  }
  window.jpwTrack = track;

  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var h = a.getAttribute('href') || '';
    if (h.indexOf('tel:') === 0) track('call_click');
    else if (h.indexOf('sms:') === 0) track('text_click');
    else if (h.indexOf('mailto:') === 0) track('email_click');
  }, { capture: true, passive: true });
})();
