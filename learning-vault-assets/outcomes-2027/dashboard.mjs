import {observeAccess} from '../../access-client.mjs?v=2026.10.9-classes';
import {canStudy} from '../../registration-options.mjs?v=2026.10.11-geography';
const O=window.PhysicsOutcome2027,M=window.LessonMastery2027,host=document.getElementById('physics-outcomes');
if(host&&O&&M){
const compact=host.dataset.compact==='true',labels={initial:'Not checked',waiting:'Mastery demonstrated · follow-up pending',followup:'Follow-up due',secure:'Secure at follow-up',review:'Review recommended',unavailable:'Unavailable'},level={K:'Knowledge',A:'Application',T:'Transfer'};
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==null&&text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const btn=(text,fn,cls='lv-po-button')=>{const n=el('button',text,cls);n.type='button';n.addEventListener('click',fn);return n};
const link=(text,url,cls='lv-po-link')=>{const n=el('a',text,cls);n.href=url;return n};
const route=id=>'student-results.html?physicsOutcome='+encodeURIComponent(id)+'#physics-outcomes';
const lessonUrl=l=>M.href({course:'Physics ATAR',year:l.year,id:l.id,title:l.title});
const date=t=>new Date(t).toLocaleString('en-AU',{dateStyle:'medium',timeStyle:'short'});
let uid=null,year=null,selected=null,view='list',phase=null,request=new URLSearchParams(location.search).get('physicsOutcome');
function approved(a){return a?.ready&&!a.error&&a.member?.role==='student'&&a.member.status==='active'&&a.user&&[11,12].includes(Number(a.member.yearGroup))&&canStudy(a.member,'Physics ATAR',a.member.yearGroup,false)}
function header(){host.replaceChildren(el('h2','Physics topic mastery'),el('p','Year '+year+' ATAR · 2027 curriculum-aligned evidence','lv-po-muted'))}
function metric(n,label){const item=el('div',null,'lv-po-stat');item.append(el('strong',String(n)),el('span',label));return item}
function state(id,model){return O.stage(id,model)}
function statusFor(id,model){const s=state(id,model);return el('span',labels[s],'lv-po-status lv-po-'+s)}
function list(){
 view='list';selected=null;header();const model=O.load(),rows=O.map.outcomes.filter(o=>o.year===year);
 const secure=rows.filter(o=>state(o.id,model)==='secure').length,passed=rows.filter(o=>['waiting','followup','secure'].includes(state(o.id,model))).length,review=rows.filter(o=>state(o.id,model)==='review').length,due=rows.filter(o=>state(o.id,model)==='followup').length;
 const stats=el('div',null,'lv-po-stats');stats.append(metric(secure+'/'+rows.length,'Secure outcomes'),metric(passed,'Passed initial check'),metric(due,'Follow-ups due'),metric(review,'Need review'));host.append(stats);
 const bar=el('progress',null,'lv-po-progress');bar.max=rows.length;bar.value=secure;bar.setAttribute('aria-label','Core outcomes secure');host.append(bar);
 if(compact){host.append(link('Open Physics mastery report and checks →','student-results.html#physics-outcomes','lv-po-button'));return}
 host.append(el('p','Each initial check must score at least 4/5, including knowledge, application and the transfer question. A distinct two-question follow-up becomes available after 24 hours; both must be correct for secure status. Lesson practice alone never awards topic mastery.','lv-po-info'));
 const info=el('p','These are Learning Vault core outcome groups, not official SCSA codes or school grades. Evidence stays on this browser for your signed-in student account.','lv-po-muted');info.append(document.createTextNode(' '),link('2027 SCSA syllabus',O.map.syllabus[year]));host.append(info);
 const sections=new Map();for(const o of rows){const name='Unit '+o.unit+' · '+o.section;if(!sections.has(name))sections.set(name,[]);sections.get(name).push(o)}
 for(const [name,group] of sections){const n=group.filter(o=>state(o.id,model)==='secure').length,block=el('section',null,'lv-po-group');block.append(el('h3',name),el('p',n+' of '+group.length+' core outcomes secure','lv-po-muted'));for(const o of group){
  const row=el('article',null,'lv-po-row'),top=el('div',null,'lv-po-row-top');top.append(el('strong',o.title),statusFor(o.id,model));row.append(top,el('p',o.objective));
  const r=model.checks[o.id],practice=Object.keys(model.practice[o.id]||{}).length;
  row.append(el('small',O.links(o.id).length+' linked lessons · '+practice+' distinct lesson-check items attempted'+(r?.initial?' · Initial: '+r.initial.earned+'/'+r.initial.max:'')+(r?.followup?' · Follow-up: '+r.followup.earned+'/'+r.followup.max:''),'lv-po-muted'));
  row.append(btn('View outcome',()=>detail(o.id),'lv-po-button lv-po-secondary'));block.append(row)
 }host.append(block)}
}
function relevant(id,container){
 const all=O.links(id);const group=el('details',null,'lv-po-lessons');group.append(el('summary','Review related lessons ('+all.length+')'));
 for(const l of all)group.append(link(l.title,lessonUrl(l)));container.append(group);
}
function detail(id){
 const o=O.get(id);if(!o||o.year!==year){list();return}
 selected=id;view='detail';header();const model=O.load(),s=state(id,model),r=model.checks[id]||{};
 host.append(btn('← All outcomes',list,'lv-po-button lv-po-secondary'),el('h3',o.title),el('p',o.objective),statusFor(id,model));
 const p=Object.keys(model.practice[id]||{}).length;host.append(el('p',p+' distinct topic-specific lesson-check items attempted. Practice evidence is separate from independent assessment.','lv-po-muted'));
 if(r.initial)host.append(el('p','Initial check: '+r.initial.earned+'/'+r.initial.max+' · '+date(r.initial.time)));
 if(r.followup)host.append(el('p','Follow-up: '+r.followup.earned+'/'+r.followup.max+' · '+date(r.followup.time)));
 if(s==='initial')host.append(el('p','Use your own reasoning; no answers are shown until you submit. Write your working separately or in the optional reasoning box.','lv-po-info'),btn('Start 5-question check',()=>form(id,'initial')));
 else if(s==='waiting')host.append(el('p','You demonstrated mastery on your first check. Your fresh retention check opens '+date(r.initial.time+O.DAY)+'. Keep reviewing your learning.','lv-po-info'));
 else if(s==='followup')host.append(el('p','The retention check contains two new questions. Both must be correct to show secure understanding.','lv-po-info'),btn('Start fresh follow-up',()=>form(id,'followup')));
 else if(s==='secure')host.append(el('p','You passed the initial check and delayed follow-up. This is evidence of retention, not a formal certification.','lv-po-info'));
 else if(s==='review')host.append(el('p','Review the feedback and related lessons. This version has one independent initial form and one reserved follow-up: repeating exposed questions cannot improve your mastery status. A new independent form or teacher assessment is needed to establish mastery.','lv-po-info'));
 if(r.initial)host.append(btn('Review initial feedback',()=>feedback(id,'initial',r.initial),'lv-po-button lv-po-secondary'));
 if(r.followup)host.append(btn('Review follow-up feedback',()=>feedback(id,'followup',r.followup),'lv-po-button lv-po-secondary'));
 relevant(id,host)
}
function form(id,kind){
 const o=O.get(id),listItems=O.questions(id,kind);
 if(!o||o.year!==year||O.stage(id)!==kind||!listItems.length){detail(id);return}
 const owner=uid;view='form';selected=id;phase=kind;header();
 host.append(btn('← Back to outcome',()=>detail(id),'lv-po-button lv-po-secondary'),el('h3',o.title+' · '+(kind==='initial'?'Initial check':'Fresh follow-up')),el('p','Answer every question. The units are specified; enter a number only (scientific notation such as 1.2e-6 is accepted). Numerical answers allow 1% tolerance.','lv-po-muted'));
 const panel=el('form',null,'lv-po-form'),answers={};
 const notice=el('p',null,'lv-po-error');notice.setAttribute('role','alert');
 for(const [i,q] of listItems.entries()){
  const field=el('fieldset',null,'lv-po-question'),legend=el('legend',(i+1)+'. '+level[q.level]+' · '+q.prompt);field.append(legend);
  if(q.type==='choice')for(const [j,opt] of q.options.entries()){
   const label=el('label',null,'lv-po-choice'),input=el('input');input.type='radio';input.name=q.id;input.value=String(j);input.required=true;input.addEventListener('change',()=>answers[q.id]=String(j));label.append(input,document.createTextNode(opt));field.append(label)
  }else{
   const label=el('label','Answer ('+q.unit+')','lv-po-numeric'),input=el('input');input.type='text';input.autocomplete='off';input.required=true;input.placeholder='e.g. 1.2e-6';input.addEventListener('input',()=>answers[q.id]=input.value);label.append(input);field.append(label)
  }
  if(q.level==='T'){const label=el('label','Optional written reasoning (not automatically marked or saved)','lv-po-reason'),box=el('textarea');box.rows=3;box.placeholder='Show equations, reasoning and units…';label.append(box);field.append(label)}
  panel.append(field)
 }
 const submit=el('button','Submit independent check','lv-po-button');submit.type='submit';panel.append(notice,submit);panel.addEventListener('submit',e=>{
  e.preventDefault();if(uid!==owner||M.account()!==owner){notice.textContent='Account changed. Reopen the assessment.';return}
  const score=O.submit(id,kind,answers,owner);if(!score?.saved){notice.textContent='Unable to save this check. Check that all answers are valid and browser storage is enabled. No mastery has been awarded.';return}feedback(id,kind,score)
 });host.append(panel)
}
function feedback(id,kind,r){
 const o=O.get(id);if(!o||o.year!==year||!O.load().checks[id]?.[kind]){detail(id);return}
 view='feedback';selected=id;header();host.append(btn('← Back to outcome',()=>detail(id),'lv-po-button lv-po-secondary'),el('h3',o.title+' · '+(kind==='initial'?'Initial feedback':'Follow-up feedback')));
 const box=el('div',null,'lv-po-result '+(r.pass?'lv-po-passed':'lv-po-failed'));
 box.append(el('strong',r.earned+' / '+r.max+' correct'),el('p',r.pass?(kind==='initial'?'Mastery demonstrated. Fresh follow-up in 24 hours.':'Secure at follow-up.'):'Review recommended. Exposed questions are now practice only.'));
 const ks=kind==='initial'?['K','A','T']:['A','T'];box.append(el('p',ks.map(k=>level[k]+': '+r.items.filter(q=>q.level===k&&q.correct).length+'/'+r.items.filter(q=>q.level===k).length).join(' · ')));host.append(box);
 for(const q of O.questions(id,kind)){const hit=r.items.find(i=>i.id===q.id),card=el('article',null,'lv-po-question');card.append(el('h4',level[q.level]+' · '+q.prompt),el('strong',hit?.correct?'Correct':'Needs review',hit?.correct?'lv-po-correct':'lv-po-error'),el('p','Expected answer: '+(q.type==='number'?q.answer+' '+q.unit:q.options[q.answer])),el('p',q.why));
 if(q.level==='T')card.append(el('p','Written self-check: state the governing relationship or principle, show intermediate steps, and justify the conclusion using the correct units or physical reasoning. This written reasoning is not automatically marked.','lv-po-muted'));
 host.append(card)}
 relevant(id,host);host.append(btn('Return to outcome',()=>detail(id)));
}
observeAccess(a=>{
 if(!a?.ready)return;
 if(!approved(a)){host.hidden=true;host.replaceChildren();uid=null;year=null;selected=null;return}
 const changed=uid!==a.user.uid||year!==Number(a.member.yearGroup);M.setAccount(a,canStudy);uid=a.user.uid;year=Number(a.member.yearGroup);if(!O.allowed(year,uid)){host.hidden=true;return}
 host.hidden=false;if(!changed&&view!=='list')return;
 if(!compact&&request&&O.get(request)?.year===year){const id=request;request=null;detail(id)}else list()
});
window.addEventListener('focus',()=>{if(uid&&M.account()===uid&&view==='list')list();else if(uid&&M.account()===uid&&view==='detail'&&selected)detail(selected)});
}
