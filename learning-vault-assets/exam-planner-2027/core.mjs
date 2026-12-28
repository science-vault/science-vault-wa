// Student-local study calendar; a completed session is never a verified mastery result.
const MINUTES=[15,25,30,45,60,75,90],HORIZONS=[7,14,28],DAY=86400000;
export const access=s=>!!(s?.ready&&!s.error&&s.user?.uid&&s.member?.role==='student'&&s.member.status==='active'&&s.member.registrationVersion===2&&s.member.permissions?.['exam-planner.html']!==false);
export const dayKey=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export function parseDay(k){if(typeof k!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(k))return null;const [y,m,d]=k.split('-').map(Number);if(y<2000||y>2100)return null;const date=new Date(y,m-1,d,12);return dayKey(date)===k?date:null}
export function addDays(k,n){const d=parseDay(k);if(!d)throw Error('Invalid study date');d.setDate(d.getDate()+n);return dayKey(d)}
export function daysBetween(a,b){const x=parseDay(a),y=parseDay(b);if(!x||!y)return NaN;return Math.round((Date.UTC(y.getFullYear(),y.getMonth(),y.getDate())-Date.UTC(x.getFullYear(),x.getMonth(),x.getDate()))/DAY)}
export const formatDay=k=>parseDay(k)?.toLocaleDateString('en-AU',{weekday:'short',day:'numeric',month:'short'})||'—';
const uidKey=uid=>'lv-exam-planner:v1:'+encodeURIComponent(uid);
export const newState=()=>({version:1,settings:{dailyMinutes:30,weekends:true,horizon:14},exams:[],done:{}});
export const key=(examId,scopeId,phase='primary')=>[examId,scopeId,phase].join('|');
const idOk=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(id);
const validScope=(scopes,id,course)=>scopes.some(o=>o.id===id&&o.course===course);
export function sanitize(raw,scopes){
 const out=newState();if(raw?.version!==1)return out;
 const settings=raw.settings||{};if(MINUTES.includes(settings.dailyMinutes))out.settings.dailyMinutes=settings.dailyMinutes;if(typeof settings.weekends==='boolean')out.settings.weekends=settings.weekends;if(HORIZONS.includes(settings.horizon))out.settings.horizon=settings.horizon;
 const ids=new Set();for(const x of Array.isArray(raw.exams)?raw.exams.slice(0,12):[]){if(!idOk(x?.id)||ids.has(x.id)||!parseDay(x.date)||typeof x.course!=='string'||!Array.isArray(x.scopeIds))continue;const scopeIds=[...new Set(x.scopeIds.filter(id=>validScope(scopes,id,x.course)))];if(!scopeIds.length)continue;ids.add(x.id);out.exams.push({id:x.id,course:x.course,date:x.date,scopeIds})}
 for(const exam of out.exams)for(const scopeId of exam.scopeIds)for(const phase of ['primary','review']){
  const k=key(exam.id,scopeId,phase),r=raw.done?.[k];if(r&&parseDay(r.day)&&r.day<=exam.date&&Number.isInteger(r.minutes)&&r.minutes>=5&&r.minutes<=90)out.done[k]={day:r.day,minutes:r.minutes}
 }
 return out
}
export function load(storage,uid,scopes){try{return {state:sanitize(JSON.parse(storage.getItem(uidKey(uid))||'null'),scopes),error:false}}catch{return {state:newState(),error:true}}}
export function save(storage,uid,state){storage.setItem(uidKey(uid),JSON.stringify(state))}
export function validateExam(d,scopes,today){if(!parseDay(d.date)||d.date<today||daysBetween(today,d.date)>366)return'Choose an exam date within the next year.';if(!d.course||!d.scopeIds?.length||!d.scopeIds.every(id=>validScope(scopes,id,d.course)))return'Choose at least one valid curriculum scope for this subject.';return ''}
const allowedHref=h=>typeof h==='string'&&/^(topic-hub|adaptive-assessment|student-results)\.html(?:[?#]|$)/.test(h);
function actionFor(P,row,kind,available){
 const allowed=h=>allowedHref(h)&&available(h);const valid=row.actions?.filter(a=>allowed(a.href)&&Number.isFinite(a.minutes)&&a.minutes>=5&&a.minutes<=90)||[];
 if(kind==='review'||row.state==='secure'){
  const choices=[row.lesson?P.lessonHref(row.lesson):'', 'student-results.html#daily-revision',P.adaptiveHref(row.o)].filter(allowed);if(!choices.length)return null;const href=choices[0];
  if(href.startsWith('adaptive-assessment.html'))return {label:'Fresh adaptive practice · '+row.o.title,href,minutes:12,reason:'Answer new questions independently and review the feedback.'};
  return {label:kind==='review'?'Spaced recall · '+row.o.title:'Retrieval practice · '+row.o.title,href,minutes:8,reason:'Close the notes, recall the main ideas, then check and correct your explanation.'}
 }
 if(row.state==='waiting'&&row.check?.due&&allowed(P.masteryHref(row.o)))return {label:'Complete delayed independent check',href:P.masteryHref(row.o),minutes:5,reason:'Complete the reserved retention check only after it opens; the assessment engine enforces the waiting period.',earliest:dayKey(new Date(row.check.due)),opens:row.check.due};
 const a=valid[0];if(a)return {...a,minutes:Math.ceil(a.minutes),reason:row.reason};const options=[{label:'Review linked lesson',href:row.lesson?P.lessonHref(row.lesson):'',minutes:12},{label:'Sample this scope',href:P.adaptiveHref(row.o),minutes:12},{label:'Open daily revision',href:'student-results.html#daily-revision',minutes:8}].filter(x=>allowed(x.href));return options.length?{...options[0],reason:'Use an available study activity and check your understanding.'}:null
}
const dueLabel=(d,today)=>d===today?'Today':d<today?'Past exam':daysBetween(today,d)+' day'+(daysBetween(today,d)===1?'':'s')+' away';
export function plan(P,rows,state,today=dayKey(),available=()=>true){
 const byId=new Map(rows.map(r=>[r.o.id,r])),start=parseDay(today);if(!start)throw Error('Invalid calendar date');
 const exams=state.exams.filter(e=>e.date>=today).sort((a,b)=>a.date.localeCompare(b.date)||a.course.localeCompare(b.course)),past=state.exams.filter(e=>e.date<today).sort((a,b)=>b.date.localeCompare(a.date));
 const horizonEnd=addDays(today,state.settings.horizon-1),requests=[],completed=[],blocked=[];
 for(const e of exams){for(const id of e.scopeIds){const r=byId.get(id);if(!r||r.o.course!==e.course)continue;for(const phase of ['primary','review']){
  const k=key(e.id,id,phase),a=actionFor(P,r,phase,available),done=state.done[k];if(!a&&!done){if(phase==='primary')blocked.push({examId:e.id,scopeId:id,title:r.o.title,course:e.course});continue}const task={key:k,examId:e.id,course:e.course,deadline:e.date,scopeId:id,title:r.o.title,state:r.state,priority:r.priority||0,phase,...(a||{label:'Previously studied session',href:'',minutes:done.minutes,reason:''})};
  if(done&&done.day<=today){completed.push({...task,done});continue}requests.push(task)
 }}}
 // Manual completion logs count toward today's available minutes, including archived exams.
 const usedToday=Object.values(state.done).filter(v=>v.day===today).reduce((n,x)=>n+x.minutes,0);
 const placements=new Map(completed.map(x=>[x.key,x.done.day])),scheduled=[],days=[];
 const primary=requests.filter(t=>t.phase==='primary'),reviews=requests.filter(t=>t.phase==='review');
 const sort=(a,b)=>a.deadline.localeCompare(b.deadline)||b.priority-a.priority||a.course.localeCompare(b.course)||a.title.localeCompare(b.title);
 for(let d=today;d<=horizonEnd;d=addDays(d,1)){
  const date=parseDay(d),off=!state.settings.weekends&&[0,6].includes(date.getDay()),due=exams.filter(e=>e.date===d),day={date:d,off,due,tasks:[],used:d===today?usedToday:0};let remaining=off?0:Math.max(0,state.settings.dailyMinutes-day.used);
  const completedToday=completed.filter(t=>t.done.day===d),selectedScopes=new Set(completedToday.map(t=>t.scopeId));
  // Schedule primary work first by deadline then evidence priority. Optional spaced recall fills remaining time.
  for(const group of [primary,reviews]){
   const eligible=group.filter(t=>!placements.has(t.key)&&d<t.deadline&&(!t.earliest||d>=t.earliest)&&(t.phase==='primary'||(placements.has(key(t.examId,t.scopeId,'primary'))&&daysBetween(placements.get(key(t.examId,t.scopeId,'primary')),d)>=2))).sort(sort);
   for(const t of eligible){if(t.minutes>remaining||selectedScopes.has(t.scopeId)||day.tasks.length+completedToday.length>=5)continue;const task={...t,day:d};day.tasks.push(task);scheduled.push(task);placements.set(t.key,d);selectedScopes.add(t.scopeId);remaining-=t.minutes;day.used+=t.minutes}
  }
  days.push(day)
 }
 const summary=exams.map(e=>{
  const active=e.scopeIds.map(id=>byId.get(id)).filter(Boolean),done=completed.filter(t=>t.examId===e.id&&t.phase==='primary').length,scheduledCount=scheduled.filter(t=>t.examId===e.id&&t.phase==='primary').length;
  const secure=active.filter(r=>r.check?.state==='secure'&&['secure','revision'].includes(r.state)).length,review=active.filter(r=>['review','practice','teacher'].includes(r.state)).length,notSampled=active.filter(r=>!r.adaptive).length;
  return {...e,daysAway:daysBetween(today,e.date),dueLabel:dueLabel(e.date,today),scopes:active.length,sampled:active.filter(r=>!!r.adaptive).length,secure,review,notSampled,done,scheduled:scheduledCount,unplanned:Math.max(0,active.length-done-scheduledCount),later:e.date>horizonEnd}
 });
 return {today,horizonEnd,days,summary,past,scheduled,completed,usedToday,blocked,unscheduled:primary.filter(t=>!placements.has(t.key))}
}
export function mark(state,task,today){if(!parseDay(today)||today>=task.deadline||task.day!==today)throw Error('Only today’s scheduled pre-exam sessions can be marked complete.');if(!state.exams.some(x=>x.id===task.examId&&x.scopeIds.includes(task.scopeId)))throw Error('The exam has changed. Refresh your plan.');return {...state,done:{...state.done,[task.key]:{day:today,minutes:task.minutes}}}}
export function undo(state,k){const done={...state.done};delete done[k];return {...state,done}}
export function calendarCsv(A,result){const rows=[['Study date','Exam date','Subject','Curriculum scope','Session type','Suggested activity','Estimated minutes','Status'],...result.days.flatMap(d=>[...d.due.map(e=>[d.date,e.date,e.course,'Exam','','',0,'Exam date']),...d.tasks.map(t=>[d.date,t.deadline,t.course,t.title,t.phase,t.label,t.minutes,'Planned'])]),...result.completed.map(t=>[t.done.day,t.deadline,t.course,t.title,t.phase,t.label,t.done.minutes,'Self-marked studied'])];return A.csv(rows)}
