import {A as Progress,syncEnabled,savePrivate,autoClass,listStudentClasses,saveClass,syncMessage} from '../progress-2027/data.mjs?v=1';
import {observeAccess} from '../../access-client.mjs?v=2026.10.9-classes';
import {canStudy} from '../../registration-options.mjs?v=2026.10.11-geography';
const E=window.LVAdaptive2027,host=document.getElementById('adaptive-assessment');
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined&&text!==null)n.textContent=text;if(cls)n.className=cls;return n};
const button=(text,fn,secondary=false)=>{const n=el('button',text,'lv-ad-btn'+(secondary?' secondary':''));n.type='button';n.addEventListener('click',fn);return n};
const link=(text,url,secondary=false)=>{const n=el('a',text,secondary?'lv-ad-btn secondary':undefined);n.href=url;return n};
const C=window.LVAdaptiveCatalog2027,params=new URLSearchParams(location.search);
// Images are local raster assets validated during bank generation and registration.
function renderTables(node,q){for(const t of q.tables||[]){const wrap=el('div');wrap.style.overflowX='auto';wrap.style.margin='12px 0';const tb=el('table');tb.style.borderCollapse='collapse';tb.style.width='100%';for(const [i,r] of t.rows.entries()){const tr=el('tr');for(const v of r){const cell=el(i===0&&t.header?'th':'td',v);cell.style.padding='8px';cell.style.border='1px solid #9cafba';if(i===0&&t.header)cell.setAttribute('scope','col');tr.append(cell)}tb.append(tr)}wrap.append(tb);node.append(wrap)}}
function renderDiagrams(node,q,form=null){
 renderTables(node,q);
 for(const [i,src] of (q.images||[]).entries()){
  const img=el('img');img.alt='Question diagram '+(i+1);img.style.maxWidth='100%';img.style.height='auto';img.style.display='block';img.style.margin='12px auto';
  if(form){
   form.diagramPending=(form.diagramPending||0)+1;let finished=false;
   const done=failed=>{if(finished)return;finished=true;form.diagramPending--;if(failed){form.diagramError=true;node.append(el('p','This diagram could not load. Refresh before answering this testlet.','lv-ad-error'))}};
   img.addEventListener('load',()=>done(false));img.addEventListener('error',()=>done(true));
  }
  img.src=new URL('../../'+src,import.meta.url).href;node.append(img);
 }
}
function renderNumeric(field,q,answers){
 const structured=q.type==='structured',multi=structured||q.type==='multi-number',fields=multi?q.fields:[{label:'Answer ('+q.unit+')'}];
 if(multi)answers[q.id]=Array(fields.length).fill('');
 for(const [i,f] of fields.entries()){
  const label=el('label',f.label,'lv-ad-number'),input=el('input');input.type='text';input.autocomplete='off';input.required=true;input.placeholder=f.kind==='tuple'||f.kind==='set'?'Separate values with commas':f.kind==='expression'?'Enter an algebraic expression':f.kind==='text'?'Enter a short answer':'e.g. 1.2e-6';
  input.setAttribute('aria-label',f.label);input.addEventListener('input',()=>{if(multi)answers[q.id][i]=input.value;else answers[q.id]=input.value});label.append(input);field.append(label);
 }
 field.append(el('p',multi?(structured?'Complete every field. Order matters for coordinates and ordered lists, but not solution sets.':'Enter each numerical result. All fields must be correct for the item to count as correct.'):'Enter a number only. Scientific notation accepted; numerical tolerance depends on the question.','lv-ad-muted'));
}
function diagramReady(form,note){if(form.diagramError||form.diagramPending){note.textContent=form.diagramError?'A question diagram failed to load. Refresh and reopen this testlet.':'Wait for the question diagrams to load.';return false}return true}
function eligible(a){return a?.ready&&!a.error&&a.member?.role==='student'&&a.member.status==='active'&&a.user?.uid&&[7,8,9,10,11,12].includes(Number(a.member.yearGroup))}
let uid=null,year=null,member=null,course='',manifest=null,activeView='',ticket=0,routeUsed=false,accessSignature='';
const banks=new Map(),dossiers=new Map();
const entries=()=>C.entries.filter(e=>e.year===year&&canStudy(member,e.course,year,false));
function courses(){const cs=entries().map(e=>e.course);if(year>=11&&canStudy(member,'Physics ATAR',year,false))cs.unshift('Physics ATAR');return cs.sort((a,b)=>a.localeCompare(b))}
async function getJson(url){const r=await fetch(url);if(!r.ok)throw Error('Question or lesson data could not be loaded.');return r.json()}
function routeScope(){
 const id=params.get('outcome'),les=params.get('lesson'),c=params.get('course');
 if(id){const p=E.byId.get(id)||entries().flatMap(e=>e.scopes).find(o=>o.id===id);return p?.year===year&&courses().includes(p.course)?p:null}
 if(c&&les&&courses().includes(c)&&manifest){const row=(manifest[c]||[]).find(r=>r[0]===les);return entries().find(e=>e.course===c)?.scopes.find(o=>o.strand===row?.[2])||null}
 return null
}
async function openCourse(c,requested=null,mode=''){
 if(!uid||!courses().includes(c))return;
 const t=++ticket,owner=uid,y=year;course=c;activeView='loading';host.replaceChildren(el('p','Loading '+c+' adaptive practice…','lv-ad-muted'));
 try{
  if(globalThis.LVAdaptiveStudioUnavailable)throw Error('Practice Studio catalogue could not be loaded. Refresh the page to try again.');
  const e=entries().find(x=>x.course===c);
  if(e&&!banks.has(e.file))banks.set(e.file,getJson(new URL(e.file+'?v=3-all-subjects',import.meta.url)).then(b=>E.registerPractice(b,e)).catch(err=>{banks.delete(e.file);throw err}));
  if(e)await banks.get(e.file);
  const studio=E.studioEntry?.(y,c);
  if(studio){const file='studio-banks/'+studio.file;if(!banks.has(file))banks.set(file,getJson(new URL(file+'?v=5',import.meta.url)).then(b=>E.registerStudio(b,studio)).catch(err=>{banks.delete(file);throw err}));await banks.get(file)}
  if(t!==ticket||owner!==uid)return;
  if(requested&&validTopic(requested)){const s=model();if(s.active[requested])showTest(s.active[requested]);else if(s.targeted.active[requested])showTargeted(s.targeted.active[requested]);else if(mode==='targeted')targetIntro(requested);else if(mode==='reassess')topicDetail(requested);else if(s.reports[requested]?.[0])showReport(s.reports[requested][0]);else topicDetail(requested)}
  else list()
 }catch(e){if(t===ticket&&owner===uid)fail(e)}
}
async function initialise(){
 const t=++ticket,owner=uid,y=year;activeView='loading';manifest=null;host.replaceChildren(el('p','Loading your subject catalogue…','lv-ad-muted'));
 if(!dossiers.has(y))dossiers.set(y,getJson(new URL('../curriculum-planner/year'+y+'.json',import.meta.url)).catch(e=>{dossiers.delete(y);return null}));
 const m=await dossiers.get(y);if(t!==ticket||owner!==uid)return;manifest=m;
 const cs=courses();if(!cs.length){activeView='empty';host.replaceChildren(el('h2','No adaptive subjects available'),el('p','Check that your student account has the correct year and subject enrolments.'),link('Go to my account','account.html',true));return}
 const p=routeUsed?null:routeScope();const c=p?.course||(!routeUsed&&cs.includes(params.get('course'))?params.get('course'):cs[0]);routeUsed=true;await openCourse(c,p?.id,params.get('mode')||'');
}

function card(){return el('section',null,'lv-ad-card')}
function fail(e){host.replaceChildren(el('p','Adaptive assessment could not open: '+e.message,'lv-ad-error'),button('Try again',()=>{if(uid&&courses().includes(course))openCourse(course);else location.reload()},true))}
function model(){return E.read(window.localStorage,uid)}
function validTopic(id){const o=E.byId.get(id);return !!o&&o.year===year&&courses().includes(o.course)}
function date(t){return new Date(t).toLocaleString('en-AU',{dateStyle:'medium',timeStyle:'short'})}
function studioLink(o,node){
 const info=E.studioCount?.(o.id);if(!info||(!info.scored&&!info.companion))return;
 if(info.scored)node.append(el('p',info.scored+' Practice Studio questions included in this adaptive pool ('+(info.numeric||0)+' numeric, '+(info.diagram||0)+' with diagrams, '+(info.structured||0)+' structured, '+(info.table||0)+' with tables).','lv-ad-muted'));
 if(info.companion)node.append(el('p',info.companion+' additional mapped Practice Studio questions remain in normal practice (including extended or unsupported response tasks).','lv-ad-muted'),link('Open Practice Studio','student-quiz.html?'+new URLSearchParams({year:String(o.year),subject:o.course.replace(/ ATAR$/,''),...(info.topic?{topic:info.topic}:{}),...(info.subtopic?{subtopic:info.subtopic}:{})}),true));
}
function list(){
 try{
 const s=model();activeView='list';host.replaceChildren();
 const label=el('label','Subject','lv-ad-select'),sel=el('select');sel.setAttribute('aria-label','Select adaptive subject');for(const c of courses()){const opt=el('option',c);opt.value=c;sel.append(opt)}sel.value=course;sel.addEventListener('change',()=>openCourse(sel.value));label.append(sel);host.append(label);
 const intro=card();intro.append(el('h2','Choose a topic'),el('p','Year '+year+' '+course+' · nine questions in three testlets'),el('p','Everyone starts at curriculum level. Each testlet adjusts the next set: 0–1 correct moves down a level; 2 stays at the same level; 3 moves up. Answers and explanations appear only after the last testlet.','lv-ad-note'),el('p',course==='Physics ATAR'?'This is a Learning Vault diagnostic, not an official or calibrated NAPLAN result. It does not award mastery. Results and question exposure are saved in this browser. You can opt in to private summary sync or share a result with a class from My results.':'Adaptive practice uses lesson examples, worked cases and compatible Practice Studio questions; difficulty levels are editorial, not calibrated. It does not award mastery. Results are saved in this browser. Private summary sync and explicit class sharing are available from My results.','lv-ad-muted'));
 host.append(intro);
 const grid=el('div',null,'lv-ad-grid');
 for(const o of E.source.outcomes.filter(o=>o.year===year&&o.course===course)){
  const block=card(),r=s.reports[o.id]?.[0],a=s.active[o.id],t=s.targeted.active[o.id];
  block.append(el('h3',o.title),el('p',o.objective),el('p',E.source.bank[o.id].flat().length+' questions in pool · 5 difficulty levels','lv-ad-muted'));
  studioLink(o,block);
  if(a)block.append(el('p','In progress · Testlet '+a.stages.length+' of 3','lv-ad-muted'));
  else if(t)block.append(el('p','Targeted practice in progress','lv-ad-muted'));
  else if(r)block.append(el('p','Latest: '+r.correct+'/'+r.total+' correct · '+date(r.completed),'lv-ad-muted'));
  block.append(button(a?'Resume assessment':t?'Resume targeted practice':r?'Start another assessment':'Start assessment',()=>start(o.id)));if(!a&&!t)block.append(button('Targeted practice',()=>targetIntro(o.id),true));
  if(r)block.append(button('Latest report',()=>showReport(r),true));grid.append(block)
 }
 host.append(grid);
 const reviews=(globalThis.LVAdaptiveStudio2027?.reviewGroups||[]).filter(g=>g.year===year&&g.course===course);
 if(reviews.length){const section=card();section.append(el('h2','Additional curriculum practice'),el('p','These source questions cover topics without a dedicated adaptive bank or combine several skills. Practise them in Practice Studio; their results do not change adaptive difficulty.','lv-ad-muted'));for(const g of reviews){const row=el('div',null,'lv-ad-card');row.append(el('h3',g.title),el('p',g.companion+' source questions · companion practice','lv-ad-muted'),link('Practise collection','student-quiz.html?'+new URLSearchParams({year:String(g.year),subject:g.course.replace(/ ATAR$/,''),studioIds:g.questionIds.join(',')}),true));section.append(row)}host.append(section)}
 }catch(e){fail(e)}
}
function topicDetail(id){
 if(!uid||!validTopic(id))return list();
 try{activeView='topic';const o=E.byId.get(id),s=model(),a=s.active[id],r=s.reports[id]?.[0];host.replaceChildren(button('← All topics',list,true));const p=card();p.append(el('h2',o.title),el('p',o.objective),el('p','Nine questions in three testlets. Difficulty adjusts twice according to your answers. You will see explanations at the end.','lv-ad-note'),el('p',E.source.bank[id].flat().length+' questions in pool · 5 levels · '+(o.mode==='practice'?'formative practice only':'diagnostic evidence only'),'lv-ad-muted'),button(a?'Resume assessment':'Start assessment',()=>start(id)));studioLink(o,p);if(r)p.append(button('Latest report',()=>showReport(r),true));if(!a)p.append(button('Targeted practice',()=>targetIntro(id),true));host.append(p)}catch(e){fail(e)}
}
function start(id){
 if(!uid||!validTopic(id))return list();
 try{const s=model();if(s.targeted.active[id])showTargeted(s.targeted.active[id]);else showTest(E.start(window.localStorage,uid,id))}catch(e){fail(e)}
}
function targetIntro(id){
 if(!uid||!validTopic(id))return list();try{
  const s=model(),o=E.byId.get(id);if(s.active[id])return showTest(s.active[id]);if(s.targeted.active[id])return showTargeted(s.targeted.active[id]);
  activeView='target-intro';host.replaceChildren(button('← All topics',list,true));const p=card(),a=s.reports[id]?.[0],t=s.targeted.reports[id]?.[0],latest=t&&(!a||t.completed>a.completed)?t:a,focus=Object.entries(latest?.skills||{}).filter(([,v])=>v.correct<v.total).sort((x,y)=>(y[1].total-y[1].correct)-(x[1].total-x[1].correct)||x[1].correct/x[1].total-y[1].correct/y[1].total).slice(0,4).map(([name])=>name);
  p.append(el('h2',o.title+' · Targeted practice'),el('p','Five questions selected from this scope’s existing practice bank, prioritising missed skill labels where available and previously unseen IDs within those skills. If matching questions are limited, other scope questions are included.','lv-ad-note'));
  if(focus.length)p.append(el('p','Review focus: '+focus.join(' · ')));
  else p.append(el('p','No missed skill labels are available in this browser. This set will practise the selected scope.','lv-ad-muted'));
  p.append(el('p','This practice is not independent mastery evidence. Displayed questions are counted as exposed in future adaptive assessments.','lv-ad-muted'),button('Start five-question practice',()=>{try{showTargeted(E.startTargeted(window.localStorage,uid,id))}catch(e){fail(e)}}));
  if(t)p.append(button('View latest targeted practice report',()=>showTargetReport(t),true));p.append(link('Return to personalised pathway','student-results.html#personalised-pathway',true));host.append(p)
 }catch(e){fail(e)}
}
function showTargeted(a){
 if(!uid||!validTopic(a.id))return list();activeView='target-practice';const owner=uid,o=E.byId.get(a.id),qs=E.targetedQuestions(a),answers={};
 host.replaceChildren(button('← All topics (save and exit)',list,true));const p=card();p.append(el('h2',o.title+' · Targeted practice'),el('p',a.targetedCount+' of 5 questions match or relate to the available missed skill labels. '+a.seen.filter(Boolean).length+' question IDs have been seen before.','lv-ad-muted'),el('p','Answer all five questions. Feedback and explanations appear after submission. This practice does not change your independent mastery record.','lv-ad-note'));
 if(a.focus.length)p.append(el('p','Focus: '+a.focus.join(' · ')));
 p.append(button('Discard this practice',()=>{if(owner===uid&&validTopic(a.id)&&window.confirm('Discard this set? Questions already displayed will still count as exposed.')){try{E.discardTargeted(window.localStorage,uid,a.id,a.started);targetIntro(a.id)}catch(e){fail(e)}}},true));host.append(p);
 const form=el('form');
 for(const [i,q] of qs.entries()){const field=el('fieldset',null,'lv-ad-question');field.append(el('legend',(i+1)+'. '+q.prompt),el('p',E.labels[q.level]+' · '+q.skill,'lv-ad-muted'));renderDiagrams(field,q,form);
  if(q.type==='choice'){for(const [j,opt] of q.options.entries()){const label=el('label',null,'lv-ad-choice'),input=el('input');input.type='radio';input.required=true;input.name=q.id;input.value=String(j);input.addEventListener('change',()=>answers[q.id]=input.value);label.append(input,el('span',opt));field.append(label)}}
  else renderNumeric(field,q,answers);form.append(field)
 }
 const note=el('p',null,'lv-ad-error');note.setAttribute('role','alert');const submit=el('button','Submit targeted practice','lv-ad-btn');submit.type='submit';form.append(note,submit);
 form.addEventListener('submit',e=>{e.preventDefault();if(owner!==uid||!validTopic(a.id)){note.textContent='Your account changed. Reopen practice.';return}if(!diagramReady(form,note))return;submit.disabled=true;try{showTargetReport(E.submitTargeted(window.localStorage,uid,a.id,a.started,answers));host.scrollIntoView({block:'start'})}catch(err){note.textContent=err.message;submit.disabled=false}});host.append(form)
}
function showTargetReport(r){
 if(!uid||!validTopic(r.id))return list();activeView='target-report';const o=E.byId.get(r.id);host.replaceChildren(button('← All topics',list,true));const p=card();
 p.append(el('h2',o.title+' · Practice feedback'),el('div',r.correct+' / '+r.total+' correct','lv-ad-stat'),el('p',r.targetedCount+' of '+r.total+' questions matched or related to the missed labels; '+r.repeatCount+' question IDs previously seen.','lv-ad-muted'),el('p',r.correct>=4?'Good practice result. Try a new adaptive assessment to check understanding across this scope.':'Revisit the linked lesson explanations, then try targeted practice again.','lv-ad-note'),el('p','Practice evidence only. A high practice score does not award mastery or a school grade.','lv-ad-muted'),button('Start adaptive reassessment',()=>start(r.id)),button('Try targeted practice again',()=>targetIntro(r.id),true),link('Return to personalised pathway','student-results.html#personalised-pathway',true));host.append(p);
 const skills=card();skills.append(el('h3','Skill feedback'));for(const [name,v] of Object.entries(r.skills))skills.append(el('p',name+' · '+v.correct+'/'+v.total+' correct'+(v.correct<v.total?' · review recommended':'')));host.append(skills);
 const details=el('details',null,'lv-ad-card');details.open=true;details.append(el('summary','Review answers and explanations'));
 for(const [i,q] of E.targetedReview(r).entries()){const item=el('article',null,'lv-ad-question');item.append(el('h3',(i+1)+'. '+q.prompt));renderDiagrams(item,q);item.append(el('p',q.correct?'Correct':'Needs review',q.correct?'lv-ad-correct':'lv-ad-error'),el('p','Your answer: '+q.answerText),el('p','Expected answer: '+q.expected),el('p',q.why));details.append(item)}host.append(details)
}
function showTest(a){
 if(!uid||!validTopic(a.id))return list();
 activeView='test';const owner=uid,index=a.stages.length-1,questions=E.questions(a),o=E.byId.get(a.id);
 host.replaceChildren(button('← All topics (save and exit)',list,true));const p=card();p.append(el('h2',o.title),el('p','Testlet '+(index+1)+' of 3','lv-ad-muted'));
 const steps=el('div',null,'lv-ad-steps');for(let i=0;i<3;i++)steps.append(el('div','Testlet '+(i+1)+(i<index?' ✓':''),'lv-ad-step'+(i===index?' active':i<index?' finished':'')));p.append(steps);
 const prog=el('progress');prog.max=3;prog.value=index;prog.setAttribute('aria-label','Testlets submitted');p.append(prog,el('p','Answer all three questions. Once submitted, you cannot return to this testlet. Complete the full assessment to see feedback. You may use a calculator; write working separately.','lv-ad-note'));host.append(p);
 const form=el('form'),answers=Object.create(null);
 for(const [i,q] of questions.entries()){
  const field=el('fieldset',null,'lv-ad-question');field.append(el('legend',(index*3+i+1)+'. '+q.prompt));renderDiagrams(field,q,form);
  if(q.type==='choice'){
   for(const [j,opt] of q.options.entries()){const label=el('label',null,'lv-ad-choice'),input=el('input');input.type='radio';input.required=true;input.name=q.id;input.value=String(j);input.addEventListener('change',()=>answers[q.id]=input.value);label.append(input,el('span',opt));field.append(label)}
  }else renderNumeric(field,q,answers);form.append(field)
 }
 const notice=el('p',null,'lv-ad-error');notice.setAttribute('role','alert');const submit=el('button',index===2?'Finish and view report':'Submit & continue','lv-ad-btn');submit.type='submit';form.append(notice,submit);
 form.addEventListener('submit',e=>{
  e.preventDefault();if(owner!==uid||!validTopic(a.id)){notice.textContent='Your account changed. Please reopen your assessment.';return}
  if(!diagramReady(form,notice))return;submit.disabled=true;
  try{const r=E.submit(window.localStorage,uid,a.id,a.started,index,answers);if(r.done)showReport(r.report,true);else showTest(r.attempt);host.scrollIntoView({block:'start'})}catch(err){notice.textContent=err.message;submit.disabled=false}
 });host.append(form)
}
function showReport(r,newlyCompleted=false){
 if(!uid||!validTopic(r.id))return list();activeView='report';const o=E.byId.get(r.id);
 host.replaceChildren(button('← All topics',list,true));const top=card();
 top.append(el('h2',o.title+' · '+(o.mode==='practice'?'adaptive practice report':'diagnostic report')),el('p',date(r.completed),'lv-ad-muted'),el('div',r.correct+' / '+r.total+' correct','lv-ad-stat'),el('p',r.highest?'Highest testlet level with at least 2/3 correct: '+E.labels[r.highest]:'No testlet reached 2/3 correct yet.'),el('p','Difficulty-weighted points: '+r.points+' / '+r.maxPoints+' (specific to your path; not comparable as a scaled score).','lv-ad-muted'));
 const path=el('div',null,'lv-ad-path');for(const [i,s] of r.stages.entries()){const d=el('div');d.append(el('small','Testlet '+(i+1)),el('strong',E.labels[s.level]),el('span',s.correct+'/3 correct'));path.append(d)}top.append(path);
 if(r.repeatCount)top.append(el('p',r.repeatCount+' of '+r.total+' questions were previously exposed. Treat this attempt as practice evidence, not independent mastery evidence.','lv-ad-note'));
 else top.append(el('p',o.mode==='practice'?'All nine question IDs were new to this account in this browser. Cases and structures may be familiar from lessons or other questions.':'All nine questions were new to this account in this browser. Some numerical questions share a problem structure.','lv-ad-note'));
 top.append(el('p',o.mode==='practice'?'These lesson-based questions are formative practice, not an independent mastery award, school grade or calibrated score. Written responses and performance tasks require teacher evaluation. Your independent mastery and delayed retention checks are unchanged.':'This diagnostic is not a mastery award, a school grade or a calibrated ability score. Your separate topic mastery and delayed retention checks remain unchanged.','lv-ad-muted'));top.append(button('Open targeted practice',()=>targetIntro(r.id),true),link('View personalised next steps →','student-results.html#personalised-pathway',true),link('View my spaced review schedule →','personal-revision.html#spaced-review',true),link('View learning analytics / share with teacher →','student-results.html#adaptive-analytics',true));host.append(top);
 if(newlyCompleted){
  const owner=uid,summary=Progress.fromReport(r),target=autoClass(owner,o.course);
  const send=(p,what)=>{const note=el('p','Saving '+what+'…','lv-ad-muted');note.setAttribute('role','status');top.append(note);p.then(()=>{if(uid===owner&&note.isConnected)note.textContent=what+' saved.'},e=>{if(uid===owner&&note.isConnected)note.textContent=syncMessage(e)})};
  if(summary&&syncEnabled(owner))send(savePrivate(owner,summary),'Private account summary');
  if(summary&&target)send(listStudentClasses(owner).then(rooms=>saveClass(owner,summary,target,rooms)),'Class adaptive summary');
 }
 const skills=card();skills.append(el('h2','Skills to work on'));
 const entries=Object.entries(r.skills);
 for(const [skill,v] of entries){const p=el('p',skill+': '+v.correct+'/'+v.total+' correct'+(v.correct<v.total?' · Review recommended':' · Correct on sampled questions'));skills.append(p)}
 skills.append(el('p','Practice the skills marked for review and then try a fresh assessment. Individual items are limited samples, not proof of a specific misconception.','lv-ad-muted'));host.append(skills);
 const detail=el('details',null,'lv-ad-card');detail.open=true;detail.append(el('summary','Review all nine answers and explanations'));
 for(const [i,q] of E.review(r).entries()){const item=el('article',null,'lv-ad-question');item.append(el('h3',(i+1)+'. '+q.prompt));renderDiagrams(item,q);item.append(el('p',q.correct?'Correct':'Needs review',q.correct?'lv-ad-correct':'lv-ad-error'),el('p','Your answer: '+q.answerText),el('p','Expected answer: '+q.expected),el('p',q.why));detail.append(item)}host.append(detail);
 const lessons=card();lessons.append(el('h2','Continue learning'),el('p','Review the linked lessons, then complete the independent mastery check when ready.'));
 const rows=o.mode==='practice'?(manifest?.[o.course]||[]).filter(r=>r[2]===o.strand).map(r=>({id:r[0],title:r[1]})):o.lessons;
 const d=el('details',null,'lv-ad-lessons');d.append(el('summary','Related lessons ('+rows.length+')'));
 for(const l of rows)d.append(link(l.title,'topic-hub.html?'+new URLSearchParams({course:o.course,year:String(o.year),unit:'All strands',topic:l.id})));
 if(rows.length)lessons.append(d);else lessons.append(el('p','Lesson links are unavailable. Refresh to retry loading the catalogue.','lv-ad-muted'));
 const mastery=o.mode==='practice'?'student-results.html?'+new URLSearchParams({courseOutcomeCourse:o.course,courseOutcomeLesson:rows[0]?.id||''})+'#course-outcomes':'student-results.html?physicsOutcome='+encodeURIComponent(o.id)+'#physics-outcomes';
 lessons.append(link('Open topic mastery checks',mastery,true),button('Try another assessment',()=>start(o.id)));host.append(lessons)
}
if(!E||!C){host.replaceChildren(el('p','Could not load the adaptive question catalogue. Refresh and try again.','lv-ad-error'))}
else observeAccess(a=>{
 if(!a?.ready)return;
 if(!eligible(a)){++ticket;uid=null;year=null;member=null;accessSignature='';activeView='';host.replaceChildren();const p=card();p.append(el('h2','Available to enrolled students in Years 7–12'),el('p','Sign in with an active student account to practise your available subjects.'),link('Go to my account','account.html',true));host.append(p);return}
 const next=a.user.uid,nextYear=Number(a.member.yearGroup),signature=JSON.stringify(a.member);
 if(next===uid&&year===nextYear&&signature===accessSignature&&activeView)return;
 uid=next;year=nextYear;member=a.member;accessSignature=signature;initialise();
});
