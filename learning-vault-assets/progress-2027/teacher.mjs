import {observeAccess} from '../../access-client.mjs?v=2026.10.9-classes';
import {A,isTeacher,listTeacherClasses,loadTeacherClass} from './data.mjs?v=1';
import {el,button,link,field,metric,date,dateTime,table,href,reportPath,status,section,downloadCsv} from './ui.mjs?v=1';
const host=document.getElementById('adaptive-class-analytics'),classSelect=document.getElementById('classSelect');
let uid=null,access=null,rooms=[],room=null,token=0,data=null,busy=false,error='',year='',course='',days=0,selectedStudent='';
async function load(){
 const owner=uid,code=classSelect?.value,selected=rooms.find(r=>r.code===code)||rooms[0];if(!owner||!selected){data=null;busy=false;render();return}
 const t=++token;room=selected;busy=true;data=null;selectedStudent='';error='';render();
 try{const d=await loadTeacherClass(owner,selected);if(t!==token||owner!==uid)return;data=d;busy=false;render()}catch(e){if(t!==token||owner!==uid)return;busy=false;error='Class adaptive records could not load. Check teacher approval and the class permissions, then refresh.';render()}
}
async function init(){
 const owner=uid,t=++token;rooms=[];room=null;data=null;busy=true;error='';render();
 try{const cs=await listTeacherClasses(owner);if(t!==token||owner!==uid)return;rooms=cs;busy=false;await load()}catch(e){if(t!==token||owner!==uid)return;busy=false;error='Your classes could not be loaded.';render()}
}
function records(){const min=days?Date.now()-days*86400000:0;return (data?.records||[]).filter(r=>(!year||String(r.yearGroup)===year)&&(!course||r.course===course)&&r.completedMs>=min)}
function studentName(s){return s?.displayName||'Student'}
function render(){
 if(!uid||!isTeacher(access))return;
 host.replaceChildren(el('h2','Adaptive learning analytics'),el('p','View only adaptive practice summaries explicitly shared with your selected class. These are browser-calculated formative results, not grades, standardised growth scores or mastery awards.','lv-pa-muted'));
 const actions=el('div',null,'lv-pa-actions'),refresh=button('Refresh adaptive reports',()=>rooms.length?load():init(),true);refresh.disabled=busy;actions.append(refresh);host.append(actions);
 if(error){host.append(el('p',error,'lv-pa-notice'));return}if(busy){host.append(el('p','Loading adaptive reports…','lv-pa-notice'));return}if(!room||!data){host.append(el('p','No owned class is available. Create or activate your teacher class first.'));return}
 host.append(el('p',(room.name||'Class')+' · '+room.code+(data.capped?' · Showing up to 1,000 matching records; results may be incomplete.':''),'lv-pa-muted'));
 const years=[...new Set([...data.students.map(s=>s.yearGroup),...data.records.map(r=>r.yearGroup)])].filter(y=>[7,8,9,10,11,12].includes(y)).sort();if(year&&!years.includes(Number(year)))year='';
 const courses=[...new Set(A.scopes.filter(o=>!year?years.includes(o.year):o.year===Number(year)).map(o=>o.course))].sort();if(course&&!courses.includes(course))course='';
 const filters=el('div',null,'lv-pa-filters');filters.append(field('Year',[['','All roster years'],...years.map(y=>[y,'Year '+y])],year,v=>{year=v;course='';selectedStudent='';render()}).wrap,field('Subject',[['','All subjects'],...courses.map(c=>[c,c])],course,v=>{course=v;selectedStudent='';render()}).wrap,field('Period',[[0,'All available history'],[30,'Last 30 days'],[90,'Last 90 days']],days,v=>{days=Number(v);render()}).wrap);host.append(filters);
 const rows=records(),students=data.students.filter(s=>!year||String(s.yearGroup)===year),byStudent=new Map(students.map(s=>[s.studentUid,A.summarize(rows.filter(r=>r.studentUid===s.studentUid))]));
 const observed=students.filter(s=>byStudent.get(s.studentUid).attempts>0).length,latest=[...byStudent.values()].flatMap(s=>s.latest.map(x=>x.latest)),gap=new Map();for(const r of latest){if(!gap.has(r.outcomeId))gap.set(r.outcomeId,{r,sampled:0,review:0});const v=gap.get(r.outcomeId);v.sampled++;if(A.priority(r))v.review++}
 const metrics=el('div',null,'lv-pa-metrics');metrics.append(metric(students.length,'Class roster (year filter)'),metric(observed,'Students with shared evidence'),metric(rows.length,'Shared completed attempts'),metric([...gap.values()].filter(x=>x.review).length,'Topics suggested for review'));host.append(metrics);
 if(!rows.length)host.append(el('p','No shared results match these filters. Missing evidence is not evidence of low achievement. Students can share a result from My results and progress.','lv-pa-notice'));
 const priorities=section('Class learning gaps','Latest shared result per student and scope. Review flags identify a low sampled level or a final testlet with 0–1 correct; they are prompts for teaching, not a diagnosis.');
 const ranked=[...gap.values()].sort((a,b)=>b.review-a.review||b.sampled-a.sampled||a.r.title.localeCompare(b.r.title));if(ranked.length)priorities.append(table(['Subject / scope','Students sampled','Review suggested','Teaching action'],ranked.map(x=>[x.r.course+' · '+x.r.title,x.sampled,x.review,x.review?'Revisit core examples and check understanding':'Continue instruction and independent checks'])));else priorities.append(el('p','No sampled topics yet.'));
 host.append(priorities);
 const individual=section('Student progress','No student ranking. Only submitted, shared adaptive evidence is shown.');
 const roster=students.map(s=>{const v=byStudent.get(s.studentUid);return [button(studentName(s),()=>{selectedStudent=s.studentUid;render();document.getElementById('lv-pa-student-detail')?.scrollIntoView({block:'start'})},true),s.yearGroup,v.attempts?v.scopes:'No evidence',v.attempts?v.review:'—',v.attempts?date(Math.max(...v.latest.map(x=>x.latest.completedMs))):'—']});
 if(roster.length)individual.append(table(['Student','Year','Scopes practised','Review priorities','Latest shared attempt'],roster));else individual.append(el('p','No students are enrolled in this roster selection.'));
 if(selectedStudent){const s=students.find(x=>x.studentUid===selectedStudent);if(s){const d=section(studentName(s)+' · learning profile','Observed scope-level evidence only. Opening testlet comparisons use different items and are not calibrated growth measures.');d.id='lv-pa-student-detail';const sum=byStudent.get(s.studentUid);for(const {latest:r,previous:p,attempts} of sum.latest){const item=el('article',null,'lv-pa-topic');item.append(el('h4',r.course+' · '+r.title),status(A,r),el('p',r.correct+'/9 correct · '+dateTime(r.completedMs)+' · '+attempts+' shared attempt'+(attempts===1?'':'s')+(r.repeatCount?' · '+r.repeatCount+' repeated IDs':''),'lv-pa-muted'),reportPath(A,r),el('p',A.guidance(r)));if(p)item.append(el('p','Opening curriculum testlet: '+p.stageCorrect[0]+'/3 → '+r.stageCorrect[0]+'/3.','lv-pa-muted'));d.append(item)}if(!sum.latest.length)d.append(el('p','No shared adaptive results for this student under the selected filters.'));individual.append(d)}}
 host.append(individual);
 const exportBtn=button('Download filtered adaptive CSV',()=>{const result=[['Student','Year','Subject','Scope','Reported completion date','Correct out of 9','Difficulty path','Opening testlet correct out of 3','Highest sampled level','Repeated IDs','Review suggested','Evidence type'],...rows.map(r=>[studentName(students.find(s=>s.studentUid===r.studentUid)),r.yearGroup,r.course,r.title,dateTime(r.completedMs),r.correct,r.levels.map(l=>A.labels[l]).join(' > '),r.stageCorrect[0],A.labels[r.highest],r.repeatCount,A.priority(r)?'Yes':'No','Student-shared formative practice'])];downloadCsv('learning-vault-adaptive-class.csv',A.csv(result))},true);exportBtn.disabled=!rows.length;host.append(exportBtn,el('p','This export contains student progress information. Keep it within approved school systems.','lv-pa-muted'))
}
if(host){
 classSelect?.addEventListener('change',()=>{if(uid&&rooms.length)load()});
 document.getElementById('refreshReport')?.addEventListener('click',()=>{if(uid&&rooms.length)load()});
 observeAccess(s=>{if(!isTeacher(s)){++token;uid=null;access=null;data=null;rooms=[];room=null;selectedStudent='';host.replaceChildren(el('p','Sign in with an approved teacher account to see your own classes.'));return}
 const next=s.user.uid;if(uid===next&&JSON.stringify(access?.member)===JSON.stringify(s.member))return;uid=next;access=s;year='';course='';days=0;init()});
}
