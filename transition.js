// Page-change logo flash. Works with transition.css.
// Links opt in with data-go. They are real links, so they work even before this script loads;
// once it has loaded, it plays the fade-out before following the link.
(() => {
  const flash = document.getElementById('flash');
  if (!flash) throw new Error('transition.js: no #flash element on this page');
  const logo = flash.querySelector('img');
  const LEAVE_MS = 350; // matches flash-leave in transition.css
  let leaveTimer = null;

  // Replay the arrival flash (needed when the browser restores a page from its
  // back/forward cache: the page isn't reloaded, so CSS animations don't restart).
  function playArrival() {
    clearTimeout(leaveTimer);   // cancel a page change that was pending when we left
    leaveTimer = null;
    flash.classList.remove('leave');
    flash.style.animation = logo.style.animation = 'none';
    void flash.offsetWidth;     // force the browser to notice the reset
    flash.style.animation = logo.style.animation = '';
  }

  window.addEventListener('pageshow', (e) => { if (e.persisted) playArrival(); });

  document.querySelectorAll('a[data-go]').forEach((link) => {
    link.addEventListener('click', (e) => {
      // Ctrl/Cmd/Shift-click or middle-click: let the browser open a new tab or window as usual
      if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (leaveTimer) return;   // ignore double-clicks
      flash.classList.add('leave');
      leaveTimer = setTimeout(() => { window.location.href = link.href; }, LEAVE_MS);
    });
  });

  // ---------- Out-of-date page check ----------
  // GitHub Pages lets browsers reuse a saved copy of a page for 10 minutes, and Back/Forward can
  // restore a page from memory exactly as it was. After the site is updated, either can show an
  // old version. So: remember the HTML this page was built from, compare it with the live copy
  // (fetched without the browser cache) when the page opens or is restored, and reload if it changed.
  const pageUrl = location.href.split('#')[0];
  const RELOAD_KEY = 'conjure.staleReload:' + location.pathname;
  let shownHtml = null;   // the HTML this page was built from

  async function getHtml(cacheMode) {
    const r = await fetch(pageUrl, { cache: cacheMode });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.text();
  }

  // Short fingerprint of a page's HTML (FNV-1a), so we can remember which live version we reloaded for
  function fingerprint(text) {
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return (h >>> 0).toString(16) + ':' + text.length;
  }

  async function reloadIfOutdated() {
    if (location.protocol === 'file:') return;   // opened from disk: nothing to compare with
    try {
      if (shownHtml === null) shownHtml = await getHtml('force-cache');   // the copy this page was loaded from
      const live = await getHtml('no-store');
      if (live === shownHtml) return;
      // Guard against reload loops: stop if we already reloaded for this exact live version and the
      // page still differs, or if we've reloaded twice in the last 20 seconds.
      const fp = fingerprint(live);
      let memo = { fp: '', times: [] };
      try { memo = JSON.parse(sessionStorage.getItem(RELOAD_KEY)) || memo; } catch (e) { /* storage blocked or unreadable */ }
      const recent = (memo.times || []).filter(t => Date.now() - t < 20000);
      if (memo.fp === fp || recent.length >= 2) {
        console.warn('transition.js: this page still differs from the live copy after reloading; not reloading again.');
        return;
      }
      try { sessionStorage.setItem(RELOAD_KEY, JSON.stringify({ fp, times: [...recent, Date.now()] })); } catch (e) { /* storage blocked */ }
      location.reload();
    } catch (e) {
      console.warn(`transition.js: couldn't check for a newer version of this page (${e.message}).`);
    }
  }

  reloadIfOutdated();
  window.addEventListener('pageshow', (e) => { if (e.persisted) reloadIfOutdated(); });
})();
