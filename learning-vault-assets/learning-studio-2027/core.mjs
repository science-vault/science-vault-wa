// Shared formative evidence utilities. None of these functions awards mastery or official grades.
import {classAnalytics} from '../analytics-2027/core.mjs';
export const modes={diagnostic:'Curriculum diagnostic',reassess:'Adaptive reassessment',targeted:'Targeted five-question practice'};
export const groupLabels={review:'Review and reteach',fresh:'Refresh evidence',continue:'Consolidate',strong:'Extend and challenge',missing:'Baseline needed'};
export const isCode=c=>typeof c==='string'&&/^[A-HJ-NP-Z2-9]{8}$/.test(c);
export const isUid=u=>typeof u==='string'&&u.length>0&&u.length<=128&&!u.includes('/');
export const dayKey=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export function validDate(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s||''))return false;const [y,m,d]=s.split('-').map(Number);return y>=2000&&y<=2100&&dayKey(new Date(y,m-1,d,12))===s}
export function route(o,mode){if(!Object.hasOwn(modes,mode))throw Error('Invalid activity');return 'adaptive-assessment.html?'+new URLSearchParams({outcome:o.id,mode:mode==='targeted'?'targeted':'reassess'})}
export function groups(A,students,records,scope,now=Date.now()){
 const m=classAnalytics(A,students,records,[scope],{now}),out=Object.fromEntries(Object.keys(groupLabels).map(k=>[k,[]]));
 for(const l of m.learners)out[l.cells[0].status].push({uid:l.uid,name:l.name,status:l.cells[0].status,latest:l.cells[0].latest});return {groups:out,model:m};
}
export function assignment(A,input,{today=dayKey()}={}){
 const o=A.byId.get(input?.scopeId);if(!o||!Object.hasOwn(modes,input.mode))throw Error('Choose a valid curriculum scope and activity.');
 const title=String(input.title||'').trim(),instructions=String(input.instructions||'').trim(),dueDate=input.dueDate||'';
 if(!title||title.length>120||instructions.length>1000||!validDate(dueDate)||dueDate<today)throw Error('Enter a title, instructions up to 1,000 characters and a current or future due date.');
 return {version:1,scopeId:o.id,course:o.course,yearGroup:o.year,mode:input.mode,title,instructions,dueDate};
}
export function normalizeTask(A,t){const o=A.byId.get(t?.scopeId);if(!o||t.version!==1||t.course!==o.course||t.yearGroup!==o.year||!Object.hasOwn(modes,t.mode)||!validDate(t.dueDate)||typeof t.title!=='string'||!t.title.trim()||t.title.length>120||typeof t.instructions!=='string'||t.instructions.length>1000)return null;return {...t,scope:o,href:route(o,t.mode)}}
export function diagnosticRows(A,scopes,records,{since=0,now=Date.now()}={}){
 const by=new Map(),conflicts=new Set();for(const x of records){const r=A.normalized(x);if(!r||r.startedMs<since||r.completedMs>now)continue;const old=by.get(r.key);if(old&&JSON.stringify(A.payload(old))!==JSON.stringify(A.payload(r))){by.delete(r.key);conflicts.add(r.key)}else if(!conflicts.has(r.key))by.set(r.key,r)}
 const latest=new Map();for(const r of [...by.values()].sort((a,b)=>b.completedMs-a.completedMs))if(!latest.has(r.outcomeId))latest.set(r.outcomeId,r);
 return scopes.filter(o=>A.byId.get(o.id)?.year===o.year&&A.byId.get(o.id)?.course===o.course).map(o=>{const r=latest.get(o.id)||null;const status=!r?'missing':r.repeatCount?'fresh':A.priority(r)||r.correct<6?'review':r.highest>=4&&r.stageCorrect[2]>=2?'strong':'continue';return {scope:o,record:r,status,href:route(o,'diagnostic')}});
}
export function diagnosticPlan(A,scopes,records,max=6,now=Date.now()){const rank={missing:0,review:1,fresh:2,continue:3,strong:4};return diagnosticRows(A,scopes,records,{now}).sort((a,b)=>rank[a.status]-rank[b.status]||a.scope.title.localeCompare(b.scope.title)).slice(0,Math.max(1,Math.min(12,max)))}
export function leadership(A,rooms,scopes,{now=Date.now(),minimum=5}={}){
 const rows=rooms.map(r=>{const m=classAnalytics(A,r.students,r.records,scopes,{now}),t=m.totals;return {code:r.code,name:r.name,roster:t.learners,suppressed:t.learners<minimum,possible:t.possible,observed:t.observed,review:t.review,fresh:t.fresh,followups:t.followups,capped:!!r.capped,topics:m.topics.map(x=>({scope:x.scope,possible:x.roster,observed:x.observed,review:x.review,fresh:x.fresh}))}});
 // Suppressed classes are excluded from combined totals to prevent subtraction disclosure.
 const visible=rows.filter(r=>!r.suppressed),totals=Object.fromEntries(['roster','possible','observed','review','fresh','followups'].map(k=>[k,visible.reduce((n,r)=>n+r[k],0)]));const topicMap=new Map();for(const c of visible)for(const t of c.topics){if(!topicMap.has(t.scope.id))topicMap.set(t.scope.id,{scope:t.scope,possible:0,observed:0,review:0,fresh:0});const v=topicMap.get(t.scope.id);for(const k of ['possible','observed','review','fresh'])v[k]+=t[k]}const topics=[...topicMap.values()].filter(t=>t.possible>=minimum).sort((a,b)=>b.review-a.review||a.scope.title.localeCompare(b.scope.title));return {rows,topics,totals,visible:visible.length,suppressed:rows.length-visible.length};
}
