// Responsive navigation and active section. Core content works without JavaScript.
document.documentElement.classList.add('js');
const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('#navigation');
const links = [...nav.querySelectorAll('a')];
const header = document.querySelector('.site-header');
const homeHero = document.querySelector('#home.hero');
const desktopHover = window.matchMedia('(min-width: 1241px) and (hover: hover) and (pointer: fine)');
const groups = [...nav.querySelectorAll('[data-nav-group]')].map(element => {
  const button = element.querySelector(':scope > button[aria-controls], :scope > .topics-nav-row > button[aria-controls], :scope > .topic-flyout-row > button[aria-controls]');
  return {element, button, panel: document.getElementById(button.getAttribute('aria-controls')), top: element.hasAttribute('data-hover')};
});
const topGroups = groups.filter(group => group.top);
function setOpen(group, open) {
  group.panel.hidden = !open;
  group.hoverOpened = false;
  group.button.setAttribute('aria-expanded', String(open));
  if (!open) {
    for (const child of groups) {
      if (child !== group && group.element.contains(child.element)) {
        child.panel.hidden = true;
        child.button.setAttribute('aria-expanded', 'false');
      }
    }
  } else if (group.top) {
    for (const other of topGroups) if (other !== group) setOpen(other, false);
  }
}
for (const group of groups) {
  setOpen(group, false);
  group.button.addEventListener('click', () => {
    if (group.hoverOpened && !group.panel.hidden) { group.hoverOpened = false; return; }
    setOpen(group, group.panel.hidden);
  });
  if (group.top) {
    group.element.addEventListener('pointerenter', event => {
      if (desktopHover.matches && event.pointerType !== 'touch' && group.panel.hidden) {
        setOpen(group, true);
        group.hoverOpened = true;
      }
    });
    group.element.addEventListener('pointerleave', () => {
      if (desktopHover.matches && !group.element.contains(document.activeElement)) setOpen(group, false);
    });
    group.element.addEventListener('focusout', event => {
      if (!group.element.contains(event.relatedTarget) && !(desktopHover.matches && group.element.matches(':hover'))) setOpen(group, false);
    });
  }
}
document.addEventListener('pointerdown', event => {
  for (const group of topGroups) if (!group.element.contains(event.target)) setOpen(group, false);
});
// Local file previews need the index filename; published URLs remain clean.
if (location.protocol === 'file:') {
  for (const link of document.querySelectorAll('a[href]')) {
    const href = link.getAttribute('href');
    if (/^(?![a-z][a-z0-9+.-]*:|\/\/|#)[^?#]+\/(?:#.*)?$/i.test(href)) {
      link.setAttribute('href', href.replace(/\/(#.*)?$/, '/index.html$1'));
    }
  }
}
function revealTopicFromHash() {
  if (!document.querySelector('.topics-page, .interest-list') || !location.hash) return;
  let id;
  try { id = decodeURIComponent(location.hash.slice(1)); } catch (_) { return; }
  const target = document.getElementById(id);
  if (!target) return;
  let detail = target.closest('details');
  if (!detail) return;
  for (; detail; detail = detail.parentElement.closest('details')) detail.open = true;
  requestAnimationFrame(() => target.scrollIntoView({block: 'start'}));
}
window.addEventListener('hashchange', revealTopicFromHash);
window.addEventListener('pageshow', revealTopicFromHash);
function updateHeaderTheme() {
  const overlapsHero = homeHero && homeHero.getBoundingClientRect().bottom > header.getBoundingClientRect().bottom;
  header.classList.toggle('is-hero', Boolean(overlapsHero));
}
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  nav.classList.toggle('is-open', open);
  if (!open) for (const group of topGroups) setOpen(group, false);
  updateHeaderTheme();
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
links.forEach(link => link.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const openGroup = [...groups].reverse().find(group => !group.panel.hidden);
  if (openGroup) {
    setOpen(openGroup, false);
    openGroup.button.focus();
  } else if (menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});
function updateActiveSection() {
  const localLinks = links.filter(link => link.getAttribute('href').startsWith('#'));
  if (!localLinks.length) return;
  let current = 'home';
  localLinks.forEach(link => {
    const section = document.getElementById(link.hash.slice(1));
    if (section && section.getBoundingClientRect().top <= window.innerHeight * .42) current = section.id;
  });
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = 'contact';
  localLinks.forEach(link => {
    if (link.hash === '#' + current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  const work = topGroups.find(group => group.element.classList.contains('work-nav'));
  if (current === 'projects' || current === 'media') work.button.setAttribute('data-current', 'true');
  else work.button.removeAttribute('data-current');
}
function updatePageState() {
  updateHeaderTheme();
  updateActiveSection();
}
window.addEventListener('scroll', updatePageState, {passive: true});
window.addEventListener('resize', updatePageState);
window.addEventListener('pageshow', updatePageState);
updatePageState();
revealTopicFromHash();
document.querySelector('#year').textContent = new Date().getFullYear();
