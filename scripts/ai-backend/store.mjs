// Admin SDK Firestore implementation. All collections below are server-only.
import {createHash} from 'node:crypto';
import {plans,validEntitlement,validQuote,quotaPolicy,utcMonth} from '../../learning-vault-assets/ai-marking-2027/quota-core.mjs';
import {validateSource} from '../../learning-vault-assets/ai-marking-2027/core.mjs';
const key=s=>createHash('sha256').update(s).digest('hex'),id=s=>typeof s==='string'&&/^[-a-zA-Z0-9_]{1,150}$/.test(s),whole=n=>Number.isSafeInteger(n)&&n>=0;
const data=s=>s.exists?s.data():null;
const counters=s=>{const v=data(s)||{attempts:0,pending:0,reservedMicros:0,chargedMicros:0};if(!['attempts','pending','reservedMicros','chargedMicros'].every(k=>whole(v[k])))throw Error('Accounting record invalid.');return v};
const active=m=>m?.status==='active'&&m.registrationVersion===2;
export function canStudyWritten(m,course,year){return active(m)&&m.role==='student'&&m.yearGroup===year&&m.permissions?.['written-practice.html']!==false&&m.permissions?.['student-quiz.html']!==false&&(year<=10||m.subjects?.includes(course)&&m.permissions?.['subject:'+course]!==false)}
export function createFirestoreBackend({db,auth,catalogue,now=Date.now}){
 if(!db||!auth||!catalogue?.get)throw Error('Backend dependencies missing.');
 const ref=(collection,k)=>db.collection(collection).doc(k),policyRef=ref('aiMarkingConfig','policy');
 const get=async(c,k)=>data(await ref(c,k).get());
 async function authenticate(token){
  if(typeof token!=='string'||token.length>10000)throw Error('Authentication required.');
  const t=await auth.verifyIdToken(token,true);if(!id(t.uid))throw Error('Invalid user.');
  const [m,a]=await Promise.all([get('members',t.uid),get('admins',t.uid)]);
  return {uid:t.uid,role:a?.enabled===true&&t.email_verified===true?'owner':m?.role,active:active(m)||a?.enabled===true&&t.email_verified===true,emailVerified:t.email_verified===true,member:m};
 }
 const resolveEntitlement=uid=>id(uid)?get('aiMarkingEntitlements',uid):null;
 const course=r=>r.year>=11?r.subject+' ATAR':r.subject;
 async function resolveApprovedQuestion(questionId,user){
  if(!id(questionId))return null;const source=catalogue.get(questionId),approval=await get('aiMarkingApprovals',questionId);
  if(!source||!approval||approval.status!=='server-approved'||approval.revoked!==false||approval.questionId!==questionId||approval.rubricVersion!==approval.rubric?.version||approval.sourceRevision!==source.base.sourceRevision||!validateSource(approval.rubric,source.question)||approval.rubric.id!==questionId||approval.rubric.bank!==source.base.bank)return null;
  return {approved:true,allowed:canStudyWritten(user.member,course(approval.rubric),approval.rubric.year),rubric:approval.rubric,question:source.question,approval};
 }
 async function reserve(request){
  const at=now(),month=utcMonth(at),uid=request.uid,qid=request.questionId;
  if(!id(uid)||!id(qid)||typeof request.requestId!=='string'||!/^[-a-zA-Z0-9_]{16,100}$/.test(request.requestId)||!validQuote(request.quote))return {allowed:false,reason:'invalid-request'};
  const rid=key(uid+'|'+request.requestId),rr=ref('aiMarkingReservations',rid),sr=ref('aiMarkingSiteMonths',month),lr=ref('aiMarkingLearnerMonths',key(uid+'|'+month)),pr=ref('aiMarkingLearnerLocks',key(uid));
  return db.runTransaction(async tx=>{
   const [p,e,m,a,r,s,l,lock]=await Promise.all([policyRef,ref('aiMarkingEntitlements',uid),ref('members',uid),ref('aiMarkingApprovals',qid),rr,sr,lr,pr].map(v=>tx.get(v)));
   const raw=data(p);let policy;try{policy=quotaPolicy(raw||{})}catch{return {allowed:false,reason:'invalid-policy'}}
   const ent=data(e),approval=data(a);if(!raw||policy.enabled!==true||raw.halted!==false||raw.providerApproved!==true||!policy.siteMonthlyMicros||!policy.maxRequestMicros)return {allowed:false,reason:'disabled'};
   if(!validEntitlement(ent,uid,at)||ent.plan!==request.plan||ent.version!==request.entitlementVersion||!approval||approval.status!=='server-approved'||approval.revoked!==false||approval.rubricVersion!==request.rubricVersion||approval.sourceRevision!==request.sourceRevision||!canStudyWritten(data(m),course(approval.rubric),approval.rubric.year))return {allowed:false,reason:'authorization-changed'};
   if(r.exists)return {allowed:false,reason:'duplicate-request'};
   const site=counters(s),learner=counters(l),pending=data(lock)?.pending??0,cost=request.quote.maxCostMicros;
   if(!whole(pending)||pending>=policy.maxPendingPerLearner||learner.attempts>=plans[ent.plan]||cost>policy.maxRequestMicros||site.chargedMicros+site.reservedMicros+cost>policy.siteMonthlyMicros)return {allowed:false,reason:'allowance-or-budget'};
   const increment=x=>({...x,attempts:x.attempts+1,pending:x.pending+1,reservedMicros:x.reservedMicros+cost});
   tx.create(rr,{id:rid,uid,requestId:request.requestId,questionId:qid,rubricVersion:request.rubricVersion,sourceRevision:request.sourceRevision,month,plan:ent.plan,entitlementVersion:ent.version,quote:request.quote,maxCostMicros:cost,createdMs:at,status:'reserved'});
   tx.set(sr,increment(site));tx.set(lr,increment(learner));tx.set(pr,{pending:pending+1});
   return {allowed:true,id:rid,month,maxCostMicros:cost};
  });
 }
 async function settle({reservationId,status,actualCostMicros}){
  if(typeof reservationId!=='string'||!/^[a-f0-9]{64}$/.test(reservationId)||!['review-required','review-required-error','provider-error'].includes(status)||actualCostMicros!==null&&(!whole(actualCostMicros)||actualCostMicros>1e12))throw Error('Invalid accounting settlement.');
  const rr=ref('aiMarkingReservations',reservationId),at=now();
  return db.runTransaction(async tx=>{
   const rs=await tx.get(rr),r=data(rs);if(!r)throw Error('Reservation missing.');
   const sr=ref('aiMarkingSiteMonths',r.month),lr=ref('aiMarkingLearnerMonths',key(r.uid+'|'+r.month)),pr=ref('aiMarkingLearnerLocks',key(r.uid));
   const [p,s,l,lock]=await Promise.all([policyRef,sr,lr,pr].map(v=>tx.get(v)));const raw=data(p);
   if(r.status==='settled'){if(r.outcome!==status||r.actualCostMicros!==actualCostMicros)throw Error('Conflicting settlement.');return {status:'already-settled',halted:raw?.halted!==false,chargedMicros:r.chargedMicros}}
   const site=counters(s),learner=counters(l),pending=data(lock)?.pending;
   if(r.status!=='reserved'||!whole(r.maxCostMicros)||!whole(pending)||pending<1||at<r.createdMs||[site,learner].some(v=>v.pending<1||v.reservedMicros<r.maxCostMicros))throw Error('Invalid accounting state.');
   const charged=actualCostMicros===null?r.maxCostMicros:actualCostMicros,halted=raw?.halted!==false||charged>r.maxCostMicros;
   const decrement=x=>({...x,pending:x.pending-1,reservedMicros:x.reservedMicros-r.maxCostMicros,chargedMicros:x.chargedMicros+charged});
   tx.set(sr,decrement(site));tx.set(lr,decrement(learner));tx.set(pr,{pending:pending-1});tx.set(rr,{...r,status:'settled',outcome:status,actualCostMicros,chargedMicros:charged,settledMs:at});
   if(halted)tx.set(policyRef,{enabled:false,halted:true},{merge:true});
   return {status:'settled',halted,chargedMicros:charged};
  });
 }
 async function status(token){
  const user=await authenticate(token);if(user.role!=='owner'||!user.emailVerified)throw Error('Owner access required.');
  const month=utcMonth(now()),[p,s]=await Promise.all([get('aiMarkingConfig','policy'),get('aiMarkingSiteMonths',month)]);let policy;try{policy=quotaPolicy(p||{})}catch{policy=quotaPolicy({})}
  return {month,policyPresent:!!p,enabled:policy.enabled===true&&p?.providerApproved===true&&p?.halted===false,halted:p?.halted===true,siteMonthlyMicros:policy.siteMonthlyMicros,siteChargedMicros:whole(s?.chargedMicros)?s.chargedMicros:0,siteReservedMicros:whole(s?.reservedMicros)?s.reservedMicros:0,privateCandidates:catalogue.size};
 }
 return {authenticate,resolveEntitlement,resolveApprovedQuestion,reserve,settle,status};
}
