const guide = document.querySelector('[data-guide-root]');
const parts = [
  { id: 'awareness', name: 'Awareness', description: "You know AI matters. It isn't part of your work yet.", action: 'Name one outcome worth improving and identify the recurring work behind it.' },
  { id: 'understanding', name: 'Understanding', description: "You use AI for quick questions and drafts. It's a chat box, not yet a system.", action: 'Practice with a relevant AI tool on real work, including context, verification, and safe use.' },
  { id: 'evaluation', name: 'Evaluation', description: "You're testing AI on real tasks and starting to see where it pays off.", action: 'Run one contained pilot with a baseline, an owner, and a clear success measure.' },
  { id: 'adoption', name: 'Adoption', description: "AI runs inside a few repeatable workflows. Now it's about measuring and scaling.", action: 'Turn a successful pilot into a documented workflow with training and human review.' },
  { id: 'optimization', name: 'Optimization', description: 'AI is part of how you operate. Your edge is redesigning work and opening new revenue.', action: 'Measure return, improve the workflow, and test where AI can expand service or revenue.' }
];
const routes = [
  { id: 'solo', label: 'Individual, solopreneur, or professional', band: '1 person', audience: 'your own work', prompts: [
    'Which parts of your own work consume time without adding much value?', 'Have you identified a client or personal outcome you want AI to improve?', 'Can you describe what a useful result would look like for your practice?',
    'Can you select a tool for research, drafting, analysis, or client work?', 'Can you provide useful context and examples when prompting AI?', 'Do you check accuracy and protect client or personal information?',
    'Have you chosen one repeatable task to test with AI?', 'Have you tested AI on a real deliverable rather than a demo?', 'Have you compared the time and quality of that deliverable with your old approach?',
    'Do you use AI in a documented routine for recurring work?', 'Do you know when to review, edit, or reject AI output before sharing it?', 'Have you built the skills and habits needed to use that routine consistently?',
    'Do you track time saved, quality improved, or income gained?', 'Do you refine your AI-supported routine from client feedback and results?', 'Have you used AI to expand capacity, develop an offer, or reach new clients?'],
    priority: 'Choose one recurring task that takes time or limits the value you deliver.', plan: ['Map one task and record its current time, quality, and cost.', 'Test a tool on real work, review every output, and compare results.', 'Document the routine and use the evidence to improve your service or capacity.'] },
  { id: 'small', label: 'Business or team of 2–20', band: '2–20 people', audience: 'a small team', prompts: [
    'Can you identify the repetitive work that slows your team down?', 'Have you named a customer, delivery, or revenue outcome AI could improve?', 'Do the owner and team agree on which problem matters most?',
    'Can your team choose an AI tool that fits a specific job?', 'Can staff give tools the right context and instructions?', 'Does the team know how to verify output and protect customer information?',
    'Have you selected one workflow with a clear owner for a pilot?', 'Have people who do the work tested AI on real cases?', 'Have you compared pilot results with the old process on time, quality, or cost?',
    'Is AI used in a repeatable team workflow instead of isolated chats?', 'Are handoffs, human review, and exceptions clear?', 'Have team members learned the tools and skills needed for the new process?',
    'Do you measure whether AI helps capacity, service, or revenue?', 'Do you improve the workflow using team and customer feedback?', 'Have you considered where AI could support a new offer or more demand?'],
    priority: 'Pick one team bottleneck with an owner and a visible customer or business outcome.', plan: ['Map the bottleneck, its owner, and current time or cost.', 'Pilot one step with staff and customer safeguards; compare with the baseline.', 'Train the team, document handoffs, and expand only where results hold.'] },
  { id: 'growing', label: 'Business or team of 21–49', band: '21–49 people', audience: 'a growing business', prompts: [
    'Can you identify friction between teams that affects delivery or growth?', 'Have leaders named business outcomes AI might improve?', 'Do the teams involved agree on the problem and its owner?',
    'Can staff select approved tools for their specific roles?', 'Can teams share effective prompting and task practices?', 'Are data handling and output checks understood across teams?',
    'Have you prioritized a cross-team use case by value and feasibility?', 'Have frontline users tested that use case on real work?', 'Do you compare pilots with a baseline for quality, time, cost, or revenue?',
    'Is AI part of a repeatable process shared by more than one person?', 'Are ownership, review, and escalation clear across handoffs?', 'Have managers and staff received role-specific training?',
    'Do you track realized gains against the effort and tools invested?', 'Do you improve workflows from user and customer feedback?', 'Are you using evidence to decide where to expand capacity or offers?'],
    priority: 'Select a cross-team process with a clear owner and enough volume to show value.', plan: ['Map handoffs and establish a shared baseline and owner.', 'Pilot a specific step with frontline staff and compare results.', 'Train managers, standardize the workflow, and choose the next use case by evidence.'] },
  { id: 'mid', label: 'Organization of 50–199', band: '50–199 people', audience: 'a midsize organization', prompts: [
    'Have you mapped the workflows where AI could change cost, service, or growth?', 'Are target business outcomes agreed by relevant leaders?', 'Is there a sponsor and owner for AI opportunities?',
    'Can teams select tools appropriate to their data and workflows?', 'Do staff know how to design prompts and review AI-supported tasks?', 'Are privacy, security, and accuracy expectations clear?',
    'Have use cases been ranked by value, feasibility, and risk?', 'Have users tested a pilot with real operational data or cases?', 'Are pilot measures compared with a pre-AI baseline?',
    'Are successful pilots integrated into repeatable team processes?', 'Are process ownership, human review, and escalation defined?', 'Is role-based training available for managers and frontline teams?',
    'Do leaders see realized value alongside technology and change costs?', 'Are processes improved using adoption and outcome data?', 'Is there a way to scale successful patterns to other units or offerings?'],
    priority: 'Align a sponsor, process owner, and measurable outcome around one high-value workflow.', plan: ['Prioritize use cases and record a baseline, owner, and risk checks.', 'Run a controlled workflow pilot with users and clear success measures.', 'Integrate what works, train teams, and review return before scaling.'] },
  { id: 'large', label: 'Organization of 200–499', band: '200–499 people', audience: 'a large organization', prompts: [
    'Do leaders see where AI could change performance across functions?', 'Are desired outcomes linked to strategic and operational priorities?', 'Is sponsorship and accountability clear across affected functions?',
    'Do teams understand which tools fit their roles and systems?', 'Are there shared skills for designing, checking, and improving AI-supported work?', 'Are data access, privacy, security, and accuracy rules understood?',
    'Is there a portfolio of use cases ranked by value, feasibility, and risk?', 'Do pilots involve actual users and relevant systems or data?', 'Are pilots judged against cost, quality, risk, and service baselines?',
    'Are proven use cases integrated into processes and systems?', 'Are decision rights, human oversight, and escalation defined across units?', 'Is role-specific training linked to rollout and adoption?',
    'Can leaders track net value, adoption, and ongoing operating cost?', 'Do teams use performance evidence to improve implementations?', 'Can successful solutions scale across functions without losing ownership?'],
    priority: 'Choose one valuable cross-functional workflow with executive sponsorship and process ownership.', plan: ['Map the process, dependencies, risk, and baseline across teams.', 'Pilot with users, data owners, and controls; test value and adoption.', 'Standardize the successful workflow, train roles, and plan the next rollout.'] },
  { id: 'enterprise', label: 'Organization of 500 or more', band: '500+ people', audience: 'an enterprise', prompts: [
    'Is there a shared view of AI opportunities across major business units?', 'Are AI outcomes connected to enterprise priorities and financial value?', 'Are executive sponsorship and accountable owners established?',
    'Do business units understand approved tools, platforms, and use limits?', 'Are AI skills defined by role, from leaders to operational teams?', 'Are governance, privacy, security, and quality standards applied consistently?',
    'Is the use-case portfolio prioritized by impact, feasibility, and risk?', 'Are pilots tested with real users, data, and integration constraints?', 'Are baseline metrics and evaluation criteria consistent enough to compare pilots?',
    'Are successful AI uses integrated into systems and managed workflows?', 'Are decision rights, oversight, and escalation clear at enterprise scale?', 'Are change management and training linked to adoption measures?',
    'Can leaders see net return, risk, and adoption across the portfolio?', 'Are implementations improved through monitoring and feedback?', 'Can proven capabilities be reused across units and new revenue models?'],
    priority: 'Prioritize one enterprise use case with a sponsor, accountable owner, governance path, and financial measure.', plan: ['Set portfolio priorities, ownership, baseline measures, and governance.', 'Pilot with users and integration owners; evaluate value, risk, and adoption.', 'Operationalize the proven pattern, train roles, and scale through shared standards.'] }
];
const goals = [
  { id: 'productivity', label: 'Save time and improve productivity', focus: 'time saved and quality maintained' },
  { id: 'operations', label: 'Improve or automate operations', focus: 'cycle time, errors, and operating cost' },
  { id: 'service', label: 'Improve customer or client service', focus: 'response time and service quality' },
  { id: 'growth', label: 'Grow revenue or capacity', focus: 'capacity, conversion, and revenue' },
  { id: 'skills', label: 'Develop AI skills and adoption', focus: 'skill use, confidence, and adoption' },
  { id: 'unsure', label: 'Discover where AI can help', focus: 'the value of a promising use case' }
];
let questions = [];
const answerScale = [
  ['No area mapped', 'A possible issue noticed', 'Several areas listed', 'One valuable area prioritized', 'Priorities reviewed with evidence'],
  ['No outcome named', 'A broad goal in mind', 'A specific outcome named', 'Outcome and baseline defined', 'Outcome measured and revisited'],
  ['No clear result or agreement', 'Different ideas or a vague result', 'A result discussed or described', 'A specific result agreed or defined', 'Result measured and reviewed'],
  ['No tool selected', 'A tool considered', 'A tool tried informally', 'Tool chosen for the task and data', 'Tool fit reviewed and improved'],
  ['No practical method', 'Basic questions or drafts', 'Useful context in some tasks', 'Repeatable instructions and checks', 'Method refined using results'],
  ['No safeguards in place', 'Some risks recognized', 'Occasional checks', 'Clear checks for data and accuracy', 'Checks applied and reviewed'],
  ['No use case chosen', 'Several ideas collected', 'One candidate selected', 'Value, feasibility, and risk assessed', 'Priorities revisited using evidence'],
  ['No real-work test', 'A demonstration only', 'A limited real-work test', 'A pilot with the intended users', 'Pilot repeated and refined'],
  ['No baseline or comparison', 'Anecdotal impressions', 'One result compared', 'Time, quality, or cost compared', 'Results tracked over time'],
  ['Only occasional AI chats', 'One informal routine', 'A repeatable process emerging', 'Documented workflow in use', 'Workflow embedded and monitored'],
  ['No review or ownership', 'Informal review only', 'Some responsibilities defined', 'Owner, review, and escalation clear', 'Oversight reviewed and improved'],
  ['No skill development', 'Interest but no practice', 'Some people practicing', 'Relevant people trained for the task', 'Skills supported and refreshed'],
  ['No value measure', 'Expected benefits only', 'Occasional results checked', 'Gains and costs tracked', 'Net value reviewed regularly'],
  ['No improvement cycle', 'Occasional tweaks', 'Feedback collected', 'Changes based on evidence', 'Improvement measured and sustained'],
  ['No expansion considered', 'Ideas for expansion', 'One opportunity explored', 'Expansion tested in practice', 'Expansion producing measurable value']
];
// Each route has evidence suited to its scale. Levels 0–1 name the absence or early intent;
// levels 2–4 describe what someone can point to in their actual work.
const routeAnswerDetails = {
  solo: [
    ['Listed my recurring time drains', 'Chose one task worth improving', 'Measured time saved or value gained'],
    ['Named a client or personal outcome', 'Defined a measurable outcome', 'Reviewed that outcome using real results'],
    ['Described a useful result', 'Set a clear success measure', 'Tracked and refined the result'],
    ['Tried a tool for a real task', 'Chose a tool that fits my work and data', 'Reviewed the tool against alternatives'],
    ['Added context to some prompts', 'Use repeatable instructions and checks', 'Refine instructions using my results'],
    ['Check important outputs', 'Use a privacy and accuracy routine', 'Improve that routine after errors'],
    ['Selected one recurring task', 'Checked its value, effort, and risk', 'Revisit priorities using evidence'],
    ['Tested a real deliverable once', 'Tested with actual client or work needs', 'Repeated the test and refined it'],
    ['Compared one result with old work', 'Compared time and quality with a baseline', 'Track the comparison over time'],
    ['Use AI in some repeat work', 'Follow a documented personal routine', 'Monitor and improve that routine'],
    ['Review outputs before sharing', 'Use a clear edit or reject rule', 'Refine review using feedback'],
    ['Practice a few relevant skills', 'Use those skills consistently in work', 'Refresh skills as tasks change'],
    ['Noticed time, quality, or income gains', 'Track gains and costs for a task', 'Review net value regularly'],
    ['Collect client or personal feedback', 'Change my routine based on evidence', 'Measure the improvement over time'],
    ['Explored a capacity or offer idea', 'Tested an offer or additional capacity', 'Measured new clients, capacity, or income']
  ],
  small: [
    ['Listed the team’s recurring bottlenecks', 'Prioritized one bottleneck with an owner', 'Measured its time or customer impact'],
    ['Named a customer or revenue goal', 'Set a target and current baseline', 'Review the outcome against results'],
    ['Discussed the problem with the team', 'Agreed on one problem and owner', 'Review agreement as the work changes'],
    ['Tried a tool on a team task', 'Approved a tool for the task and data', 'Review tool fit with staff feedback'],
    ['Shared useful task instructions', 'Use common instructions in the workflow', 'Improve them from team results'],
    ['Check some customer-facing outputs', 'Use shared data and accuracy checks', 'Review checks after mistakes'],
    ['Selected a team workflow to test', 'Assigned an owner and assessed risk', 'Revisit pilot priorities using evidence'],
    ['Staff tried real cases', 'Pilot includes the people doing the work', 'Pilot results are repeated and refined'],
    ['Compared one case with old work', 'Compare time, quality, or cost to baseline', 'Track those measures over time'],
    ['One person repeats an AI task', 'Team follows a documented workflow', 'Workflow is monitored and improved'],
    ['Some handoffs or reviews are clear', 'Owner, review, and exceptions are defined', 'Team improves oversight using incidents'],
    ['Some staff practice useful tools', 'Relevant staff trained for the workflow', 'Skills refreshed from observed needs'],
    ['Noticed a service or capacity gain', 'Track gain and operating cost', 'Review net value for the team'],
    ['Collected team or customer feedback', 'Changed the process using feedback', 'Measured whether the change helped'],
    ['Explored a new offer or capacity', 'Tested an expansion with customers', 'Measured demand or revenue gained']
  ],
  growing: [
    ['Listed handoff friction across teams', 'Selected one shared process to improve', 'Measured delay or rework across teams'],
    ['Named a cross-team business outcome', 'Set a target and common baseline', 'Reviewed results with affected teams'],
    ['Discussed the problem across teams', 'Agreed on an owner and result', 'Revisited ownership with evidence'],
    ['Some roles tried suitable tools', 'Approved tools for each relevant role', 'Reviewed tool fit across teams'],
    ['Teams shared useful task practices', 'Used a common method across handoffs', 'Refined that method from results'],
    ['Some teams check data and output', 'Shared privacy and quality checks', 'Reviewed checks across teams'],
    ['Selected a cross-team use case', 'Ranked value, feasibility, and risk', 'Reprioritized the use case portfolio'],
    ['Frontline staff tested real cases', 'Pilot involved all affected teams', 'Repeated pilot and refined handoffs'],
    ['Compared a pilot with old work', 'Used one cross-team baseline', 'Tracked quality, time, cost, or revenue'],
    ['Some people repeat the AI step', 'More than one team uses the process', 'Process is monitored across teams'],
    ['Some handoff owners are known', 'Review and escalation are documented', 'Oversight improved from incidents'],
    ['Managers or staff practiced skills', 'Role-specific training supported rollout', 'Skill needs reviewed after adoption'],
    ['Noticed gains in one team', 'Tracked value and cost across teams', 'Reviewed net return with leaders'],
    ['Collected user or customer feedback', 'Changed cross-team steps using evidence', 'Measured whether changes held'],
    ['Explored expansion to another team', 'Tested capacity or offer expansion', 'Scaled where value was demonstrated']
  ],
  mid: [
    ['Mapped some high-friction workflows', 'Prioritized a workflow with an owner', 'Measured cost, service, or growth impact'],
    ['Named an outcome with leaders', 'Agreed on target and baseline', 'Reviewed outcomes against operations'],
    ['Identified a sponsor or process owner', 'Sponsor and owner agreed on accountability', 'Reviewed ownership against results'],
    ['Teams tried tools on relevant tasks', 'Approved tools for data and workflows', 'Reviewed fit and usage by team'],
    ['Staff practiced prompts and checks', 'Role-specific methods used in work', 'Methods refined using observed quality'],
    ['Some privacy or accuracy checks exist', 'Clear security and review expectations', 'Checks audited and improved'],
    ['Listed potential use cases', 'Ranked value, feasibility, and risk', 'Reprioritized portfolio with evidence'],
    ['Users tested operational cases', 'Pilot used real work and intended users', 'Pilot repeated with constraints resolved'],
    ['Compared some pilot results', 'Used a pre-AI operational baseline', 'Tracked pilot measures over time'],
    ['One team repeats a successful use', 'Workflow integrated into team processes', 'Integration monitored and improved'],
    ['Some owners and reviewers assigned', 'Ownership and escalation documented', 'Oversight reviewed across teams'],
    ['Some managers or staff trained', 'Training tied to each role and rollout', 'Training updated from adoption data'],
    ['Estimated value and costs', 'Tracked realized gains and change costs', 'Net return reviewed by leaders'],
    ['Collected adoption or outcome data', 'Changed processes using that evidence', 'Measured sustained improvements'],
    ['Identified other units or offerings', 'Tested the pattern in another unit', 'Scaled only where results held']
  ],
  large: [
    ['Mapped opportunities in some functions', 'Prioritized a cross-functional workflow', 'Measured impact across affected units'],
    ['Named strategic or operating outcomes', 'Set targets and baselines across functions', 'Reviewed outcomes against priorities'],
    ['Some sponsors or owners identified', 'Accountability agreed across functions', 'Ownership reviewed with performance'],
    ['Teams tried role-relevant tools', 'Approved tools for roles and systems', 'Tool fit monitored across functions'],
    ['Shared some AI work practices', 'Common skills applied in affected roles', 'Skills refined with quality evidence'],
    ['Some units apply data checks', 'Shared privacy, security, and quality rules', 'Controls monitored and improved'],
    ['Collected use cases across units', 'Ranked value, feasibility, and risk', 'Portfolio rebalanced with evidence'],
    ['Pilots involved some real users', 'Pilots involved users and system owners', 'Pilot findings repeated across units'],
    ['Compared pilots with old processes', 'Used cost, quality, risk, and service baselines', 'Measures reviewed across pilots'],
    ['Some proven uses run in operations', 'Solutions integrated into processes and systems', 'Performance monitored across units'],
    ['Some oversight roles are known', 'Decision rights and escalation documented', 'Oversight tested and improved'],
    ['Some roles received AI training', 'Training linked to rollout and adoption', 'Skills refreshed using adoption evidence'],
    ['Tracked some gains or costs', 'Tracked net value and operating cost', 'Leaders reviewed return across functions'],
    ['Collected implementation feedback', 'Changed solutions using performance data', 'Measured sustained improvement'],
    ['Explored a second function', 'Tested scaling with clear ownership', 'Scaled without losing quality or value']
  ],
  enterprise: [
    ['Mapped opportunities in some units', 'Shared priorities agreed across major units', 'Enterprise impact reviewed with evidence'],
    ['Linked some ideas to priorities', 'Set financial or mission outcomes and baselines', 'Portfolio outcomes reviewed over time'],
    ['Some executive sponsors identified', 'Sponsors and owners accountable by unit', 'Accountability reviewed at portfolio level'],
    ['Units know some approved tools', 'Tools and use limits defined by role', 'Platform use monitored across units'],
    ['Mapped skills for some roles', 'Role-based AI skills defined at scale', 'Skills measured and refreshed across units'],
    ['Some standards applied by units', 'Governance and security standards shared', 'Controls monitored and improved centrally'],
    ['Collected an enterprise use-case list', 'Portfolio ranked by impact, feasibility, and risk', 'Portfolio rebalanced with results'],
    ['Pilots used real users in one unit', 'Pilots involved data and integration owners', 'Findings repeated across units'],
    ['Some pilots have baselines', 'Common evaluation measures used', 'Pilots compared across the portfolio'],
    ['Some AI uses operate in units', 'Uses integrated into managed systems', 'Integration monitored at scale'],
    ['Some decision rights are named', 'Oversight and escalation consistent across units', 'Governance improved from incidents'],
    ['Some staff trained by role', 'Change and training linked to rollout', 'Adoption data informs skill refresh'],
    ['Estimated some portfolio value', 'Tracked return, risk, and adoption', 'Net value reviewed across the portfolio'],
    ['Monitoring started in some units', 'Feedback improves implementations', 'Improvement measured across units'],
    ['One reusable capability explored', 'Capability tested across units', 'Reuse creating measurable value']
  ]
};
function optionsFor(route, index) {
  return [answerScale[index][0], answerScale[index][1], ...routeAnswerDetails[route.id][index]];
}
const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);
const focusPlans = {
  awareness: ['Map the current work and name one outcome worth improving.', 'Compare possible uses against that outcome.', 'Choose one contained use case to test.'],
  understanding: ['Choose a suitable tool and skills for one real task.', 'Practice with real examples, context, and output checks.', 'Document a repeatable method that is safe to test.'],
  evaluation: ['Set a pilot owner, baseline, users, and success measure.', 'Test a bounded pilot in real work and record results.', 'Use evidence to improve, stop, or implement the approach.'],
  adoption: ['Map handoffs, human review, and ownership of the workflow.', 'Train affected people and make the process repeatable.', 'Measure usage and outcomes, then fix weak steps.'],
  optimization: ['Review net value and remaining bottlenecks.', 'Redesign one process and test additional capacity.', 'Scale proven patterns and explore further opportunities.']
};
const audienceFocus = {
  solo: ['Name the recurring task that limits your time or client value.', 'Practice with one tool on your own real deliverables.', 'Compare one deliverable with the way you previously made it.', 'Write down when you use AI and when you personally review its output.', 'Track whether the routine improves your capacity, offer, or income.'],
  small: ['Ask the team which bottleneck most affects customers or delivery.', 'Agree on a tool, shared instructions, and customer data checks.', 'Let the people doing the work pilot one owned workflow.', 'Define handoffs and train everyone involved in the new routine.', 'Compare team gains with tool and change costs before expanding.'],
  growing: ['Map a slow handoff between teams and name its owner.', 'Set shared tool and quality practices across the affected roles.', 'Pilot the same use case with frontline users from both sides of the handoff.', 'Document ownership, review, and escalation across teams.', 'Use cross-team results to choose where capacity or offers should expand.'],
  mid: ['Align a sponsor and process owner around one operational outcome.', 'Equip affected roles with approved tools, skills, and data rules.', 'Rank a use case by value, feasibility, and risk before piloting it.', 'Integrate a successful pilot into a managed process and train its users.', 'Review net value and adoption before taking the pattern to another unit.'],
  large: ['Choose a cross-functional workflow with a sponsor and measurable outcome.', 'Set tool, data, and quality practices for each affected function.', 'Pilot with users, system owners, and a common operational baseline.', 'Define decision rights and role-specific training across functions.', 'Compare net return and adoption before a wider rollout.'],
  enterprise: ['Connect one enterprise opportunity to a financial or mission outcome.', 'Agree on role-based tools, skills, and governance across units.', 'Pilot with users, data owners, and integration constraints in view.', 'Set consistent oversight and change ownership before scaling.', 'Review portfolio value, risk, and reuse across business units.']
};
const state = { index: 0, answers: [], route: null, goal: null, submitted: false, reviewing: false };
const endpoint = String(window.siteSettings?.contactFormEndpoint || '').trim();
const validEndpoint = /^https:\/\/formspree\.io\/f\/[A-Za-z0-9]+$/.test(endpoint);
let assessment = null;

function renderIntro() {
  guide.innerHTML = `<div class="guide-intro"><span class="eyebrow">Find your path</span><h3 tabindex="-1" data-guide-heading>Start with your situation</h3><p>Your role and the scale of your work change what is useful to ask. Choose the closest fit, then tell us the result you want.</p>
    <form data-route-form><div class="guide-route-fields"><div class="contact-field"><label for="guide-route">Which describes you or your team? *</label><select id="guide-route" name="route" required><option value="">Choose your situation</option>${routes.map(route => `<option value="${route.id}" ${state.route?.id === route.id ? 'selected' : ''}>${escapeHTML(route.label)}</option>`).join('')}</select></div>
    <div class="contact-field"><label for="guide-goal">What would you most like AI to help you do? *</label><select id="guide-goal" name="goal" required><option value="">Choose your main goal</option>${goals.map(goal => `<option value="${goal.id}" ${state.goal?.id === goal.id ? 'selected' : ''}>${escapeHTML(goal.label)}</option>`).join('')}</select></div></div><p class="guide-intro-note">You can change your path later. Your 15 answers will produce five percentages and a report tailored to your situation and goal.</p><button class="button" type="submit">Begin assessment</button></form></div>`;
  guide.querySelector('[data-guide-heading]')?.focus({ preventScroll: true });
}

function beginAssessment(route, goal) {
  state.route = route;
  state.goal = goal;
  questions = route.prompts.map((title, index) => ({ part: parts[Math.floor(index / 3)].id, title }));
  state.index = 0;
  state.answers = Array(15).fill(null);
  state.reviewing = false;
  assessment = null;
  renderQuestion();
}

function calculate(values) {
  if (values.length !== questions.length || values.some(value => !Number.isInteger(value) || value < 0 || value > 4)) throw new Error('Answer all 15 questions.');
  const scores = Object.fromEntries(parts.map(part => {
    const indices = questions.flatMap((question, index) => question.part === part.id ? [index] : []);
    return [part.id, Math.round(indices.reduce((sum, index) => sum + values[index], 0) / 12 * 100)];
  }));
  const overall = Math.round(values.reduce((sum, value) => sum + value, 0) / 60 * 100);
  // Progress is sequential: a high average cannot conceal a missing foundation.
  const focusIndex = parts.findIndex((part, partIndex) => values.slice(partIndex * 3, partIndex * 3 + 3).some(value => value < 3));
  const stageIndex = focusIndex < 0 ? parts.length - 1 : focusIndex;
  const stage = parts[stageIndex];
  const focus = stage;
  const frameworkStages = [
    { number: 1, name: 'Define value', detail: 'Clarify the outcome and current work before choosing AI.' },
    { number: 2, name: 'Find opportunities', detail: 'Prioritize a use case with clear value and an owner.' },
    { number: 3, name: 'Design the approach', detail: 'Choose the skills, tools, data, ownership, and safeguards needed.' },
    { number: 4, name: 'Test in real work', detail: 'Try the use case with real users and compare it with a baseline.' },
    { number: 5, name: 'Implement and enable', detail: 'Make the workflow repeatable and equip the people using it.' },
    { number: 6, name: 'Measure and improve', detail: 'Track results, refine the process, and decide what to expand.' }
  ];
  const next = stageIndex === 0 ? (values[1] < 2 || values[2] < 2 ? 0 : 1) : stageIndex === 1 ? 2 : stageIndex === 2 ? 3 : stageIndex === 3 ? 4 : 5;
  return { scores, overall, stage, focus, frameworkStage: frameworkStages[next] };
}

function renderQuestion() {
  const question = questions[state.index];
  const value = state.answers[state.index];
  guide.innerHTML = `<div class="guide-progress"><span>${escapeHTML(state.route.band)} · Question ${state.index + 1} of 15 · ${escapeHTML(parts.find(part => part.id === question.part).name)}</span><div role="progressbar" aria-label="Questions answered" aria-valuemin="0" aria-valuemax="15" aria-valuenow="${state.answers.filter(answer => answer !== null).length}">${questions.map((_, index) => `<i aria-hidden="true" class="${state.answers[index] !== null ? 'active' : ''}"></i>`).join('')}</div></div>
    <h3 tabindex="-1" data-guide-heading>${escapeHTML(question.title)}</h3>
    <div class="guide-options guide-options-five" role="group" aria-label="${escapeHTML(question.title)}">${optionsFor(state.route, state.index).map((label, score) => `<button type="button" data-answer="${score}" aria-pressed="${value === score}"><strong>${score}</strong><span>${escapeHTML(label)}</span></button>`).join('')}</div>
    <div class="guide-controls"><button type="button" class="guide-back" data-back>${state.reviewing ? 'Back to review' : state.index ? 'Previous question' : 'Change my path'}</button><button type="button" class="button" data-next ${value === null ? 'disabled' : ''}>${state.reviewing ? 'Save answer' : state.index === questions.length - 1 ? 'Review my answers' : 'Next question'}</button></div>`;
  guide.querySelector('[data-guide-heading]')?.focus();
}

function renderReview() {
  state.reviewing = false;
  guide.innerHTML = `<div class="guide-review"><span class="eyebrow">Before your results</span><h3 tabindex="-1" data-guide-heading>Review your 15 answers</h3><p>Check what best describes your work today. You can edit any answer before seeing your five-part profile.</p>${parts.map((part, partIndex) => `<section><h4>${escapeHTML(part.name)}</h4>${questions.slice(partIndex * 3, partIndex * 3 + 3).map((question, offset) => { const index = partIndex * 3 + offset; return `<div class="guide-review-row"><div><strong>${index + 1}. ${escapeHTML(question.title)}</strong><span>${escapeHTML(optionsFor(state.route, index)[state.answers[index]])}</span></div><button type="button" data-edit-index="${index}" aria-label="Edit question ${index + 1}">Edit</button></div>`; }).join('')}</section>`).join('')}<div class="guide-controls"><button type="button" class="guide-back" data-edit-index="14">Previous question</button><button type="button" class="button" data-see-results>See my results</button></div></div>`;
  guide.querySelector('[data-guide-heading]')?.focus();
}

function scoreRows(result) {
  return parts.map((part, index) => `<div class="readiness-row"><div><span>${String(index + 1).padStart(2, '0')} · ${escapeHTML(part.name)}</span><strong>${result.scores[part.id]}%</strong></div><div class="readiness-track" role="img" aria-label="${escapeHTML(part.name)}: ${result.scores[part.id]} percent"><i style="width:${result.scores[part.id]}%"></i></div></div>`).join('');
}

function renderScores() {
  assessment = calculate(state.answers);
  guide.innerHTML = `<div class="guide-result"><span class="eyebrow">Your self-assessment snapshot</span><h3 tabindex="-1" data-guide-heading>${assessment.overall}% self-rated overall</h3>
    <p class="guide-result-lead">Next focus: <strong>${escapeHTML(assessment.focus.name)}</strong>. ${escapeHTML(assessment.focus.action)}</p><p>${escapeHTML(state.route.label)} · Goal: ${escapeHTML(state.goal.label)}</p><p>Each percentage summarizes three answers. Your next focus is the first area with an answer below consistent practice (3 of 4). This is a directional guide, not a validated diagnosis or comparison with others.</p>
    <div class="readiness-scores">${scoreRows(assessment)}</div>
    <div class="framework-next"><span class="kicker">A suggested next step</span><p><strong>${escapeHTML(assessment.frameworkStage.name)}:</strong> ${escapeHTML(assessment.frameworkStage.detail)}</p><a href="framework.html#phase-${assessment.frameworkStage.number}">Explore this stage of the transformation framework</a></div>
    <div class="readiness-gate"><h4>Get your one-page action report</h4><p>Enter your details to open a tailored report here. It includes your five scores, a first priority, and a 30/60/90-day action path. It is not automatically emailed.</p>
      <form data-report-form novalidate>
        <div class="contact-field-row"><div class="contact-field"><label for="report-name">Your name *</label><input id="report-name" name="name" autocomplete="name" required></div><div class="contact-field"><label for="report-email">Email address *</label><input id="report-email" name="email" type="email" autocomplete="email" required></div></div>
        <div class="contact-field"><label for="report-organization">Business or organization (optional)</label><input id="report-organization" name="organization" autocomplete="organization"></div>
        <div class="contact-field"><label class="report-consent"><input type="checkbox" name="consent" required> I agree to share my name, email, and assessment results with Ojobo through Formspree so he can provide and discuss my report.</label></div>
        <p class="report-privacy">Your answers are submitted only when you request the report. Do not include sensitive or confidential information.</p>
        <button class="button" type="submit" ${validEndpoint ? '' : 'disabled'} data-report-submit>Open my report</button><p role="status" data-report-status>${validEndpoint ? '' : 'The report form is temporarily unavailable. You can contact Ojobo directly.'}</p>
      </form></div><div class="guide-result-actions"><button type="button" class="guide-back" data-review>Review my answers</button><a class="arrow-link" href="contact.html#choose-a-conversation">Discuss this with Ojobo</a><button type="button" class="guide-back" data-reset>Start again</button></div></div>`;
  guide.querySelector('[data-guide-heading]')?.focus();
}

function reportPlan(result, route, goal) {
  const plan = focusPlans[result.focus.id];
  return [`Set a baseline for ${goal.focus}. ${audienceFocus[route.id][parts.indexOf(result.focus)]}`, `${plan[1]} Compare ${goal.focus} with that baseline.`, `${plan[2]} Use the results to decide the next step.`];
}

function reportMarkup(result, name, route = state.route, goal = state.goal) {
  const weak = result.focus;
  const plan = reportPlan(result, route, goal);
  return `<article class="ai-report"><div class="ai-report-head"><span>OJOBO AGBO EJE · AI STARTING POINT</span><h1>Your AI action report</h1><p>Prepared for ${escapeHTML(name)} · ${escapeHTML(route.label)} · ${new Date().toLocaleDateString()}</p></div>
    <div class="ai-report-summary"><div><span>Overall self-assessment</span><strong>${result.overall}%</strong></div><div><span>Next focus</span><strong>${escapeHTML(result.focus.name)}</strong></div></div>
    <p><strong>Your goal:</strong> ${escapeHTML(goal.label)}. Focus first on ${escapeHTML(result.focus.name.toLowerCase())}: ${escapeHTML(result.focus.action)} This is a directional self-assessment, not a validated readiness certification.</p>
    <h2>Your five-part profile</h2><div class="ai-report-scores">${scoreRows(result)}</div>
    <h2>Where to focus first</h2><p><strong>${escapeHTML(weak.name)}:</strong> ${escapeHTML(audienceFocus[route.id][parts.indexOf(weak)])}</p><p>For your goal, track ${escapeHTML(goal.focus)} against a baseline.</p>
    <p class="ai-report-framework"><strong>Suggested framework step ${result.frameworkStage.number}: ${escapeHTML(result.frameworkStage.name)}.</strong> ${escapeHTML(result.frameworkStage.detail)} <a href="https://ojoboagboeje.com/framework/#phase-${result.frameworkStage.number}">Explore this stage online.</a></p>
    <div class="ai-report-plan"><div><strong>First 30 days</strong><p>${escapeHTML(plan[0])}</p></div><div><strong>By 60 days</strong><p>${escapeHTML(plan[1])}</p></div><div><strong>By 90 days</strong><p>${escapeHTML(plan[2])}</p></div></div>
    <div class="ai-report-footer"><p>Want to turn this snapshot into a practical plan? <strong>ojoboagboeje.com/contact/</strong></p><span>© ${new Date().getFullYear()} Ojobo Agbo Eje</span></div></article>`;
}

function showReport(name) {
  state.submitted = true;
  const markup = reportMarkup(assessment, name);
  guide.innerHTML = `<div class="guide-result"><span class="eyebrow">Your one-page report is ready</span>${markup}<div class="guide-result-actions"><button type="button" class="button" data-print>Print or save as PDF</button><a class="arrow-link" href="contact.html#choose-a-conversation">Discuss the next step</a><button type="button" class="guide-back" data-reset>Start again</button></div></div>`;
  document.querySelector('#ai-report-print')?.remove();
  const print = document.createElement('div'); print.id = 'ai-report-print'; print.innerHTML = markup; document.body.append(print);
  guide.scrollIntoView({ block: 'start' });
}

if (guide) {
  guide.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || !guide.contains(button)) return;
    if (button.hasAttribute('data-answer')) {
      state.answers[state.index] = Number(button.dataset.answer);
      for (const option of guide.querySelectorAll('[data-answer]')) option.setAttribute('aria-pressed', String(option === button));
      guide.querySelector('[data-next]').disabled = false;
      const progress = guide.querySelector('[role="progressbar"]');
      progress.setAttribute('aria-valuenow', String(state.answers.filter(answer => answer !== null).length));
      progress.querySelectorAll('i')[state.index].classList.add('active');
    }
    else if (button.hasAttribute('data-next')) {
      if (state.answers[state.index] === null) return;
      if (state.reviewing) renderReview();
      else if (state.index < questions.length - 1) { state.index += 1; renderQuestion(); } else renderReview();
    } else if (button.hasAttribute('data-back')) {
      if (state.reviewing) renderReview();
      else if (state.index > 0) { state.index -= 1; renderQuestion(); } else renderIntro();
    } else if (button.hasAttribute('data-edit-index')) {
      state.index = Number(button.dataset.editIndex); state.reviewing = true; renderQuestion();
    } else if (button.hasAttribute('data-see-results')) {
      renderScores();
    } else if (button.hasAttribute('data-review')) {
      renderReview();
    } else if (button.hasAttribute('data-reset')) {
      state.index = 0; state.answers = []; state.route = null; state.goal = null; state.submitted = false; state.reviewing = false; assessment = null;
      document.querySelector('#ai-report-print')?.remove(); renderIntro(); guide.scrollIntoView({ block: 'start' });
    } else if (button.hasAttribute('data-print') && state.submitted) window.print();
  });
  guide.addEventListener('submit', async event => {
    const routeForm = event.target.closest('[data-route-form]');
    if (routeForm) {
      event.preventDefault();
      if (!routeForm.reportValidity()) return;
      const selected = new FormData(routeForm);
      const route = routes.find(item => item.id === selected.get('route'));
      const goal = goals.find(item => item.id === selected.get('goal'));
      if (route && goal) beginAssessment(route, goal);
      return;
    }
    const form = event.target.closest('[data-report-form]'); if (!form) return;
    event.preventDefault(); if (!form.reportValidity() || !validEndpoint || !assessment) return;
    const button = form.querySelector('[data-report-submit]');
    const status = form.querySelector('[data-report-status]');
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    data.set('subject', 'AI Starting Point assessment');
    data.set('form_type', 'AI Starting Point report request');
    data.set('audience', state.route.label);
    data.set('audience_size', state.route.band);
    data.set('primary_goal', state.goal.label);
    data.set('overall_readiness_percent', String(assessment.overall));
    data.set('next_focus', assessment.focus.name);
    data.set('suggested_framework_stage', `${assessment.frameworkStage.number}. ${assessment.frameworkStage.name}`);
    for (const part of parts) data.set(`${part.id}_percent`, String(assessment.scores[part.id]));
    data.set('answers_15', questions.map((question, index) => `${index + 1}. ${question.title} — ${state.answers[index]}/4: ${optionsFor(state.route, index)[state.answers[index]]}`).join('\n'));
    button.disabled = true; button.textContent = 'Preparing report…'; status.textContent = 'Submitting your answers…';
    try {
      const response = await fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        const detail = Array.isArray(payload.errors) ? payload.errors.map(error => error.message).filter(Boolean).join(' ') : '';
        throw new Error(detail || (response.status === 429 ? 'Too many requests. Please wait and try again.' : 'The report could not be prepared. Please try again.'));
      }
      showReport(name);
    } catch (error) { status.textContent = error.message || 'The report could not be prepared. Please try again.'; button.disabled = false; button.textContent = 'Open my report'; }
  });
  renderIntro();
}
