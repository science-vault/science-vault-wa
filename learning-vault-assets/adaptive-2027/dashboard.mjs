import {observeAccess} from '../../access-client.mjs?v=2026.10.9-classes';
import {canStudy} from '../../registration-options.mjs?v=2026.10.11-geography';
const E=window.LVAdaptive2027,host=document.getElementById('adaptive-assessment');
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined&&text!==null)n.textContent=text;if(cls)n.className=cls;return n};
const button=(text,fn,secondary=false)=>{const n=el('button',text,'lv-ad-btn'+(secondary?' secondary':''));n.type='button';n.addEventListener('click',fn);return n};
const link=(text,url,secondary=false)=>{const n=el('a',text,secondary?'lv-ad-btn secondary':undefined);n.href=url;return n};
function eligible(a){return a?.ready&&!a.error&&a.member?.role==='student'&&a.member.status==='active'&&a.user?.uid&&[11,12].includes(Number(a.member.yearGroup))&&canStudy(a.member,'Physics ATAR',a.member.yearGroup,false)}
let uid=null,year=null,activeView='',request=new URLSearchParams(location.search).get('outcome');
function card(){return el('section',null,'lv-ad-card')}
function fail(e){host.replaceChildren(el('p','Adaptive assessment could not open: '+e.message,'lv-ad-error'),button('Try again',()=>{if(uid)list();else location.reload()},true))}
function model(){return E.read(window.localStorage,uid)}
function validTopic(id){return E.byId.get(id)?.year===year}
function date(t){return new Date(t).toLocaleString('en-AU',{dateStyle:'medium',timeStyle:'short'})}
function list(){
 try{
 const s=model();activeView='list';host.replaceChildren();
 const intro=card();intro.append(el('h2','Choose a topic'),el('p','Year '+year+' Physics ATAR · nine questions in three testlets'),el('p','Everyone starts at curriculum level. Each testlet adjusts the next set: 0–1 correct moves down a level; 2 stays at the same level; 3 moves up. Answers and explanations appear only after the last testlet.','lv-ad-note'),el('p','This is a Learning Vault diagnostic, not an official or calibrated NAPLAN result. It does not award mastery. Results and question exposure are saved on this browser for this student account only.','lv-ad-muted'));
 host.append(intro);
 const grid=el('div',null,'lv-ad-grid');
 for(const o of E.source.outcomes.filter(o=>o.year===year)){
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
 try{activeView='topic';const o=E.byId.get(id),s=model(),a=s.active[id],r=s.reports[id]?.[0];host.replaceChildren(button('← All topics',list,true));const p=card();p.append(el('h2',o.title),el('p',o.objective),el('p','Nine questions in three testlets. Difficulty adjusts twice according to your answers. You will see explanations at the end.','lv-ad-note'),el('p','33 questions in pool · 5 levels · diagnostic evidence only','lv-ad-muted'),button(a?'Resume assessment':'Start assessment',()=>start(id)));if(r)p.append(button('Latest report',()=>showReport(r),true));host.append(p)}catch(e){fail(e)}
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
   const label=el('label','Answer ('+q.unit+')','lv-ad-number'),input=el('input');input.type='text';input.autocomplete='off';input.required=true;input.placeholder='e.g. 1.2e-6';input.setAttribute('aria-label','Numerical answer in '+q.unit);input.addEventListener('input',()=>answers[q.id]=input.value);label.append(input);field.append(label,el('p','Enter a number only. Scientific notation accepted; 1% tolerance on nonzero values.','lv-ad-muted'))
  }form.append(field)
 }
 const notice=el('p',null,'lv-ad-error');notice.setAttribute('role','alert');const submit=el('button',index===2?'Finish and view report':'Submit & continue','lv-ad-btn');submit.type='submit';form.append(notice,submit);
 form.addEventListener('submit',e=>{
  e.preventDefault();if(owner!==uid){notice.textContent='Your account changed. Please reopen your assessment.';return}
  submit.disabled=true;
  try{const r=E.submit(window.localStorage,uid,a.id,a.started,index,answers);if(r.done)showReport(r.report);else showTest(r.attempt);host.scrollIntoView({block:'start'})}catch(err){notice.textContent=err.message;submit.disabled=false}
 });host.append(form)
}
function showReport(r){
 if(!uid||!validTopic(r.id))return list();activeView='report';const o=E.byId.get(r.id);
 host.replaceChildren(button('← All topics',list,true));const top=card();
 top.append(el('h2',o.title+' · diagnostic report'),el('p',date(r.completed),'lv-ad-muted'),el('div',r.correct+' / '+r.total+' correct','lv-ad-stat'),el('p',r.highest?'Highest testlet level with at least 2/3 correct: '+E.labels[r.highest]:'No testlet reached 2/3 correct yet.'),el('p','Difficulty-weighted points: '+r.points+' / '+r.maxPoints+' (specific to your path; not comparable as a scaled score).','lv-ad-muted'));
 const path=el('div',null,'lv-ad-path');for(const [i,s] of r.stages.entries()){const d=el('div');d.append(el('small','Testlet '+(i+1)),el('strong',E.labels[s.level]),el('span',s.correct+'/3 correct'));path.append(d)}top.append(path);
 if(r.repeatCount)top.append(el('p',r.repeatCount+' of '+r.total+' questions were previously exposed. Treat this attempt as practice evidence, not independent mastery evidence.','lv-ad-note'));
 else top.append(el('p','All nine questions were new to this account in this browser. Some numerical questions share a problem structure.','lv-ad-note'));
 top.append(el('p','This diagnostic is not a mastery award, a school grade or a calibrated ability score. Your separate topic mastery and delayed retention checks remain unchanged.','lv-ad-muted'));host.append(top);
 const skills=card();skills.append(el('h2','Skills to work on'));
 const entries=Object.entries(r.skills);
 for(const [skill,v] of entries){const p=el('p',skill+': '+v.correct+'/'+v.total+' correct'+(v.correct<v.total?' · Review recommended':' · Correct on sampled questions'));skills.append(p)}
 skills.append(el('p','Practice the skills marked for review and then try a fresh assessment. Individual items are limited samples, not proof of a specific misconception.','lv-ad-muted'));host.append(skills);
 const detail=el('details',null,'lv-ad-card');detail.open=true;detail.append(el('summary','Review all nine answers and explanations'));
 for(const [i,q] of E.review(r).entries()){const item=el('article',null,'lv-ad-question');item.append(el('h3',(i+1)+'. '+q.prompt),el('p',q.correct?'Correct':'Needs review',q.correct?'lv-ad-correct':'lv-ad-error'),el('p','Your answer: '+q.answerText),el('p','Expected answer: '+q.expected),el('p',q.why));detail.append(item)}host.append(detail);
 const lessons=card();lessons.append(el('h2','Continue learning'),el('p','Review the linked lessons, then complete the independent mastery check when ready.'));
 const d=el('details',null,'lv-ad-lessons');d.append(el('summary','Related lessons ('+o.lessons.length+')'));
 for(const l of o.lessons)d.append(link(l.title,'topic-hub.html?'+new URLSearchParams({course:o.course,year:String(o.year),unit:'All strands',topic:l.id})));lessons.append(d,link('Open topic mastery checks','student-results.html?physicsOutcome='+encodeURIComponent(o.id)+'#physics-outcomes',true),button('Try another assessment',()=>start(o.id)));host.append(lessons)
}
if(!E){host.replaceChildren(el('p','Could not load the adaptive question bank. Refresh and try again.','lv-ad-error'))}
else observeAccess(a=>{
 if(!a?.ready)return;
 if(!eligible(a)){uid=null;year=null;activeView='';host.replaceChildren();const p=card();p.append(el('h2','Available to enrolled Physics ATAR students'),el('p','All 31 Year 11 and Year 12 Physics core outcomes are available. Sign in with an active student account that includes Physics ATAR. Other subjects will be added separately.'),link('Go to my account','account.html',true));host.append(p);return}
 const next=a.user.uid,nextYear=Number(a.member.yearGroup);if(next===uid&&year===nextYear&&activeView)return;uid=next;year=nextYear;
 if(request&&validTopic(request)){const id=request;request=null;try{const s=model();if(s.active[id])showTest(s.active[id]);else if(s.reports[id]?.[0])showReport(s.reports[id][0]);else topicDetail(id)}catch(e){fail(e)}}else list()
});

