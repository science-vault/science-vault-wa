// Compact, student-authorised snapshot. Only known curriculum metadata and formative summaries.
export const roles={parent:'parent-dashboard.html',student:'parent-sharing.html'};
export const roleAccess=(s,role)=>!!(s?.ready&&!s.error&&s.user?.uid&&s.member?.role===role&&s.member.status==='active'&&s.member.registrationVersion===2&&s.member.permissions?.[roles[role]]!==false&&(role!=='parent'||s.user.emailVerified===true));
export const ownerAccess=s=>!!(s?.ready&&!s.error&&s.admin===true&&s.user?.uid&&s.user.emailVerified===true);
export const uidOk=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(x);
export function linkId(parent,student){if(!uidOk(parent)||!uidOk(student)||parent===student)throw Error('Enter two distinct, valid account IDs.');return parent+'~'+student}
export const stateInfo={
 resume:['Continue saved work','Help your learner finish the saved practice before starting a new task.'],
 retention:['Delayed check due','Ask your learner to complete the separate delayed check without help.'],
 waiting:['Initial check passed','Allow the required delay before the new retention check.'],
 secure:['Secure at delayed check','Use occasional retrieval and apply the idea in a different context.'],
 revision:['Spaced review due','Set aside a short retrieval session, then ask for a self-explanation.'],
 reassess:['Ready to reassess','Encourage a fresh adaptive assessment after targeted practice.'],
 teacher:['Fresh independent evidence needed','Ask the teacher about a fresh independent check. Repeated questions cannot establish mastery.'],
 review:['Review recommended','Read the linked explanation together, discuss a worked example and ask the learner to explain the reasoning.'],
 practice:['Targeted practice recommended','Ask your learner to practise the missed concepts independently and explain their steps.'],
 check:['Ready for independent check','Encourage a separate knowledge, application and transfer check without prompting.'],
 baseline:['Check understanding','Ask the learner to complete an adaptive check after reviewing the lesson.'],
 start:['Not yet sampled','Choose a linked lesson or baseline assessment. Missing evidence does not mean low attainment.'],
 continue:['Continue learning','Encourage independent practice and revisit the topic after a delay.']
};
const int=(x,a,b)=>Number.isSafeInteger(x)&&x>=a&&x<=b,stamp=x=>int(x,0,4102444800000);
const checkStates=['initial','review','secure','due','waiting'];
export function makeSnapshot(A,P,member,scopes,manifest,physics,evidence,cloud,now=Date.now()){
 const selected=scopes.filter(o=>o.year===member.yearGroup),combined=A.merge(evidence.adaptive,cloud).filter(r=>r.completedMs<=now+300000);
 const grouped=new Map();for(const r of combined){if(!grouped.has(r.outcomeId))grouped.set(r.outcomeId,[]);grouped.get(r.outcomeId).push(r)}
 const rows=P.build(selected,manifest,physics,{...evidence,adaptive:combined},[],now).map(r=>{
  const history=grouped.get(r.o.id)||[],a=history[0],previous=history[1];
  return {scopeId:r.o.id,state:r.state,check:r.check.state,checkMs:r.check.time||0,correct:a?.correct??-1,highest:a?.highest??0,repeat:a?.repeatCount??0,latestMs:a?.completedMs??0,previousCorrect:previous?.correct??-1,previousMs:previous?.completedMs??0,completed:r.completed,mapped:r.lessonCount,lessonId:r.lesson?.id||''}
 });
 return {version:1,yearGroup:member.yearGroup,rows}
}
const fields=['scopeId','state','check','checkMs','correct','highest','repeat','latestMs','previousCorrect','previousMs','completed','mapped','lessonId'];
export function normalized(A,doc){
 if(doc?.version!==1||![7,8,9,10,11,12].includes(doc.yearGroup)||!Array.isArray(doc.rows)||doc.rows.length>91)return null;
 const seen=new Set(),rows=[];
 for(const r of doc.rows){const o=A.byId.get(r?.scopeId);if(!o||o.year!==doc.yearGroup||seen.has(o.id)||Object.keys(r).length!==fields.length||!fields.every(k=>Object.hasOwn(r,k))||!Object.hasOwn(stateInfo,r.state)||!checkStates.includes(r.check)||!stamp(r.checkMs)||!int(r.correct,-1,9)||!int(r.highest,0,5)||!int(r.repeat,0,9)||!stamp(r.latestMs)||!int(r.previousCorrect,-1,9)||!stamp(r.previousMs)||!int(r.completed,0,2000)||!int(r.mapped,0,2000)||r.completed>r.mapped||typeof r.lessonId!=='string'||r.lessonId.length>160||!/^[A-Za-z0-9_-]*$/.test(r.lessonId))return null;
  if((r.correct===-1)!==(r.latestMs===0)||(r.previousCorrect===-1)!==(r.previousMs===0)||r.previousMs>r.latestMs||(r.correct===-1&&(r.highest!==0||r.repeat!==0))||(r.check==='initial')!==(r.checkMs===0))return null;
  seen.add(o.id);rows.push({...r,scope:o})
 }
 return {version:1,yearGroup:doc.yearGroup,rows}
}
export const reviewState=r=>['review','practice','teacher'].includes(r.state);
export const secureState=r=>r.check==='secure'&&['secure','revision'].includes(r.state);
export function overview(rows){return {scopes:rows.length,sampled:rows.filter(r=>r.correct>=0).length,review:rows.filter(reviewState).length,secure:rows.filter(secureState).length,due:rows.filter(r=>r.state==='retention'||r.state==='revision').length}}
export const date=ms=>ms?new Date(ms).toLocaleDateString('en-AU',{day:'numeric',month:'short',year:'numeric'}):'—';
export function activityTitle(r,manifest){
 const list=manifest?.[r.scope.course],lesson=Array.isArray(list)?list.find(l=>l[0]===r.lessonId):null;return lesson?.[1]||''
}
