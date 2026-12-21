/* Page loader. Load this as the first thing inside <body> (not deferred) so it covers the page
   before anything paints. It plays in full once per visit; later page changes in the same tab
   get a short version so moving between case studies stays quick. */
(function () {
  var seen = false;
  try { seen = sessionStorage.getItem('folio-loaded') === '1'; } catch (e) {}
  var minTime = seen ? 350 : 1500; // long enough for the name to finish writing on a first visit

  document.documentElement.classList.add('is-loading');
  document.body.insertAdjacentHTML('afterbegin',
    '<div class="loader' + (seen ? ' loader--quick' : '') + '" role="status" aria-live="polite" aria-label="Loading">' +
      '<span class="loader__name" aria-hidden="true"></span>' +
      '<span class="loader__bar" aria-hidden="true"><span></span></span>' +
      '<p class="loader__caption" aria-hidden="true"><b>&lt;/</b>designing<b>&gt;</b><span class="loader__caret"></span></p>' +
    '</div>');

  var loader = document.body.firstElementChild;
  var fill = loader.querySelector('.loader__bar span');
  var start = Date.now();
  var progress = 0;

  // Creep the bar forward while resources load; it only reaches the end once the page is ready.
  var tick = setInterval(function () {
    progress += (0.9 - progress) * 0.12;
    fill.style.transform = 'scaleX(' + progress + ')';
  }, 120);

  var done = false;
  function finish() {
    if (done) return;
    done = true;
    clearInterval(tick);
    fill.style.transform = 'scaleX(1)';
    var wait = Math.max(0, minTime - (Date.now() - start));
    setTimeout(function () {
      loader.classList.add('is-done');
      document.documentElement.classList.remove('is-loading');
      try { sessionStorage.setItem('folio-loaded', '1'); } catch (e) {}
      window.folioLoaded = true; // lets main.js start its intro once the page is showing
      window.dispatchEvent(new Event('folio:loaded'));
      setTimeout(function () { loader.remove(); }, 800);
    }, wait + 250);
  }

  if (document.readyState === 'complete') finish();
  else window.addEventListener('load', finish);
  setTimeout(finish, 6000); // never hold the page longer than this

  // Coming back with the browser's back button can restore a page with the loader still on it.
  window.addEventListener('pageshow', function (e) { if (e.persisted && document.contains(loader)) { loader.remove(); document.documentElement.classList.remove('is-loading'); } });
})();
