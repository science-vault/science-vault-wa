/* Adaptive summary analytics. No questions, answers, mastery writes or scaled scores. */
(function(G){
'use strict';
const scopes=G.LVProgressScopes2027,byId=new Map(scopes.map(s=>[s.id,s])),labels=['Below sampled threshold','Foundation','Developing','Curriculum level','Advanced','Extension'],prefix='Adaptive practice: ',marker='lv-adaptive-summary-v1';
const integer=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
const branch=(l,c)=>Math.max(1,Math.min(5,l+(c===3?1:c<=1?-1:0)));
function normalized(m){
 const o=byId.get(m?.outcomeId);if(!o||m.yearGroup!==o.year||m.course!==o.course||m.version!==1)return null;
 const {startedMs,completedMs,levels,stageCorrect,repeatCount}=m;
 if(!Number.isSafeInteger(startedMs)||startedMs<1||!Number.isSafeInteger(completedMs)||completedMs<startedMs||!Array.isArray(levels)||!Array.isArray(stageCorrect)||levels.length!==3||stageCorrect.length!==3||levels[0]!==3||!levels.every(l=>integer(l,1,5))||!stageCorrect.every(c=>integer(c,0,3))||!integer(repeatCount,0,9)||levels[1]!==branch(levels[0],stageCorrect[0])||levels[2]!==branch(levels[1],stageCorrect[1]))return null;
 const correct=stageCorrect.reduce((a,b)=>a+b,0);if(m.correct!==correct||m.total!==9)return null;
 const highest=Math.max(0,...levels.filter((_,i)=>stageCorrect[i]>=2));
 return {version:1,outcomeId:o.id,yearGroup:o.year,course:o.course,startedMs,completedMs,levels:[...levels],stageCorrect:[...stageCorrect],repeatCount,correct,total:9,highest,key:o.id+'--'+startedMs,title:o.title,strand:o.strand,mode:o.mode};
}
function fromReport(report){
 const o=byId.get(report?.id);if(!o||!Array.isArray(report.stages)||report.stages.length!==3)return null;
 return normalized({version:1,outcomeId:o.id,yearGroup:o.year,course:o.course,startedMs:report.started,completedMs:report.completed,levels:report.stages.map(s=>s.level),stageCorrect:report.stages.map(s=>s.correct),repeatCount:report.repeatCount,correct:report.correct,total:report.total});
}
function payload(record){const r=normalized(record);if(!r)throw Error('Invalid assessment summary.');const {version,outcomeId,yearGroup,course,startedMs,completedMs,levels,stageCorrect,repeatCount,correct,total}=r;return {version,outcomeId,yearGroup,course,startedMs,completedMs,levels,stageCorrect,repeatCount,correct,total}}
function isAdaptive(d){return typeof d?.title==='string'&&d.title.startsWith(prefix)&&d.kind==='quiz'||Array.isArray(d?.responses)&&d.responses.some(r=>r?.questionId===marker)}
function toClass(r){const p=payload(r),o=byId.get(p.outcomeId);return {taskId:'',kind:'quiz',title:(prefix+o.title).slice(0,120),course:o.course,yearGroup:o.year,earned:0,max:0,manualCount:0,completed:true,selfReported:true,seconds:0,responses:[{questionId:marker,...p}]} }
function fromClass(d){if(!isAdaptive(d)||d.kind!=='quiz'||d.taskId!==''||d.completed!==true||d.selfReported!==true||d.earned!==0||d.max!==0||!Array.isArray(d.responses)||d.responses.length!==1)return null;const p=d.responses[0];if(p?.questionId!==marker||d.course!==p.course||d.yearGroup!==p.yearGroup)return null;const r=normalized(p);return r&&{...r,studentUid:d.studentUid}}
function local(storage,uid){if(!uid)return [];const raw=storage.getItem('lv-adaptive-2027:v1:'+encodeURIComponent(uid));if(!raw)return [];const data=JSON.parse(raw);if(data?.version!==1||!data.reports)throw Error('Local adaptive history is unavailable.');return Object.values(data.reports).flat().map(fromReport).filter(Boolean)}
function merge(...sources){const m=new Map();for(const list of sources)for(const x of list){const r=normalized(x);if(!r)continue;const uid=x.studentUid||'',key=uid+'|'+r.key;if(!m.has(key))m.set(key,{...r,...(uid?{studentUid:uid}:{}),privateSynced:!!x.privateSynced,sharedClasses:[...new Set(x.sharedClasses||[])]});else{const old=m.get(key);old.privateSynced||=!!x.privateSynced;old.sharedClasses=[...new Set([...old.sharedClasses,...(x.sharedClasses||[])])]}}return [...m.values()].sort((a,b)=>b.completedMs-a.completedMs)}
function priority(r){return r.highest<3||r.stageCorrect[2]<=1}
function guidance(r){if(r.highest<3)return 'Revisit foundation and curriculum-level lesson examples before retrying.';if(r.stageCorrect[2]<=1)return 'Review the concepts missed in the final testlet, then practise again.';if(r.repeatCount)return 'Try a fresh question set; some questions were previously seen.';return 'Continue to the next lesson or an independent mastery check.'}
function summarize(records){const sorted=[...records].sort((a,b)=>b.completedMs-a.completedMs),byScope=new Map();for(const r of sorted){if(!byScope.has(r.outcomeId))byScope.set(r.outcomeId,[]);byScope.get(r.outcomeId).push(r)}const latest=[...byScope.values()].map(history=>({latest:history[0],previous:history[1]||null,attempts:history.length})).sort((a,b)=>Number(priority(b.latest))-Number(priority(a.latest))||b.latest.completedMs-a.latest.completedMs);return {attempts:sorted.length,scopes:latest.length,review:latest.filter(x=>priority(x.latest)).length,latest}}
function csv(rows){return rows.map(row=>row.map(v=>{let s=String(v??'');if(/^[\s\u0000-\u001f]*[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}).join(',')).join('\r\n')}
G.LVProgress2027={scopes,byId,labels,prefix,marker,normalized,fromReport,payload,isAdaptive,toClass,fromClass,local,merge,priority,guidance,summarize,csv};
})(globalThis);
