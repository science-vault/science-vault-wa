import {observeAccess} from '../../access-client.mjs?v=2026.10.9-classes';
import {canStudy} from '../../registration-options.mjs?v=2026.10.11-geography';
import {A,loadPrivate} from '../progress-2027/data.mjs?v=1';
import '../pathways-2027/core.js?v=1';
import {el,button,field,metric,link,downloadCsv} from '../progress-2027/ui.mjs?v=1';
import {access as canAccess,dayKey,addDays,formatDay,newState,sanitize,load,save,validateExam,plan,mark,undo,calendarCsv} from './core.mjs?v=1';
import {readinessPanel} from './readiness.mjs?v=1';
const host=document.getElementById('exam-planner-root'),P=globalThis.LVPersonalPathway2027,manifests=new Map();
const storage={getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)};
let uid=null,access=null,seq=0,scopes=[],state=newState(),rows=[],cloud=[],manifest=null,physics=null,busy=false,notice='',dataNote='',storeWarning=false,draft=null;
const courses=()=>[...new Set(scopes.map(o=>o.course))].sort(),scopeList=c=>scopes.filter(o=>o.course===c);
const available=href=>access?.member?.permissions?.[href.split(/[?#]/)[0]]!==false;
const defaultDraft=()=>{const course=courses().includes('Science')?'Science':courses()[0]||'';return {id:'',course,date:addDays(dayKey(),14),scopeIds:scopeList(course).map(o=>o.id)}};
function persist(next){state=sanitize(next,scopes);try{save(storage,uid,state);storeWarning=false}catch{storeWarning=true}}
function rebuild(){if(!uid)return;try{const evidence=P.readLocal(storage,uid);rows=P.build(scopes,manifest||{},physics,evidence,cloud,Date.now())}catch{rows=P.build(scopes,manifest||{},physics,{adaptive:[],details:{},targeted:{},adaptiveActive:{},targetedActive:{},checks:{},lesson:{},revision:[]},[],Date.now());dataNote='Some browser evidence could not be read. The plan uses no assumed performance.'}}
async function getManifest(year){if(!manifests.has(year))manifests.set(year,fetch(new URL('../curriculum-planner/year'+year+'.json',import.meta.url)).then(r=>{if(!r.ok)throw Error('Lesson catalogue unavailable');return r.json()}).catch(e=>{manifests.delete(year);throw e}));return manifests.get(year)}
async function refresh(){
 if(!uid)return;const who=uid,t=++seq,y=access.member.yearGroup;busy=true;dataNote='Checking available evidence…';rebuild();render();
 const [m,priv,phy]=await Promise.allSettled([getManifest(y),loadPrivate(who),scopes.some(o=>o.course==='Physics ATAR')?import('../outcomes-2027/physics-map.js').then(()=>globalThis.PhysicsOutcomeMap2027):Promise.resolve(null)]);
 if(t!==seq||who!==uid)return;manifest=m.status==='fulfilled'?m.value:null;cloud=priv.status==='fulfilled'?priv.value.records:[];physics=phy.status==='fulfilled'?phy.value:null;
 dataNote=(priv.status==='fulfilled'?'Uses available browser evidence and '+cloud.length+' private adaptive summaries'+(priv.value.capped?' (cloud results capped).':'.'):'Uses available browser evidence; cloud summaries are unavailable.')+(m.status==='rejected'||phy.status==='rejected'?' Some lesson mappings could not load; available assessment and revision links still work.':'');busy=false;rebuild();render()
}
const gotoEditor=()=>document.getElementById('lv-ep-editor')?.scrollIntoView({block:'start',behavior:'smooth'});
function edit(e){draft={...e,scopeIds:[...e.scopeIds]};notice='';render();gotoEditor()}
function remove(e){if(!window.confirm('Remove this exam and its local study-session history?'))return;persist({...state,exams:state.exams.filter(x=>x.id!==e.id)});if(draft?.id===e.id)draft=defaultDraft();notice='Exam removed.';render()}
function submit(){
 const problem=validateExam(draft,scopes,dayKey());if(problem){notice=problem;render();gotoEditor();return}
 if(!draft.id&&state.exams.length>=12){notice='You can save up to 12 exams. Remove a past exam first.';render();return}
 const id=draft.id||('exam-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2))),exam={...draft,id,scopeIds:[...new Set(draft.scopeIds)]};
 persist({...state,exams:[...state.exams.filter(e=>e.id!==id),exam]});draft=defaultDraft();notice='Exam saved. Your study calendar has been recalculated.';render()
}
function editor(){
 const panel=el('section',null,'lv-ep-editor lv-ep-no-print');panel.id='lv-ep-editor';panel.append(el('h2',draft.id?'Edit exam':'Add an exam'),el('p','Select the curriculum scopes your teacher says are examinable. All mapped scopes are selected initially; you can narrow the list.','lv-pa-muted'));
 const filters=el('div',null,'lv-pa-filters'),dateLabel=el('label','Exam date','lv-pa-field'),date=el('input');date.type='date';date.min=dayKey();date.max=addDays(dayKey(),366);date.value=draft.date;date.addEventListener('input',()=>draft.date=date.value);date.addEventListener('change',()=>draft.date=date.value);dateLabel.append(date);
 filters.append(field('Subject',courses().map(c=>[c,c]),draft.course,v=>{draft.course=v;draft.scopeIds=scopeList(v).map(o=>o.id);render()}).wrap,dateLabel);panel.append(filters);
 const selection=el('details',null,'lv-ep-scope-picker');selection.open=true;selection.append(el('summary','Exam curriculum scopes'));
 const tools=el('div',null,'lv-ep-controls'),count=el('span',draft.scopeIds.length+' selected','lv-pa-muted');tools.append(button('Select all',()=>{draft.scopeIds=scopeList(draft.course).map(o=>o.id);render()},true),button('Clear selection',()=>{draft.scopeIds=[];render()},true),count);selection.append(tools);
 const groups=new Map();for(const o of scopeList(draft.course)){const strand=o.strand||'Curriculum scope';if(!groups.has(strand))groups.set(strand,[]);groups.get(strand).push(o)}
 for(const [strand,items] of groups){const group=el('fieldset',null,'lv-ep-scope-group');group.append(el('legend',strand));for(const o of items){const label=el('label',null,'lv-ep-checkbox'),check=el('input');check.type='checkbox';check.checked=draft.scopeIds.includes(o.id);check.addEventListener('change',()=>{draft.scopeIds=check.checked?[...new Set([...draft.scopeIds,o.id])]:draft.scopeIds.filter(x=>x!==o.id);count.textContent=draft.scopeIds.length+' selected'});label.append(check,el('span',o.title));group.append(label)}selection.append(group)}
 panel.append(selection);const actions=el('div',null,'lv-ep-controls');actions.append(button(draft.id?'Save exam changes':'Add exam to my planner',submit));if(draft.id)actions.append(button('Cancel edit',()=>{draft=defaultDraft();render()},true));panel.append(actions);return panel
}
function settings(){
 const p=el('section',null,'lv-ep-settings lv-ep-no-print');p.append(el('h2','Your study time'),el('p','The selected time is shared by all subjects per day, not multiplied by the number of exams. Up to five distinct study sessions are planned per day.','lv-pa-muted'));
 const filters=el('div',null,'lv-pa-filters');filters.append(field('Daily study budget',[15,25,30,45,60,75,90].map(n=>[n,n+' minutes']),state.settings.dailyMinutes,v=>{persist({...state,settings:{...state.settings,dailyMinutes:Number(v)}});render()}).wrap,field('Calendar window',[7,14,28].map(n=>[n,n+' days']),state.settings.horizon,v=>{persist({...state,settings:{...state.settings,horizon:Number(v)}});render()}).wrap);
 const check=el('input');check.type='checkbox';check.checked=state.settings.weekends;check.addEventListener('change',()=>{persist({...state,settings:{...state.settings,weekends:check.checked}});render()});const wk=el('label',null,'lv-ep-checkbox');wk.append(check,el('span','Include weekends'));filters.append(wk);p.append(filters);return p
}
function examSummary(e){
 const card=el('article',null,'lv-ep-exam'),top=el('div',null,'lv-ep-exam-head'),title=el('div');title.append(el('small',formatDay(e.date),'lv-ep-kicker'),el('h3',e.course));top.append(title,el('span',e.dueLabel,'lv-ep-deadline'));card.append(top);
 const metrics=el('div',null,'lv-ep-exam-metrics');for(const [n,t] of [[e.scopes,'Selected scopes'],[e.sampled,'Sampled'],[e.secure,'Secure at follow-up'],[e.review,'Review recommended']]){const item=el('div');item.append(el('strong',String(n)),el('small',t));metrics.append(item)}card.append(metrics);
 const n=e.scopes?Math.min(e.scopes,e.done+e.scheduled):0,bar=el('div',null,'lv-ep-progress'),fill=el('div');fill.style.width=(e.scopes?n/e.scopes*100:0)+'%';bar.append(fill);bar.setAttribute('aria-label',n+' of '+e.scopes+' scopes studied or scheduled');card.append(bar,el('p',e.done+' primary sessions marked studied · '+e.scheduled+' scheduled · '+e.unplanned+' not scheduled in this window.','lv-pa-muted'));
 if(e.unplanned)card.append(el('p',e.daysAway===0?'Exam today: no more pre-exam sessions are scheduled.':e.later?'Exam is beyond the displayed window. Some work may be scheduled later.':'Not all selected topics fit before this exam; add time, include weekends, review the scope selection or ask your teacher to prioritise.','lv-ep-warning'));
 card.append(readinessPanel(A,e,rows,{available}));
 const actions=el('div',null,'lv-ep-controls lv-ep-no-print');actions.append(button('Edit exam',()=>edit(e),true),button('Remove',()=>remove(e),true));card.append(actions);return card
}
function taskCard(t,today){
 const item=el('article',null,'lv-ep-task'),top=el('div',null,'lv-ep-task-head');top.append(el('small',t.course+' · '+(t.phase==='review'?'Spaced recall':'Primary activity'),'lv-ep-kicker'),el('span',t.minutes+' min','lv-ep-duration'));item.append(top,el('h4',t.title),el('p',t.label,'lv-ep-action-name'),el('p',t.reason,'lv-pa-muted'));
 if(t.opens)item.append(el('p','Check opens: '+new Date(t.opens).toLocaleString('en-AU',{dateStyle:'medium',timeStyle:'short'}),'lv-pa-muted'));
 const actions=el('div',null,'lv-ep-controls lv-ep-no-print');actions.append(link('Open learning activity →',t.href));if(t.day===today){const b=button('Mark studied',()=>{try{persist(mark(state,t,dayKey()));notice='Session marked studied. This is a study log, not a mastery result.';render()}catch(e){notice=e.message;render()}},true);actions.append(b)}item.append(actions);return item
}
function calendar(result){
 const panel=el('section',null,'lv-ep-calendar');panel.append(el('h2','Your '+state.settings.horizon+'-day study calendar'),el('p','Your plan is recalculated when evidence or exam dates change. Exams are deadlines, not study sessions. Spaced recall is scheduled at least two days after the primary session when spare time permits.','lv-pa-muted'));
 const grid=el('div',null,'lv-ep-calendar-grid');for(const d of result.days){const box=el('div',null,'lv-ep-day-chip'+(d.date===result.today?' today':'')+(d.due.length?' exam':'')+(d.off?' off':''));box.append(el('strong',formatDay(d.date)),el('span',d.due.length?d.due.length+' exam'+(d.due.length===1?'':'s'):d.off?'Rest day':d.tasks.length?d.tasks.length+' session'+(d.tasks.length===1?'':'s'):'No sessions'),el('small',d.used+' / '+state.settings.dailyMinutes+' min'));grid.append(box)}panel.append(grid);
 const today=result.days[0];if(today){const daily=el('section',null,'lv-ep-day');daily.append(el('h3','Today · '+formatDay(today.date)),el('p',today.used+' minutes used or planned from your '+state.settings.dailyMinutes+'-minute budget.','lv-pa-muted'));if(today.due.length)daily.append(el('p','Exam today: '+today.due.map(e=>e.course).join(' · '),'lv-ep-exam-day'));if(!today.tasks.length)daily.append(el('p',today.off?'Weekend rest day.':'No remaining scheduled study sessions today.'));for(const t of today.tasks)daily.append(taskCard(t,result.today));panel.append(daily)}
 const next=el('section',null,'lv-ep-upcoming');next.append(el('h3','Upcoming study sessions'));let count=0;for(const d of result.days.slice(1)){if(!d.tasks.length&&!d.due.length)continue;count++;const day=el('section',null,'lv-ep-day');day.append(el('h4',formatDay(d.date)+' · '+d.tasks.length+' selected task'+(d.tasks.length===1?'':'s')+' · '+d.used+' min'));if(d.due.length)day.append(el('p','Exam: '+d.due.map(e=>e.course).join(' · '),'lv-ep-exam-day'));for(const t of d.tasks)day.append(taskCard(t,result.today));next.append(day)}if(!count)next.append(el('p','No additional sessions fit in this calendar window.'));panel.append(next);return panel
}
function render(){
 if(!uid)return;host.replaceChildren();const tools=el('div',null,'lv-ep-controls lv-ep-no-print'),refreshButton=button(busy?'Refreshing evidence…':'Refresh learning evidence',refresh,true);refreshButton.disabled=busy;tools.append(refreshButton);host.append(tools,el('p',dataNote||'Use your available learning evidence to plan study.','lv-pa-muted'));
 if(storeWarning)host.append(el('p','Browser storage is unavailable. Your changes may be lost when you close this page.','lv-ep-warning'));
 if(notice)host.append(el('p',notice,'lv-pa-notice'));
 if(!scopes.length){host.append(el('p','No permitted curriculum scopes are available for your account. Ask your teacher or the site owner to check subject access.','lv-pa-notice'));return}
 if(!draft)draft=defaultDraft();host.append(settings(),editor());
 const result=plan(P,rows,state,dayKey(),available);
 if(!state.exams.length){host.append(el('p','Add your first exam to create your personal study calendar.','lv-pa-notice'));return}
 const section=el('section',null,'lv-ep-report');section.append(el('h2','Upcoming exams'),el('p','Evidence is formative. “Secure” means the sampled scope has independent delayed evidence; it is not a prediction of an exam grade.','lv-pa-muted'));
 if(result.summary.length){const grid=el('div',null,'lv-ep-exams');for(const e of result.summary)grid.append(examSummary(e));section.append(grid);const b=el('div',null,'lv-ep-controls lv-ep-no-print');b.append(button('Print study calendar',()=>window.print(),true),button('Download calendar CSV',()=>downloadCsv('learning-vault-exam-plan.csv',calendarCsv(A,result)),true));section.append(b);if(result.blocked.length)section.append(el('p',result.blocked.length+' selected topics have no accessible study activity. Ask your teacher or the site owner about page access.','lv-ep-warning'));section.append(calendar(result))}
 else section.append(el('p','No upcoming exam dates. Add a new exam to plan further study.'));
 if(result.completed.length){const log=el('section',null,'lv-ep-log');log.append(el('h3','Manually completed study sessions'),el('p','These are your personal study records, not assessment results.','lv-pa-muted'));for(const t of [...result.completed].sort((a,b)=>b.done.day.localeCompare(a.done.day))){const row=el('div',null,'lv-ep-log-row');row.append(el('span',formatDay(t.done.day)+' · '+t.course+' · '+t.title+' · '+t.done.minutes+' min'),button('Undo',()=>{persist(undo(state,t.key));render()},true));log.append(row)}section.append(log)}
 if(result.past.length){section.append(el('h3','Past exams'));for(const e of result.past){const n=el('div',null,'lv-ep-log-row');n.append(el('span',e.course+' · '+formatDay(e.date)),button('Edit date',()=>edit(e),true),button('Remove',()=>remove(e),true));section.append(n)}}
 section.append(el('p','Your exam dates and study log stay in this browser, under your student account. They are not automatically shared or used to change marks.','lv-pa-muted'));host.append(section)
}
if(host)observeAccess(s=>{
 if(!canAccess(s)){uid=null;access=null;++seq;scopes=[];rows=[];cloud=[];state=newState();manifest=null;physics=null;draft=null;notice='';dataNote='';busy=false;host.replaceChildren(el('p',s?.ready?'Sign in with an approved student account to use the exam planner.':'Checking your student account…'),link('My account','account.html'));return}
 if(uid===s.user.uid&&JSON.stringify(access?.member)===JSON.stringify(s.member))return;uid=s.user.uid;access=s;++seq;scopes=A.scopes.filter(o=>o.year===s.member.yearGroup&&canStudy(s.member,o.course,o.year,false));const cached=load(storage,uid,scopes);state=cached.state;storeWarning=cached.error;manifest=null;physics=null;cloud=[];draft=defaultDraft();notice='';refresh()
});
window.addEventListener('pageshow',e=>{if(uid&&e.persisted){rebuild();render()}});
