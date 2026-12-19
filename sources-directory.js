/* Filter the static Sources repository; the full list remains available without JS. */
(() => {
  const panel = document.getElementById('sources-controls');
  const list = document.getElementById('sources-list');
  if (!panel || !list) return;
  const form = document.getElementById('sources-filters');
  const search = document.getElementById('sources-search');
  const count = document.getElementById('sources-count');
  const empty = document.getElementById('sources-empty');
  const rows = [...list.querySelectorAll('li[data-source-id]')];
  const dimensions = ['type', 'topic', 'field', 'geography', 'author'];
  const controls = Object.fromEntries(dimensions.map(key => [key, document.getElementById('sources-' + key)]));
  const normalize = value => String(value).normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
  const searchText = new Map(rows.map(row => [row, normalize(row.dataset.search)]));
  const available = (select, value) => [...select.options].some(option => option.value === value);
  function restoreFromUrl() {
    const params = new URLSearchParams(window.location.search);
    search.value = params.get('q') || '';
    for (const key of dimensions) {
      const value = params.get(key) || '';
      controls[key].value = available(controls[key], value) ? value : '';
    }
  }
  function updateUrl() {
    // Shareable filters on the deployed site; local file previews still work without modifying their URL.
    if (!['http:', 'https:'].includes(window.location.protocol)) return;
    try {
      const url = new URL(window.location.href);
      for (const [key, value] of [['q', search.value.trim()], ...dimensions.map(key => [key, controls[key].value])]) {
        if (value) url.searchParams.set(key, value);
        else url.searchParams.delete(key);
      }
      window.history.replaceState(window.history.state, '', url.href);
    } catch { /* Filtering remains available if browser history access is restricted. */ }
  }
  function applyFilters(writeUrl = true) {
    const terms = normalize(search.value).split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const row of rows) {
      const match = terms.every(term => searchText.get(row).includes(term))
        && dimensions.every(key => !controls[key].value || (row.dataset[key] || '').split('|').includes(controls[key].value));
      row.hidden = !match;
      if (match) shown++;
    }
    count.textContent = shown === rows.length ? `${shown} sources` : `${shown} of ${rows.length} sources`;
    empty.hidden = shown !== 0;
    list.hidden = shown === 0;
    if (writeUrl) updateUrl();
  }
  function reset() {
    search.value = '';
    for (const key of dimensions) controls[key].value = '';
    applyFilters();
    search.focus();
  }
  form.addEventListener('submit', event => { event.preventDefault(); applyFilters(); });
  form.addEventListener('reset', event => { event.preventDefault(); reset(); });
  search.addEventListener('input', () => applyFilters());
  for (const key of dimensions) controls[key].addEventListener('change', () => applyFilters());
  document.getElementById('sources-empty-clear').addEventListener('click', reset);
  window.addEventListener('popstate', () => { restoreFromUrl(); applyFilters(false); });
  restoreFromUrl();
  panel.hidden = false;
  applyFilters(false);
})();
