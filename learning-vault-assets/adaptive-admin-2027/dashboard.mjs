import {observeAccess} from '../../access-client.mjs?v=2026.10.9-classes';
import {isOwner,tiers,scopeIndex,getLessons,filterBank,expected,routeMatrix,makePreview,exportBank} from './core.mjs?v=4-studio-structured';
const host=document.getElementById('adaptive-admin-root');
const el=(tag,t,cls)=>{const n=document.createElement(tag);if(t!==null&&t!==undefined)n.textContent=t;if(cls)n.className=cls;return n};
const button=(t,fn,secondary=false)=>{const b=el('button',t,'lv-am-button'+(secondary?' secondary':''));b.type='button';b.addEventListener('click',fn);return b};
const link=(t,href)=>{const a=el('a',t,'lv-am-link');a.href=href;return a};
const metric=(n,t)=>{const d=el('div',null,'lv-am-metric');d.append(el('strong',String(n)),el('span',t));return d};
function field(name,opts,value,change){const label=el('label',name,'lv-am-field'),select=el('select');for(const [v,t] of opts){const o=el('option',t);o.value=String(v);select.append(o)}select.value=String(value);select.addEventListener('change',()=>change(select.value));label.append(select);return label}
function table(headers,rows){const wrap=el('div',null,'lv-am-scroll'),t=el('table'),head=el('thead'),tr=el('tr');for(const v of headers){const th=el('th',v);th.scope='col';tr.append(th)}head.append(tr);t.append(head);const body=el('tbody');for(const row of rows){const tr=el('tr');for(const v of row){const td=el('td');if(v?.nodeType)td.append(v);else td.textContent=String(v??'');tr.append(td)}body.append(tr)}t.append(body);wrap.append(t);return wrap}
const lessonUrl=(o,l)=>'topic-hub.html?'+new URLSearchParams({course:o.course,year:String(o.year),unit:'All strands',topic:l.id});
const cases={0:'0–1',2:'2',3:'3'};
const bankRoot='../adaptive-2027/';
let owner=null,epoch=0,E=null,C=null,index=[],year=11,course='Physics ATAR',scope='',tab='bank',level=0,type='',term='',manifest=null,manifestError=false,busy=false,error='',preview=null,bootPromise=null;
const bankCache=new Map(),manifestCache=new Map();
async function boot(){
 if(!bootPromise)bootPromise=(async()=>{await Promise.all([import(bankRoot+'physics-bank.js?v=2-all-physics'),import(bankRoot+'catalog.js?v=3-all-subjects'),import('../outcomes-2027/physics-map.js')]);await import(bankRoot+'engine.js?v=7-studio-structured');const e=globalThis.LVAdaptive2027,c=globalThis.LVAdaptiveCatalog2027;if(!e||!c)throw Error('Adaptive engine is missing.');return {e,c}})().catch(e=>{bootPromise=null;throw e});
 return bootPromise
}
async function json(url){const r=await fetch(url);if(!r.ok)throw Error('Could not load '+url.pathname);return r.json()}
function courses(){return [...new Set(index.filter(o=>o.year===year).map(o=>o.course))].sort()}
function scopes(){return index.filter(o=>o.year===year&&o.course===course)}
function chooseInitial(){
 const p=new URLSearchParams(location.search),requested=Number(p.get('year')),id=p.get('outcome'),byId=index.find(o=>o.id===id);
 if(byId){year=byId.year;course=byId.course;scope=byId.id}else{year=[7,8,9,10,11,12].includes(requested)?requested:11;course=courses().includes(p.get('course'))?p.get('course'):courses().includes('Physics ATAR')?'Physics ATAR':courses()[0];scope=scopes()[0]?.id||''}
}
function selected(){return E?.byId.get(scope)||index.find(o=>o.id===scope)}
function resetFilters(){level=0;type='';term='';preview=null}
async function load(){
 if(!owner)return;const who=owner,t=++epoch,y=year,c=course;busy=true;error='';manifest=null;manifestError=false;preview=null;render();
 try{
  if(globalThis.LVAdaptiveStudioUnavailable)throw Error('Practice Studio catalogue could not be loaded. Refresh the page to try again.');
  const entry=C.entries.find(e=>e.year===year&&e.course===course);
  if(entry&&!bankCache.has(entry.file))bankCache.set(entry.file,json(new URL(bankRoot+entry.file+'?v=3-all-subjects',import.meta.url)).then(b=>E.registerPractice(b,entry)).catch(e=>{bankCache.delete(entry.file);throw e}));
  if(entry)await bankCache.get(entry.file);
  const studio=E.studioEntry?.(y,c);
  if(studio){const file='studio-banks/'+studio.file;if(!bankCache.has(file))bankCache.set(file,json(new URL(bankRoot+file+'?v=5',import.meta.url)).then(b=>E.registerStudio(b,studio)).catch(e=>{bankCache.delete(file);throw e}));await bankCache.get(file)}
  if(t!==epoch||who!==owner)return;
  if(!E.source.bank[scope])throw Error('The selected scope has no question bank.');
  if(!manifestCache.has(year))manifestCache.set(year,json(new URL('../curriculum-planner/year'+year+'.json',import.meta.url)).catch(e=>{manifestCache.delete(year);throw e}));
  try{const m=await manifestCache.get(year);if(t!==epoch||who!==owner)return;manifest=m}catch{if(t!==epoch||who!==owner)return;manifestError=true}
  busy=false;render()
 }catch(e){if(t===epoch&&who===owner){busy=false;error=e.message;render()}}
}
function chooseYear(v){year=Number(v);course=courses().includes(course)?course:courses()[0];scope=scopes()[0]?.id||'';resetFilters();load()}
function chooseCourse(v){course=v;scope=scopes()[0]?.id||'';resetFilters();load()}
function chooseScope(v){scope=v;resetFilters();load()}
function scoreTag(l){return el('span',E.labels[l],'lv-am-level level-'+l)}
function download(o,items){if(!owner||!items.length)return;const blob=new Blob(['\ufeff'+exportBank(o,items,E)],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='adaptive-map-'+o.id+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function renderTables(node,q){for(const t of q.tables||[]){const wrap=el('div');wrap.style.overflowX='auto';wrap.style.margin='12px 0';const tb=el('table');tb.style.borderCollapse='collapse';tb.style.width='100%';for(const [i,r] of t.rows.entries()){const tr=el('tr');for(const v of r){const cell=el(i===0&&t.header?'th':'td',v);cell.style.padding='8px';cell.style.border='1px solid #9cafba';if(i===0&&t.header)cell.setAttribute('scope','col');tr.append(cell)}tb.append(tr)}wrap.append(tb);node.append(wrap)}}
function questionCard(q,options=q.options){
 const card=el('article',null,'lv-am-question'),head=el('div',null,'lv-am-question-head');head.append(scoreTag(q.level),el('span',q.type==='structured'?'Structured response':q.type==='multi-number'?'Multi-part numerical response':q.type==='number'?'Numeric response':!q.studio&&q.options?.length===4?'Paired-case choice':'Multiple choice','lv-am-pill'),el('code',q.id,'lv-am-id'));if(q.studio)head.append(el('span','Practice Studio · '+q.studio.difficulty,'lv-am-pill'));card.append(head,el('h3',q.prompt,'lv-am-prompt'),el('p','Skill: '+q.skill,'lv-am-skill'));
 renderTables(card,q);
 for(const [i,src] of (q.images||[]).entries()){const img=el('img');img.src=new URL('../../'+src,import.meta.url).href;img.alt='Question diagram '+(i+1);img.style.maxWidth='100%';img.style.height='auto';img.style.display='block';card.append(img)}
 if(q.type==='choice'){const list=el('ol',null,'lv-am-options');for(const [i,opt] of options.entries()){const li=el('li',null,opt===q.options[q.answer]?'correct':'');li.append(el('span',String.fromCharCode(65+i)+'.','lv-am-letter'),el('span',opt));if(opt===q.options[q.answer])li.append(el('span','Correct','lv-am-correct'));list.append(li)}card.append(list)}
 else if(q.type==='structured')card.append(el('div','Expected answers: '+expected(q),'lv-am-expected'),el('p','All verified fields must be correct; '+q.fields.map(f=>f.label+' ('+f.kind+')').join(' · '),'lv-am-muted'));
 else if(q.type==='multi-number')card.append(el('div','Expected answers: '+expected(q),'lv-am-expected'),el('p','All fields must be correct. Tolerances: '+q.fields.map(f=>f.label+' ±'+f.tolerance).join('; '),'lv-am-muted'));
 else card.append(el('div','Expected answer: '+expected(q),'lv-am-expected'),el('p','Absolute tolerance: ±'+q.tolerance+(q.unit?' '+q.unit:''),'lv-am-muted'));
 const why=el('div',null,'lv-am-explain');why.append(el('strong','Explanation'),el('p',q.why));card.append(why,el('p','Question family: '+q.family+(q.coverage?.length?' · '+q.coverage.length+' base case'+(q.coverage.length===1?'':'s'):''),'lv-am-muted'));return card
}
function bankView(o,body){
 const pool=E.source.bank[o.id],bar=el('div',null,'lv-am-levels');
 for(const [i,qs] of pool.entries()){const b=button(E.labels[i+1]+' · '+qs.length,()=>{level=i+1===level?0:i+1;type='';render()},true);b.className='lv-am-tier level-'+(i+1)+(level===i+1?' selected':'');b.setAttribute('aria-pressed',String(level===i+1));bar.append(b)}
 body.append(el('h2','Question bank'),el('p','Inspect the actual registered items, answer key and explanation. Original adaptive choices are shuffled; Practice Studio options retain source order.','lv-am-muted'),bar);
 const tools=el('div',null,'lv-am-filters'),searchLabel=el('label','Search by question, skill or ID','lv-am-field'),search=el('input');search.type='search';search.placeholder='e.g. projectile, acceleration';search.value=term;searchLabel.append(search);tools.append(field('Level',[[0,'All 5 levels'],...E.labels.slice(1).map((n,i)=>[i+1,n])],level,v=>{level=Number(v);render()}),field('Question type',[['','All types'],['choice','Multiple choice (includes paired cases)'],['number','Numeric response'],['multi-number','Multi-part numeric'],['structured','Structured response'],['table','Table questions'],['diagram','Diagram questions'],['paired','Paired-case choice'],['studio','Practice Studio imports']],type,v=>{type=v;render()}),searchLabel);body.append(tools);
 const results=el('div'),info=el('div',null,'lv-am-result-head'),count=el('p',null,'lv-am-muted'),csv=button('Export filtered questions (CSV)',()=>download(o,filterBank(E,o.id,level,type,term)),true);info.append(count,csv);body.append(info,results);
 const paint=()=>{const rows=filterBank(E,o.id,level,type,term);count.textContent=rows.length+' of '+pool.flat().length+' bank entries shown';csv.disabled=!rows.length;results.replaceChildren();if(!rows.length){results.append(el('p','No questions match your filters.'));return}let levelShown=0;for(const q of rows){if(q.level!==levelShown){levelShown=q.level;const heading=el('h3','Level '+q.level+' · '+E.labels[q.level],'lv-am-group-heading');results.append(heading)}results.append(questionCard(q))}};
 search.addEventListener('input',()=>{term=search.value;paint()});paint()
}
function matrixView(body){
 const matrix=el('details',null,'lv-am-matrix');matrix.append(el('summary','All 9 possible difficulty paths'),el('p','The engine starts at curriculum level. Each completed set adjusts the next level; the third testlet ends the assessment.','lv-am-muted'),table(['Testlet 1 correct','Testlet 2 correct','Difficulty path'],routeMatrix(E).map(r=>[cases[r.first]+'/3',cases[r.second]+'/3',r.levels.map(l=>E.labels[l]).join(' → ')])));body.append(matrix)
}
function routeView(o,body){
 body.append(el('h2','Adaptive route simulator'),el('p','Run the actual student selection and marking engine in a temporary memory-only preview. No student account, attempt, exposure history or cloud result is created.','lv-am-muted'));
 const rules=el('div',null,'lv-am-branch-rules');for(const [n,t,cl] of [['0–1 / 3','Move down one level','down'],['2 / 3','Stay at this level','stay'],['3 / 3','Move up one level','up']]){const r=el('div',null,'lv-am-rule '+cl);r.append(el('strong',n),el('span',t));rules.append(r)}body.append(rules);
 const actions=el('div',null,'lv-am-actions');actions.append(button(preview?'Reset preview':'Start route preview',()=>{try{preview=makePreview(E,o.id);render()}catch(e){error=e.message;render()}}));body.append(actions);
 if(preview){
  const path=el('div',null,'lv-am-route');for(let i=0;i<3;i++){const h=preview.history[i],current=!preview.report&&(preview.current?.stages.length-1===i),lev=h?.level||(current?preview.current.stages[i].level:0),stage=el('div',null,'lv-am-stage'+(current?' current':''));stage.append(el('small','Testlet '+(i+1)),el('strong',lev?E.labels[lev]:'Pending'),el('span',h?h.correct+'/3 simulated correct':current?'Choose a simulated score':'Waiting'));path.append(stage)}body.append(path);
  if(preview.report){const r=preview.report,box=el('section',null,'lv-am-summary');box.append(el('h3','Preview complete'),el('strong',r.correct+' / '+r.total+' simulated correct'),el('p','Highest sampled level with at least 2/3 correct: '+(r.highest?E.labels[r.highest]:'None')),el('p','Path: '+r.stages.map(s=>E.labels[s.level]).join(' → ')),el('p','Difficulty-weighted points '+r.points+'/'+r.maxPoints+' · preview only, not a calibrated score.','lv-am-muted'));body.append(box);const detail=el('details',null,'lv-am-matrix');detail.append(el('summary','Inspect all 9 sampled questions'));for(const q of E.review(r)){const org=E.source.bank[o.id].flat().find(x=>x.id===q.id);detail.append(questionCard(org))}body.append(detail)}
  else{const current=preview.current.stages.at(-1),h=el('div',null,'lv-am-route-current');h.append(el('h3','Testlet '+preview.current.stages.length+' of 3 · '+E.labels[current.level]),el('p','The three questions below are sampled by the real engine. Answer keys are visible in this admin audit. Choose the number correct to simulate the learner’s next step.','lv-am-muted'));const scores=el('div',null,'lv-am-actions');for(const n of [0,1,2,3])scores.append(button('Simulate '+n+'/3',()=>{try{preview.step(n);render()}catch(e){error=e.message;render()}},true));h.append(scores);for(const q of preview.display())h.append(questionCard(q.actual,q.options));body.append(h)}
 }
 matrixView(body);
 body.append(el('p','Levels are authored difficulty tiers, not psychometrically calibrated ability scores. The real student engine prefers unexposed IDs and varied question families. A repeat appearance can still occur after the pool is exhausted.','lv-am-muted'))
}
function lessonView(o,body){
 const rows=getLessons(o,manifest,globalThis.PhysicsOutcomeMap2027);body.append(el('h2','Curriculum and lesson mapping'),el('p',o.objective||o.title),el('p',o.course==='Physics ATAR'?'Physics links include bank-linked lessons and additional outcome support from the existing curriculum map. A lesson may support multiple outcomes.':'This practice bank samples a named core scope within the mapped curriculum strand; it does not certify all lessons in the strand.','lv-am-muted'));
 if(rows===null){body.append(el('p','Lesson catalogue unavailable. Reload this scope to retry.','lv-am-error'));return}
 body.append(el('p',rows.length+' linked lessons', 'lv-am-muted'));const groups=new Map();for(const r of rows){if(!groups.has(r.topic))groups.set(r.topic,[]);groups.get(r.topic).push(r)}
 for(const [topic,items] of groups){const d=el('details',null,'lv-am-matrix');d.append(el('summary',topic+' · '+items.length+' lesson'+(items.length===1?'':'s')));const list=el('ul',null,'lv-am-lessons');for(const l of items){const li=el('li');li.append(link(l.title,lessonUrl(o,l)),el('small',l.id+(l.linkType?' · '+l.linkType:''),'lv-am-muted'));list.append(li)}d.append(list);if(groups.size===1)d.open=true;body.append(d)}
}
function render(){
 if(!owner||!E||!C)return;
 host.replaceChildren();const header=el('section',null,'lv-am-hero');header.append(el('h1','Adaptive questioning map'),el('p','Audit the learning scopes, inspect the five difficulty tiers, and test the real branching decisions without affecting any student.'));host.append(header);
 const allCourses=new Set(index.map(o=>o.course)),totals=el('div',null,'lv-am-metrics');totals.append(metric(allCourses.size,'Subjects'),metric(index.length,'Mapped scopes'),metric(index.length*tiers.reduce((a,b)=>a+b,0)+(globalThis.LVAdaptiveStudio2027?.stats?.scored||0),'Question entries'),metric(5,'Difficulty levels'),metric(globalThis.LVAdaptiveStudio2027?.stats?.scored||0,'Practice Studio imports'));host.append(totals);const studioStats=globalThis.LVAdaptiveStudio2027?.stats;if(studioStats)host.append(el('p',studioStats.source+' Practice Studio source entries checked · '+studioStats.scored+' scored imports · '+studioStats.companion+' scope-mapped items retained in normal practice · '+studioStats.unmapped+' awaiting curriculum review. '+(studioStats.numeric||0)+' single numeric, '+(studioStats.multiNumeric||0)+' multi-part numeric, '+(studioStats.diagram||0)+' diagram-bearing, '+(studioStats.structured||0)+' structured, '+(studioStats.table||0)+' table-bearing items (overlapping categories); '+(studioStats.reviewedMappings||0)+' question-level mappings reviewed.','lv-am-muted'));
 const control=el('section',null,'lv-am-panel'),filters=el('div',null,'lv-am-filters');filters.append(field('Year level',[7,8,9,10,11,12].map(y=>[y,'Year '+y]),year,chooseYear),field('Subject',courses().map(c=>[c,c]),course,chooseCourse),field('Curriculum scope',scopes().map(o=>[o.id,o.title]),scope,chooseScope));control.append(el('h2','Curriculum scope'),filters);
 const map=el('details',null,'lv-am-matrix');map.append(el('summary','All '+scopes().length+' scopes in Year '+year+' '+course),table(['Scope','Linked lessons','Question entries','Open'],scopes().map(o=>[o.title,o.lessonCount,33+(E.studioCount?.(o.id).scored||0),button(o.id===scope?'Selected':'Inspect',()=>chooseScope(o.id),true)])));control.append(map);host.append(control);
 const reviewGroups=(globalThis.LVAdaptiveStudio2027?.reviewGroups||[]).filter(g=>g.year===year&&g.course===course);
 if(reviewGroups.length){const extra=el('section',null,'lv-am-summary');extra.append(el('h2','Curriculum practice collections'),el('p','Mapped to source curriculum topics, but excluded from adaptive branching until a suitable scored bank is available.','lv-am-muted'),table(['Collection','Source questions','Practice'],reviewGroups.map(g=>[g.title,g.companion,link('Open collection','student-quiz.html?'+new URLSearchParams({year:String(g.year),subject:g.course.replace(/ ATAR$/,''),studioIds:g.questionIds.join(',')}))])));host.append(extra)}

 if(busy){host.append(el('p','Loading the actual selected question bank and lesson mapping…','lv-am-status'));return}
 if(error){const p=el('div',null,'lv-am-error');p.append(el('p',error),button('Retry',load,true));host.append(p);return}
 const o=selected(),pool=E.source.bank[o?.id];if(!o||!pool){host.append(el('p','Select a curriculum scope.'));return}
 const summary=el('section',null,'lv-am-panel'),head=el('div',null,'lv-am-scope-title');head.append(el('div',o.course+' · Year '+o.year,'lv-am-muted'),el('h2',o.title),el('code',o.id,'lv-am-id'),el('p',o.objective||o.title));summary.append(head);
 const nums=pool.flat().filter(q=>q.type==='number'||q.type==='multi-number').length,structured=pool.flat().filter(q=>q.type==='structured').length,paired=pool.flat().filter(q=>q.type==='choice'&&!q.studio&&q.options.length===4).length,metrics=el('div',null,'lv-am-metrics small');metrics.append(metric(pool.flat().length,'Bank entries'),metric(nums,'Numeric'),metric(structured,'Structured'),metric(pool.flat().length-nums-structured,'Multiple choice'),metric(paired,'Paired cases (subset)'));summary.append(metrics);const imported=E.studioCount?.(o.id);if(imported&&(imported.scored||imported.companion))summary.append(el('p',imported.scored+' Practice Studio items included · '+imported.companion+' mapped items retained in Practice Studio, outside scored adaptive branching. Imported difficulty is editorial.','lv-am-muted'));
 const tabs=el('div',null,'lv-am-tabs');for(const [id,name] of [['bank','Question bank'],['route','Branch simulator'],['lessons','Linked lessons']]){const b=button(name,()=>{tab=id;render()},true);b.setAttribute('aria-pressed',String(tab===id));if(tab===id)b.className+=' active';tabs.append(b)}summary.append(tabs);const body=el('div',null,'lv-am-tab-body');summary.append(body);host.append(summary);
 if(tab==='bank')bankView(o,body);else if(tab==='route')routeView(o,body);else lessonView(o,body);
 if(manifestError)host.append(el('p','Lesson catalogue could not load. Question and simulator views remain available.','lv-am-muted'));
 host.append(el('p','Owner-only interface. The existing static GitHub question-bank files are publicly hosted; this screen does not make those files private. No student records are accessed.','lv-am-footnote'))
}
if(host)observeAccess(async state=>{
 if(!isOwner(state)){owner=null;++epoch;preview=null;index=[];host.replaceChildren(el('h1',state?.ready?'Administrator access required':'Checking owner access…'),el('p','Sign in with the verified owner account to inspect adaptive questions.'),link('My account','account.html'));return}
 const who=state.user.uid;if(owner===who)return;owner=who;const t=++epoch;host.replaceChildren(el('p','Preparing the adaptive map…','lv-am-status'));
 try{const v=await boot();if(t!==epoch||owner!==who)return;E=v.e;C=v.c;index=scopeIndex(E,C,globalThis.PhysicsOutcomeMap2027);chooseInitial();resetFilters();load()}catch(e){if(t===epoch&&owner===who)host.replaceChildren(el('p','Could not open the adaptive engine: '+e.message,'lv-am-error'),button('Refresh',()=>location.reload()))}
});
