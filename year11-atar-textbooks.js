/* Reading edition for the ATAR courses that use the shared module catalogue. */
(() => {
'use strict';
const {mount,chapterSection,quiz,wireQuiz,example}=window.Year11ScienceTextbooks;
const e=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const scsa='https://senior-secondary.scsa.wa.edu.au/syllabus-and-support-materials/';
const courses={
  'Accounting and Finance ATAR':['Accounting','accounting','humanities-and-social-sciences/accounting-and-finance'],
  'Biology ATAR':['Biology','biology','science/biology'],
  'Business Management and Enterprise ATAR':['Business','business','humanities-and-social-sciences/business-management-and-enterprise'],
  'English ATAR':['English','english','english/english2'],
  'Geography ATAR':['Geography','geography','humanities-and-social-sciences/geography'],
  'Mathematics Applications ATAR':['Applications','applications','mathematics/mathematics-applications'],
  'Mathematics Methods ATAR':['Methods','methods','mathematics/mathematics-methods'],
  'Mathematics Specialist ATAR':['Specialist','specialist','mathematics/mathematics-specialist'],
  'Physical Education Studies ATAR':['PE','pe','health-and-physical-education/physical-education-studies'],
  'Psychology ATAR':['Psychology','psychology','science/psychology']
};
const businessCourse='Business Management and Enterprise ATAR';
const businessModules=new Map((window.BusinessATAR || []).map(m=>[m.id,m]));

const businessMapping={
  'business-structures':'1-sole-traders-and-partnerships',
  'economic-factors-and-business-decisions':'1-inflation-and-interest-rate-pressures',
  'the-market-and-segmentation':'1-market-segmentation-and-target-customers',
  'customer-profiling':'1-customer-relationships-profiles-and-performance',
  'competitor-profiling':'1-market-research-and-evidence-quality',
  'marketing-research':'1-market-research-and-evidence-quality',
  'the-marketing-mix':'1-product-positioning-branding-and-packaging',
  'the-marketing-plan':'1-marketing-plans-and-smart-objectives',
  'customer-relationship-management':'1-customer-relationships-profiles-and-performance',
  'digital-marketing':'1-promotion-and-digital-campaigns',
  'misleading-and-deceptive-conduct':'1-truthful-marketing-and-scientific-claims',
  'consumer-rights-and-protection':'1-consumer-guarantees-and-remedies',
  'public-image':'1-public-image-and-environmental-responsibility',
  'contracts':'1-contract-formation-and-enforceability',
  'national-employment-standards':'1-employment-standards-and-fair-contracts',
  'levels-of-management':'1-management-levels-and-organisational-structures',
  'organisational-structures':'1-management-levels-and-organisational-structures',
  'employment-cycle':'1-delegation-span-of-control-and-employment-cycle',
  'business-research-and-case-analysis':'1-market-research-and-evidence-quality',
  'spending-patterns-of-smes':'2-economic-activity-and-spending-patterns',
  'responsible-marketing':'2-social-norms-and-sustainable-public-image',
  'equal-opportunity-act':'2-equal-opportunity-in-wa-employment',
  'fair-work-act':'2-fair-work-protections-and-performance-management',
  'work-health-and-safety':'2-work-health-and-safety-responsibilities',
  'government-policies':'2-government-policy-labelling-and-trading-hours',
  'intellectual-property':'2-ip-concepts-and-automatic-copyright',
  'marketing-strategy':'2-swot-and-evidence-based-marketing-strategy',
  'product-life-cycle':'2-product-lifecycle-and-stage-evidence',
  'marketing-across-the-product-lifecycle':'2-lifecycle-marketing-strategies',
  'business-planning':'2-business-plans-vision-and-mission',
  'financial-reports':'2-balance-sheets-and-profit-statements',
  'balance-sheet':'2-balance-sheets-and-profit-statements',
  'profit-and-loss-statement':'2-balance-sheets-and-profit-statements',
  'key-performance-indicators':'2-quality-and-customer-satisfaction-kpis',
  'profitability':'2-financial-indicators-and-business-stability',
  'liquidity':'2-financial-indicators-and-business-stability',
  'stability':'2-financial-indicators-and-business-stability',
  'non-financial-indicators':'2-quality-and-customer-satisfaction-kpis',
  'leadership-styles':'2-autocratic-participative-and-situational-leadership',
  'motivation':'2-financial-and-non-financial-incentives',
  'motivation-theories':'2-maslow-and-herzberg-motivation-models',
  'drivers-of-global-business-development':'3-global-growth-opportunities-and-purchasing-patterns',
  'globalisation-and-home-grown-products':'3-home-grown-products-and-ethical-sourcing',
  'ethics-and-incentives-in-international-growth':'3-government-trade-incentives',
  'free-trade-agreements':'3-aanzfta-and-anzcerta',
  'e-commerce-and-international-market-entry':'3-e-commerce-in-international-markets',
  'global-brands-and-market-feasibility':'3-global-brands-and-market-feasibility',
  'standardising-and-adapting-global-brands':'3-standardisation-and-adaptation-of-global-marketing',
  'global-strategic-alliances':'3-strategic-outsourcing-and-global-alliances',
  'financial-risk-in-export-markets':'3-currency-fluctuations-and-export-receipts',
  'minimising-export-financial-risk':'3-insurance-and-hedging-export-risk',
  'innovation-and-international-competitiveness':'3-innovation-in-products-processes-and-services',
  'drivers-of-organisational-change':'3-change-drivers-and-resistance',
  'resistance-to-change':'3-lewin-forcefield-analysis',
  'preparing-people-for-change':'3-kotter-change-leadership',
  'managing-diversity-for-business-growth':'3-managing-diversity-for-business-growth',
  'cultural-considerations':'4-cultural-research-and-business-etiquette',
  'ethical-practice-and-sustainability':'4-corporate-social-responsibility-and-environmental-sustainability',
  'economic-factors-in-global-markets':'4-global-economic-activity-and-discretionary-spending',
  'financial-institutions':'4-financial-institutions-and-funding-fit',
  'internal-funding':'4-retained-profits-and-internal-funding',
  'external-funding':'4-share-capital-and-venture-capital',
  'political-factors':'4-political-stability-and-legal-differences',
  'legal-systems-and-global-operations':'4-political-stability-and-legal-differences',
  'technology-security-and-privacy':'4-technology-e-commerce-security-and-privacy',
  'purpose-of-strategic-planning':'4-strategic-planning-mission-and-objectives',
  'features-of-strategic-plans':'4-strategy-formulation-implementation-and-control',
  'financial-ratios':'4-current-ratio-and-liquidity',
  'production-management-systems':'4-production-management-and-product-development',
  'product-development':'4-production-management-and-product-development',
  'quality-management':'4-quality-control-assurance-and-improvement',
  'inventory-control':'4-just-in-time-and-just-in-case-inventory',
  'technology-in-global-marketing':'4-global-digital-distribution-and-social-campaigns',
  'cross-cultural-leadership-styles':'4-cross-cultural-leadership-and-management-traits',
  'leadership-traits-in-global-teams':'4-cross-cultural-leadership-and-management-traits'
};

function cleanTitle(title){
  return title.replace(/^(I do|We do|You do|Do Now)\s*·\s*/i,'');
}

function uniqueFigure(markup,prefix){
  const ids=new Map();
  const result=markup.replace(/\bid="([^"]+)"/g,(_,id)=>{ids.set(id,prefix+'-'+id);return 'id="'+ids.get(id)+'"';});
  return result.replace(/url\(#([^)]+)\)/g,(ref,id)=>ids.has(id)?'url(#'+ids.get(id)+')':ref)
    .replace(/\b(xlink:href|href)="#([^"]+)"/g,(ref,name,id)=>ids.has(id)?name+'="#'+ids.get(id)+'"':ref);
}

function evidenceTable(headers,rows){
  return '<div class="science-textbook-table"><table><thead><tr>'+headers.map(h=>'<th scope="col">'+e(h)+'</th>').join('')+
    '</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(cell=>'<td>'+e(cell)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}

function model(m,player,name){
  if(!m.model?.rows)return '';
  const figure=player.figure(name==='Accounting'?accountingDiagram(m):m.id);
  return '<figure><figcaption><strong>'+e(m.model.title)+'</strong></figcaption>'+
    evidenceTable(['Component','Explanation or case evidence'],m.model.rows)+'</figure>'+figure;
}

function accountingDiagram(m){
  const matches=[
    [/trial|journals?|ledger|posting/i,'acf-ledger'],[/cash|credit|debtors|receivables/i,'acf-debtors-schedule'],
    [/gst/i,'acf-gst'],[/reducing|diminishing/i,'acf-reducing-balance'],[/depreciation/i,'acf-straight-line'],
    [/closing|adjust/i,'acf-closing'],[/equation|position|balance sheet|transactions/i,'acf-equation']
  ];
  return matches.find(([pattern])=>pattern.test(m.title))?.[1] || '';
}

function questionMarkup(q,i,practice,player){
  const heading=(practice?'Question ':'Example ')+(i+1)+(q.title?' · '+e(q.title):'');
  const text=q.promptHtml||e(q.prompt);
  const visual=q.diagram?uniqueFigure(player.figure(q.diagram),'question-picture-'+(practice?'p':'w')+i):'';
  const allocations=(q.steps||[]).map((step,index)=>{
    const content=q.stepsHtml?.[index]||e(step.replace(/^(\[\d+\])\s*|\s*\[\d+\]$/g,''));
    return '<li>'+content+(q.allocations?.[index]?' <small>('+q.allocations[index]+' '+(q.allocations[index]===1?'mark':'marks')+')</small>':'')+'</li>';
  }).join('');
  return '<div class="science-textbook-example"><h4>'+heading+'</h4><div>'+text+'</div>'+visual+
    (q.marks?'<p><strong>'+q.marks+' marks</strong></p>':'')+
    (practice?'<label class="science-textbook-draft">Your working<textarea rows="5" data-textbook-draft="'+e(q.id)+'"></textarea></label>':'')+
    '<details><summary>Show worked solution</summary><ol>'+allocations+'</ol></details></div>';
}

function courseData(m,player,name,syllabus,nativePages){
  const bank=m.bank.map(q=>[q.q,q.o,q.a,q.why,q]);
  const outline=[], formChecks=[], models=[], references=new Map([['SCSA course syllabus and support',scsa+syllabus]]);
  const source=nativePages?.map((page,i)=>{
    const id='textbook-source-'+i;
    outline.push([id,page.title]);
    return chapterSection(page.title,page.blocks.map(block=>block.type==='table'
      ?evidenceTable(block.rows[0],block.rows.slice(1))
      :block.text.split(/\n+/).filter(Boolean).map(p=>'<p>'+e(p)+'</p>').join('')).join(''),id);
  }).join('') || '';
  const html=m.screens.map((s,i)=>{
    const id='textbook-theory-'+i,title=cleanTitle(s.title);
    if(s.kind==='sources'){
      const section=document.createElement('div');section.innerHTML=s.html;
      for(const a of section.querySelectorAll('a[href]'))references.set(a.textContent,a.getAttribute('href'));
      return '';
    }
    if(s.kind==='reference')return chapterSection(title,s.html);
    if(s.kind==='learn'){
      outline.push([id,title]);
      const art=s.diagram?player.figure(s.diagram):s.model?model(m,player,name):'';
      return chapterSection(title,(s.html||'<p>'+e(s.text)+'</p>')+uniqueFigure(art,'section-picture-'+i),id);
    }
    if(s.kind==='check'){
      const check=[bank[s.q]];formChecks.push([i,check]);
      return chapterSection(title,quiz(check,String(i),i));
    }
    if(s.kind==='interactive'||s.kind==='activity'){
      models.push([i,s]);return chapterSection(title,'<details data-subject-model="'+i+'"><summary>Open interactive model</summary><div></div></details>');
    }
    return '';
  }).join('');
  const worked=m.questions.filter(q=>!q.practice),practice=m.questions.filter(q=>q.practice);
  const extra=extensions[m.id];
  return {content:source+html,outline,check:bank,checksHere:formChecks,links:[...references],
    worked:worked.map((q,i)=>questionMarkup(q,i,false,player)).join('')+
      (extra?visual(extra)+example(extra.question,extra.working,'Example '+(worked.length+1)+' · '+extra.title):''),
    practice:practice.map((q,i)=>questionMarkup(q,i,true,player)).join(''),
    afterMount(root){
      for(const [i,s] of models){
        const panel=root.querySelector('[data-subject-model="'+i+'"]');
        panel.addEventListener('toggle',()=>{
          if(!panel.open||panel.dataset.mounted)return;
          panel.dataset.mounted='true';
          const target=panel.lastElementChild,interactive=window[name+'Interactives'];
          if(interactive)interactive.mount(s.kind==='activity'?m:s.model,target,{module:m,screen:s});
          else if(player.wireInteractive){
            target.innerHTML=player.interactiveHtml(s.model);
            player.wireInteractive(target,s.model);
          }
        });
      }
    }};
}

function open(topic,host,course,nativePages){
  const config=courses[course];
  if(!config||!['11','12'].includes(String(topic.year)))return false;
  const [name,key,syllabus]=config, player=window[name+'ATARPlayer'];
  const supplemental=businessMapping[topic.id.replace(/^bme-y(?:11|12)-u[1-4]-/,'')];
  const original=course===businessCourse?businessModules.get(supplemental?'bme-'+supplemental:topic.id):window[name+'ATAR']?.find(m=>m.id===topic.id&&String(m.year)===String(topic.year));
  if(!original || !player)return false;
  const m=nativePages?{...original,id:topic.id,title:topic.title,unit:topic.unit}:original;
  return mount(host,course,m,courseData(m,player,name,syllabus,nativePages),player,'sv-'+key+'-v1-');
}

function visual(data){
  const panels=data.labels.map(([head,body],i)=>{
    const x=14+i*196;
    return '<rect x="'+x+'" y="24" width="181" height="87" rx="10" fill="#dff4ef" stroke="#14766a"/>'+
      '<text x="'+(x+90)+'" y="57" text-anchor="middle" font-weight="bold">'+e(head)+'</text>'+
      '<text x="'+(x+90)+'" y="83" text-anchor="middle">'+e(body)+'</text>';
  }).join('');
  return '<figure class="science-textbook-original"><div class="science-textbook-table"><svg viewBox="0 0 604 135" role="img" aria-label="'+e(data.title)+
    '"><title>'+e(data.title)+'</title><g font-family="system-ui,sans-serif" font-size="15" fill="#18374d">'+panels+'</g></svg></div><figcaption>'+e(data.caption)+'</figcaption></figure>';
}

const extensions={
 'acf-business':{
  title:'From a sale to profit and cash',labels:[['Revenue','5,000 cash + 3,000 credit'],['Profit','8,000 − 5,100 = 2,900'],['Cash movement','5,000 − 4,400 = +600']],
  caption:'Three different measures for the same month. Amounts are in dollars.',
  question:'A service business has $5,000 cash sales and $3,000 credit sales. It pays $4,400 in current-period expenses and owes another $700 for services already used. Calculate revenue, profit, net cash movement, and the amounts still to be collected or paid. Ignore GST and other transactions.',
  working:['Revenue on an accrual basis is 5,000 + 3,000 = $8,000 because both sets of sales have been earned. The $3,000 unpaid from credit customers is accounts receivable, an asset.','Expenses are 4,400 + 700 = $5,100. The $700 relates to the period even though it is unpaid, and is recorded as a liability.','Profit = revenue − expenses = 8,000 − 5,100 = $2,900. Net cash flow = cash in − cash out = 5,000 − 4,400 = +$600.','Check the reconciliation: 2,900 − 3,000 + 700 = 600. The business has a profit, while some of the cash related to that profit is still outstanding.']
 },
 'bio11-classification':{
  title:'Reading an evolutionary tree',labels:[['Node 1','Lineage C branches off'],['Node 2','A and B split'],['Evidence','Trace to a shared node']],
  caption:'Trace branch connections to find the most recent common ancestor. Spacing between tip labels is not evidence of relatedness.',
  question:'A phylogenetic tree shows lineage C splitting off first. Lineages A and B then diverge at a later node. The nodes are shown in branching order with no time scale. Which pair is most closely related, and what cannot be concluded?',
  working:['Start at the tips A and B and trace their branches backwards. They first meet at the later node, which represents their most recent common ancestor.','Comparing either A or B with C takes both branches back to the earlier node. A and B therefore share a more recent common ancestor with each other than either shares with C.','Rotating the branches at either node would preserve the relationships. Without a time scale or branch-length key, the drawing cannot tell how many years ago a split occurred or how much sequence change took place.']
 },
 'bme-y11-u1-business-structures':{
  title:'Compare ownership options for a growing business',labels:[['Need','Capital and expertise'],['Trade-off','Control and liability'],['Decision','Justify using the case']],
  caption:'Evaluate each ownership structure against the same criteria, then justify the recommendation.',
  question:'A Perth bicycle repairer has more bookings than one person can handle. A mechanic can contribute $20,000 and wants a say in operations. Compare sole ownership with a partnership, and make a conditional recommendation.',
  working:['As a sole trader the owner retains authority and the profits. Hiring the mechanic could expand capacity, but the mechanic’s proposed capital contribution and ownership role would need separate arrangements.','A partnership could combine $20,000 in capital and specialist skill with the owner’s existing customer base. The owners would share decision-making and could face personal exposure to business debts.','A partnership is a reasonable option if both want co-ownership and can agree on contributions, duties, profit sharing, decision authority and exit terms. Otherwise hiring the mechanic keeps control clearer.','The recommendation follows from the shop’s bottleneck and the mechanic’s proposal. Two things to review after the change are booking wait time and operating cash flow.']
 },
 'eng11-reading':{
  title:'From a short quotation to a defensible inference',labels:[['Evidence','“kept her coat on”'],['Technique','Detail and contrast'],['Interpretation','Unease or distance']],
  caption:'Ground an interpretation in a detail, then explain how its placement or contrast shapes the reader’s response.',
  question:'Read this original micro-extract. “Everyone moved their chairs closer to the table. Ana kept her coat on. When they raised their glasses, she watched the door.” How does the passage position the reader to interpret Ana’s relationship to the group?',
  working:['Identify a pattern in the textual details. “Everyone” collectively moves towards the table, but Ana keeps an item associated with arriving or leaving and directs her attention away from the toast.','Explain the contrast. The others’ shared actions suggest participation. Ana’s unchanged clothing and attention to the door leave her physically present but emotionally or socially detached.','A model response is: The contrast between “Everyone” moving closer and Ana watching “the door” separates her from the group. Keeping her coat on reinforces the possibility that she expects to leave. The brief sequence positions the reader to read her as uneasy without revealing her motive.','The passage supports unease or distance; it gives too little evidence to establish a specific reason.']
 },
 'geo-1-hazards-risk-and-disasters':{
  title:'Compare impacts under equal exposure',labels:[['Exposure','2,000 homes each'],['Recorded damage','480 versus 160'],['Impact rate','24% versus 8%']],
  caption:'Divide damaged homes by exposed homes before comparing impact. Equal exposure does not imply equal vulnerability.',
  question:'In a fictional cyclone study, two districts each had 2,000 exposed homes. District A recorded 480 substantially damaged homes and District B recorded 160. Calculate both impact rates and propose one reason and one limitation.',
  working:['District A: 480 ÷ 2,000 × 100 = 24%. District B: 160 ÷ 2,000 × 100 = 8%. The difference is 16 percentage points. A’s rate was three times B’s.','If the wind and flood exposure were comparable, older construction or weaker roofs could have increased A’s vulnerability. Use the model to distinguish the damaging event from a property’s susceptibility.','Wind speeds, flood depths or the method used to classify damage may differ. Compare hazard-intensity maps and building data before attributing the difference to construction.']
 },
 'maa11-wages':{
  title:'Weekly earnings with two penalty rates',labels:[['Ordinary pay','32 × $28.40'],['Penalty pay','4 × 1.5 + 2 × 2'],['Gross pay','Hours plus allowance']],
  caption:'Multiply each group of hours by its own rate, then add any stated allowances.',
  question:'A worker earns $28.40 per hour for 32 ordinary hours. They work 4 hours at time-and-a-half and 2 hours at double time, and receive an $18 allowance. Find their gross weekly pay and the gross annual equivalent assuming 52 identical weeks.',
  working:['Ordinary pay is 32 × 28.40 = $908.80. Time-and-a-half pays 28.40 × 1.5 = $42.60 per hour, so 4 hours earns $170.40. Double time pays $56.80 per hour, so 2 hours earns $113.60.','Add the allowance once: 908.80 + 170.40 + 113.60 + 18.00 = $1,210.80 gross for the week. Gross pay is calculated before deductions.','Under the constant-week assumption, the annual equivalent is 1,210.80 × 52 = $62,961.60. Actual annual earnings may differ if overtime and allowances vary.']
 },
 'mam11-combinations':{
  title:'A committee with a chair',labels:[['Choose a group','8 choose 3 = 56'],['Select the chair','3 choices per group'],['Total','56 × 3 = 168']],
  caption:'Combinations count the unordered membership. Assigning a chair distinguishes otherwise identical groups.',
  question:'A committee has three members chosen from eight students. Exactly one of the three is chair. How many committee-and-chair outcomes are possible? Verify the result using a second method.',
  working:['Choose the three members first. There are (8×7×6)/(3×2×1) = 56 distinct groups. For each group there are three choices of chair, for 56 × 3 = 168 outcomes.','Alternatively choose the chair first in eight ways. Choose the other two members from the seven remaining students in (7×6)/2 = 21 ways. This gives 8 × 21 = 168.','There is no further ordering within the two ordinary positions. Counting a first and second ordinary member would double-count each outcome.']
 },
 'mas11-logic':{
  title:'Test a claim by using its domain',labels:[['Quantifier','For all real x'],['Test a value','x = ½'],['Counterexample','x² = ¼ < ½']],
  caption:'One value in the stated domain that violates the claim is enough to disprove a universal statement.',
  question:'A student claims that x² ≥ x for every real number x. Give a counterexample and determine exactly which real values satisfy the inequality.',
  working:['Use x = ½. The left side is ¼, which is less than ½. Since ½ belongs to the stated domain, the claim is false.','Rearrange to x² − x ≥ 0 and factor as x(x − 1) ≥ 0. A product is nonnegative when the factors have the same sign or one is zero.','For x ≤ 0, both factors are nonpositive. For 0 < x < 1, x is positive and x − 1 is negative. For x ≥ 1, both factors are nonnegative. The solution set is x ≤ 0 or x ≥ 1. The endpoints both satisfy equality.']
 },
 'pes11-bones':{
  title:'Identify the lever during elbow flexion',labels:[['Axis','Elbow joint'],['Effort','Biceps pulls on forearm'],['Load','Dumbbell at the hand']],
  caption:'In the modelled action, biceps effort is applied between the elbow joint and the load.',
  question:'An athlete slowly curls a dumbbell with the upper arm held still. Identify the bones and joint involved, classify the lever, and explain the trade-off.',
  working:['The elbow articulates the humerus of the upper arm with the radius and ulna of the forearm. The elbow is the axis in this simplified model.','The biceps applies effort to the forearm through its tendon near the elbow. The dumbbell acts as a load at the hand, farther from the pivot. Because the effort is between the axis and load, this is a third-class lever.','The shorter effort arm can require a greater muscular force for the same external load moment, while the hand moves farther and faster than the effort point. The actual moment arms change with joint angle.']
 },
 'psy11-nervous-pathways':{
  title:'Trace an information pathway',labels:[['Input','Sensory pathway'],['Processing','Central nervous system'],['Output','Motor pathway']],
  caption:'Follow the direction of information from receptor to central processing to effector.',
  question:'A participant presses a button when a light appears. Trace the pathway and explain why the recorded reaction time is not a direct measure of the conduction speed of a single neuron.',
  working:['Retinal receptors respond to light. Sensory information travels towards the central nervous system, where visual information is processed and a response is selected.','Motor pathways carry commands to the hand muscles. The muscles contract to move the finger and operate the switch.','The timer combines sensory transduction, conduction through multiple pathways, synaptic transmission, decision processing, muscle activation and physical movement. A faster result could reflect a change in any of these stages.']
 }
};

for(const [course,[name]] of Object.entries(courses)){
  for(const m of window[name+'ATAR'] || []){
    if(['11','12'].includes(String(m.year)))m.subtitle='Textbook reading · diagrams and worked examples · practice';
  }
}
window.Year11ATARTextbooks={open,supports:course=>Object.hasOwn(courses,course)};
})();
