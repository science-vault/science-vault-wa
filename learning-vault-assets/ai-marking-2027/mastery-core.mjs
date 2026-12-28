// Written evidence is a separate formative channel. No browser record can authorize a live award.
import '../progress-2027/scopes.js';
import '../progress-2027/core.js';
const P=globalThis.LVProgress2027;
export const writtenPolicy=Object.freeze({minQuestions:3,minMarks:6,windowDays:90,secure:0.7,developing:0.5,maxQuestions:5});
const str=(v,n=150)=>typeof v==='string'&&v.trim().length>0&&v.length<=n;
const int=(v,a,b)=>Number.isSafeInteger(v)&&v>=a&&v<=b;
export function validMapping(m){
 const o=P.byId.get(m?.outcomeId);
 return !!(o&&str(m.questionId)&&/^practice-studio-[a-z0-9-]+\.json$/.test(m.bank||'')&&/^[a-f0-9]{8}$/.test(m.sourceRevision||'')&&m.year===o.year&&m.course===o.course&&int(m.marks,1,20))
}
export function mappedCandidates(catalogue){
 const records=new Map([...(catalogue?.records||[]),...(catalogue?.allocationDrafts||[])].map(r=>[r.id,r])),seen=new Set();
 return (catalogue?.masteryMappings||[]).filter(m=>{const r=records.get(m.questionId);if(!validMapping(m)||!r||seen.has(m.questionId)||r.bank!==m.bank||r.sourceRevision!==m.sourceRevision||r.year!==m.year||r.marks!==m.marks||(r.year>=11?r.subject+' ATAR':r.subject)!==m.course)return false;seen.add(m.questionId);return true}).map(m=>({...m,title:records.get(m.questionId).title,approval:records.get(m.questionId).approval}))
}
// These fields must be supplied by a trusted server after authorization for production.
// Preview scenarios use mode:'simulation' and can never be sent to that service.
export function evidenceRow({mapping,attemptId,awarded,completedMs,rubricVersion,mode='simulation'}={}){
 if(!validMapping(mapping)||!str(attemptId)||!int(awarded,0,mapping.marks)||!int(completedMs,1,Number.MAX_SAFE_INTEGER)||!int(rubricVersion,1,10000)||!['simulation','verified-server-review'].includes(mode))throw Error('Invalid written evidence.');
 return {...mapping,attemptId,awarded,completedMs,rubricVersion,mode};
}
export function adaptiveSample(outcomeId,counts,now=Date.now()){
 const o=P.byId.get(outcomeId);if(!o||!Array.isArray(counts)||counts.length!==3||!counts.every(c=>int(c,0,3)))throw Error('Each testlet needs 0–3 correct responses.');
 const branch=(l,c)=>Math.max(1,Math.min(5,l+(c===3?1:c<=1?-1:0))),second=branch(3,counts[0]),third=branch(second,counts[1]);
 return P.normalized({version:1,outcomeId,yearGroup:o.year,course:o.course,startedMs:now-1000,completedMs:now,levels:[3,second,third],stageCorrect:counts,repeatCount:0,correct:counts.reduce((n,c)=>n+c,0),total:9})
}
export function projectEvidence({outcomeId,adaptive=null,rows=[],now=Date.now(),mode='simulation',trustedMappings=[]}={}){
 const o=P.byId.get(outcomeId);if(!o||!int(now,1,Number.MAX_SAFE_INTEGER)||!['simulation','verified-server-review'].includes(mode))throw Error('Unknown outcome or preview mode.');
 const a=adaptive?P.normalized(adaptive):null;if(adaptive&&(!a||a.outcomeId!==outcomeId))throw Error('Adaptive evidence belongs to another outcome or is invalid.');
 const mappings=new Map(trustedMappings.filter(validMapping).map(m=>[m.questionId,m]));
 const valid=[],attempts=new Set(),questions=new Set();
 for(const r of [...rows].sort((a,b)=>b.completedMs-a.completedMs)){
  const m=mappings.get(r.questionId);if(!m||r.mode!==mode||r.outcomeId!==outcomeId||r.sourceRevision!==m.sourceRevision||r.bank!==m.bank||r.marks!==m.marks||r.year!==m.year||r.course!==m.course||!str(r.attemptId)||!int(r.awarded,0,m.marks)||!int(r.rubricVersion,1,10000)||!int(r.completedMs,Math.max(1,now-writtenPolicy.windowDays*86400000),now)||attempts.has(r.attemptId)||questions.has(r.questionId))continue;
  attempts.add(r.attemptId);questions.add(r.questionId);valid.push(r);if(valid.length>=writtenPolicy.maxQuestions)break;
 }
 const marks=valid.reduce((n,r)=>n+r.marks,0),awarded=valid.reduce((n,r)=>n+r.awarded,0),rate=valid.length?valid.reduce((n,r)=>n+r.awarded/r.marks,0)/valid.length:null;
 const sufficient=valid.length>=writtenPolicy.minQuestions&&marks>=writtenPolicy.minMarks;
 const written=!sufficient?'insufficient':rate>=writtenPolicy.secure?'secure written evidence':rate>=writtenPolicy.developing?'developing written evidence':'written support needed';
 const adaptiveReview=a?P.priority(a):null;
 let recommendation='Gather additional independent written responses; do not infer mastery from a single response.';
 if(sufficient){if(written==='secure written evidence'&&adaptiveReview===false)recommendation='Both formative channels show strength; continue to the next lesson or an independent mastery check.';else if(written==='secure written evidence'&&adaptiveReview===true)recommendation='Written responses are strong, but adaptive evidence indicates gaps. Review prerequisite concepts and retry a fresh testlet.';else if(adaptiveReview===false)recommendation='Adaptive performance is stronger than written evidence. Practise explanations, reasoning and showing working.';else if(adaptiveReview===true)recommendation='Prioritise a teacher-led review of the topic and targeted written-response practice.';else recommendation='Use the written evidence to guide practice; collect an adaptive assessment before comparing channels.'}
 return {outcomeId,title:o.title,course:o.course,year:o.year,adaptive:a?{correct:a.correct,total:a.total,highest:a.highest,priority:adaptiveReview,guidance:P.guidance(a)}:null,written:{status:written,questions:valid.length,marks,awarded,average:rate===null?null:Math.round(rate*100),sufficient},recommendation,mode,masteryAwarded:false,adaptiveLevelChanged:false,liveWrite:false};
}
