// Show a floating return control after scrolling one viewport into an open accordion.
(() => {
  const sections = [];
  const header = document.querySelector('.site-header');
  const headerHeight = () => header ? header.getBoundingClientRect().height : 0;
  let frame = null;
  let activeSection = null;
  function refresh() {
    frame = null;
    const topInset = headerHeight();
    const readingLine = topInset + 12;
    const viewportLength = Math.max(0, window.innerHeight - topInset);
    let next = null;
    // The entries are in document order, so an eligible nested section replaces its parent.
    for (const section of sections) {
      const {detail, summary} = section;
      if (!detail.open || !summary.getClientRects().length) continue;
      const headingTop = summary.getBoundingClientRect().top;
      const sectionBottom = detail.getBoundingClientRect().bottom;
      if (viewportLength > 0 && headingTop <= readingLine - viewportLength && sectionBottom > readingLine) next = section;
    }
    activeSection = next;
    button.hidden = !next;
    if (next) label.textContent = 'Back to ' + next.title;
  }
  function scheduleRefresh() {
    if (frame === null) frame = requestAnimationFrame(refresh);
  }
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(scheduleRefresh) : null;
  if (observer && header) observer.observe(header);
  for (const detail of document.querySelectorAll('details.topic-area, details.topic-subitem')) {
    const summary = detail.querySelector(':scope > summary');
    const content = detail.lastElementChild;
    if (!summary || !content || content === summary) continue;
    sections.push({detail, summary, title: summary.textContent.trim()});
    detail.addEventListener('toggle', scheduleRefresh);
    if (observer) {
      observer.observe(summary);
      observer.observe(content);
    }
  }
  if (!sections.length) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'accordion-return';
  button.hidden = true;
  const label = document.createElement('span');
  label.className = 'accordion-return-label';
  const arrow = document.createElement('span');
  arrow.className = 'accordion-return-arrow';
  arrow.setAttribute('aria-hidden', 'true');
  arrow.textContent = '↑';
  button.append(label, arrow);
  document.body.append(button);
  button.addEventListener('click', () => {
    if (!activeSection) return;
    const {summary} = activeSection;
    summary.focus({preventScroll: true});
    const top = window.scrollY + summary.getBoundingClientRect().top - headerHeight() - 12;
    window.scrollTo({top: Math.max(0, top), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  });
  window.addEventListener('scroll', scheduleRefresh, {passive: true});
  window.addEventListener('resize', scheduleRefresh);
  window.addEventListener('pageshow', scheduleRefresh);
  window.addEventListener('load', scheduleRefresh);
  document.addEventListener('load', scheduleRefresh, true);
  scheduleRefresh();
})();
