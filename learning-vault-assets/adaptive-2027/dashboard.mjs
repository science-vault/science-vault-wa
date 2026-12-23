import {A as Progress,syncEnabled,savePrivate,autoClass,listStudentClasses,saveClass,syncMessage} from '../progress-2027/data.mjs?v=1';
import {observeAccess} from '../../access-client.mjs?v=2026.10.9-classes';
import {canStudy} from '../../registration-options.mjs?v=2026.10.11-geography';
const E=window.LVAdaptive2027,host=document.getElementById('adaptive-assessment');
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined&&text!==null)n.textContent=text;if(cls)n.className=cls;return n};
const button=(text,fn,secondary=false)=>{const n=el('button',text,'lv-ad-btn'+(secondary?' secondary':''));n.type='button';n.addEventListener('click',fn);return n};
const link=(text,url,secondary=false)=>{const n=el('a',text,secondary?'lv-ad-btn secondary':undefined);n.href=url;return n};
const C=window.LVAdaptiveCatalog2027,params=new URLSearchParams(location.search);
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
async function openCourse(c,requested=null){
 if(!uid||!courses().includes(c))return;
 const t=++ticket,owner=uid;course=c;activeView='loading';host.replaceChildren(el('p','Loading '+c+' adaptive practice…','lv-ad-muted'));
 try{
  const e=entries().find(x=>x.course===c);
  if(e&&!banks.has(e.file))banks.set(e.file,getJson(new URL(e.file+'?v=3-all-subjects',import.meta.url)).then(b=>E.registerPractice(b,e)).catch(err=>{banks.delete(e.file);throw err}));
  if(e)await banks.get(e.file);
  if(t!==ticket||owner!==uid)return;
  if(requested&&validTopic(requested)){const s=model();if(s.active[requested])showTest(s.active[requested]);else if(s.reports[requested]?.[0])showReport(s.reports[requested][0]);else topicDetail(requested)}
  else list()
 }catch(e){if(t===ticket&&owner===uid)fail(e)}
}
async function initialise(){
 const t=++ticket,owner=uid,y=year;activeView='loading';manifest=null;host.replaceChildren(el('p','Loading your subject catalogue…','lv-ad-muted'));
 if(!dossiers.has(y))dossiers.set(y,getJson(new URL('../curriculum-planner/year'+y+'.json',import.meta.url)).catch(e=>{dossiers.delete(y);return null}));
 const m=await dossiers.get(y);if(t!==ticket||owner!==uid)return;manifest=m;
 const cs=courses();if(!cs.length){activeView='empty';host.replaceChildren(el('h2','No adaptive subjects available'),el('p','Check that your student account has the correct year and subject enrolments.'),link('Go to my account','account.html',true));return}
 const p=routeUsed?null:routeScope();const c=p?.course||(!routeUsed&&cs.includes(params.get('course'))?params.get('course'):cs[0]);routeUsed=true;await openCourse(c,p?.id);
}

function card(){return el('section',null,'lv-ad-card')}
function fail(e){host.replaceChildren(el('p','Adaptive assessment could not open: '+e.message,'lv-ad-error'),button('Try again',()=>{if(uid&&courses().includes(course))openCourse(course);else location.reload()},true))}
function model(){return E.read(window.localStorage,uid)}
function validTopic(id){const o=E.byId.get(id);return !!o&&o.year===year&&courses().includes(o.course)}
function date(t){return new Date(t).toLocaleString('en-AU',{dateStyle:'medium',timeStyle:'short'})}
function list(){
 try{
 const s=model();activeView='list';host.replaceChildren();
 const label=el('label','Subject','lv-ad-select'),sel=el('select');sel.setAttribute('aria-label','Select adaptive subject');for(const c of courses()){const opt=el('option',c);opt.value=c;sel.append(opt)}sel.value=course;sel.addEventListener('change',()=>openCourse(sel.value));label.append(sel);host.append(label);
 const intro=card();intro.append(el('h2','Choose a topic'),el('p','Year '+year+' '+course+' · nine questions in three testlets'),el('p','Everyone starts at curriculum level. Each testlet adjusts the next set: 0–1 correct moves down a level; 2 stays at the same level; 3 moves up. Answers and explanations appear only after the last testlet.','lv-ad-note'),el('p',course==='Physics ATAR'?'This is a Learning Vault diagnostic, not an official or calibrated NAPLAN result. It does not award mastery. Results and question exposure are saved in this browser. You can opt in to private summary sync or share a result with a class from My results.':'Adaptive practice uses lesson examples and worked cases; difficulty levels are editorial, not calibrated. It does not award mastery. Results are saved in this browser. Private summary sync and explicit class sharing are available from My results.','lv-ad-muted'));
 host.append(intro);
 const grid=el('div',null,'lv-ad-grid');
 for(const o of E.source.outcomes.filter(o=>o.year===year&&o.course===course)){
  const block=card(),r=s.reports[o.id]?.[0],a=s.active[o.id];
  block.append(el('h3',o.title),el('p',o.objective),el('p',E.source.bank[o.id].flat().length+' questions in pool · 5 difficulty levels','lv-ad-muted'));
  if(a)block.append(el('p','In progress · Testlet '+a.stages.length+' of 3','lv-ad-muted'));
  else if(r)block.append(el('p','Latest: '+r.correct+'/'+r.total+' correct · '+date(r.completed),'lv-ad-muted'));
  block.append(button(a?'Resume assessment':r?'Start another assessment':'Start assessment',()=>start(o.id)));
  if(r)block.append(button('Latest report',()=>showReport(r),true));grid.append(block)
 }
 host.append(grid)
 }catch(e){fail(e)}
}
function topicDetail(id){
 if(!uid||!validTopic(id))return list();
 try{activeView='topic';const o=E.byId.get(id),s=model(),a=s.active[id],r=s.reports[id]?.[0];host.replaceChildren(button('← All topics',list,true));const p=card();p.append(el('h2',o.title),el('p',o.objective),el('p','Nine questions in three testlets. Difficulty adjusts twice according to your answers. You will see explanations at the end.','lv-ad-note'),el('p','33 questions in pool · 5 levels · '+(o.mode==='practice'?'formative practice only':'diagnostic evidence only'),'lv-ad-muted'),button(a?'Resume assessment':'Start assessment',()=>start(id)));if(r)p.append(button('Latest report',()=>showReport(r),true));host.append(p)}catch(e){fail(e)}
}
function start(id){
 if(!uid||!validTopic(id))return list();
 try{showTest(E.start(window.localStorage,uid,id))}catch(e){fail(e)}
}
function showTest(a){
 if(!uid||!validTopic(a.id))return list();
 activeView='test';const owner=uid,index=a.stages.length-1,questions=E.questions(a),o=E.byId.get(a.id);
 host.replaceChildren(button('← All topics (save and exit)',list,true));const p=card();p.append(el('h2',o.title),el('p','Testlet '+(index+1)+' of 3','lv-ad-muted'));
 const steps=el('div',null,'lv-ad-steps');for(let i=0;i<3;i++)steps.append(el('div','Testlet '+(i+1)+(i<index?' ✓':''),'lv-ad-step'+(i===index?' active':i<index?' finished':'')));p.append(steps);
 const prog=el('progress');prog.max=3;prog.value=index;prog.setAttribute('aria-label','Testlets submitted');p.append(prog,el('p','Answer all three questions. Once submitted, you cannot return to this testlet. Complete the full assessment to see feedback. You may use a calculator; write working separately.','lv-ad-note'));host.append(p);
 const form=el('form'),answers=Object.create(null);
 for(const [i,q] of questions.entries()){
  const field=el('fieldset',null,'lv-ad-question');field.append(el('legend',(index*3+i+1)+'. '+q.prompt));
  if(q.type==='choice'){
   for(const [j,opt] of q.options.entries()){const label=el('label',null,'lv-ad-choice'),input=el('input');input.type='radio';input.required=true;input.name=q.id;input.value=String(j);input.addEventListener('change',()=>answers[q.id]=input.value);label.append(input,el('span',opt));field.append(label)}
  }else{
   const label=el('label','Answer ('+q.unit+')','lv-ad-number'),input=el('input');input.type='text';input.autocomplete='off';input.required=true;input.placeholder='e.g. 1.2e-6';input.setAttribute('aria-label','Numerical answer in '+q.unit);input.addEventListener('input',()=>answers[q.id]=input.value);label.append(input);field.append(label,el('p','Enter a number only. Scientific notation accepted; numerical tolerance depends on the question.','lv-ad-muted'))
  }form.append(field)
 }
 const notice=el('p',null,'lv-ad-error');notice.setAttribute('role','alert');const submit=el('button',index===2?'Finish and view report':'Submit & continue','lv-ad-btn');submit.type='submit';form.append(notice,submit);
 form.addEventListener('submit',e=>{
  e.preventDefault();if(owner!==uid||!validTopic(a.id)){notice.textContent='Your account changed. Please reopen your assessment.';return}
  submit.disabled=true;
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
 top.append(el('p',o.mode==='practice'?'These lesson-based questions are formative practice, not an independent mastery award, school grade or calibrated score. Written responses and performance tasks require teacher evaluation. Your independent mastery and delayed retention checks are unchanged.':'This diagnostic is not a mastery award, a school grade or a calibrated ability score. Your separate topic mastery and delayed retention checks remain unchanged.','lv-ad-muted'));top.append(link('View learning analytics / share with teacher →','student-results.html#adaptive-analytics',true));host.append(top);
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
 for(const [i,q] of E.review(r).entries()){const item=el('article',null,'lv-ad-question');item.append(el('h3',(i+1)+'. '+q.prompt),el('p',q.correct?'Correct':'Needs review',q.correct?'lv-ad-correct':'lv-ad-error'),el('p','Your answer: '+q.answerText),el('p','Expected answer: '+q.expected),el('p',q.why));detail.append(item)}host.append(detail);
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
