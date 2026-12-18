// Mobile navigation and active section. Core content works even without JavaScript.
document.documentElement.classList.add('js');
const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('#navigation');
const links = [...nav.querySelectorAll('a')];
const header = document.querySelector('.site-header');
const homeHero = document.querySelector('#home.hero');
const topicGroup = nav.querySelector('.topics-nav');
const aboutGroup = nav.querySelector('.about-nav');
const aboutPopup = document.getElementById('about-nav-menu');
const aboutButton = aboutGroup.querySelector('.topic-dropdown-toggle');
const geoGroup = nav.querySelector('.topic-flyout');
const topicPopup = document.getElementById('topics-nav-menu');
const geoPopup = document.getElementById('geopolitics-nav-menu');
const topicButton = topicGroup.querySelector('.topic-dropdown-toggle');
const geoButton = geoGroup.querySelector('.topic-dropdown-toggle');
const desktopHover = window.matchMedia('(min-width: 1241px) and (hover: hover) and (pointer: fine)');
function setAboutOpen(open) {
  aboutPopup.hidden = !open;
  aboutButton.setAttribute('aria-expanded', String(open));
  if (open) setTopicsOpen(false);
}
function setGeoOpen(open) {
  geoPopup.hidden = !open;
  geoButton.setAttribute('aria-expanded', String(open));
}
function setTopicsOpen(open) {
  topicPopup.hidden = !open;
  topicButton.setAttribute('aria-expanded', String(open));
  if (!open) setGeoOpen(false);
  if (open && !aboutPopup.hidden) setAboutOpen(false);
}
aboutButton.addEventListener('click', () => setAboutOpen(aboutPopup.hidden));
topicButton.addEventListener('click', () => setTopicsOpen(topicPopup.hidden));
geoButton.addEventListener('click', () => setGeoOpen(geoPopup.hidden));
for (const [group, setOpen] of [[aboutGroup, setAboutOpen], [topicGroup, setTopicsOpen], [geoGroup, setGeoOpen]]) {
  group.addEventListener('pointerenter', () => { if (desktopHover.matches) setOpen(true); });
  group.addEventListener('pointerleave', () => {
    if (desktopHover.matches && !group.contains(document.activeElement)) setOpen(false);
  });
  group.addEventListener('focusout', event => {
    if (!group.contains(event.relatedTarget) && !group.matches(':hover')) setOpen(false);
  });
}
document.addEventListener('pointerdown', event => {
  if (!topicGroup.contains(event.target)) setTopicsOpen(false);
  if (!aboutGroup.contains(event.target)) setAboutOpen(false);
});
function revealTopicFromHash() {
  if (!document.querySelector('.topics-page, .interest-list') || !location.hash) return;
  const target = document.getElementById(location.hash.slice(1));
  if (!target || target.tagName !== 'DETAILS') return;
  for (let detail = target; detail; detail = detail.parentElement.closest('details')) detail.open = true;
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
  if (!open) { setTopicsOpen(false); setAboutOpen(false); }
  updateHeaderTheme();
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
links.forEach(link => link.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (!geoPopup.hidden) {
    setGeoOpen(false);
    geoButton.focus();
  } else if (!topicPopup.hidden) {
    setTopicsOpen(false);
    topicButton.focus();
  } else if (!aboutPopup.hidden) {
    setAboutOpen(false);
    aboutButton.focus();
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
