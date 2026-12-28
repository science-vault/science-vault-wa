// Evidence-led planning, not grade prediction or automatic mastery.
export const DAY=86400000;
export const goalTypes={adaptive:'Distinct adaptive scopes sampled',targeted:'Distinct targeted practice scopes',retention:'Distinct delayed checks passed'};
export const dayKey=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export function validDay(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s||''))return false;const [y,m,d]=s.split('-').map(Number);return y>=2000&&y<=2100&&dayKey(new Date(y,m-1,d,12))===s}
const time=(t,from,to)=>Number.isSafeInteger(t)&&t>=from&&t<=to;
export function evidenceWindow(A,scopes,evidence,cloud,{from,to}){
 if(!Number.isSafeInteger(from)||!Number.isSafeInteger(to)||from<0||to<from)throw Error('Invalid evidence window');
 const ids=new Set(scopes.map(o=>o.id)),unique=new Map(),conflicts=new Set();
 for(const raw of [...(evidence.adaptive||[]),...cloud]){const r=A.normalized(raw);if(!r||!ids.has(r.outcomeId)||!time(r.completedMs,from,to))continue;const prev=unique.get(r.key);if(prev&&JSON.stringify(A.payload(prev))!==JSON.stringify(A.payload(r))){unique.delete(r.key);conflicts.add(r.key)}else if(!conflicts.has(r.key))unique.set(r.key,r)}
 const records=[...unique.values()].sort((a,b)=>b.completedMs-a.completedMs),adaptive=new Set(records.map(r=>r.outcomeId)),targeted=new Set(),retention=new Set(),initial=new Set();
 for(const [id,r] of Object.entries(evidence.targeted||{}))if(ids.has(id)&&time(r.completed,from,to))targeted.add(id);
 for(const [id,r] of Object.entries(evidence.checks||{}))if(ids.has(id)){if(r.initial?.pass&&time(r.initial.time,from,to))initial.add(id);if(r.initial?.pass&&r.followup?.pass&&time(r.followup.time,from,to)&&r.followup.time>=r.initial.time+DAY)retention.add(id)}
 return {records,adaptive,targeted,retention,initial,conflicts:conflicts.size,attempts:records.length,review:records.filter(r=>A.priority(r)||r.correct<6).length};
}
export function weeklyReport(A,scopes,evidence,cloud,now=Date.now(),offset=0){
 if(![0,1,2,3].includes(offset))throw Error('Choose a recent week.');const to=now-offset*7*DAY,from=to-7*DAY+1,current=evidenceWindow(A,scopes,evidence,cloud,{from,to}),previous=evidenceWindow(A,scopes,evidence,cloud,{from:from-7*DAY,to:from-1});
 return {from,to,current,previous,subjects:[...new Set(scopes.map(o=>o.course))].map(course=>{const set=new Set(scopes.filter(o=>o.course===course).map(o=>o.id));return {course,adaptive:[...current.adaptive].filter(id=>set.has(id)).length,targeted:[...current.targeted].filter(id=>set.has(id)).length,retention:[...current.retention].filter(id=>set.has(id)).length,attempts:current.records.filter(r=>set.has(r.outcomeId)).length}})};
}
const safeHref=h=>typeof h==='string'&&/^(topic-hub|adaptive-assessment|student-results)\.html(?:[?#]|$)/.test(h);
export function remediation(rows,available=()=>true){return rows.filter(r=>['resume','review','practice','reassess','teacher','check','retention','waiting'].includes(r.state)).map(r=>{
 const steps=[['review','Revisit a mapped lesson or worked example'],['practice','Practise missed skills'],['reassess','Collect a fresh adaptive sample'],['check','Complete a separate independent check'],['retention','Return for the delayed check']];
 const next=r.state==='teacher'?'Ask your teacher for fresh independent evidence':r.state==='waiting'?'Wait for the delayed check to open':r.state==='resume'?'Finish your saved activity':steps.find(x=>x[0]===r.state)?.[1]||r.label;
 // Only current permitted actions, never unlock reserved checks earlier than the existing engine.
 return {scope:r.o,state:r.state,priority:r.priority,focus:r.focus||[],next,reason:r.reason,lesson:r.lesson?.title||'',actions:(r.actions||[]).filter(a=>safeHref(a.href)&&available(a.href)),steps};
 }).sort((a,b)=>b.priority-a.priority||a.scope.title.localeCompare(b.scope.title))}
export function newGoal(input,{now=Date.now(),courses=[]}={}){
 const type=input.type,course=input.course||'',target=Number(input.target),deadline=input.deadline,label=String(input.label||'').trim();if(!Object.hasOwn(goalTypes,type)||course&&!courses.includes(course)||!Number.isInteger(target)||target<1||target>30||!validDay(deadline)||deadline<dayKey(new Date(now))||!label||label.length>100)throw Error('Choose a valid goal, target (1–30) and deadline.');
 return {version:1,label,type,course,target,deadline,created:now};
}
export function goalProgress(A,goal,scopes,evidence,cloud,now=Date.now()){
 const selected=scopes.filter(o=>!goal.course||o.course===goal.course),[y,m,d]=goal.deadline.split('-').map(Number),end=new Date(y,m-1,d,23,59,59,999).getTime(),to=Math.min(now,end);
 const e=to>=goal.created?evidenceWindow(A,selected,evidence,cloud,{from:goal.created,to}):null,count=e?.[goal.type]?.size||0;return {count,target:goal.target,status:count>=goal.target?'Achieved':now>end?'Deadline passed':'In progress'};
}
export function validMark(input){const rawEarned=String(input.earned??'').trim(),rawMax=String(input.max??'').trim(),earned=Number(rawEarned),max=Number(rawMax),note=String(input.note||'').trim();if(!rawEarned||!rawMax||!Number.isFinite(earned)||!Number.isFinite(max)||max<=0||max>10000||earned<0||earned>max||Math.round(earned*100)!==earned*100&&Math.abs(Math.round(earned*100)-earned*100)>1e-7||note.length>500)throw Error('Enter valid earned and maximum marks, plus an optional note up to 500 characters.');return {earned,max,note}}
export function gradeRows(students,task,progress,marks){const eligible=students.filter(s=>s.yearGroup===task.yearGroup),by=new Map();for(const r of progress){if(r.taskId!==task.id||r.yearGroup!==task.yearGroup||r.course!==task.course||!r.completed||!Number.isFinite(r.earned)||!Number.isFinite(r.max)||r.max<=0||r.earned<0||r.earned>r.max)continue;const stamp=r.createdAt?.toMillis?.()||0,old=by.get(r.studentUid);if(!old||stamp>(old.createdAt?.toMillis?.()||0))by.set(r.studentUid,r)}return eligible.map(s=>({uid:s.studentUid,name:s.displayName||'Learner',sample:by.get(s.studentUid)||null,mark:marks.find(m=>m.studentUid===s.studentUid&&m.taskId===task.id)||null}))}
export const licensePlans=['Individual','Family','School'];
export const licenseStatuses=['Draft','Quote prepared','Agreement recorded'];
export function validLicense(input){
 const name=String(input.name||'').trim(),plan=input.plan,status=input.status,seats=Number(input.seats),price=String(input.price??'').trim(),cents=price===''?0:Math.round(Number(price)*100),period=input.period,starts=input.starts,ends=input.ends;
 const uids=[...new Set(String(input.uids||'').split(/[\n,]/).map(s=>s.trim()).filter(Boolean))];
 if(!name||name.length>120||!licensePlans.includes(plan)||!licenseStatuses.includes(status)||!Number.isInteger(seats)||seats<1||seats>500||uids.length>seats||uids.some(u=>!/^[A-Za-z0-9_-]{1,128}$/.test(u))||!Number.isSafeInteger(cents)||cents<0||cents>10000000||!['month','year'].includes(period)||!validDay(starts)||!validDay(ends)||ends<starts)throw Error('Check the customer, seat count, optional AUD rate, allocation and dates.');
 return {version:1,name,plan,status,seats,seatUids:uids,priceCents:cents,period,starts,ends};
}

export function teacherWeekly(A,students,records,course,year,now=Date.now()){
 const scopes=A.scopes.filter(o=>o.year===year&&(!course||o.course===course));
 return students.filter(s=>s.yearGroup===year).map(s=>{const w=weeklyReport(A,scopes,{},records.filter(r=>r.studentUid===s.studentUid),now);return {name:s.displayName||'Learner',scopes:w.current.adaptive.size,attempts:w.current.attempts,previous:w.previous.adaptive.size,review:w.current.review}});
}
