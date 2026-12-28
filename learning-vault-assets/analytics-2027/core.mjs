// Advanced class analytics are based only on shared formative adaptive summaries.
export const DAY=86400000;
const label={review:'Review suggested',fresh:'Fresh evidence needed',strong:'Higher-level evidence',continue:'Continue practising',missing:'No shared evidence'};
export const styles={review:'review',fresh:'fresh',strong:'strong',continue:'continue',missing:'missing'};
export function cellState(A,r,now,freshDays=30){
 if(!r)return 'missing';
 if(now-r.completedMs>freshDays*DAY||r.repeatCount>0)return 'fresh';
 if(A.priority(r)||r.correct<6)return 'review';
 return r.highest>=4&&r.stageCorrect[2]>=2?'strong':'continue';
}
export function classAnalytics(A,students,records,scopes,{now=Date.now(),freshDays=30}={}){
 if(![14,30,60,90].includes(freshDays)||!Number.isSafeInteger(now)||now<1)throw Error('Invalid analytics window.');
 const selected=new Map();for(const o of scopes){const c=A.byId.get(o?.id);if(c&&c.year===o.year&&c.course===o.course)selected.set(c.id,c)}
 const years=new Set([...selected.values()].map(o=>o.year)),roster=new Map();
 for(const student of students){if(typeof student?.studentUid==='string'&&student.studentUid&&years.has(student.yearGroup)&&!roster.has(student.studentUid))roster.set(student.studentUid,{uid:student.studentUid,name:typeof student.displayName==='string'&&student.displayName.trim()?student.displayName.trim():'Student',year:student.yearGroup})}
 const byLearner=new Map(),conflicts=new Set();
 for(const raw of records){const s=roster.get(raw?.studentUid),r=A.normalized(raw);if(!s||!r||r.yearGroup!==s.year||!selected.has(r.outcomeId)||r.completedMs>now)continue;const k=s.uid+'|'+r.key;
  if(conflicts.has(k))continue;const old=byLearner.get(k);if(old&&JSON.stringify(A.payload(old.record))!==JSON.stringify(A.payload(r))){byLearner.delete(k);conflicts.add(k);continue}byLearner.set(k,{uid:s.uid,record:r})}
 const history=new Map();for(const v of byLearner.values()){const k=v.uid+'|'+v.record.outcomeId;if(!history.has(k))history.set(k,[]);history.get(k).push(v.record)}
 const learners=[...roster.values()].sort((a,b)=>a.name.localeCompare(b.name,'en-AU')||a.uid.localeCompare(b.uid)).map(s=>{
  const cells=[...selected.values()].filter(o=>o.year===s.year).map(o=>{const h=(history.get(s.uid+'|'+o.id)||[]).sort((a,b)=>b.completedMs-a.completedMs||b.startedMs-a.startedMs),latest=h[0]||null,previous=h[1]||null,status=cellState(A,latest,now,freshDays);
   return {scope:o,latest,previous,attempts:h.length,status,label:label[status],history:h}});
  return {...s,cells,observed:cells.filter(c=>c.latest).length,review:cells.filter(c=>c.status==='review').length,fresh:cells.filter(c=>c.status==='fresh').length,followups:cells.filter(c=>c.previous).length}
 });
 const topics=[...selected.values()].map(scope=>{const rows=learners.filter(l=>l.year===scope.year).map(l=>l.cells.find(c=>c.scope.id===scope.id)),observed=rows.filter(c=>c.latest).length;
  return {scope,roster:rows.length,observed,review:rows.filter(c=>c.status==='review').length,fresh:rows.filter(c=>c.status==='fresh').length,strong:rows.filter(c=>c.status==='strong').length,missing:rows.length-observed,followups:rows.filter(c=>c.previous).length}});
 const totals={learners:learners.length,possible:topics.reduce((n,t)=>n+t.roster,0),observed:topics.reduce((n,t)=>n+t.observed,0),review:topics.reduce((n,t)=>n+t.review,0),fresh:topics.reduce((n,t)=>n+t.fresh,0),followups:topics.reduce((n,t)=>n+t.followups,0)};
 return {learners,topics,totals,conflicts:conflicts.size,now,freshDays};
}
export function followupSince(model,scopeId,deliveredMs){
 if(!Number.isSafeInteger(deliveredMs)||deliveredMs<1||deliveredMs>model.now)return null;
 const cells=model.learners.flatMap(l=>l.cells.filter(c=>c.scope.id===scopeId));
 const before=cells.filter(c=>c.history.some(r=>r.completedMs<deliveredMs)),after=cells.filter(c=>c.history.some(r=>r.startedMs>=deliveredMs));
 return {roster:cells.length,before:before.length,after:after.length,paired:before.filter(c=>c.history.some(r=>r.startedMs>=deliveredMs)).length};
}
// Only counts drawn from an already-authorised parent snapshot, never a classroom roster.
export function parentSubjects(rows){
 const groups=new Map();for(const r of rows){const c=r.scope.course;if(!groups.has(c))groups.set(c,[]);groups.get(c).push(r)}
 return [...groups.entries()].map(([course,rs])=>({course,scopes:rs.length,sampled:rs.filter(r=>r.correct>=0).length,secure:rs.filter(r=>r.check==='secure'&&['secure','revision'].includes(r.state)).length,review:rs.filter(r=>['review','practice','teacher'].includes(r.state)).length,due:rs.filter(r=>['retention','revision'].includes(r.state)).length,earlier:rs.filter(r=>r.previousCorrect>=0).length,latest:Math.max(0,...rs.map(r=>r.latestMs||0))})).sort((a,b)=>a.course.localeCompare(b.course));
}
export function readInterventions(storage,uid,classCode,scopes,now=Date.now()){
 const key='lv-class-intervention:v1:'+encodeURIComponent(uid)+':'+encodeURIComponent(classCode),set=new Set(scopes.map(o=>o.id));try{const raw=JSON.parse(storage.getItem(key)||'{}'),out={};for(const [id,t] of Object.entries(raw))if(set.has(id)&&Number.isSafeInteger(t)&&t>0&&t<=now)out[id]=t;return {key,entries:out,error:false}}catch{return {key,entries:{},error:true}}
}
