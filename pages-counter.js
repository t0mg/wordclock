/**
 * Lightweight, privacy-first anonymous page & download counter snippet
 * for t0mg.github.io project sites (zero cookies, zero PII, zero localStorage).
 *
 * Usage (inline or <script defer src="..." data-project="yasumuos"></script>):
 *   - Optional attributes on the <script> tag:
 *       data-project="yasumuos"
 *       data-page="home"                                   (auto-derived from path if omitted)
 *       data-endpoint="https://t0mg-pages.tom-1bb.workers.dev/e"
 *   - Automatic click counters:
 *       <a href="https://github.com/t0mg/yasumuOS/releases/latest">  -> release_click
 *       <a href="..." data-download="firmware-bin">                  -> download
 *       <button data-install="esp32" data-install-method="usb">      -> install
 *   - Manual API:
 *       window.t0mgPages.send('flash_complete', 'esp32', 'factory', 'v1.0.0');
 */
(function () {
  var script = document.currentScript;
  var ENDPOINT =
    (script && script.getAttribute('data-endpoint')) ||
    'https://t0mg-pages.tom-1bb.workers.dev/e';
  var PROJECT = (script && script.getAttribute('data-project')) || '';
  var EXPLICIT_PAGE = (script && script.getAttribute('data-page')) || '';

  function derivePageId(project) {
    if (EXPLICIT_PAGE) return EXPLICIT_PAGE;
    var segs = (window.location.pathname || '/')
      .replace(/\/index\.html?$/i, '')
      .replace(/\.html?$/i, '')
      .split('/')
      .filter(Boolean);
    if (segs.length && project && segs[0].toLowerCase() === project.toLowerCase()) {
      segs.shift();
    }
    var slug = segs.join('-').replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 64);
    return slug || 'home';
  }

  var PAGE_ID = derivePageId(PROJECT);

  function send(event, dim1, dim2, dim3) {
    var host = window.location.hostname;
    if (!ENDPOINT || !PROJECT || !host || host === 'localhost' || host === '127.0.0.1' || host === '::1') {
      return;
    }
    var body = JSON.stringify({
      p: PROJECT,
      e: event,
      d1: dim1 || '',
      d2: dim2 || '',
      d3: dim3 || '',
    });
    try {
      if (navigator.sendBeacon) {
        navigator.sendBeacon(ENDPOINT, body);
      } else {
        fetch(ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
          body: body,
          keepalive: true,
        }).catch(function () {});
      }
    } catch (_) {}
  }

  window.t0mgPages = { send: send };

  // Anonymous page view
  send('pageview', PAGE_ID);

  // Anonymous release, download, and install click counters
  document.addEventListener('click', function (ev) {
    var target = ev.target && ev.target.closest ? ev.target : null;
    if (!target) return;

    var dlEl = target.closest('[data-download]');
    if (dlEl) {
      send('download', dlEl.getAttribute('data-download') || '', PAGE_ID);
    }

    var instEl = target.closest('[data-install]');
    if (instEl) {
      send(
        'install',
        instEl.getAttribute('data-install') || '',
        instEl.getAttribute('data-install-method') || PAGE_ID
      );
    }

    var link = target.closest('a[href]');
    if (link) {
      var href = link.getAttribute('href') || '';
      var m = href.match(/^https?:\/\/github\.com\/t0mg\/([a-zA-Z0-9._-]+)\/releases(?:\/|$)/i);
      if (m) {
        send('release_click', m[1].toLowerCase(), PAGE_ID);
      }
    }
  });
})();
