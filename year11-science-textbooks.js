/* Continuous reading editions of the authored Year 11 ATAR textbooks. */
(() => {
'use strict';
const e = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const copy = value => '<p>' + e(value) + '</p>';
const title = value => e(value.replace(/^\d+ · /, ''));
const hbSyllabus = 'https://senior-secondary.scsa.wa.edu.au/__data/assets/pdf_file/0018/1232622/Human-Biology-ATAR-Year-11-Syllabus-for-teaching-from-2026.PDF';
const cSyllabus = 'https://senior-secondary.scsa.wa.edu.au/__data/assets/pdf_file/0005/1232519/Chemistry-ATAR-Year-11-Syllabus-for-teaching-from-2026.PDF';

function saved(key) {
  try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; }
}

function solution(answer) {
  return Array.isArray(answer) ? '<ol>' + answer.map(step => '<li>' + e(step.replace(/\s*\[\d+\]$/,'')) + '</li>').join('') + '</ol>' : copy(answer);
}

function example(prompt, answer, label, marks, draftKey) {
  return '<div class="science-textbook-example"><h4>' + e(label) + '</h4>' + copy(prompt) +
    (marks ? '<p><strong>' + e(marks) + ' marks</strong></p>' : '') +
    (draftKey ? '<label class="science-textbook-draft">Your working<textarea rows="4" data-textbook-draft="' +
      e(draftKey) + '"></textarea></label>' : '') +
    '<details><summary>Show worked solution</summary>' + solution(answer) + '</details></div>';
}

function chapterSection(heading, content, id) {
  return '<section class="science-textbook-section"><h3' + (id ? ' id="' + id + '" tabindex="-1"' : '') + '>' + e(heading) + '</h3>' + content + '</section>';
}

function quiz(questions, key, index) {
  return '<div data-textbook-quiz="' + key + '">' + questions.map(([question, options], i) =>
    '<fieldset><legend>' + (questions.length > 1 ? (i + 1) + '. ' : '') + (questions[i][4]?.qHtml || e(question)) + '</legend>' +
    options.map((option, j) => '<label><input type="radio" name="textbook-' + index + '-' + i +
      '" value="' + j + '"> ' + (questions[i][4]?.oHtml?.[j] || e(option)) + '</label>').join('') +
    '<p data-explanation aria-live="polite"></p></fieldset>').join('') +
    '<button class="btn" type="button">Check ' + (questions.length > 1 ? 'answers' : 'answer') +
    '</button><p data-score role="status"></p></div>';
}

function wireQuiz(root, questions, marked = () => {}) {
  root.querySelector('button').onclick = () => {
    let correct = 0;
    root.querySelectorAll('fieldset').forEach((field, i) => {
      const [, options, answer, explanation, rich] = questions[i];
      const selected = field.querySelector('input:checked');
      const right = selected && Number(selected.value) === answer;
      if (right) correct++;
      const feedback = field.querySelector('[data-explanation]');
      const reason = rich?.whyHtml || e(explanation);
      feedback.innerHTML = right ? 'Correct. ' + reason :
        (selected ? 'Review. ' : 'Unanswered. ') + 'Answer: ' + (rich?.oHtml?.[answer] || e(options[answer])) + '. ' + reason;
    });
    if (questions.length > 1) root.querySelector('[data-score]').textContent =
      correct + ' of ' + questions.length + ' correct. ' +
      (correct === questions.length ? 'Concept check passed.' : 'Review the explanations, then try again.');
    marked(correct === questions.length);
  };
}

function hbFigure(key, assets) {
  const image = assets[key];
  return '<figure class="science-textbook-photo"><a href="' + e(image.src) +
    '" target="_blank" rel="noopener"><img loading="lazy" decoding="async" src="' + e(image.src) +
    '" alt="' + e(image.alt || image.title) + '"></a><figcaption><strong>' + e(image.title) +
    '.</strong> ' + e(image.guide || window.HBFreshImageGuides?.[key] || image.alt) +
    '<small>' + e(image.author) + ' · <a href="' + e(image.source) +
    '">Image source</a> · <a href="' + e(image.licenseUrl) + '">' + e(image.license) +
    '</a>. ' + e(image.changes) + '</small></figcaption></figure>';
}

function table(t) {
  if (!t?.headers || !t.rows) return '';
  return '<div class="science-textbook-table"><table><caption>' + e(t.title) +
    '</caption><thead><tr>' + t.headers.map(h => '<th scope="col">' + e(h) + '</th>').join('') +
    '</tr></thead><tbody>' + t.rows.map(row => '<tr>' + row.map(cell => '<td>' + e(cell) + '</td>').join('') +
    '</tr>').join('') + '</tbody></table></div>';
}

const addedPictures = {
 'che11-atoms-accounting': ['Simplified mass spectrum for the worked example',
  '<path d="M95 40V220H580" fill="none" stroke="#18374d" stroke-width="3"/><path d="M240 220V76 M440 220V164" stroke="#087b70" stroke-width="9"/><text x="214" y="66">72 units</text><text x="414" y="154">28 units</text><text x="226" y="246">63</text><text x="426" y="246">65</text><text x="521" y="247">m/z</text><text x="18" y="26">Relative peak area</text>',
  'Under the stated assumptions, peak position gives isotope mass and relative peak area gives the weighting.'],
 'che11-chromatography-gases-tlc': ['TLC plate showing the sample and both standards',
  '<rect x="120" y="21" width="360" height="237" rx="4" fill="#e7f6f3" stroke="#18374d"/><path d="M123 35H477 M123 215H477" stroke="#526d82" stroke-dasharray="7 5"/><circle cx="206" cy="161" r="8" fill="#087b70"/><circle cx="304" cy="83" r="8" fill="#236ba4"/><circle cx="404" cy="161" r="8" fill="#087b70"/><circle cx="404" cy="83" r="8" fill="#236ba4"/><text x="492" y="42">Solvent front</text><text x="492" y="221">Baseline</text><text x="193" y="244">A</text><text x="296" y="244">B</text><text x="377" y="244">Sample</text>',
  'All distances are measured from the same baseline. Similar spot heights support, but do not establish, a match to the reference standards.'],
 'hb11-unit2-synthesis': ['Punnett square for two Aa parents',
  '<path d="M220 55H450V253H220Z M335 55V253 M220 154H450" stroke="#18374d" fill="none" stroke-width="2"/><rect x="336" y="155" width="112" height="96" fill="#bee9e2"/><text x="273" y="43">A</text><text x="388" y="43">a</text><text x="197" y="111">A</text><text x="197" y="212">a</text><text x="267" y="112">AA</text><text x="384" y="112">Aa</text><text x="267" y="212">Aa</text><text x="384" y="212">aa</text>',
  'One in four outcomes is aa. Among the three unaffected outcomes, two are Aa carriers.'],
 'hb11-screening': ['Screening results organised by test outcome and actual condition',
  '<path d="M148 61H601V235H148Z M375 61V235 M148 147H601" stroke="#18374d" stroke-width="2" fill="none"/><rect x="150" y="63" width="223" height="82" fill="#bee9e2"/><text x="185" y="49">Condition present</text><text x="410" y="49">Condition absent</text><text x="21" y="110">Test positive</text><text x="18" y="199">Test negative</text><text x="247" y="110">18</text><text x="474" y="110">12</text><text x="253" y="199">2</text><text x="468" y="199">168</text>',
  'Sensitivity uses the first column (18 out of 20). The proportion of positives that are affected uses the first row (18 out of 30).']
};

function addedFigure(id) {
  const figure = addedPictures[id];
  if(!figure)return '';
  const [name, drawing, caption] = figure;
  return '<figure class="science-textbook-original"><div class="science-textbook-table"><svg viewBox="0 0 670 275" role="img" aria-label="'+e(name)+'"><title>'+e(name)+'</title><g font-family="system-ui,sans-serif" font-size="17" fill="#18374d">'+drawing+'</g></svg></div><figcaption>'+e(caption)+'</figcaption></figure>';
}

function humanBiology(m) {
  const imageLibrary = window.HBFreshImages;
  const misconceptions = [].concat(m.mis || []);
  const lessonText=m.sections.map(part=>part.join(' ')).join(' ').toLowerCase();
  const terms=Object.entries(window.HBTextbookGlossary || {}).filter(([term])=>lessonText.includes(term.toLowerCase()));
  const glossary=terms.length ? chapterSection('Key terms','<dl>'+terms.map(([term,definition])=>'<dt><strong>'+e(term)+'</strong></dt><dd>'+e(definition)+'</dd>').join('')+'</dl>') : '';
  const placements = new Map();
  m.images.forEach((key, i) => {
    const pos = Math.min(m.sections.length - 1, Math.floor((i + 1) * m.sections.length / (m.images.length + 1)));
    placements.set(pos, [...(placements.get(pos) || []), key]);
  });
  const content = copy(m.goal) + '<p><strong>Before you start.</strong> ' + e(m.prior) + '</p>' +
    m.sections.map(([heading, paragraph], i) => chapterSection(heading,
      copy(paragraph) + (placements.get(i) || []).map(key => hbFigure(key,imageLibrary)).join(''), 'textbook-theory-' + i)).join('') +
    (m.tables || []).map(table).join('') +
    (misconceptions.length ? chapterSection('Common errors', '<ul>' + misconceptions.map(item => '<li>' + e(item) + '</li>').join('') + '</ul>') : '');
  const worked = [m.worked, ...(m.workedMore || []), ...(additional[m.id] || [])];
  return {content:content+glossary, worked: worked.map(([q,a],i) => example(q,a,'Example ' + (i + 1))).join(''),
    practice:m.practice.map(([q,a,marks],i) => example(q,a,'Question ' + (i + 1),marks,'hb-practice-'+i)).join(''),
    check:[m.quiz,...(m.quizzes || [])],
    links:m.references?.length?m.references:[(String(m.year)==='12'?['SCSA Human Biology ATAR Year 12 syllabus and support','https://senior-secondary.scsa.wa.edu.au/syllabus-and-support-materials/science/human-biology']:['SCSA Human Biology ATAR Year 11 syllabus',hbSyllabus]),['OpenStax Anatomy and Physiology 2e','https://openstax.org/details/books/anatomy-and-physiology-2e']], outline:m.sections.map(([heading],i)=>['textbook-theory-'+i,heading])};
}

function chemistry(m, player) {
  const checks = m.bank.map(q => [q.q,q.o,q.a,q.why]);
  const outline = [];
  const checksHere = [];
  const interactive = [];
  const content = m.screens.map((s,i) => {
    const id = 'textbook-theory-' + i;
    if (s.kind === 'learn') {
      outline.push([id,s.title]);
      const image = s.diagram ? player.figure(s.diagram).replace(/\bid="arr"/g,'id="textbook-arrow-'+i+'"')
        .replace(/url\(#arr\)/g,'url(#textbook-arrow-'+i+')') : '';
      return chapterSection(s.title,copy(s.text)+image,id);
    }
    if (s.kind === 'check') {
      const bank = [checks[s.q]];
      checksHere.push([i,bank]);
      return chapterSection('Check the key idea',quiz(bank,String(i),i));
    }
    if (s.kind === 'interactive') {
      interactive.push([i,s.model]);
      return chapterSection(s.title,'<div data-chemistry-model="'+i+'">'+player.interactiveHtml(s.model)+'</div>');
    }
    if (s.kind === 'reference') {
      const page = document.createElement('div');
      page.innerHTML = s.html;
      page.querySelector('h3')?.remove();
      page.querySelectorAll('p').forEach(p=>{if (/^Work through the explained models/.test(p.textContent)) p.remove()});
      return chapterSection('Learning goals',page.innerHTML);
    }
    return '';
  }).join('');
  const worked = m.questions.filter(q => !q.practice);
  const practice = m.questions.filter(q => q.practice);
  return {content,
    worked:worked.map((q,i)=>example(q.prompt,q.steps,'Example '+(i+1)+' · '+q.title,q.marks)).join('') +
      (additional[m.id] || []).map(([q,a],i)=>example(q,a,'Example '+(worked.length+i+1))).join(''),
    practice:practice.map((q,i)=>example(q.prompt,q.steps,'Question '+(i+1)+' · '+q.title,q.marks,q.id)).join(''),
    check:checks, outline, checksHere, interactive,
    links:[(String(m.year)==='12'?['SCSA Chemistry ATAR Year 12 syllabus and support','https://senior-secondary.scsa.wa.edu.au/syllabus-and-support-materials/science/chemistry']:['SCSA Chemistry ATAR Year 11 syllabus',cSyllabus]),['OpenStax Chemistry 2e','https://openstax.org/details/books/chemistry-2e']]};
}

function open(topic,host,course) {
  const chem = course === 'Chemistry ATAR';
  const player = window.ChemistryATARPlayer;
  const year=String(topic.year || document.getElementById('year')?.value || '11');
  const modules = chem ? window.ChemistryATAR : year==='12' ? window.HBFreshCourse?.modules : window.HBYear11Course?.modules;
  const m = modules?.find(module => String(module.year)===year && module.id===topic.id);
  if (!m) return false;
  return mount(host,course,m,chem ? chemistry(m,player) : humanBiology(m),chem?player:window.HumanBiologyATARPlayer,chem?'sv-chemistry-v1-':'sv-human-biology-textbook-');
}

function mount(host,course,m,data,player,storagePrefix) {
  document.body.classList.add('senior-lms-open');
  const key = 'sv-account:'+window.LessonJourneyAccountUid+':'+storagePrefix+m.id;
  const record = saved(key);
  if(course==='Human Biology ATAR'&&!record.drafts){
    const legacy=saved('hb-textbook:v2:'+window.LessonJourneyAccountUid+':'+m.id);
    record.drafts=Object.fromEntries(Object.entries(legacy.answers || {}).map(([i,answer])=>['hb-practice-'+i,answer]));
    if(legacy.passed===true)record.masterPassed=true;
  }
  const year=String(m.year);
  const marker=course==='Science'?'data-lower-science-reading':year==='12'?'data-year12-reading':'data-year11-reading';
  const sections = [...data.outline,['textbook-worked','Worked examples'],['textbook-practice','Practice questions'],['textbook-check','Check understanding']];
  host.innerHTML = '<article class="sv-screen science-textbook" '+marker+'><header><p class="science-textbook-course">YEAR '+e(year)+' · '+
    e(course.toUpperCase())+'</p><h2>'+title(m.title)+'</h2><p>'+e(m.unit)+'</p></header>'+
    '<nav aria-label="In this lesson"><details><summary>In this lesson</summary><ul>'+
    sections.map(([id,name])=>'<li><a href="#'+id+'">'+e(name)+'</a></li>').join('')+'</ul></details></nav>'+
    data.content+chapterSection('Worked examples',addedFigure(m.id)+data.worked+(window.Year12TextbookScenarios?.forCourse(m.id)||''),'textbook-worked')+
    chapterSection('Practice questions',data.practice,'textbook-practice')+
    chapterSection('Check understanding',quiz(data.check,'final','final'),'textbook-check')+
    chapterSection('References','<ul>'+data.links.map(([name,url])=>'<li><a href="'+e(url)+'">'+e(name)+'</a></li>').join('')+'</ul>')+'</article>';
  const root = host.querySelector('['+marker+']');
  const persist=()=>{try{localStorage.setItem(key,JSON.stringify(record));}catch{}};
  record.drafts ||= {};
  root.querySelectorAll('[data-textbook-draft]').forEach(field=>{
    const id=field.dataset.textbookDraft;
    field.value=record.drafts[id] || '';
    field.oninput=()=>{record.drafts[id]=field.value;persist();};
  });
  root.dataset.masterPassed = String(record.masterPassed===true);
  const openSection = id => {
    const heading = root.querySelector('#'+id);
    if(!heading)return;
    heading.focus({preventScroll:true});
    heading.scrollIntoView({block:'start'});
  };
  root.querySelector('nav').onclick = event => {
    const link = event.target.closest('a');
    if(!link)return;
    event.preventDefault();
    openSection(link.getAttribute('href').slice(1));
  };
  wireQuiz(root.querySelector('[data-textbook-quiz="final"]'),data.check,pass=>{
    if(pass){
      record.masterPassed=true;
      root.dataset.masterPassed='true';
      persist();
      window.dispatchEvent(new Event('vault-journey-updated'));
    }
  });
  for(const [i,questions] of data.checksHere || []) wireQuiz(root.querySelector('[data-textbook-quiz="'+i+'"]'),questions);
  for(const [i,model] of data.interactive || []) player.wireInteractive(root.querySelector('[data-chemistry-model="'+i+'"]'),model);
  const active = {practice:()=>openSection('textbook-practice'),mastery:()=>openSection('textbook-check')};
  if(data.afterMount)data.afterMount(root);
  player.current=active;
  return true;
}

const additional = {
 'che11-atoms-accounting': [['A simplified mass spectrum contains peaks at m/z 63 and 65 with relative peak areas 72 and 28. Assume singly charged ions and isotope masses of 63.0 u and 65.0 u. Estimate the relative atomic mass.', ['The peak positions give masses in this simplified singly charged spectrum. The areas represent relative abundances, so divide each by 72 + 28.', 'Aᵣ = 63.0(0.72) + 65.0(0.28) = 45.36 + 18.20 = 63.56, or about 63.6.', 'The result is dimensionless and closer to 63.0 because that isotope is more abundant. A value of 64.0 would assume equally abundant isotopes.']]],
 'che11-materials-ionic-metallic': [['An unknown solid is hard and brittle. It does not conduct as a solid, but its melt conducts. Explain which bonding model best fits, and predict the formula when the ions are Al³⁺ and O²⁻.', ['In an ionic lattice, strong electrostatic attractions keep ions in fixed average positions. A solid has no mobile charge-carrying ions. Melting frees the ions to move through the liquid.', 'A force that shifts layers can place ions of like charge next to one another. Repulsion helps the crystal split.', 'The least common multiple of 3 and 2 is 6. Two Al³⁺ give +6 and three O²⁻ give −6, so the neutral formula unit is Al₂O₃.']]],
 'che11-quantities-energy-limiting': [['The equation 2Al + 3Cl₂ → 2AlCl₃ describes an ideal reaction. If 5.40 g Al reacts with 14.18 g Cl₂, determine the limiting reactant and the theoretical mass of product. Use M(Al) = 26.98, M(Cl₂) = 70.90 and M(AlCl₃) = 133.33 g mol⁻¹.', ['Convert mass to amount. n(Al) = 5.40/26.98 = 0.200 mol. n(Cl₂) = 14.18/70.90 = 0.2000 mol.', 'Compare n divided by the balancing coefficient. For Al this is 0.100 mol and for Cl₂ it is 0.06667 mol. Cl₂ runs out first.', 'n(AlCl₃) = 0.2000 × 2/3 = 0.1333 mol. m = 0.1333 × 133.33 = 17.8 g to three significant figures.', 'The product mass is less than the total starting mass because some aluminium remains.']]],
 'che11-quantities-energy-calorimetry': [['A 0.350 g sample of ethanol heats 150.0 g of water from 21.5°C to 33.5°C. Estimate the experimental molar enthalpy of combustion. Take c = 4.18 J g⁻¹ °C⁻¹ and M(ethanol) = 46.07 g mol⁻¹.', ['The water gained q = mcΔT = 150.0 × 4.18 × 12.0 = 7524 J = 7.524 kJ.', 'For the calorimetry model the reaction released that energy, so qreaction ≈ −7.524 kJ. The amount burned is 0.350/46.07 = 0.00760 mol.', 'ΔHc = −7.524/0.00760 ≈ −990 kJ mol⁻¹. The negative sign describes the reacting system losing energy. Heat transferred to the apparatus or air would make the measured magnitude too small.']]],
 'che11-shape-imf-shape': [['Compare BF₃ and NH₃. Predict molecular shape and whether each has a permanent dipole.', ['BF₃ has three bonding groups and no lone pairs on boron. The groups arrange approximately 120° apart in a trigonal planar shape.', 'Each B–F bond is polar. Its three identical dipoles cancel by symmetry, so BF₃ is non-polar.', 'NH₃ has three bonding groups and one lone pair on nitrogen. The four domains have a tetrahedral arrangement but the atoms form a trigonal pyramidal shape. The bond dipoles have a non-zero vector sum, so NH₃ is polar.']]],
 'che11-chromatography-gases-tlc': [['A TLC sample shows spots at 1.8 cm and 4.4 cm from the baseline. The solvent front is at 6.0 cm. Standards on the same plate have Rf values 0.30 and 0.72. Interpret the sample.', ['Calculate each Rf using the same baseline and solvent front: 1.8/6.0 = 0.30 and 4.4/6.0 ≈ 0.73. Rf is a ratio with no units.', 'The two resolved spots indicate at least two detected components. Both positions are consistent with the standards to the precision of the measurement.', 'Compounds can share an Rf under one set of conditions. A second solvent or complementary evidence can strengthen the identification.']]],
 'che11-chromatography-gases-gas-quantities': [['Calcium carbonate reacts with excess acid to form CO₂. What volume of dry CO₂ at STP comes from 4.00 g of pure CaCO₃? Use M = 100.09 g mol⁻¹ and Vₘ = 22.71 L mol⁻¹ at 273.15 K and 100 kPa.', ['The balanced equation is CaCO₃(s) + 2H⁺(aq) → Ca²⁺(aq) + CO₂(g) + H₂O(l). The carbonate-to-carbon dioxide ratio is 1:1.', 'n(CaCO₃) = 4.00/100.09 = 0.03996 mol, so n(CO₂) = 0.03996 mol.', 'V = nVₘ = 0.03996 × 22.71 = 0.907 L. Excess acid allows the full sample to react. Wet gas or different temperature and pressure would require further information.']]],
 'che11-solutions-acidity-concentration': [['What volume of 0.500 mol L⁻¹ NaCl stock is required to prepare 250.0 mL of 0.0800 mol L⁻¹ solution? Explain the dilution step.', ['Dilution preserves the moles of NaCl transferred. c₁V₁ = c₂V₂, using consistent units for the two volumes.', 'V₁ = 0.0800 × 250.0 / 0.500 = 40.0 mL. The target is less concentrated, so the stock aliquot must be less than the final volume.', 'Transfer the measured aliquot to a 250.0 mL volumetric flask, make up to the calibration mark and mix. The mark defines the total solution volume.']]],
 'che11-solutions-acidity-precipitation': [['Mix aqueous calcium chloride and aqueous sodium carbonate. Predict the visible change and give the net ionic equation.', ['The ions initially present are Ca²⁺, Cl⁻, Na⁺ and CO₃²⁻. Solubility rules predict that calcium carbonate is insoluble to the approximation used in this question.', 'A white precipitate forms. Ca²⁺(aq) + CO₃²⁻(aq) → CaCO₃(s). Sodium and chloride are spectator ions and cancel from the complete ionic equation.', 'Each side has one Ca, one C and three O atoms. The total charge on each side is zero.']]],
 'che11-solutions-acidity-acids': [['A base reacts with an ammonium salt. Predict the products of aqueous sodium hydroxide and aqueous ammonium chloride, and write the net ionic equation.', ['NaOH provides hydroxide ions. Ammonium ions transfer a proton to hydroxide to form water and ammonia.', 'NH₄⁺(aq) + OH⁻(aq) → NH₃(aq) + H₂O(l). Ammonia can escape as a gas. Sodium and chloride remain in solution as spectator ions.', 'Check charge: +1 and −1 sum to zero on the left, matching the neutral products. Both sides have five hydrogen atoms.']]],
 'che11-rates-inquiry-graphs': [['Carbon dioxide volume is 12 cm³ at 20 s and 33 cm³ at 60 s. Estimate the average rate over this interval and explain how to estimate the instantaneous rate at 20 s.', ['The average rate is ΔV/Δt = (33 − 12)/(60 − 20) = 21/40 ≈ 0.53 cm³ s⁻¹.', 'For the instantaneous rate at 20 s, draw a tangent to the fitted curve at 20 s. Read two well-separated points on the tangent and calculate its gradient.', 'The average value describes the whole interval. The instantaneous value describes how steep the curve is at one time.']]],
 'hb11-lifestyle': [['A class dataset records average resting pulse of 68 beats/min for regularly active students and 78 beats/min for less active students. Compare the means and explain whether the difference shows a cause.', ['The difference is 78 − 68 = 10 beats/min. Relative to 78 beats/min, the active group mean is about 13% lower.', 'A possible explanation is that a larger stroke volume can maintain an adequate resting cardiac output with fewer beats. The observations do not directly measure stroke volume.', 'Group differences in age, sleep, existing health and how measurements were taken could influence the result. A more informative comparison would control the measurement conditions and account for confounding variables.']]],
 'hb11-interventions': [['Compare the biological targets of a replacement heart valve and a pacemaker using the terms mechanical function and electrical coordination.', ['A damaged valve can allow backflow or obstruct forward blood flow. A replacement valve aims to restore effective one-way movement of blood during the cardiac cycle.', 'A pacemaker delivers timed electrical impulses when the heart’s own rhythm or conduction is inadequate. It aims to improve contraction timing.', 'Both may support cardiac output through different mechanisms. The relevant evidence must distinguish impaired valve flow from an electrical timing problem.']]],
 'hb11-unit1-synthesis': [['Explain how an increase in ATP demand in exercising skeletal muscle links the respiratory, circulatory and muscular systems.', ['Actin–myosin cycling and ion transport increase ATP use in active fibres. Aerobic respiration requires a continued supply of oxygen and fuel.', 'Increased ventilation helps maintain alveolar oxygen and carbon dioxide gradients. Increased blood flow to working muscle delivers more oxygen and enables greater carbon dioxide removal.', 'At tissue capillaries oxygen diffuses towards cells where it is being consumed, while carbon dioxide diffuses towards blood. These interacting mechanisms help sustain repeated muscle contractions.']]],
 'hb11-screening': [['A screening test flags 18 of 20 affected cases in a fictional evaluation. It also flags 12 of 180 unaffected cases. Compare sensitivity with the proportion of flagged cases that are affected.', ['Sensitivity looks only at affected cases. It is 18/20 = 90%.', 'A positive result includes both 18 true positives and 12 false positives. Of all 30 flagged cases, 18/30 = 60% are affected.', 'A high sensitivity does not tell you the chance that a flagged case is affected. The latter measure also depends on the false positives and the frequency of the condition in the sample.']]],
 'hb11-fetal-exposures': [['Two studies link an environmental exposure during pregnancy to different frequencies of a developmental outcome. Explain why timing, dose and study design matter.', ['Different structures develop on different schedules. An exposure during a stage of active differentiation can affect a process that is less vulnerable at another time.', 'Dose and duration change the amount of exposure that can reach tissues. A broad exposed/unexposed label may combine substantially different circumstances.', 'A stronger study defines exposure timing and outcomes consistently, accounts for plausible confounders and reports uncertainty. Different frequencies alone do not establish a mechanism.']]],
 'hb11-unit2-synthesis': [['Two unaffected parents are heterozygous for the same autosomal recessive trait. Give the probability of an affected child and explain how meiosis and fertilisation generate that result.', ['Each parent is Aa. The alleles segregate during meiosis, so under ordinary segregation half the gametes carry A and half carry a.', 'Random fertilisation produces AA, Aa, aA and aa, each with probability 1/4 in this model. The affected genotype is aa, so the probability is 25%.', 'Among the unaffected outcomes, two of the three are carriers. The conditional probability of being a carrier given unaffected is 2/3.']],
   ['Explain why cells in the same person can share a genome but produce very different proteins.', ['Mitosis generally transmits a copy of the genome to each daughter cell. Differentiation alters which genes are active and when.', 'Regulation of transcription changes which mRNAs are produced. Different collections of mRNA can yield different proteins at ribosomes.', 'The resulting protein differences help explain why a muscle cell can specialise in contraction while an epithelial cell can specialise in selective exchange.']]],
 'hb11-inquiry-data': [['A measurement rises from 8.0 units to 11.2 units after treatment. A comparison group rises from 8.0 units to 9.0 units. Interpret the change.', ['Treatment group change = 3.2 units, or 3.2/8.0 × 100 = 40%. The comparison change is 1.0 unit, or 12.5%.', 'The difference between mean changes is 2.2 units. This contrasts the treatment response with the change observed without treatment.', 'Ask how much the individual results vary and whether the groups were comparable. These means alone do not describe uncertainty or establish causation.']]],
 'hb11-inquiry-evidence': [['A report claims that a learning intervention improves test performance, citing a class of 24 students measured only after the intervention. Evaluate its evidence.', ['There is no baseline to show change and no comparison group to estimate the result without the intervention.', 'Earlier attainment, differences in teaching and the test conditions could all influence the result. One class also limits generalisation.', 'A stronger design would measure starting performance, use a comparison group, define the outcome in advance and report both typical performance and variability.']]],
 'hb11-enzyme-investigation': [['Across identical reaction times, an enzyme investigation gives product amounts of 2.0, 5.0 and 1.0 units at 10°C, 30°C and 70°C respectively. Explain the pattern and a measurement limitation.', ['The largest product measurement in this set was at 30°C. From 10°C to 30°C greater molecular kinetic energy can increase successful enzyme–substrate interactions.', 'A low result at 70°C is consistent with heat disrupting the enzyme’s shape and reducing active-site function, given the other conditions were controlled.', 'Three temperatures do not locate an exact optimum. Repeat at closer temperature intervals and estimate initial rates to test the explanation.']]]
};

const style=document.createElement('style');
style.textContent=`
.science-textbook { max-width: 950px; margin-inline: auto; line-height: 1.65; }
.science-textbook header h2 { line-height: 1.18; }
.science-textbook-course { font-size: .82rem; font-weight: 700; letter-spacing: .06em; }
.science-textbook nav { margin-block: 1.25rem; }
.science-textbook summary { cursor: pointer; font-weight: 700; }
.science-textbook-section { border-top: 1px solid #a8c9c5; padding-top: 1rem; margin-top: 1.7rem; }
.science-textbook-section h3 { scroll-margin-block-start: 1rem; }
.science-textbook-example { border: 1px solid #b5cfcd; border-radius: 12px; margin-block: .9rem; padding: 1rem; }
.science-textbook-example h4 { margin: 0 0 .5rem; }
.science-textbook-draft { display: block; margin-block: .7rem; }
.science-textbook-draft textarea { display: block; width: 100%; margin-top: .35rem; }
.science-textbook-example details { margin-top: .7rem; }
.science-textbook-photo { margin: 1.25rem 0; padding: 1rem; border: 1px solid #b5cfcd; border-radius: 12px; }
.science-textbook-original { margin: 1rem 0; }
.science-textbook-original svg { width: 100%; height: auto; min-width: 420px; background: #f4fafc; border-radius: .5rem; }
.science-textbook-photo img { display: block; max-width: 100%; max-height: 650px; height: auto; margin-inline: auto; }
.science-textbook-photo figcaption { margin-top: .75rem; }
.science-textbook-photo small { display: block; }
.science-textbook-table, .science-textbook .che-svg { overflow-x: auto; }
.science-textbook .che-svg svg { width: 100%; height: auto; min-width: 550px; }
.science-textbook table { width: 100%; border-collapse: collapse; }
.science-textbook td,.science-textbook th { padding: .5rem; border: 1px solid #b5cfcd; }
.science-textbook fieldset { margin: .8rem 0; padding: .7rem 1rem; border: 1px solid #b5cfcd; }
.science-textbook fieldset label { display: block; margin-block: .4rem; }
`;
document.head.append(style);
for(const m of window.ChemistryATAR || []){
  if(String(m.year)==='11')m.subtitle=m.screens.filter(s=>s.kind==='learn').length+' reading sections · labelled diagrams · worked examples';
}
window.Year11ScienceTextbooks={open,mount,chapterSection,quiz,wireQuiz,example};
})();
