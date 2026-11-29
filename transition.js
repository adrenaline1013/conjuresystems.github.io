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
})();
