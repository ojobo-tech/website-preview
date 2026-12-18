import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access, copyFile, mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';
import { renderEditablePage } from '../scripts/render-page-content.mjs';
import { eventDateRange, renderListContent } from '../scripts/render-list-content.mjs';

const root = resolve(import.meta.dirname, '..');
const read = file => readFile(join(root, file), 'utf8');
const data = JSON.parse(await read('content/site-content.json'));

test('Ari publishes the complete dictionary with distinct, crawlable term pages', async () => {
  const core = JSON.parse(await read('assets/ari-terms.json'));
  const pack = JSON.parse(await read('assets/ari-business-terms.json'));
  const terms = [...core.map(term => ({ ...term, category: pack.categoryOverrides[term.name] || term.category, ...(pack.definitionOverrides?.[term.name] || {}) })), ...pack.terms];
  assert.equal(core.length, 471);
  assert.equal(pack.terms.length, 60);
  assert.equal(Object.keys(pack.relatedTerms).length, 60);
  assert.equal(terms.length, 531);
  assert.equal(new Set(terms.map(term => term.id)).size, terms.length);
  assert.equal(new Set(terms.map(term => term.name)).size, terms.length);
  assert.equal(new Set(terms.map(term => term.category)).size, 9);
  for (const term of terms) for (const lens of ['plain', 'technical', 'leadership']) assert.ok(term[lens]?.trim(), `${term.name} is missing ${lens}`);
  assert.equal(terms.filter(term => term.category === 'Business & Strategy').length, 64);
  assert.equal(terms.find(term => term.name === 'CrewAI').category, 'Tools & Organizations');
  assert.match(terms.find(term => term.name === 'EU AI Act').plain, /law that sets rules/);
  for (const slug of ['ai-enablement', 'workflow-redesign', 'ai-center-of-excellence', 'return-on-ai-investment']) {
    const page = await read(`dist/ari/${slug}/index.html`);
    assert.match(page, /aria-label="Explanation lens"/);
    assert.match(page, /Business &amp; Strategy/);
  }
  assert.match(await read('dist/ari/ai-enablement/index.html'), /href="\/ari\/ai-literacy\/"/);
  const sample = await read('dist/ari/ai-agents/index.html');
  assert.match(sample, /AI Agents/);
  assert.match(sample, /aria-label="Explanation lens"/);
  assert.match(sample, /Multi-Agent System/);
  assert.doesNotMatch(sample, /href="\/ari\/accuracy\/"/);
  assert.match(sample, /application\/ld\+json/);
  assert.match(await read('dist/resources/index.html'), /Ari: the AI dictionary/);
  if (process.env.SITE_PREVIEW !== 'true') {
    const sitemap = await read('dist/sitemap.xml');
    assert.match(sitemap, /\/ari\/ai-agents\//);
    assert.match(sitemap, /\/ari\/ai-enablement\//);
  }
});

test('Ari search offers accessible suggestions and each question path resolves to real terms', async () => {
  const html = await read('dist/ari/index.html');
  const script = await read('ari.js');
  const core = JSON.parse(await read('assets/ari-terms.json'));
  const pack = JSON.parse(await read('assets/ari-business-terms.json'));
  const names = new Set([...core, ...pack.terms].map(term => term.name));
  assert.match(html, /role="combobox"[^>]*aria-controls="ari-suggestions"/);
  assert.match(html, /id="ari-suggestions" role="listbox"/);
  for (const path of ['value', 'adoption', 'delivery']) assert.ok(html.includes(`data-ari-path="${path}"`));
  const pathBlock = script.match(/const paths = (\{[\s\S]*?\});/);
  assert.ok(pathBlock);
  const paths = runInNewContext(`(${pathBlock[1]})`);
  for (const terms of Object.values(paths)) {
    assert.ok(terms.length >= 6);
    for (const term of terms) assert.ok(names.has(term), `Missing Ari term: ${term}`);
  }
  assert.match(script, /aria-activedescendant/);
  assert.match(script, /event\.key === 'ArrowDown'/);
  assert.match(script, /event\.key === 'Enter'/);
});

test('Ari search prioritizes exact and alias matches, recovers typos, and offers alternatives', async () => {
  const script = (await read('ari.js')).split('const searchInput =')[0];
  const sandbox = {};
  runInNewContext(`${script}\nglobalThis.search = { rank: ariRanked, alternatives: ariAlternatives };`, sandbox);
  const core = JSON.parse(await read('assets/ari-terms.json'));
  const pack = JSON.parse(await read('assets/ari-business-terms.json'));
  const terms = [...core, ...pack.terms];
  const names = query => sandbox.search.rank(terms, query).slice(0, 4).map(result => result.term.name);
  assert.equal(names('AI Adoption')[0], 'AI Adoption');
  assert.equal(names('AI ROI')[0], 'Return on AI Investment');
  assert.equal(names('AI adoptin')[0], 'AI Adoption');
  assert.equal(names('workfow')[0], 'Workflow');
  assert.ok(names('train my team').includes('Role-Based AI Training'));
  assert.ok(names('where do I start with AI').includes('AI Readiness'));
  assert.ok(sandbox.search.alternatives(terms, 'adoptiomzz').terms.some(term => term.name === 'AI Adoption'));
  assert.equal(sandbox.search.alternatives(terms, 'zzzzquartz').label, 'Popular places to start');
});

test('content catalog has the editable collections and valid IDs', () => {
  assert.equal(data.version, 1);
  for (const kind of ['essays', 'projects', 'research', 'events', 'reading']) {
    assert.ok(Array.isArray(data[kind]));
    assert.equal(new Set(data[kind].map(item => item.id)).size, data[kind].length);
    for (const item of data[kind]) assert.match(item.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  }
});

test('generated browser feed contains published entries only', async () => {
  const sandbox = { window: {} };
  runInNewContext(await read('content/site-content.js'), sandbox);
  const feed = JSON.parse(JSON.stringify(sandbox.window.siteContent));
  assert.equal(feed.version, data.version);
  for (const kind of ['essays', 'projects', 'research', 'events', 'reading']) {
    assert.deepEqual(feed[kind], data[kind].filter(item => item.status === 'published'));
  }
});

test('the same portrait appears in the header and as a crawlable site icon', async () => {
  const rootPath = process.env.SITE_PREVIEW === 'true' ? '/website-preview/' : '/';
  const icon = `${rootPath}assets/ojobo-mark.jpg`;
  const shell = await read('site.js');
  assert.match(shell, /class="wordmark-photo" src="assets\/ojobo-mark\.jpg" alt=""/);
  await access(join(root, 'dist/assets/ojobo-mark.jpg'));
  for (const file of ['index.html', 'training.html', 'essay-five-stages-ai-maturity.html']) {
    assert.ok((await read(`dist/${file}`)).includes(`rel="icon" type="image/jpeg" sizes="512x512" href="${icon}"`), file);
  }
  assert.match(await read('dist/index.html'), /"image":"https:\/\/ojoboagboeje\.com\/assets\/ojobo-mark\.jpg"/);
});

test('all managed lists load the content renderer', async () => {
  for (const file of ['index.html', 'build.html', 'research.html', 'writing.html', 'reading.html']) {
    const html = await read(file);
    assert.match(html, /content\/site-content\.js/);
    assert.match(html, /content-render\.js/);
  }
});

test('homepage latest writing shows exactly three article cards', async () => {
  const html = await read('dist/index.html');
  const section = html.split('id="latest-writing"')[1].split('class="section-more"')[0];
  assert.equal((section.match(/class="editorial-card"/g) || []).length, 3);
  assert.doesNotMatch(section, /href="framework\.html"|href="research\.html"/);
  for (const essay of data.essays.filter(item => item.status === 'published' && item.featured).slice(0, 3)) {
    const file = essay.id === 'how-ai-actually-works' ? 'essay.html' : `essay-${essay.id}.html`;
    assert.ok(section.includes(`href="${process.env.SITE_PREVIEW === 'true' ? '/website-preview/' : '/'}${file.replace(/\.html$/, '')}/"`));
  }
});

test('transformation journey has six consistent stages and assessment links to the next one', async () => {
  const home = await read('dist/index.html');
  const framework = await read('dist/framework/index.html');
  const journey = home.split('class="section container transformation-path"')[1].split('</ol>')[0];
  assert.equal((journey.match(/<li>/g) || []).length, 6);
  for (const [index, name] of ['Define value', 'Find opportunities', 'Design the approach', 'Test in real work', 'Implement and enable', 'Measure and improve'].entries()) {
    assert.ok(journey.includes(name), name);
    assert.match(framework, new RegExp(`id="phase-${index + 1}"`));
    assert.ok(framework.includes(name), name);
  }
  const sandbox = { document: { querySelector: () => null }, window: { siteSettings: {} } };
  runInNewContext(`${await read('start-here.js')}\nquestions = routes[0].prompts.map((title, index) => ({ part: parts[Math.floor(index / 3)].id, title })); globalThis.check = calculate;`, sandbox);
  assert.equal(sandbox.check(Array(15).fill(0)).frameworkStage.number, 1);
  assert.equal(sandbox.check(Array(15).fill(4)).frameworkStage.number, 6);
  const needsPilot = Array(15).fill(4); needsPilot[7] = 1;
  assert.equal(sandbox.check(needsPilot).frameworkStage.number, 4);
  const script = await read('start-here.js');
  assert.match(script, /framework\.html#phase-\$\{assessment\.frameworkStage\.number\}/);
  assert.match(script, /ojoboagboeje\.com\/framework\/#phase-\$\{result\.frameworkStage\.number\}/);
});

test('homepage organization strip shows logos and names immediately before work with me', async () => {
  const html = await read('dist/index.html');
  const strip = html.split('class="home-connections"')[1].split('class="section container home-offers"')[0];
  assert.ok(html.indexOf('class="section container transformation-path"') < html.indexOf('class="home-connections"'));
  assert.ok(html.indexOf('class="home-connections"') < html.indexOf('class="section container home-offers"'));
  assert.match(strip, /TEAMS I HAVE WORKED WITH/);
  for (const name of ['Rutgers School of Business–Camden', 'Rutgers University Libraries', 'GIZ', 'World Bank', 'AAAS', 'NIPOST', 'Federal Ministry of Water Resources']) assert.ok(strip.includes(name));
  for (const logo of ['rutgers-camden-business.png', 'rutgers-libraries.svg', 'giz.webp', 'world-bank.webp', 'aaas.webp', 'nipost.png', 'fmwr.webp']) {
    assert.match(strip, new RegExp(`assets/logo-${logo.replace('.', '\\.')}`));
    await access(join(root, 'dist/assets', `logo-${logo}`));
  }
  assert.doesNotMatch(strip, /logo-rutgers\.webp|<span class="connection-name">Rutgers University<\/span>/);
  assert.doesNotMatch(strip, /connection-role|<a |Across my work|Organizations and forums|Project delivery|connection-note/);
  assert.match(strip, /class="connection-set" aria-hidden="true"/);
  assert.match(strip, /data-connection-toggle aria-pressed="false"/);
});

test('resources and writing provide real, navigable material', async () => {
  const resources = await read('dist/resources.html');
  const writing = await read('dist/writing.html');
  const sitemap = await read('dist/sitemap.xml');
  const shell = await read('site.js');
  assert.match(resources, /Find your AI starting point/);
  assert.match(resources, /The AI transformation framework/);
  assert.match(resources, /Ideas worth reading/);
  assert.match(sitemap, /\/resources\//);
  assert.match(shell, /\['resources', 'Resources', 'resources\.html'\]/);
  assert.equal((writing.match(/class="writing-row"/g) || []).length, data.essays.filter(item => item.status === 'published').length);
  assert.match(writing, /<time datetime="\d{4}-\d{2}-\d{2}">/);
  assert.match(writing, /Explore resources/);
});

test('contact questions follow the selected conversation', async () => {
  const html = await read('dist/contact.html');
  const script = await read('dist/contact.js');
  assert.match(html, /data-topic-intro/);
  assert.match(html, /data-message-label/);
  for (const topic of ['Training and enablement', 'Speaking', 'Build a solution', 'Employment opportunity \/ role']) assert.ok(script.includes(topic));
  assert.match(script, /topicSelect\?\.addEventListener\('change', updatePrompt\)/);
});

test('navigation and search keep clear routes to enquiries on small screens', async () => {
  const shell = await read('site.js');
  const search = await read('search.html');
  assert.match(shell, /class="mobile-nav-action" href="work-with-me\.html"/);
  assert.match(shell, /class="mobile-nav-action" href="contact\.html"/);
  assert.match(shell, /skip\.href = '#main-content'/);
  assert.match(shell, /'Popular starting points'/);
  assert.equal((search.match(/content\/site-content\.js/g) || []).length, 1);
  assert.match(search, /data-search-status[^>]*role="status"/);
});

test('offer and sharing copy give visitors a clear next action', async () => {
  const home = JSON.parse(await read('content/pages/home.json'));
  const work = JSON.parse(await read('content/pages/work.json'));
  const contact = JSON.parse(await read('content/pages/contact.json'));
  const shell = await read('site.js');
  assert.match(home.text_001, /Turn AI ambition into measurable value/);
  assert.match(home.text_002, /redesign work, build solutions, and develop the capability/);
  assert.match(work.text_007, /scope, deliverables, and measures of success/);
  assert.match(contact.text_003, /hiring for transformation or implementation.*exploring a collaboration/s);
  assert.match(shell, /Copy this page link/);
  assert.match(shell, /navigator\.clipboard\.writeText/);
});

test('15-question starting-point assessment provides five scores and a gated report', async () => {
  const home = await read('dist/index.html');
  const start = await read('dist/start-here.html');
  const script = await read('dist/start-here.js');
  const sitemap = await read('dist/sitemap.xml');
  const manifest = JSON.parse(await read('content/pages/manifest.json'));
  assert.match(home, /href="\/start-here\/"/);
  assert.match(start, /data-guide-root/);
  assert.match(start, /15 questions suited to your situation across five parts/);
  assert.match(start, /30, 60, and 90 days/);
  assert.doesNotMatch(start, /A quick orientation|What progress could look like|Your answers stay in this browser/);
  assert.match(start, /not a validated diagnostic/);
  assert.match(script, /data-route-form/);
  assert.match(script, /primary_goal/);
  for (const part of ['Awareness', 'Understanding', 'Evaluation', 'Adoption', 'Optimization']) assert.match(script, new RegExp(part));
  assert.match(script, /data-report-form/);
  assert.match(script, /data-print/);
  assert.match(script, /fetch\(endpoint/);
  assert.match(script, /response\.ok/);
  assert.doesNotMatch(script, /data-copy|clipboard\.writeText/);
  assert.match(sitemap, /\/start-here\//);
  assert.ok(manifest.some(page => page.filename === 'start-here.html'));
});

test('each audience gets 15 distinct questions and a tailored report with consistent scoring', async () => {
  const script = await read('start-here.js');
  const { routes, goals, calculate, reportMarkup, optionsFor, setQuestions } = runInNewContext(`${script}\n;({ routes, goals, calculate, reportMarkup, optionsFor, setQuestions: value => { questions = value; } })`, {
    document: { querySelector: () => null },
    window: { siteSettings: { contactFormEndpoint: 'https://formspree.io/f/xvkkkojw' } }
  });
  assert.equal(routes.length, 6);
  assert.equal(new Set(routes.flatMap(route => route.prompts)).size, 90);
  for (const route of routes) {
    assert.equal(route.prompts.length, 15, route.id);
    assert.equal(route.plan.length, 3, route.id);
    const answerSets = route.prompts.map((_, index) => optionsFor(route, index));
    assert.equal(new Set(answerSets.map(options => options.join('|'))).size, 15, route.id);
    assert.ok(answerSets.every(options => options.length === 5 && new Set(options).size === 5), route.id);
  }
  for (let index = 0; index < 15; index++) {
    assert.equal(new Set(routes.map(route => optionsFor(route, index).slice(2).join('|'))).size, routes.length, `Question ${index + 1} must describe different evidence by audience`);
  }
  setQuestions(routes[0].prompts.map((title, index) => ({ part: ['awareness', 'understanding', 'evaluation', 'adoption', 'optimization'][Math.floor(index / 3)], title })));
  assert.equal(calculate(Array(15).fill(0)).overall, 0);
  assert.equal(calculate(Array(15).fill(2)).overall, 50);
  assert.equal(calculate(Array(15).fill(4)).overall, 100);
  assert.equal(calculate(Array(15).fill(2)).focus.name, 'Awareness');
  assert.equal(calculate(Array(15).fill(4)).focus.name, 'Optimization');
  const lowPilot = Array(15).fill(4); lowPilot[7] = 1;
  assert.equal(calculate(lowPilot).focus.name, 'Evaluation');
  assert.equal(calculate(lowPilot).frameworkStage.number, 4);
  const practicedOnly = [...Array(6).fill(3), ...Array(9).fill(1)];
  assert.equal(calculate(practicedOnly).focus.name, 'Evaluation');
  const operatingWell = [...Array(12).fill(3), ...Array(3).fill(2)];
  assert.equal(calculate(operatingWell).focus.name, 'Optimization');
  assert.equal(calculate(operatingWell).scores.optimization, 50);
  const mixed = calculate([...Array(3).fill(4), ...Array(12).fill(0)]);
  assert.equal(mixed.scores.awareness, 100);
  assert.equal(mixed.scores.understanding, 0);
  assert.equal(mixed.overall, 20);
  const report = reportMarkup(mixed, '<Visitor>', routes[0], goals[0]);
  assert.match(report, /Your AI action report/);
  assert.match(report, /Individual, solopreneur, or professional/);
  assert.match(report, /Save time and improve productivity/);
  assert.match(report, /First 30 days/);
  assert.match(report, /By 60 days/);
  assert.match(report, /By 90 days/);
  assert.match(report, /&lt;Visitor&gt;/);
  assert.doesNotMatch(report, /<Visitor>/);
  const laterFocusReport = reportMarkup(calculate(lowPilot), '<Visitor>', routes[0], goals[0]);
  assert.notEqual(report, laterFocusReport);
  assert.match(laterFocusReport, /Compare one deliverable with the way you previously made it/);
  assert.notEqual(reportMarkup(mixed, 'Visitor', routes[0], goals[0]), reportMarkup(mixed, 'Visitor', routes[0], goals[3]));
  const smallReport = reportMarkup(mixed, 'Visitor', routes[1], goals[1]);
  const enterpriseReport = reportMarkup(mixed, 'Visitor', routes[5], goals[1]);
  assert.match(smallReport, /Agree on a tool, shared instructions, and customer data checks/);
  assert.match(enterpriseReport, /Agree on role-based tools, skills, and governance across units/);
  assert.match(enterpriseReport, /cycle time, errors, and operating cost/);
  assert.match(script, /Review your 15 answers/);
  assert.match(script, /data-edit-index/);
});

test('engagement paths lead to evidence and a specific enquiry', async () => {
  const home = await read('dist/index.html');
  const routeBase = process.env.SITE_PREVIEW === 'true' ? '/website-preview/' : '/';
  assert.match(home, /Speaking and events/);
  assert.match(home, /TEAMS I HAVE WORKED WITH/);
  assert.match(home, /Discuss an opportunity/);
  const routes = ['work-with-me/#transformation', 'work-with-me/#build', 'training/', 'speaking/'];
  for (const route of routes) assert.ok(home.includes(`href="${process.env.SITE_PREVIEW === 'true' ? '/website-preview/' : '/'}${route}"`));
  assert.ok(home.indexOf('id="ways-to-work"') < home.indexOf('id="latest-writing"'));
  assert.doesNotMatch(home, /Proof in practice|Strategy matters when it changes what people can do/);
  const work = await read('dist/work-with-me.html');
  for (const id of ['transformation', 'build', 'training', 'speaking']) assert.ok(work.includes(`id="${id}"`));
  assert.match(work, /I conceived and led CHEDVI/);
  const training = await read('dist/training.html');
  assert.match(training, /Leadership briefing/);
  assert.match(training, /Team workshop/);
  for (const tool of ['ChatGPT', 'Claude', 'Gemini', 'Microsoft 365 Copilot']) assert.ok(training.includes(tool));
  for (const area of ['AI tools and literacy', 'Find AI value', 'Workflow and process redesign', 'Hands-on machine learning']) assert.ok(training.includes(area));
  assert.equal((training.match(/class="training-session-index"/g) || []).length, 6);
  assert.match(training, /Exercises and technical depth are adapted for nontechnical, technical, and mixed audiences/);
  assert.match(training, /ChatGPT agents and workflows/);
  assert.match(training, /Claude mastery for professional work/);
  assert.match(work, /Train people to make AI useful/);
  assert.match(home, /Build skills in AI tools, finding value, redesigning workflows, and practical machine learning/);
  const solutions = await read('dist/build.html');
  for (const outcome of ['Give time back', 'Serve customers better', 'Make information useful', 'Grow capacity and revenue']) assert.ok(solutions.includes(outcome));
  const speaking = await read('dist/speaking.html');
  assert.match(speaking, /For event organizers/);
  assert.match(speaking, /Short speaker biography/);
  assert.match(speaking, /href="\/training\/#practical-sessions"/);
  const speakingTopics = [
    'Turning AI Ambition into Measurable Business Value',
    'AI Enablement and Transformation: Changing Work, Skills, and Systems',
    'Leading in the Age of AI: People, Decisions, and the Future of Work',
    'The Five Stages of AI Maturity',
    'AI Readiness: Finding Opportunities and Building Leverage'
  ];
  for (const title of speakingTopics) assert.ok(speaking.includes(title), title);
  assert.ok(speaking.indexOf('id="speaking-topics-title"') < speaking.indexOf('id="rutgers-talk-title"'));
  const contact = await read('dist/contact.html');
  assert.match(contact, /data-contact-form/);
  assert.match(contact, /Employment opportunity \/ role/);
  assert.match(contact, /hiring for transformation or implementation/);
  assert.match(contact, /name="topic"/);
  assert.match(contact, /name="message"/);
  assert.match(contact, /mailto:agboojobo@gmail.com/);
  assert.match(await read('dist/contact.js'), /contactFormEndpoint/);
  assert.match(await read('dist/contact.js'), /routeTopics\[requestedTopic\]/);
  for (const [file, topic] of [['training.html', 'training'], ['speaking.html', 'speaking'], ['build.html', 'build'], ['framework.html', 'transformation']]) {
    assert.ok((await read(`dist/${file}`)).includes(`href="${routeBase}contact/?topic=${topic}#choose-a-conversation"`), file);
  }
  const siteSettings = JSON.parse(await read('content/site-settings.json'));
  assert.equal(siteSettings.contactFormEndpoint, 'https://formspree.io/f/xvkkkojw');
  assert.match(contact, /"contactFormEndpoint":"https:\/\/formspree\.io\/f\/xvkkkojw"/);
  for (const page of ['work-with-me.html', 'training.html']) {
    await access(join(root, 'dist', page));
    assert.match(await read(`dist/${page}`), /href="site\.css\?v=[a-f0-9]{10}"/);
  }
});

test('career proof and publications are visible with source links', async () => {
  const home = await read('dist/index.html');
  for (const page of ['research-state-ai-readiness.html', 'research-explainable-ai-healthcare-review.html', 'project-chedvi.html']) {
    await access(join(root, 'dist', page));
    await access(join(root, 'dist', page.replace(/\.html$/, ''), 'index.html'));
  }
  const bio = await read('dist/biography.html');
  for (const fact of ['MS in Data Science', 'Bachelor of Engineering', 'AAAS Annual Meeting', 'B0CCDYJF87', '10.3390/a19060488']) assert.ok(bio.includes(fact));
  assert.doesNotMatch(bio, /working draft/i);
  const research = await read('dist/research.html');
  assert.match(research, /Selected publications/);
  assert.match(research, /The State AI Preparedness Project/);
  assert.match(research, /Explainable AI Applications in Healthcare/);
  const speaking = await read('dist/speaking.html');
  assert.match(speaking, /AAAS Annual Meeting/);
  assert.match(speaking, /Rutgers–Camden School of Business Symposium/);
  await access(join(root, 'dist/assets/event-rutgers-business-symposium-2024.webp'));
});

test('search metadata distinguishes preview and production', async () => {
  const home = await read('dist/index.html');
  assert.match(home, /rel="canonical"/);
  assert.match(home, /property="og:description"/);
  assert.match(home, /src="site\.js\?v=[a-f0-9]{10}"/);
  assert.match(home, /"@type":"ProfilePage"/);
  if (process.env.SITE_PREVIEW === 'true') {
    assert.match(home, /noindex,nofollow/);
    assert.match(home, /rel="canonical" href="https:\/\/ojobo-tech\.github\.io\/website-preview\/"/);
  } else {
    assert.doesNotMatch(home, /noindex,nofollow/);
    assert.match(home, /rel="canonical" href="https:\/\/ojoboagboeje\.com\/"/);
    assert.match(await read('dist/sitemap.xml'), /<loc>https:\/\/ojoboagboeje\.com\/<\/loc>/);
  }
  assert.doesNotMatch(await read('dist/about.html'), /href="index\.html"/);
  assert.match(await read('dist/about.html'), /href="\.\/">Home<\/a>/);
});

test('analytics stays off in preview and uses only configured production IDs', async () => {
  const settings = JSON.parse(await read('content/analytics.json'));
  assert.equal(typeof settings.cloudflareToken, 'string');
  assert.equal(typeof settings.googleSiteVerification, 'string');
  const cloudflareToken = process.env.CLOUDFLARE_WEB_ANALYTICS_TOKEN || settings.cloudflareToken;
  const googleVerification = process.env.GOOGLE_SITE_VERIFICATION || settings.googleSiteVerification;
  for (const file of (await readdir(join(root, 'dist'))).filter(name => name.endsWith('.html'))) {
    const page = await read(`dist/${file}`);
    if (process.env.SITE_PREVIEW === 'true' || !cloudflareToken) {
      assert.doesNotMatch(page, /static\.cloudflareinsights\.com\/beacon\.min\.js/, file);
    } else {
      assert.match(page, /static\.cloudflareinsights\.com\/beacon\.min\.js/, file);
      assert.ok(page.includes(`data-cf-beacon='{"token":"${cloudflareToken}"}'`), file);
    }
    if (process.env.SITE_PREVIEW === 'true' || !googleVerification) {
      assert.doesNotMatch(page, /name="google-site-verification"/, file);
    } else {
      assert.ok(page.includes(`name="google-site-verification" content="${googleVerification}"`), file);
    }
  }
});

test('personal photos are present on the intended pages and editable', async () => {
  const pages = [
    ['index.html', 'ojobo-portrait-pink.jpg'],
    ['about.html', 'ojobo-portrait-pink.jpg'],
    ['biography.html', 'ojobo-portrait-formal.jpg'],
    ['speaking.html', 'ojobo-innovate-100.jpg'],
    ['essay-five-stages-ai-maturity.html', 'ojobo-portrait-formal.jpg'],
  ];
  for (const [page, filename] of pages) {
    await access(join(root, 'dist', 'assets', filename));
    const html = await read(`dist/${page}`);
    assert.ok(html.includes(`assets/${filename}`), `${page} does not show ${filename}`);
    assert.match(html, /href="site\.css\?v=[a-f0-9]{10}"/);
  }
  assert.match(await read('index.html'), /data-edit-image="image_009"/);
  assert.match(await read('biography.html'), /data-edit-image="image_001"/);
  const manifest = JSON.parse(await read('content/pages/manifest.json'));
  for (const [slug, key] of [['home', 'image_009'], ['biography', 'image_001']]) {
    assert.ok(manifest.find(page => page.slug === slug)?.fields.some(field => field.key === key));
  }
});

test('homepage preview keeps the opening focused on the person and offer', async () => {
  const html = await read('dist/index.html');
  const hero = html.split('<section class="hero-home">')[1].split('</section>')[0];
  assert.match(hero, /ojobo-portrait-formal\.jpg/);
  assert.match(hero, /Portrait of Ojobo Agbo Eje/);
  assert.match(hero, /See how I can contribute/);
  assert.doesNotMatch(hero, /CHEDVI|Rutgers|research-state-ai-readiness|project-chedvi/i);
  assert.match(html, /class="hero-wayfinder"/);
  assert.match(html, /href="\/start-here\/"/);
});

test('homepage motion preview keeps service imagery editable and motion optional', async () => {
  const source = await read('index.html');
  const html = await read('dist/index.html');
  const css = await read('dist/site.css');
  const js = await read('dist/site.js');
  const manifest = JSON.parse(await read('content/pages/manifest.json'));
  const homeFields = manifest.find(page => page.slug === 'home')?.fields || [];
  for (const id of [11, 12, 13, 14]) {
    const key = `image_${String(id).padStart(3, '0')}`;
    assert.ok(source.includes(`data-edit-image="${key}"`));
    assert.ok(homeFields.some(field => field.key === key && field.widget === 'image'));
    assert.ok(html.includes(`data-edit-image="${key}"`));
  }
  assert.doesNotMatch(html, /class="section home-proof"|Proof in practice|Strategy matters when it changes what people can do/);
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.doesNotMatch(js, /revealObserver/);
});

test('inner pages show content immediately and keep reading progress', async () => {
  const css = await read('dist/site.css');
  const js = await read('dist/site.js');
  assert.doesNotMatch(js, /revealObserver|site-motion-target/);
  assert.match(js, /page === 'essay'/);
  assert.match(js, /reading-progress/);
  assert.match(css, /prefers-reduced-motion:reduce/);
  for (const page of ['about.html', 'work-with-me.html', 'build.html', 'training.html', 'speaking.html', 'writing.html', 'reading.html', 'contact.html', 'project-chedvi.html', 'essay-five-stages-ai-maturity.html']) {
    const html = await read(`dist/${page}`);
    assert.match(html, /src="site\.js\?v=[a-f0-9]{10}"/, `${page} is missing the shared interaction script`);
    assert.match(html, /href="site\.css\?v=[a-f0-9]{10}"/, `${page} is missing the shared visual styles`);
  }
});

test('published article pages are built and their images exist', async () => {
  for (const essay of data.essays.filter(item => item.status === 'published')) {
    const file = essay.id === 'how-ai-actually-works' ? 'essay.html' : `essay-${essay.id}.html`;
    const html = await read(file);
    assert.ok(html.includes(essay.title));
    assert.match(html, /class="essay-hero"/);
    assert.match(html, /class="essay-brief"/);
    assert.match(html, /class="essay-sidebar"/);
    assert.match(html, /class="essay-conversation"/);
    assert.match(html, /application\/ld\+json/);
    if (essay.image?.startsWith('assets/')) await access(join(root, essay.image));
  }
});

test('the four Substack essays retain full text, provenance, and publication dates', async () => {
  const importedIds = new Set(['five-stages-ai-maturity', 'new-wine-old-wineskins', 'history-ai-investment-roi', 'ai-adoption-paradox']);
  const imported = data.essays.filter(item => importedIds.has(item.id));
  assert.equal(imported.length, 4);
  for (const essay of imported) {
    assert.match(essay.sourceUrl, /^https:\/\/ojoboagboeje\.substack\.com\/p\//);
    assert.ok(essay.body.split(/\s+/).length > 1200, `${essay.id} looks incomplete`);
    assert.match(essay.publishedAt, /^2026-\d{2}-\d{2}$/);
    assert.match(essay.body, /^## /m);
    assert.doesNotMatch(essay.body, /Thanks for reading The AI Catalyst Report|Type your email/);
    assert.doesNotMatch(essay.body, /[.!?][A-Z][a-z]/);
    const html = await read(`dist/essay-${essay.id}.html`);
    assert.ok(html.includes(`datetime="${essay.publishedAt}"`));
    assert.ok(html.includes(`rel="canonical" href="${process.env.SITE_PREVIEW === 'true' ? 'https://ojobo-tech.github.io/website-preview' : 'https://ojoboagboeje.com'}/essay-${essay.id}/"`));
    assert.match(html, /Originally published in/);
    assert.match(html, /Related articles/);
  }
  assert.match(await read('dist/essay-five-stages-ai-maturity.html'), /<ol>/);
});

test('reading and event entries are visible in built HTML and their images exist', async () => {
  const home = await read('dist/index.html');
  const reading = await read('dist/reading.html');
  const speaking = await read('dist/speaking.html');
  for (const item of data.reading.filter(item => item.status === 'published')) assert.ok(reading.includes(item.title));
  for (const item of data.events.filter(item => item.status === 'published')) {
    assert.ok(speaking.includes(item.title));
    if (item.image?.startsWith('assets/')) await access(join(root, item.image));
  }
  if (new Date().toISOString().slice(0, 10) <= '2026-10-22') assert.match(home, /The AI Revolution/);
  else assert.doesNotMatch(home, /The AI Revolution/);
  assert.match(home, /Ethical AI transformation at Rutgers/);
  assert.match(home, /rutgers-ai-symposium-audience-2026.jpeg/);
  assert.match(speaking, /Attending/);
  assert.match(speaking, /Ethical AI Transformation by Design/);
  assert.match(speaking, /Ethical AI Transformation: Designing the University We Want to Become/);
  assert.match(speaking, /B20 USA Summit/);
  assert.match(speaking, /Attendee/);
  assert.match(speaking, /rutgers-ai-symposium-speaker-2026.jpeg/);
  assert.match(speaking, /rutgers-ai-symposium-audience-2026.jpeg/);
  assert.match(speaking, /src="content\/site-content\.js\?v=[a-f0-9]{10}"/);
  assert.match(await read('dist/training.html'), /rutgers-ai-symposium-presentation-2026.jpeg/);
  assert.doesNotMatch(reading, /Example book|Personal reading note to add/);
  assert.doesNotMatch(home, /No dates announced yet/);
});

test('the reading room uses the five supplied book covers', async () => {
  const reading = await read('dist/reading.html');
  const expected = new Map([
    ['prediction-machines', 'book-prediction-machines.jpg'],
    ['great-mental-models', 'book-great-mental-models.jpg'],
    ['tipping-point', 'book-tipping-point.webp'],
    ['thinking-in-systems', 'book-thinking-in-systems.jpg'],
    ['superforecasting', 'book-superforecasting.jpg'],
  ]);
  for (const [id, filename] of expected) {
    const item = data.reading.find(entry => entry.id === id);
    assert.equal(item?.image, `assets/${filename}`);
    assert.ok(item.imageAlt);
    await access(join(root, 'dist', 'assets', filename));
    assert.ok(reading.includes(`src="assets/${filename}"`));
  }
  assert.equal(data.reading.find(entry => entry.id === 'culture-communication-delegation-triad')?.image, '');
});

test('reading room separates current, finished, and watch-list books', async () => {
  const reading = await read('dist/reading.html');
  assert.match(reading, /src="content-render\.js\?v=[a-f0-9]{10}"/);
  const current = reading.slice(reading.indexOf('id="current"'), reading.indexOf('id="shelf"'));
  const finished = reading.slice(reading.indexOf('id="shelf"'), reading.indexOf('id="watch-list"'));
  const watch = reading.slice(reading.indexOf('id="watch-list"'));
  assert.match(current, /Be Your Future Self Now/);
  assert.doesNotMatch(current, /Prediction Machines/);
  assert.match(finished, /Prediction Machines/);
  assert.match(finished, /The Alignment Problem/);
  assert.match(finished, /Human Compatible/);
  assert.match(watch, /Co-Intelligence/);
  assert.match(watch, /The Hundred-Year Marathon/);
  assert.doesNotMatch(finished, /Co-Intelligence/);
  for (const item of data.reading.filter(item => item.image)) await access(join(root, 'dist', item.image));
});

test('a two-day event stays upcoming through its final day', () => {
  const event = data.events.find(item => item.id === 'ai-revolution-2026');
  assert.equal(eventDateRange(event), 'October 21–22, 2026');
  const markup = '<div class="speaking-track" data-speaking-track aria-live="polite">old</div><div class="speaking-controls"></div>';
  assert.match(renderListContent(markup, 'index.html', data, '2026-10-22'), /The AI Revolution/);
  assert.doesNotMatch(renderListContent(markup, 'index.html', data, '2026-10-23'), /The AI Revolution/);
});

test('page content build safely changes text, images, and search descriptions', async () => {
  const fixture = await mkdtemp(join(tmpdir(), 'ojobo-page-test-'));
  try {
    await mkdir(join(fixture, 'content', 'pages'), { recursive: true });
    const fields = ['seoTitle', 'seoDescription', 'text_001', 'image_001', 'image_001_alt', 'heroImage'].map(key => ({ key }));
    await writeFile(join(fixture, 'content', 'pages', 'manifest.json'), JSON.stringify([{ filename: 'index.html', slug: 'home', fields }]));
    const data = { seoTitle: 'A & B', seoDescription: 'Quote "this"', text_001: '<script>alert(1)</script>', image_001: 'assets/new-photo.png', image_001_alt: 'A <portrait>', heroImage: 'assets/hero.png' };
    await writeFile(join(fixture, 'content', 'pages', 'home.json'), JSON.stringify(data));
    const source = '<head><title>Old</title><meta name="description" content="Old"></head><section data-edit-background="heroImage"><h1 data-edit-text="text_001">Old</h1><img src="assets/old.png" alt="Old" data-edit-image="image_001"></section>';
    const output = await renderEditablePage(fixture, 'index.html', source);
    assert.match(output, /<title>A &amp; B<\/title>/);
    assert.match(output, /content="Quote &quot;this&quot;"/);
    assert.match(output, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
    assert.match(output, /src="assets\/new-photo.png" alt="A &lt;portrait&gt;"/);
    assert.match(output, /background-image:url\(&#39;assets\/hero.png&#39;\)/);
    data.image_001 = "assets/x');alert(1)//";
    await writeFile(join(fixture, 'content', 'pages', 'home.json'), JSON.stringify(data));
    await assert.rejects(renderEditablePage(fixture, 'index.html', source), /Unsafe page image path/);
  } finally { await rm(fixture, { recursive: true, force: true }); }
});

test('deployment package includes public pages but not source material or drafts', async () => {
  await access(join(root, 'dist', 'index.html'));
  await assert.rejects(access(join(root, 'dist', 'admin', 'index.html')));
  await access(join(root, 'dist', 'content', 'site-content.js'));
  assert.match(await read('dist/index.html'), /window\.siteSettings=/);
  if (process.env.SITE_PREVIEW === 'true') {
    assert.match(await read('dist/index.html'), /<meta name="robots" content="noindex,nofollow">/);
    assert.match(await read('dist/robots.txt'), /Disallow: \//);
    await assert.rejects(access(join(root, 'dist', 'sitemap.xml')));
  } else {
    assert.match(await read('dist/sitemap.xml'), /https:\/\/ojoboagboeje\.com\/essay\//);
  }
  await assert.rejects(access(join(root, 'dist', 'sources')));
  await assert.rejects(access(join(root, 'dist', 'content', 'site-content.json')));
});

test('a sample publication builds its pages while a draft stays private', async () => {
  const fixture = await mkdtemp(join(tmpdir(), 'ojobo-publish-test-'));
  try {
    for (const folder of ['scripts', 'content', 'assets']) await mkdir(join(fixture, folder));
    for (const file of ['scripts/build-content.mjs', 'scripts/render-page-content.mjs', 'scripts/render-list-content.mjs', 'site.css', 'site-conversion.css', 'ari.css', 'site.js', 'content-render.js', 'article.js', 'start-here.js', 'contact.js', 'ari.js']) {
      await copyFile(join(root, file), join(fixture, file));
    }
    await copyFile(join(root, 'assets', 'ari-terms.json'), join(fixture, 'assets', 'ari-terms.json'));
    await copyFile(join(root, 'assets', 'ari-business-terms.json'), join(fixture, 'assets', 'ari-business-terms.json'));
    await copyFile(join(root, 'content', 'analytics.json'), join(fixture, 'content', 'analytics.json'));
    const sample = structuredClone(data);
    sample.essays.push({ ...sample.essays[0], id: 'sample-essay', title: 'Sample Essay', body: '## A section\nA **bold** idea and a [source](https://example.com).', publishedAt: '2026-10-18', tags: ['Systems'], audio: 'assets/sample.mp3', questions: [{ question: 'What changes?', answer: 'The example changes.' }], status: 'published' });
    sample.essays.push({ ...sample.essays[0], id: 'private-draft', title: 'Private Draft', status: 'draft' });
    sample.projects.push({ id: 'sample-build', title: 'Sample Build', summary: 'A build.', body: '## The problem\nA useful tool.', detailReady: true, status: 'published' });
    sample.research.push({ id: 'sample-research', title: 'Sample Research', summary: 'An inquiry.', body: '## Finding\nA useful insight.', status: 'published' });
    await writeFile(join(fixture, 'content', 'site-content.json'), JSON.stringify(sample));
    await import(pathToFileURL(join(fixture, 'scripts', 'build-content.mjs')).href);
    const sampleArticle = await readFile(join(fixture, 'dist', 'essay-sample-essay.html'), 'utf8');
    assert.match(sampleArticle, /<strong>bold<\/strong>/);
    assert.match(sampleArticle, /datetime="2026-10-18"/);
    assert.match(sampleArticle, /href="#a-section"/);
    assert.match(sampleArticle, /Listen to this article/);
    assert.match(sampleArticle, /The questions considered/);
    assert.match(sampleArticle, /Related articles/);
    assert.match(await readFile(join(fixture, 'dist', 'project-sample-build.html'), 'utf8'), /Sample Build/);
    assert.match(await readFile(join(fixture, 'dist', 'research-sample-research.html'), 'utf8'), /Sample Research/);
    await access(join(fixture, 'dist', 'essay-sample-essay', 'index.html'));
    await access(join(fixture, 'dist', 'project-sample-build', 'index.html'));
    await assert.rejects(access(join(fixture, 'dist', 'essay-private-draft.html')));
    assert.doesNotMatch(await readFile(join(fixture, 'dist', 'content', 'site-content.js'), 'utf8'), /Private Draft/);
    if (process.env.SITE_PREVIEW === 'true') {
      assert.match(await readFile(join(fixture, 'dist', 'essay-sample-essay.html'), 'utf8'), /noindex,nofollow/);
      await assert.rejects(access(join(fixture, 'dist', 'sitemap.xml')));
    } else {
      const sitemap = await readFile(join(fixture, 'dist', 'sitemap.xml'), 'utf8');
      assert.match(sitemap, /essay-sample-essay\//);
      assert.doesNotMatch(sitemap, /private-draft/);
    }
  } finally {
    await rm(fixture, { recursive: true, force: true });
  }
});
