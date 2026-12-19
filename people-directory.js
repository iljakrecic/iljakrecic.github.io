/* Filter and sort the static People directory without requiring a network or server. */
(() => {
  const panel = document.getElementById('people-controls');
  const table = document.getElementById('people-table');
  if (!panel || !table) return;
  const form = document.getElementById('people-filters');
  const search = document.getElementById('people-search');
  const topic = document.getElementById('people-topic');
  const field = document.getElementById('people-field');
  const nationality = document.getElementById('people-nationality');
  const status = document.getElementById('people-status');
  const mobileSort = document.getElementById('people-sort-mobile');
  const count = document.getElementById('people-count');
  const empty = document.getElementById('people-empty');
  const tbody = table.tBodies[0];
  const rows = Array.from(tbody.rows);
  const headers = Array.from(table.querySelectorAll('thead th[data-sort-column]'));
  const keys = new Set(headers.map(h => h.dataset.sortColumn));
  const collator = new Intl.Collator('en', {sensitivity:'base', numeric:true});
  const normalize = value => String(value).normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
  let sortKey = 'name', direction = 'asc';
  const filterContains = (row, attr, selection) => !selection || row.dataset[attr].split('|').includes(selection);
  const value = (row, key) => key === 'name' ? row.dataset.sortName : row.dataset[key];
  function compare(a, b) {
    const x = value(a, sortKey), y = value(b, sortKey);
    // Keep unavailable values at the end in both directions.
    if (!x || !y) {
      if (!x && !!y) return 1;
      if (!!x && !y) return -1;
    }
    const primary = sortKey === 'birth' || sortKey === 'death' ? Number(x) - Number(y) : collator.compare(x, y);
    const tie = collator.compare(a.dataset.sortName, b.dataset.sortName);
    return primary ? (direction === 'asc' ? primary : -primary) : tie;
  }
  function applyFilters() {
    const terms = normalize(search.value).split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const row of rows) {
      const match = terms.every(term => normalize(row.dataset.personName).includes(term))
        && filterContains(row, 'topics', topic.value)
        && filterContains(row, 'fields', field.value)
        && filterContains(row, 'nationalities', nationality.value)
        && (!status.value || row.dataset.status === status.value);
      row.hidden = !match;
      if (match) shown++;
    }
    count.textContent = shown === rows.length ? `${shown} people` : `${shown} of ${rows.length} people`;
    empty.hidden = shown !== 0;
    table.hidden = shown === 0;
  }
  function applySort(key, order) {
    if (!keys.has(key) || !['asc','desc'].includes(order)) return;
    sortKey = key; direction = order;
    tbody.append(...rows.slice().sort(compare));
    for (const header of headers) {
      const active = header.dataset.sortColumn === sortKey;
      header.removeAttribute('aria-sort');
      if (active) header.setAttribute('aria-sort', direction === 'asc' ? 'ascending' : 'descending');
      header.querySelector('.people-sort-indicator').textContent = active ? (direction === 'asc' ? ' ↑' : ' ↓') : '';
    }
    mobileSort.value = `${sortKey}:${direction}`;
  }
  function reset() {
    search.value = ''; topic.value = ''; field.value = ''; nationality.value = ''; status.value = '';
    applySort('name','asc'); applyFilters();
    search.focus();
  }
  form.addEventListener('submit', event => {event.preventDefault(); applyFilters();});
  form.addEventListener('reset', event => {event.preventDefault(); reset();});
  search.addEventListener('input', applyFilters);
  for (const select of [topic,field,nationality,status]) select.addEventListener('change', applyFilters);
  for (const header of headers) header.querySelector('button').addEventListener('click', () => {
    const key = header.dataset.sortColumn;
    applySort(key, key === sortKey && direction === 'asc' ? 'desc' : 'asc');
  });
  mobileSort.addEventListener('change', () => applySort(...mobileSort.value.split(':')));
  document.getElementById('people-empty-clear').addEventListener('click', reset);
  panel.hidden = false;
  applySort('name','asc');
  applyFilters();
})();
