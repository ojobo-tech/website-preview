const ariSlug = name => name.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const ariEscape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);
const ariUrl = term => new URL(`ari/${ariSlug(term.name)}/`, document.baseURI).href;
const ariTidy = value => String(value || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const ariEveryday = [
  { terms: ['AI Readiness', 'AI Opportunity'], phrases: ['where do i start with ai', 'how do i start with ai', 'is my business ready for ai', 'where should we begin'] },
  { terms: ['AI Opportunity', 'AI Use Case', 'Use Case Prioritization'], phrases: ['where can ai help', 'what can ai do for my business', 'what should i use ai for', 'find ai opportunities'] },
  { terms: ['Workflow Redesign', 'Productivity Gain', 'Capacity Creation'], phrases: ['save time at work', 'automate my work', 'automate repetitive tasks', 'make my team more productive'] },
  { terms: ['AI Literacy', 'AI Enablement', 'Role-Based AI Training'], phrases: ['train my team', 'teach staff to use ai', 'help employees use ai', 'learn to use ai at work'] },
  { terms: ['Return on AI Investment', 'Value Realization'], phrases: ['is ai worth it', 'measure ai value', 'measure return from ai', 'ai return on investment'] },
  { terms: ['Revenue Enablement', 'Customer Experience'], phrases: ['grow revenue with ai', 'make more money with ai', 'use ai to grow my business'] },
  { terms: ['AI Policy', 'Human Review', 'AI Risk Appetite'], phrases: ['use ai safely', 'safe ai at work', 'rules for using ai'] },
  { terms: ['AI Implementation', 'AI Pilot', 'Proof of Concept'], phrases: ['put ai into practice', 'test ai in my business', 'start an ai pilot'] }
];
const ariDistance = (left, right, limit) => {
  if (Math.abs(left.length - right.length) > limit) return limit + 1;
  const rows = Array.from({ length: left.length + 1 }, () => Array(right.length + 1).fill(0));
  for (let i = 0; i <= left.length; i++) rows[i][0] = i;
  for (let j = 0; j <= right.length; j++) rows[0][j] = j;
  for (let i = 1; i <= left.length; i++) {
    let rowBest = limit + 1;
    for (let j = 1; j <= right.length; j++) {
      let value = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + (left[i - 1] === right[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && left[i - 1] === right[j - 2] && left[i - 2] === right[j - 1]) value = Math.min(value, rows[i - 2][j - 2] + 1);
      rows[i][j] = value;
      rowBest = Math.min(rowBest, value);
    }
    if (rowBest > limit) return limit + 1;
  }
  return rows[left.length][right.length];
};
const ariFuzzy = (query, name) => {
  const queryWords = query.split(' ');
  const nameWords = name.split(' ');
  if (query.length < 4 || query.length > 40) return false;
  const allowed = word => word.length >= 7 ? 2 : word.length >= 4 ? 1 : 0;
  if (ariDistance(query, name, query.length >= 7 ? 2 : 1) <= (query.length >= 7 ? 2 : 1)) return true;
  return queryWords.every(word => nameWords.some(candidate => word === candidate || (word.length >= 4 && ariDistance(word, candidate, allowed(word)) <= allowed(word))));
};
const ariRank = (term, query) => {
  const name = ariTidy(term.name);
  const aliases = (term.aliases || []).map(ariTidy);
  if (name === query || aliases.includes(query)) return 0;
  if (name.startsWith(query)) return 1;
  if (aliases.some(alias => alias.startsWith(query))) return 2;
  if (name.split(' ').some(word => word.startsWith(query))) return 3;
  if (name.includes(query) || aliases.some(alias => alias.includes(query))) return 4;
  if (query.length >= 5 && ariEveryday.some(group => group.terms.includes(term.name) && group.phrases.some(phrase => phrase === query || query.includes(phrase) || phrase.includes(query)))) return 5;
  if (query.length >= 3 && ariTidy([term.plain, term.technical, term.leadership].join(' ')).includes(query)) return 6;
  if (ariFuzzy(query, name) || aliases.some(alias => ariFuzzy(query, alias))) return 7;
  return Infinity;
};
const ariRanked = (terms, value) => {
  const query = ariTidy(value);
  if (!query) return [];
  const featured = ['AI Readiness', 'AI Adoption', 'AI Enablement', 'AI Strategy', 'AI Transformation', 'AI Use Case'];
  return terms.map(term => ({ term, rank: ariRank(term, query) })).filter(entry => entry.rank !== Infinity).sort((a, b) => a.rank - b.rank || ((query === 'ai' && featured.includes(a.term.name) ? featured.indexOf(a.term.name) : 999) - (query === 'ai' && featured.includes(b.term.name) ? featured.indexOf(b.term.name) : 999)) || a.term.name.localeCompare(b.term.name));
};
const ariAlternatives = (terms, value) => {
  const query = ariTidy(value);
  const suggestions = [];
  if (query.length >= 4 && query.length <= 40) {
    const queryWords = query.split(' ').filter(word => word.length >= 4);
    for (const term of terms) {
      const candidates = [ariTidy(term.name), ...(term.aliases || []).map(ariTidy)];
      const distance = Math.min(...candidates.map(name => Math.min(ariDistance(query, name, 4), ...(queryWords.length === 1 && query.split(' ').length <= 2 ? name.split(' ').map(part => ariDistance(queryWords[0], part, 3)) : []))));
      if (distance <= 3) suggestions.push({ term, distance });
    }
  }
  const preferred = ['AI Adoption', 'AI Readiness', 'AI Opportunity', 'Workflow Redesign'];
  suggestions.sort((a, b) => a.distance - b.distance || (preferred.includes(a.term.name) ? preferred.indexOf(a.term.name) : 99) - (preferred.includes(b.term.name) ? preferred.indexOf(b.term.name) : 99) || a.term.name.localeCompare(b.term.name));
  const close = suggestions.slice(0, 3).map(entry => entry.term);
  if (close.length) return { label: 'Did you mean one of these?', terms: close };
  return { label: 'Popular places to start', terms: ['AI Readiness', 'AI Opportunity', 'Workflow Redesign'].map(name => terms.find(term => term.name === name)).filter(Boolean) };
};

const searchInput = document.querySelector('#ari-search');
if (searchInput) {
  const results = document.querySelector('#ari-results');
  const status = document.querySelector('#ari-status');
  const categories = document.querySelector('#ari-categories');
  const more = document.querySelector('#ari-more');
  const clear = document.querySelector('#ari-clear');
  const sort = document.querySelector('#ari-sort');
  const random = document.querySelector('#ari-random');
  const suggestions = document.querySelector('#ari-suggestions');
  const suggestionStatus = document.querySelector('#ari-suggestion-status');
  const paths = {
    value: ['Business Outcome', 'AI Opportunity', 'AI Use Case', 'Use Case Prioritization', 'Use Case Scoring', 'Value Hypothesis', 'Return on AI Investment', 'Value Realization'],
    adoption: ['AI Readiness', 'AI Literacy', 'AI Enablement', 'Role-Based AI Training', 'Change Management', 'AI Adoption', 'Adoption Rate', 'AI Maturity'],
    delivery: ['Workflow Mapping', 'Workflow Redesign', 'AI Pilot', 'Pilot Success Criteria', 'AI Implementation', 'AI Integration', 'Human Review', 'Scaling AI']
  };
  let terms = [];
  let category = 'All subjects';
  let path = null;
  let shown = 24;
  let suggested = [];
  let activeSuggestion = -1;
  const params = new URLSearchParams(location.search);
  searchInput.value = params.get('q') || '';
  path = !searchInput.value && Object.hasOwn(paths, params.get('path')) ? params.get('path') : null;
  const excerpt = text => { const clean = String(text || '').trim(); return clean.length > 155 ? `${clean.slice(0, 152).trimEnd()}…` : clean; };
  const card = term => `<a class="ari-card" href="${ariUrl(term)}"><span class="ari-card-category">${ariEscape(term.category)}</span><h3>${ariEscape(term.name)}</h3><p>${ariEscape(excerpt(term.plain))}</p><span class="ari-card-action">Explore this term</span></a>`;
  const updateUrl = () => {
    const next = new URL(location.href);
    const q = searchInput.value.trim();
    if (q) next.searchParams.set('q', q); else next.searchParams.delete('q');
    if (category !== 'All subjects') next.searchParams.set('subject', category); else next.searchParams.delete('subject');
    if (path) next.searchParams.set('path', path); else next.searchParams.delete('path');
    history.replaceState(null, '', next.pathname + next.search + next.hash);
  };
  const closeSuggestions = () => {
    suggestions.hidden = true;
    suggestions.innerHTML = '';
    suggested = [];
    activeSuggestion = -1;
    searchInput.setAttribute('aria-expanded', 'false');
    searchInput.removeAttribute('aria-activedescendant');
    suggestionStatus.textContent = '';
  };
  const selectSuggestion = index => {
    activeSuggestion = index;
    for (const [position, option] of [...suggestions.children].entries()) option.setAttribute('aria-selected', String(position === index));
    if (index >= 0) searchInput.setAttribute('aria-activedescendant', `ari-suggestion-${index}`);
    else searchInput.removeAttribute('aria-activedescendant');
  };
  const showSuggestions = () => {
    const query = ariTidy(searchInput.value);
    if (!query || !terms.length) { closeSuggestions(); return; }
    suggested = ariRanked(terms, query).filter(entry => entry.rank < 8).slice(0, 6).map(entry => entry.term);
    if (!suggested.length) { closeSuggestions(); return; }
    suggestions.innerHTML = suggested.map((term, index) => `<li id="ari-suggestion-${index}" role="option" aria-selected="false" data-index="${index}"><span>${ariEscape(term.name)}</span><small>${ariEscape(term.category)}</small></li>`).join('');
    suggestions.hidden = false;
    searchInput.setAttribute('aria-expanded', 'true');
    activeSuggestion = -1;
    searchInput.removeAttribute('aria-activedescendant');
    suggestionStatus.textContent = `${suggested.length} suggested ${suggested.length === 1 ? 'term' : 'terms'} available. Use arrow keys to choose one.`;
  };
  const syncPath = () => {
    for (const link of document.querySelectorAll('[data-ari-path]')) {
      if (link.dataset.ariPath === path) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  };
  const render = () => {
    const query = ariTidy(searchInput.value.trim());
    let matches = path ? paths[path].map(name => terms.find(term => term.name === name)).filter(Boolean) : query ? ariRanked(terms, query).map(entry => entry.term) : [...terms];
    if (category !== 'All subjects') matches = matches.filter(term => term.category === category);
    if (sort.value === 'za') matches.sort((a, b) => b.name.localeCompare(a.name));
    if (sort.value === 'az' || (!path && !query)) matches.sort((a, b) => a.name.localeCompare(b.name));
    status.textContent = path ? `${matches.length} terms to explore for “${document.querySelector(`[data-ari-path="${path}"] strong`).textContent}”` : `${matches.length} ${matches.length === 1 ? 'term' : 'terms'}${category === 'All subjects' ? '' : ` in ${category}`}${query ? ` matching “${searchInput.value.trim()}”` : ''}`;
    if (matches.length) results.innerHTML = matches.slice(0, shown).map(card).join('');
    else {
      const allMatches = query ? ariRanked(terms, query).map(entry => entry.term) : [];
      const alternative = category !== 'All subjects' && allMatches.length ? { label: 'Matching terms in other subjects', terms: allMatches.slice(0, 3) } : ariAlternatives(terms, query);
      results.innerHTML = `<div class="ari-empty"><h3>No match in this view.</h3><p>${category !== 'All subjects' && allMatches.length ? 'Your search has results in other subjects.' : 'Try a shorter search or explore one of these terms.'}</p><div class="ari-empty-suggestions"><strong>${alternative.label}</strong><div>${alternative.terms.map(term => `<a href="${ariUrl(term)}">${ariEscape(term.name)}</a>`).join('')}</div></div>${category !== 'All subjects' && allMatches.length ? '<button type="button" id="ari-all-subjects">Search all subjects</button>' : ''}<button type="button" id="ari-reset">Show all terms</button></div>`;
    }
    more.hidden = shown >= matches.length;
    clear.hidden = !searchInput.value;
    syncPath();
    updateUrl();
  };
  const selectCategory = value => {
    category = value;
    path = null;
    closeSuggestions();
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
      category = names.includes(requested) ? requested : 'All subjects';
      for (const button of categories.querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.category === category));
      render();
    })
    .catch(() => { status.textContent = 'The dictionary could not load. Please refresh this page.'; });
  searchInput.addEventListener('input', () => { path = null; shown = 24; render(); showSuggestions(); });
  searchInput.addEventListener('focus', showSuggestions);
  searchInput.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); closeSuggestions(); return; }
    if (event.key === 'Tab') { closeSuggestions(); return; }
    if (!suggested.length) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      selectSuggestion(event.key === 'ArrowDown' ? (activeSuggestion + 1) % suggested.length : (activeSuggestion <= 0 ? suggested.length - 1 : activeSuggestion - 1));
    } else if (event.key === 'Enter' && activeSuggestion >= 0) {
      event.preventDefault();
      location.href = ariUrl(suggested[activeSuggestion]);
    }
  });
  suggestions.addEventListener('mousedown', event => event.preventDefault());
  suggestions.addEventListener('click', event => { const option = event.target.closest('[data-index]'); if (option && suggested[Number(option.dataset.index)]) location.href = ariUrl(suggested[Number(option.dataset.index)]); });
  searchInput.addEventListener('blur', () => setTimeout(closeSuggestions, 100));
  document.querySelectorAll('[data-ari-path]').forEach(link => link.addEventListener('click', event => {
    event.preventDefault();
    path = link.dataset.ariPath;
    searchInput.value = '';
    category = 'All subjects';
    for (const button of categories.querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.category === category));
    shown = 24;
    closeSuggestions();
    render();
    document.querySelector('#explore').scrollIntoView({ behavior: 'smooth' });
  }));
  clear.addEventListener('click', () => { searchInput.value = ''; searchInput.focus(); shown = 24; closeSuggestions(); render(); });
  results.addEventListener('click', event => { if (event.target.closest('#ari-all-subjects')) selectCategory('All subjects'); if (event.target.closest('#ari-reset')) { searchInput.value = ''; category = 'All subjects'; path = null; selectCategory('All subjects'); searchInput.focus(); } });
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
