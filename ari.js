const ariSlug = name => name.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const ariEscape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);
const ariUrl = term => new URL(`ari/${ariSlug(term.name)}/`, document.baseURI).href;

const searchInput = document.querySelector('#ari-search');
if (searchInput) {
  const results = document.querySelector('#ari-results');
  const status = document.querySelector('#ari-status');
  const categories = document.querySelector('#ari-categories');
  const more = document.querySelector('#ari-more');
  const clear = document.querySelector('#ari-clear');
  const sort = document.querySelector('#ari-sort');
  const random = document.querySelector('#ari-random');
  let terms = [];
  let category = 'All subjects';
  let shown = 24;
  const params = new URLSearchParams(location.search);
  searchInput.value = params.get('q') || '';
  const tidy = text => String(text || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const excerpt = text => { const clean = String(text || '').trim(); return clean.length > 155 ? `${clean.slice(0, 152).trimEnd()}…` : clean; };
  const card = term => `<a class="ari-card" href="${ariUrl(term)}"><span class="ari-card-category">${ariEscape(term.category)}</span><h3>${ariEscape(term.name)}</h3><p>${ariEscape(excerpt(term.plain))}</p><span class="ari-card-action">Explore this term</span></a>`;
  const updateUrl = () => {
    const next = new URL(location.href);
    const q = searchInput.value.trim();
    if (q) next.searchParams.set('q', q); else next.searchParams.delete('q');
    if (category !== 'All subjects') next.searchParams.set('subject', category); else next.searchParams.delete('subject');
    history.replaceState(null, '', next.pathname + next.search + next.hash);
  };
  const render = () => {
    const query = tidy(searchInput.value.trim());
    let matches = terms.filter(term => (category === 'All subjects' || term.category === category) && (!query || tidy([term.name, term.category, term.plain, term.technical, term.leadership, ...(term.aliases || [])].join(' ')).includes(query)));
    const score = term => { const name = tidy(term.name); const aliases = tidy((term.aliases || []).join(' ')); return name === query ? 0 : name.startsWith(query) ? 1 : name.includes(query) ? 2 : aliases.includes(query) ? 3 : tidy(term.plain).includes(query) ? 4 : tidy(term.technical).includes(query) ? 5 : 6; };
    matches.sort((a,b) => sort.value === 'za' ? b.name.localeCompare(a.name) : sort.value === 'az' || !query ? a.name.localeCompare(b.name) : score(a) - score(b) || a.name.localeCompare(b.name));
    status.textContent = `${matches.length} ${matches.length === 1 ? 'term' : 'terms'}${category === 'All subjects' ? '' : ` in ${category}`}${query ? ` matching “${searchInput.value.trim()}”` : ''}`;
    results.innerHTML = matches.length ? matches.slice(0, shown).map(card).join('') : `<div class="ari-empty"><h3>No match yet.</h3><p>Try a broader word or choose another subject.</p></div>`;
    more.hidden = shown >= matches.length;
    clear.hidden = !searchInput.value;
    updateUrl();
  };
  const selectCategory = value => {
    category = value;
    shown = 24;
    for (const button of categories.querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.category === value));
    render();
  };
  const readTerms = path => fetch(new URL(path, document.baseURI)).then(response => { if (!response.ok) throw new Error('Dictionary unavailable'); return response.json(); });
  Promise.all([readTerms('assets/ari-terms.json'), readTerms('assets/ari-business-terms.json')])
    .then(([core, pack]) => {
      if (!Array.isArray(core) || core.length !== 471 || !Array.isArray(pack.terms) || pack.terms.length !== 60 || !pack.categoryOverrides) throw new Error('Dictionary incomplete');
      terms = [...core.map(term => ({ ...term, category: pack.categoryOverrides[term.name] || term.category, ...(pack.definitionOverrides?.[term.name] || {}) })), ...pack.terms];
      const names = ['All subjects', ...new Set(terms.map(term => term.category))];
      categories.innerHTML = names.map(name => `<button type="button" data-category="${ariEscape(name)}" aria-pressed="false">${ariEscape(name)}</button>`).join('');
      categories.addEventListener('click', event => { const button = event.target.closest('button[data-category]'); if (button) selectCategory(button.dataset.category); });
      const requested = params.get('subject');
      selectCategory(names.includes(requested) ? requested : 'All subjects');
    })
    .catch(() => { status.textContent = 'The dictionary could not load. Please refresh this page.'; });
  searchInput.addEventListener('input', () => { shown = 24; render(); });
  clear.addEventListener('click', () => { searchInput.value = ''; searchInput.focus(); shown = 24; render(); });
  sort.addEventListener('change', render);
  more.addEventListener('click', () => { shown += 24; render(); });
  random.addEventListener('click', () => { if (terms.length) location.href = ariUrl(terms[Math.floor(Math.random() * terms.length)]); });
}

const lensControls = document.querySelector('#ari-lens-controls');
if (lensControls) {
  const title = document.querySelector('#ari-definition-title');
  const body = document.querySelector('#ari-definition-body');
  const lensNames = { plain: 'Plain English', technical: 'Technical', leadership: 'Leadership' };
  const definitions = JSON.parse(document.querySelector('#ari-definitions').textContent);
  const choose = lens => {
    if (!Object.hasOwn(definitions, lens)) return;
    for (const button of lensControls.querySelectorAll('button')) button.setAttribute('aria-selected', String(button.dataset.lens === lens));
    title.textContent = lensNames[lens];
    body.textContent = definitions[lens];
    const next = new URL(location.href); next.searchParams.set('lens', lens); history.replaceState(null, '', next.pathname + next.search + next.hash);
  };
  lensControls.addEventListener('click', event => { const button = event.target.closest('button[data-lens]'); if (button) choose(button.dataset.lens); });
  lensControls.addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    const buttons = [...lensControls.querySelectorAll('button')];
    const current = buttons.findIndex(button => button.getAttribute('aria-selected') === 'true');
    const next = buttons[(current + (event.key === 'ArrowRight' ? 1 : buttons.length - 1)) % buttons.length];
    next.focus(); choose(next.dataset.lens); event.preventDefault();
  });
  choose(new URLSearchParams(location.search).get('lens') || 'plain');
  const copy = document.querySelector('#ari-copy');
  copy?.addEventListener('click', async () => {
    const notice = document.querySelector('#ari-copy-status');
    try { await navigator.clipboard.writeText(location.href); notice.textContent = 'Link copied.'; }
    catch { notice.textContent = 'Copy the page address from your browser.'; }
  });
}
