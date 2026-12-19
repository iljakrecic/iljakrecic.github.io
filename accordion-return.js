// Floating return control for long ordinary sections and open accordions.
(() => {
  const sections = [];
  const header = document.querySelector('.site-header');
  const headerHeight = () => header ? header.getBoundingClientRect().height : 0;
  let frame = null;
  let activeSection = null;
  let button, label;
  function refresh() {
    frame = null;
    const readingLine = headerHeight() + 12;
    const viewportLength = Math.max(0, window.innerHeight - headerHeight());
    let next = null;
    // Prefer the deepest currently visible long section (headings sorted in document order).
    for (const section of sections) {
      const {element, heading, accordion} = section;
      if ((accordion && !element.open) || !heading.getClientRects().length) continue;
      const headingTop = heading.getBoundingClientRect().top;
      const sectionBottom = element.getBoundingClientRect().bottom;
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
  for (const element of document.querySelectorAll('main details.topic-area, main details.topic-subitem, main section.profile-section, main > section, main .topic-article-body > section')) {
    const accordion = element.tagName === 'DETAILS';
    const heading = element.querySelector(accordion ? ':scope > summary' : ':scope > h2, :scope > h3, :scope > .section-heading > h2');
    if (!heading || !heading.textContent.trim()) continue;
    sections.push({element, heading, accordion, title:heading.textContent.trim()});
    if (accordion) element.addEventListener('toggle', scheduleRefresh);
    else if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex','-1');
    if (observer) { observer.observe(heading); observer.observe(element); }
  }
  if (!sections.length) return;
  button = document.createElement('button');
  button.type = 'button';
  button.className = 'accordion-return';
  button.hidden = true;
  label = document.createElement('span');
  label.className = 'accordion-return-label';
  const arrow = document.createElement('span');
  arrow.className = 'accordion-return-arrow';
  arrow.setAttribute('aria-hidden','true');
  arrow.textContent = '↑';
  button.append(label,arrow);
  document.body.append(button);
  button.addEventListener('click', () => {
    if (!activeSection) return;
    const {heading} = activeSection;
    heading.focus({preventScroll:true});
    const top = window.scrollY + heading.getBoundingClientRect().top - headerHeight() - 12;
    window.scrollTo({top:Math.max(0,top),behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  });
  window.addEventListener('scroll',scheduleRefresh,{passive:true});
  window.addEventListener('resize',scheduleRefresh);
  window.addEventListener('pageshow',scheduleRefresh);
  window.addEventListener('load',scheduleRefresh);
  document.addEventListener('load',scheduleRefresh,true);
  scheduleRefresh();
})();
