// Read-only grouping from validated, student-shared formative summaries, never student marks or mastery.
export const DAY=86400000;
export const access=s=>!!(s?.ready&&!s.error&&s.user?.uid&&s.user.emailVerified===true&&s.member?.role==='teacher'&&s.member.status==='active'&&s.member.registrationVersion===2&&s.member.permissions?.['teacher-classes.html']!==false&&s.member.permissions?.['teacher-interventions.html']!==false);
export const GROUPS=[
 {id:'reteach',title:'Reteach & guide',color:'review',action:'I do: model the core concept with a worked example. We do: guide a second example with mini-whiteboards. You do: give a fresh, independent check. Reassess only after feedback.',check:'Check one prerequisite and one independent application; then invite a new adaptive attempt.'},
 {id:'fresh',title:'Collect fresh evidence',color:'fresh',action:'Start with retrieval of the core idea, then give unfamiliar examples without hints. Use the result to decide whether to reteach or continue.',check:'Use an unseen question set or teacher-designed check; do not treat repeated or older evidence as mastery.'},
 {id:'consolidate',title:'Consolidate & apply',color:'continue',action:'Use a short daily review, one guided example in a new context, then independent application with an explanation or justification.',check:'Use an independent mastery check followed by delayed retrieval; do not award mastery from this grouping.'},
 {id:'extend',title:'Extend & transfer',color:'extend',action:'Offer a novel, multi-step problem or unfamiliar context. Ask students to explain their reasoning, compare approaches and evaluate their answer.',check:'Check transfer independently and revisit the topic after a delay.'},
 {id:'unseen',title:'Evidence not yet available',color:'missing',action:'Check that the learner has access to the task. Use a short entry check or invite the learner to complete and share a formative adaptive attempt.',check:'Gather evidence before deciding a teaching group; do not assume a learning gap.'}
];
export function classify(A,r,now,freshDays){
 if(!r)return 'unseen';
 if(now-r.completedMs>freshDays*DAY)return 'fresh';
 if(A.priority(r))return 'reteach';
 if(r.repeatCount>0)return 'fresh';
 if(r.highest>=4&&r.stageCorrect[2]>=2)return 'extend';
 return 'consolidate'
}
const name=s=>typeof s.displayName==='string'&&s.displayName.trim()?s.displayName.trim():'Student';
export function buildPlan(A,students,records,scope,{now=Date.now(),freshDays=30}={}){
 if(!A.byId.has(scope?.id)||![14,30,60,90].includes(freshDays))throw Error('Select a valid scope and evidence window.');
 const roster=new Map();for(const s of students||[])if(typeof s?.studentUid==='string'&&s.studentUid&&s.yearGroup===scope.year&&!roster.has(s.studentUid))roster.set(s.studentUid,s);
 const byUid=new Map();for(const x of records||[]){
  if(!roster.has(x?.studentUid)||x.outcomeId!==scope.id)continue;const r=A.normalized(x);if(!r||r.completedMs>now+5*60000)continue;
  if(!byUid.has(x.studentUid))byUid.set(x.studentUid,new Map());const history=byUid.get(x.studentUid);const k=r.key;if(!history.has(k)||history.get(k).completedMs<r.completedMs)history.set(k,r);
 }
 const groups=GROUPS.map(g=>({...g,rows:[]})),lookup=new Map(groups.map(g=>[g.id,g]));let observed=0,stale=0,repeated=0;
 for(const [uid,s] of roster){
  const history=[...(byUid.get(uid)?.values()||[])].sort((a,b)=>b.completedMs-a.completedMs||b.startedMs-a.startedMs),latest=history[0]||null,previous=history[1]||null,group=classify(A,latest,now,freshDays),old=!!latest&&now-latest.completedMs>freshDays*DAY;
  if(latest){observed++;if(old)stale++;if(latest.repeatCount)repeated++}
  lookup.get(group).rows.push({uid,name:name(s),latest,previous,attempts:history.length,stale:old,group});
 }
 for(const g of groups)g.rows.sort((a,b)=>a.name.localeCompare(b.name,'en-AU')||a.uid.localeCompare(b.uid));
 return {scope,groups,roster:roster.size,observed,stale,repeated,freshDays,now}
}
export function mappedLessons(scope,manifest,physics){
 if(!scope||!Array.isArray(manifest?.[scope.course]))return null;const list=manifest[scope.course];
 if(scope.course==='Physics ATAR'){
  if(!physics?.lessons)return null;
  const links=new Map(Object.values(physics.lessons).filter(l=>l.year===scope.year&&l.outcomes?.includes(scope.id)).map(l=>[l.id,l]));
  return list.filter(r=>links.has(r[0])).map(r=>({id:r[0],title:r[1],topic:r[3]||r[2],mode:links.get(r[0]).mode||''})).sort((a,b)=>Number(a.mode!=='teach')-Number(b.mode!=='teach'))
 }
 return list.filter(r=>r[2]===scope.strand).map(r=>({id:r[0],title:r[1],topic:r[3]||r[2],mode:''}))
}
export const lessonHref=(scope,l)=>'topic-hub.html?'+new URLSearchParams({course:scope.course,year:String(scope.year),unit:'All strands',topic:l.id});
export const evidenceDate=(ms)=>new Date(ms).toLocaleDateString('en-AU',{year:'numeric',month:'short',day:'numeric'});
export function csvPlan(A,plan,roomName,capped){
 const heading=['Class','Year','Subject','Scope','Teaching group','Student','Latest shared completion','Correct of 9','Difficulty path','Final testlet of 3','Repeated items','Age exceeds window','Previously shared completion','Previous correct of 9','Suggested teaching action','Follow-up check','Evidence limit'];
 const rows=plan.groups.flatMap(g=>g.rows.map(r=>[roomName,plan.scope.year,plan.scope.course,plan.scope.title,g.title,r.name,r.latest?evidenceDate(r.latest.completedMs):'',r.latest?.correct??'',r.latest?.levels.map(l=>A.labels[l]).join(' > ')||'',r.latest?.stageCorrect[2]??'',r.latest?.repeatCount??'',r.stale?'Yes':'No',r.previous?evidenceDate(r.previous.completedMs):'',r.previous?.correct??'',g.action,g.check,capped?'Class data capped; visible records only':'Student-shared formative evidence only']));
 return A.csv([heading,...rows])
}

// Class intervention overview: count learners, not attempts; missing evidence is separate.
export function priorityScopes(A,students,records,scopes,options={}){return scopes.map(scope=>{const plan=buildPlan(A,students,records,scope,options);return {scope,roster:plan.roster,observed:plan.observed,review:plan.groups.find(g=>g.id==='reteach').rows.length,fresh:plan.groups.find(g=>g.id==='fresh').rows.length,unseen:plan.roster-plan.observed}}).filter(x=>x.observed>0).sort((a,b)=>b.review-a.review||b.fresh-a.fresh||b.observed-a.observed||a.scope.title.localeCompare(b.scope.title))}
