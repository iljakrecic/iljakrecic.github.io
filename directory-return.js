// Offer the same floating return control used by long accordions on the People directory.
(() => {
  const title = document.querySelector('.people-directory h1');
  const button = document.querySelector('#directory-return');
  if (!title || !button) return;
  let frame = null;
  function refresh() {
    frame = null;
    button.hidden = window.scrollY < Math.min(400, window.innerHeight * 0.6);
  }
  function scheduleRefresh() {
    if (frame === null) frame = requestAnimationFrame(refresh);
  }
  button.addEventListener('click', () => {
    title.focus({preventScroll: true});
    window.scrollTo({top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  });
  window.addEventListener('scroll', scheduleRefresh, {passive: true});
  window.addEventListener('resize', scheduleRefresh);
  window.addEventListener('pageshow', scheduleRefresh);
  refresh();
})();
