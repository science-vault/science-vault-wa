// Outcome-level additive spaced review, separate from lesson cards and mastery.
export const DAY=86400000;
export const intervals=Object.freeze([3,7,14,30,60]);
const kind=(A,r)=>r.repeatCount>0?'repeated':A.priority(r)||r.correct<6?'support':r.correct>=7?'strong':'consolidate';
const validNow=n=>Number.isSafeInteger(n)&&n>0&&n<8640000000000000;
export function scheduleOutcome(A,scope,records,now=Date.now()){
 if(!validNow(now)||!A.byId.has(scope?.id)||A.byId.get(scope.id).year!==scope.year||A.byId.get(scope.id).course!==scope.course)throw Error('Invalid review scope or date.');
 const unique=new Map(),conflicts=new Set();
 for(const row of records){
  const r=A.normalized(row);if(!r||r.outcomeId!==scope.id||r.completedMs>now)continue;
  const signature=JSON.stringify(A.payload(r)),prior=unique.get(r.key);
  if(prior&&prior.signature!==signature){unique.delete(r.key);conflicts.add(r.key);continue}
  if(!conflicts.has(r.key))unique.set(r.key,{signature,r})
 }
 const history=[...unique.values()].map(x=>x.r).sort((a,b)=>a.completedMs-b.completedMs||a.startedMs-b.startedMs);
 if(!history.length)return {scope,latest:null,attempts:0,conflicts:conflicts.size,due:null,intervalDays:null,status:'unassessed',reason:'No valid completed assessment available.',stage:-1,masteryAwarded:false};
 let due=null,stage=-1,intervalDays=null,anchor=null,reason='',category='';
 for(const r of history){
  category=kind(A,r);
  if(category==='strong'){
   // Extend only if the next assessment BEGAN when the prior review was due. Early or overlapping
   // attempts must not push the existing review further away (even if they finish after its due time).
   if(due===null||r.startedMs>=due){
    stage=Math.min(stage+1,intervals.length-1);intervalDays=intervals[stage];anchor=r.completedMs;due=anchor+intervalDays*DAY;
    reason=stage===0?'Strong formative result; first spaced check in 3 days.':'Strong result on a scheduled check; interval extended.';
   }else{reason='Strong early practice; the previously scheduled review stays in place.'}
  }else{
   stage=-1;intervalDays=category==='consolidate'?3:1;
   const proposed=r.completedMs+intervalDays*DAY;
   if(due===null||due<=r.startedMs||proposed<due){due=proposed;anchor=r.completedMs}
   // If an already-scheduled review is sooner, keep it (including a due time reached during a retest).
   reason=category==='repeated'?'Previously exposed question IDs; collect fresh evidence before extending.':category==='support'?'Review the key ideas and try an independent check soon.':'Consolidate with an independent check before extending.';
  }
 }
 // An excluded contradictory summary means an interval must not extend based on incomplete history.
 if(conflicts.size){const latest=history[history.length-1];due=Math.min(due,latest.completedMs+DAY);stage=-1;reason='Conflicting copies of a saved result were excluded. A fresh check is recommended.'}
 const latest=history[history.length-1];
 return {scope,latest,attempts:history.length,conflicts:conflicts.size,due,anchor,intervalDays:Math.min(intervalDays,conflicts.size?1:intervalDays),status:due<=now?'due':'upcoming',stage,category,reason,masteryAwarded:false}
}
const priority={support:0,repeated:1,consolidate:2,strong:3};
export function buildSchedule(A,scopes,records,{now=Date.now()}={}){
 if(!validNow(now))throw Error('Invalid schedule date.');
 const permitted=new Map();for(const o of scopes){const canonical=A.byId.get(o?.id);if(canonical?.year===o.year&&canonical?.course===o.course)permitted.set(o.id,canonical)}
 const buckets=new Map();for(const r of records){if(!permitted.has(r?.outcomeId))continue;if(!buckets.has(r.outcomeId))buckets.set(r.outcomeId,[]);buckets.get(r.outcomeId).push(r)}
 const rows=[...permitted.values()].map(o=>scheduleOutcome(A,o,buckets.get(o.id)||[],now));
 const due=rows.filter(r=>r.status==='due').sort((a,b)=>a.due-b.due||(priority[a.category]??4)-(priority[b.category]??4)||a.scope.title.localeCompare(b.scope.title)),upcoming=rows.filter(r=>r.status==='upcoming').sort((a,b)=>a.due-b.due||a.scope.title.localeCompare(b.scope.title)),unassessed=rows.filter(r=>r.status==='unassessed').sort((a,b)=>a.scope.title.localeCompare(b.scope.title));
 return {rows,due,upcoming,unassessed,conflicts:rows.reduce((n,r)=>n+r.conflicts,0),now,masteryAwarded:false};
}
function dayStart(ms){const d=new Date(ms);d.setHours(0,0,0,0);return d}
export function calendar(schedule,days=7){
 if(![7,14,30].includes(days))throw Error('Invalid calendar range.');
 const first=dayStart(schedule.now),out=[];
 for(let i=0;i<days;i++){
  const from=new Date(first);from.setDate(first.getDate()+i);const next=new Date(from);next.setDate(from.getDate()+1);
  const due=schedule.upcoming.filter(r=>r.due>=from.getTime()&&r.due<next.getTime());
  out.push({date:from.getTime(),due:due.length+(i===0?schedule.due.length:0),overdue:i===0?schedule.due.filter(r=>r.due<first.getTime()).length:0})
 }
 return out
}
export function reviewRoute(scope,mode='reassess'){if(!['reassess','targeted'].includes(mode))throw Error('Invalid practice mode.');return 'adaptive-assessment.html?'+new URLSearchParams({outcome:scope.id,mode})}
