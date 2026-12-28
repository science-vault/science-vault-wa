import {observeAccess} from '../../access-client.mjs?v=2026.10.9-classes';
import {A,listTeacherClasses,loadTeacherClass} from '../progress-2027/data.mjs?v=1';
import {el,button,link,field,metric,table,downloadCsv} from '../progress-2027/ui.mjs?v=1';
import {access,buildPlan,mappedLessons,lessonHref,evidenceDate,csvPlan,priorityScopes} from './core.mjs?v=12';

const host=document.getElementById('teacher-intervention-root');
let uid=null,rooms=[],room=null,data=null,year=7,course='',scopeId='',freshDays=30,seq=0,loading=false,error='',lessonRows=null,lessonStatus='',lessonSeq=0;
const manifests=new Map();let physicsPromise=null;
const chosen=()=>A.byId.get(scopeId);
const years=()=>[...new Set((data?.students||[]).map(s=>s.yearGroup).filter(y=>[7,8,9,10,11,12].includes(y)))].sort((a,b)=>a-b);
const courses=()=>[...new Set(A.scopes.filter(s=>s.year===year).map(s=>s.course))].sort();
const scopes=()=>A.scopes.filter(s=>s.year===year&&s.course===course);
const inRoster=r=>data?.students.some(s=>s.studentUid===r.studentUid&&s.yearGroup===year);
function chooseDefault(resetYear=false){
 if(resetYear||!years().includes(year))year=years()[0]||7;
 const evidence=(data?.records||[]).filter(r=>r.yearGroup===year&&inRoster(r)).sort((a,b)=>b.completedMs-a.completedMs);
 if(!courses().includes(course)||resetYear)course=evidence[0]?.course&&courses().includes(evidence[0].course)?evidence[0].course:courses().includes('Science')?'Science':courses()[0]||'';
 if(!scopes().some(s=>s.id===scopeId)||resetYear)scopeId=evidence.find(r=>r.course===course&&scopes().some(s=>s.id===r.outcomeId))?.outcomeId||scopes()[0]?.id||'';
}
async function json(url){const r=await fetch(url);if(!r.ok)throw Error('Lesson catalogue unavailable');return r.json()}
async function loadLessons(){
 const t=++lessonSeq,who=uid,scope=chosen();lessonRows=null;lessonStatus='Loading matching lessons…';render();
 if(!scope||!who)return;
 try{
  if(!manifests.has(scope.year))manifests.set(scope.year,json(new URL('../curriculum-planner/year'+scope.year+'.json',import.meta.url)).catch(e=>{manifests.delete(scope.year);throw e}));
  if(scope.course==='Physics ATAR'&&!physicsPromise)physicsPromise=import('../outcomes-2027/physics-map.js').then(()=>globalThis.PhysicsOutcomeMap2027).catch(e=>{physicsPromise=null;throw e});
  const [manifest,physics]=await Promise.all([manifests.get(scope.year),scope.course==='Physics ATAR'?physicsPromise:null]);
  if(t!==lessonSeq||who!==uid||scopeId!==scope.id)return;
  lessonRows=mappedLessons(scope,manifest,physics);lessonStatus=lessonRows===null?'Matching lesson catalogue unavailable.':'';
 }catch{if(t!==lessonSeq||who!==uid)return;lessonStatus='Matching lesson catalogue unavailable. Retry to reload.'}
 render()
}
async function loadRoom(code){
 const selected=rooms.find(r=>r.code===code);if(!uid||!selected||selected.ownerUid!==uid)return;
 const t=++seq,who=uid;room=selected;data=null;lessonRows=null;++lessonSeq;loading=true;error='';render();
 try{const result=await loadTeacherClass(who,selected);if(t!==seq||who!==uid)return;data=result;loading=false;chooseDefault(true);render();if(years().length)loadLessons()}
 catch{if(t!==seq||who!==uid)return;loading=false;error='Class records could not be loaded. Check your approval, class ownership and connection, then refresh.';render()}
}
async function init(){
 const who=uid,t=++seq;rooms=[];room=null;data=null;loading=true;error='';render();
 try{const rs=await listTeacherClasses(who);if(t!==seq||who!==uid)return;rooms=rs.filter(r=>r.ownerUid===who);loading=false;render();if(rooms.length)await loadRoom(rooms[0].code)}
 catch{if(t!==seq||who!==uid)return;loading=false;error='Your classes could not be loaded. Refresh and try again.';render()}
}
function changeYear(v){year=Number(v);course='';scopeId='';chooseDefault();loadLessons()}
function changeCourse(v){course=v;scopeId='';chooseDefault();loadLessons()}
function changeScope(v){scopeId=v;loadLessons()}
function score(r){if(!r.latest)return '—';return r.latest.correct+'/9 · '+r.latest.levels.map(l=>A.labels[l]).join(' → ')}
function evidence(r){
 if(!r.latest)return 'No visible shared attempt';
 const x=r.latest,notes=[evidenceDate(x.completedMs),'Final '+x.stageCorrect[2]+'/3'];if(x.repeatCount)notes.push(x.repeatCount+' repeated ID'+(x.repeatCount===1?'':'s'));if(r.stale)notes.push('Older than window');return notes.join(' · ')
}
function groupCard(g){
 const card=el('article',null,'lv-ip-group '+g.color),heading=el('div',null,'lv-ip-group-heading');heading.append(el('h3',g.title),el('span',String(g.rows.length),'lv-ip-chip'));card.append(heading);
 if(!g.rows.length){card.append(el('p','No learners in this group for the selected scope.','lv-pa-muted'));return card}
 const action=el('div',null,'lv-ip-action');action.append(el('strong','Teaching action'),el('p',g.action),el('strong','Follow-up check'),el('p',g.check));card.append(action);
 const rows=g.rows.map(r=>[r.name,score(r),evidence(r),r.previous?r.previous.correct+'/9 · '+evidenceDate(r.previous.completedMs):'—']);
 const content=el('div',null,'lv-ip-roster');content.append(table(['Learner','Latest practice path','Evidence','Previous shared score'],rows));card.append(content);return card
}
function lessonsView(scope){
 const panel=el('section',null,'lv-ip-lessons');panel.append(el('h3','Curriculum materials'),el('p',scope.course==='Physics ATAR'?'Lessons linked to this core outcome in the existing Physics outcome map.':'Lessons from the mapped curriculum strand. Choose those that directly support this scope; not all strand lessons are individually tested.','lv-pa-muted'));
 if(lessonStatus){panel.append(el('p',lessonStatus,'lv-pa-notice'));if(!lessonStatus.startsWith('Loading'))panel.append(button('Retry lessons',loadLessons,true));return panel}
 if(!lessonRows?.length){panel.append(el('p','No lessons are mapped to this scope.'));return panel}
 const list=el('details',null,'lv-ip-detail');list.append(el('summary','Open '+lessonRows.length+' linked lessons'));const filter=el('input');filter.type='search';filter.placeholder='Find a lesson by title';filter.setAttribute('aria-label','Find a linked lesson');list.append(filter);const results=el('ul',null,'lv-ip-lesson-list');
 function paint(){const term=filter.value.trim().toLowerCase();const matches=lessonRows.filter(l=>l.title.toLowerCase().includes(term)||l.topic.toLowerCase().includes(term));results.replaceChildren(...matches.map(l=>{const li=el('li');li.append(link(l.title,lessonHref(scope,l)));if(l.mode)li.append(el('small',' · '+l.mode,'lv-pa-muted'));return li}));if(!matches.length)results.append(el('li','No matching lessons.'))}
 filter.addEventListener('input',paint);paint();list.append(results);panel.append(list);return panel
}
function render(){
 if(!uid)return;
 host.replaceChildren();const controls=el('div',null,'lv-ip-controls');const refresh=button('Refresh class evidence',()=>room?loadRoom(room.code):init(),true);refresh.disabled=loading;controls.append(refresh);host.append(controls);
 if(rooms.length){controls.prepend(field('Your class',rooms.map(r=>[r.code,r.name||'Class '+r.code]),room?.code||rooms[0].code,v=>loadRoom(v)).wrap)}
 if(error){host.append(el('p',error,'lv-pa-notice'));return}if(loading){host.append(el('p','Loading shared class evidence…','lv-pa-notice'));return}
 if(!rooms.length||!room||!data){host.append(el('p','No owned class is available. Create or activate a teacher class first.','lv-pa-notice'),link('Manage my classes','teacher-classes.html'));return}
 if(!years().length){host.append(el('p','No Year 7–12 learners are enrolled in this class yet.','lv-pa-notice'));return}
 const filters=el('div',null,'lv-pa-filters lv-ip-controls');filters.append(field('Year group',years().map(y=>[y,'Year '+y]),year,changeYear).wrap,field('Subject',courses().map(c=>[c,c]),course,changeCourse).wrap,field('Curriculum scope',scopes().map(s=>[s.id,s.title]),scopeId,changeScope).wrap,field('Fresh evidence window',[14,30,60,90].map(n=>[n,'Within '+n+' days']),freshDays,v=>{freshDays=Number(v);render()}).wrap);host.append(filters);
 const priority=priorityScopes(A,data.students,data.records,scopes(),{freshDays});const overview=el('section',null,'lv-pa-section');overview.append(el('h3','Class intervention priorities'),el('p','Ranked by number of learners with a review recommendation, using only visible shared evidence. Missing evidence is shown separately.','lv-pa-muted'));if(priority.length)overview.append(table(['Topic','Review suggested','Fresh check','Shared evidence','Open'],priority.slice(0,8).map(x=>[x.scope.title,x.review,x.fresh,x.observed+'/'+x.roster,button('Plan intervention',()=>changeScope(x.scope.id),true)])));else overview.append(el('p','No shared evidence for this subject yet.'));host.append(overview);
 const scope=chosen();if(!scope){host.append(el('p','No mapped scopes are available for this selection.'));return}
 const plan=buildPlan(A,data.students,data.records,scope,{freshDays}),print=el('section',null,'lv-ip-print');print.append(el('div',(room.name||'Class')+' · Year '+year+' · '+course,'lv-ip-context'),el('h2',scope.title),el('p','Temporary teaching groups based only on visible, student-shared adaptive practice summaries. Review the evidence alongside classroom observations. Grouping is not a grade, ranking or mastery determination.','lv-pa-muted'));
 if(data.capped)print.append(el('p','Class results have reached the 1,000-record limit. Some records may be missing, so “no visible evidence” may mean an attempt was not returned.','lv-pa-notice'));
 const metrics=el('div',null,'lv-pa-metrics');metrics.append(metric(plan.roster,'Year-group roster'),metric(plan.observed,'Shared evidence'),metric(plan.stale,'Older evidence'),metric(plan.groups.find(g=>g.id==='reteach').rows.length,'Reteach suggested'));print.append(metrics);
 if(!plan.observed)print.append(el('p','No shared practice results for this scope. Invite students to complete and share a formative attempt from My results and progress. No learner has been classified as low achieving.','lv-pa-notice'));
 const dist=el('div',null,'lv-ip-distribution');for(const g of plan.groups){const item=el('div',null,'lv-ip-dist '+g.color);item.append(el('strong',String(g.rows.length)),el('small',g.title));dist.append(item)}print.append(dist);
 const tools=el('div',null,'lv-ip-controls');tools.append(button('Print teaching plan',()=>window.print()),button('Download group plan CSV',()=>downloadCsv('learning-vault-intervention-'+scope.id+'.csv',csvPlan(A,plan,room.name||'Class',data.capped)),true));host.append(tools,print);
 const cards=el('div',null,'lv-ip-groups');for(const g of plan.groups)cards.append(groupCard(g));print.append(cards,lessonsView(scope));
 const follow=el('section',null,'lv-ip-follow');follow.append(el('h3','Use the evidence cycle'),el('p','Teach → check understanding with fresh tasks → invite a new adaptive attempt → refresh the planner. Earlier and later scores use different questions, so a change is not a calibrated measure of growth.'),el('p','This plan contains learner names and formative records. Print or export only for authorised school use. The planner does not assign work or change marks; use your existing class task tools for assignments.','lv-pa-muted'));print.append(follow)
}
if(host)observeAccess(s=>{
 if(!access(s)){uid=null;++seq;++lessonSeq;rooms=[];room=null;data=null;lessonRows=null;host.replaceChildren(el('p',s?.ready?'Sign in with an approved teacher account with class access.':'Checking teacher access…'),link('My account','account.html'));return}
 if(uid===s.user.uid)return;uid=s.user.uid;freshDays=30;scopeId='';course='';init()
});
