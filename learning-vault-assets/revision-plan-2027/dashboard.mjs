import {observeAccess} from '../../access-client.mjs?v=2026.10.9-classes';
import {canOpenPage} from '../../access-policy.mjs?v=2027-marking-revision';
import {canStudy} from '../../registration-options.mjs';
import {A,isStudent,allowed,loadPrivate,listStudentClasses,loadStudentClass} from '../progress-2027/data.mjs?v=1';
import {el,field,button,metric,link,date} from '../progress-2027/ui.mjs?v=1';
import {buildRevision,session,routes,groups} from './core.mjs';
import {mappedLessons,lessonHref} from '../interventions-2027/core.mjs';
const host=document.getElementById('revision-plan-root');
let state=null,uid='',epoch=0,signature='',records=[],course='',category='',freshDays=30,budget=30,loading=false,notice='',checks=new Set(),lessonPick='',lessonRows=null,lessonScope='',lessonToken=0;
const permitted=s=>isStudent(s)&&canOpenPage(s,{id:'personal-revision.html'});
function render(){
 if(!permitted(state)){host.replaceChildren(el('p','An approved student account is required.'));return}
 const scopes=A.scopes.filter(o=>o.year===state.member.yearGroup&&canStudy(state.member,o.course,o.year,false)),subjects=[...new Set(scopes.map(o=>o.course))].sort();if(course&&!subjects.includes(course))course='';
 const model=buildRevision(A,records.filter(r=>allowed(state,r)),scopes.filter(o=>!course||o.course===course),{freshDays}),visible=model.rows.filter(r=>!category||r.kind===category),draft=session(visible,budget);
 host.replaceChildren();
 const filters=el('div',null,'lv-pa-filters');filters.append(field('Subject',[['','All approved subjects'],...subjects.map(c=>[c,c])],course,v=>{course=v;checks.clear();render()}).wrap,field('Focus',[['','All recommendations'],...groups.map(g=>[g.id,g.label])],category,v=>{category=v;checks.clear();render()}).wrap,field('Evidence freshness',[14,30,60,90].map(n=>[n,n+' days']),freshDays,v=>{freshDays=Number(v);checks.clear();render()}).wrap,field('Available time',[15,30,45,60].map(n=>[n,n+' minutes']),budget,v=>{budget=Number(v);checks.clear();render()}).wrap);const refresh=button('Refresh saved results',load,true);refresh.disabled=loading;filters.append(refresh);host.append(filters);
 const stats=el('div',null,'lv-mr-metrics');stats.append(metric(model.observed,'Scopes attempted'),metric(model.priority,'Priority review'),metric(model.fresh,'Fresh check suggested'),metric(model.unseen,'Not assessed'));host.append(stats);
 if(notice)host.append(el('p',notice,'lv-pa-notice'));if(loading)host.append(el('p','Loading available private and class-shared summaries…','lv-pa-muted'));
 const today=el('section',null,'lv-mr-panel');today.append(el('h2','Suggested revision session'),el('p',draft.chosen.length?draft.minutes+' minutes · '+draft.chosen.length+' suggested scope'+(draft.chosen.length===1?'':'s')+(draft.partial?' · Start the first steps today and complete the remaining work later.':''):'No scopes match this filter.'));
 for(const r of draft.chosen){const l=el('label',null,'lv-pa-field'),c=el('input');c.type='checkbox';c.checked=checks.has(r.scope.id);c.onchange=()=>{if(c.checked)checks.add(r.scope.id);else checks.delete(r.scope.id);summary.textContent=checks.size+' selected activities checked off in this session.'};l.append(c,document.createTextNode(r.scope.title+' · '+r.group.label));today.append(l,link('Open targeted adaptive check',routes(r.scope).adaptive))}
 const summary=el('p',checks.size+' selected activities checked off in this session.','lv-pa-muted');today.append(summary,el('p','Checklist is temporary. Checkmarks do not change marks or mastery.','lv-pa-muted'));host.append(today);
 const list=el('section',null,'lv-mr-panel');list.append(el('h2','Your recommended topics'),el('p','Formative recommendations only. Repeated questions and older evidence are treated cautiously. No recorded attempt does not mean weakness.','lv-pa-muted'));
 const shown=visible.slice(0,60);if(!shown.length)list.append(el('p','No curriculum scopes match your current filters.'));
 for(const r of shown){const p=el('article',null,'lv-mr-panel lv-mr-'+r.group.style),u=routes(r.scope);
  p.append(el('h3',r.scope.title),el('p','Year '+r.scope.year+' · '+r.scope.course+' · '+r.group.label,'lv-pa-muted'),el('p',r.reason));
  if(r.latest)p.append(el('p','Latest: '+r.latest.correct+'/9 · '+A.labels[r.latest.highest]+' · '+date(r.latest.completedMs)+(r.latest.repeatCount?' · '+r.latest.repeatCount+' repeated IDs':'')+(r.previous?' · Previous: '+r.previous.correct+'/9 (different questions)':'')));
  const ol=el('ol');for(const t of r.group.steps)ol.append(el('li',t));p.append(ol);
  const links=el('div',null,'lv-mr-links');links.append(link('Adaptive check',u.adaptive));if(state.member.permissions?.['study-guides.html']!==false&&state.member.permissions?.['topic-hub.html']!==false)links.append(link('Subject study guides',u.guides));if(state.member.permissions?.['written-practice.html']!==false&&state.member.permissions?.['student-quiz.html']!==false)links.append(link('Mapped written practice',u.written));if(state.member.permissions?.['topic-hub.html']!==false)links.append(button('Find matching lessons',()=>loadLessons(r.scope),true));p.append(links);
  if(lessonScope===r.scope.id){if(lessonRows===null)p.append(el('p','Loading lesson links…'));else if(!lessonRows.length)p.append(el('p','No verified matching lesson links were found. Use the subject study guides or adaptive check.'));else{p.append(el('p',r.scope.course==='Physics ATAR'?'Outcome-mapped lessons:':'Related strand lessons (not exact outcome mapping):','lv-pa-muted'));for(const l of lessonRows.slice(0,8))p.append(link(l.title,lessonHref(r.scope,l)))}}
  list.append(p)
 }
 if(visible.length>60)list.append(el('p','Showing the first 60 prioritised scopes. Select a subject or focus to narrow the list.'));host.append(list)
}
async function loadLessons(scope){const t=++lessonToken,who=uid;lessonScope=scope.id;lessonRows=null;render();try{const r=await fetch(new URL('../curriculum-planner/year'+scope.year+'.json',import.meta.url));if(!r.ok)throw Error();const manifest=await r.json();let physics=null;if(scope.course==='Physics ATAR'){await import('../outcomes-2027/physics-map.js');physics=globalThis.PhysicsOutcomeMap2027}if(t===lessonToken&&uid===who){lessonRows=mappedLessons(scope,manifest,physics)||[];render()}}catch{if(t===lessonToken&&uid===who){lessonRows=[];render()}}}
async function load(){
 if(!permitted(state))return;const t=++epoch,who=uid;loading=true;notice='';let local=[];try{local=A.local(localStorage,who)}catch{notice='Browser history unavailable. '}
 records=A.merge(local);render();const [p,c]=await Promise.allSettled([loadPrivate(who),listStudentClasses(who)]);if(t!==epoch||uid!==who)return;
 let cloud=[],shared=[],limited=false; if(p.status==='fulfilled'){cloud=p.value.records;limited||=p.value.capped}else notice+='Private cloud summaries unavailable. ';
 if(c.status==='fulfilled'){const rs=await Promise.allSettled(c.value.map(r=>loadStudentClass(who,r)));if(t!==epoch||uid!==who)return;for(const x of rs){if(x.status==='fulfilled'){shared.push(...x.value.records);limited||=x.value.capped}else notice+='Some class summaries unavailable. '}}else notice+='Class summaries unavailable. ';
 records=A.merge(local,cloud,shared);if(limited)notice+='Some results may be capped at the existing 1,000-record limit. ';if(notice)notice+='Recommendations use available evidence only.';loading=false;render()
}
if(host)observeAccess(s=>{const sig=JSON.stringify([s?.user?.uid,s?.ready,s?.error,s?.member]);if(sig===signature)return;signature=sig;++epoch;++lessonToken;state=s;uid=s?.user?.uid||'';records=[];checks.clear();course='';category='';lessonScope='';lessonRows=null;notice='';if(permitted(s))load();else render()});
