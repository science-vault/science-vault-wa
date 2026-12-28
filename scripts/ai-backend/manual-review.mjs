// Future server-side manual written submission and moderation. No AI provider is involved.
import {createHash} from 'node:crypto';
import {validateSource,makeRequest} from '../../learning-vault-assets/ai-marking-2027/core.mjs';
import {markCriteria} from '../../learning-vault-assets/marking-workflow-2027/core.mjs';
import {canStudyWritten} from './store.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex'),data=s=>s.exists?s.data():null,id=s=>typeof s==='string'&&/^[-a-zA-Z0-9_]{1,150}$/.test(s),code=s=>typeof s==='string'&&/^[A-HJ-NP-Z2-9]{8}$/.test(s);
const teacher=m=>m?.role==='teacher'&&m.status==='active'&&m.registrationVersion===2&&m.permissions?.['teacher-marking.html']!==false&&m.permissions?.['teacher-classes.html']!==false&&m.permissions?.['rubric-moderation.html']===true;
const course=r=>r.year>=11?r.subject+' ATAR':r.subject;
export function makeManualReview({db,backend,catalogue,enabled=false,now=Date.now}){
 const ref=(c,k)=>db.collection(c).doc(k),sub=(c,k)=>ref('aiMarkingClassQueues/'+c+'/submissions',k);
 const read=async(c,k)=>data(await ref(c,k).get());
 const disabled=()=>{if(enabled!==true)throw Error('Manual review service disabled.')};
 const policy=p=>p?.manualReviewApproved===true&&p?.retentionApproved===true;
 function approved(qid,a){
  const s=catalogue.get(qid);if(!s||!a||a.status!=='server-approved'||a.revoked!==false||a.questionId!==qid||a.rubricVersion!==a.rubric?.version||a.sourceRevision!==s.base.sourceRevision||a.rubric.bank!==s.base.bank||a.rubric.visuals||!validateSource(a.rubric,s.question))throw Error('Currently approved text rubric required.');
  return s
 }
 async function actor(token,role){disabled();const a=await backend.authenticate(token);if(a.role!==role||!a.active||role==='teacher'&&!a.emailVerified)throw Error('Not authorized.');return a}
 async function submit({token,classCode,questionId,requestId,response}={}){
  const a=await actor(token,'student');if(!code(classCode)||!id(questionId)||typeof requestId!=='string'||!/^[-a-zA-Z0-9_]{16,100}$/.test(requestId))throw Error('Invalid submission.');
  const attemptId=hash(a.uid+'|'+requestId),sref=sub(classCode,attemptId),lock=ref('aiMarkingManualLocks',hash(a.uid+'|'+classCode+'|'+questionId));
  return db.runTransaction(async tx=>{
   const get=async(c,k)=>data(await tx.get(ref(c,k)));
   const [cfg,room,m,roster,ap,prior,pending]=await Promise.all([get('aiMarkingConfig','policy'),get('classes',classCode),get('members',a.uid),get('classes/'+classCode+'/students',a.uid),get('aiMarkingApprovals',questionId),tx.get(sref).then(data),tx.get(lock).then(data)]);
   if(!policy(cfg)||!id(room?.ownerUid)||!roster||!teacher(await get('members',room.ownerUid)))throw Error('Class or manual review not authorized.');
   const source=approved(questionId,ap),r=ap.rubric;if(!canStudyWritten(m,course(r),r.year))throw Error('Subject not authorized.');
   const req=makeRequest(r,source.question,response);
   if(prior||pending)throw Error('An existing or pending response already exists.');
   const record={id:attemptId,classCode,questionId,studentUid:a.uid,reviewerUid:room.ownerUid,yearGroup:r.year,course:course(r),approvalId:ap.id,rubricVersion:r.version,sourceRevision:r.sourceRevision,submittedMs:now(),status:'pending-review',response:req.response};
   tx.create(sref,record);tx.create(lock,{attemptId});return {attemptId,status:record.status};
  })
 }
 async function finalize({token,classCode,attemptId,awards,feedback,reviewNote}={}){
  const a=await actor(token,'teacher');if(!code(classCode)||!id(attemptId))throw Error('Invalid review.');
  const sref=sub(classCode,attemptId),finalRef=ref('aiMarkingFinalReviews',attemptId),audit=ref('aiMarkingReviewAudit',attemptId);
  return db.runTransaction(async tx=>{
   const get=async(c,k)=>data(await tx.get(ref(c,k)));
   const [cfg,room,t,s,prior,event]=await Promise.all([get('aiMarkingConfig','policy'),get('classes',classCode),get('members',a.uid),tx.get(sref).then(data),tx.get(finalRef).then(data),tx.get(audit).then(data)]);
   if(!policy(cfg)||room?.ownerUid!==a.uid||!teacher(t)||!s||s.reviewerUid!==a.uid||s.classCode!==classCode||s.status!=='pending-review'||prior||event)throw Error('Pending review not authorized.');
   const lock=ref('aiMarkingManualLocks',hash(s.studentUid+'|'+classCode+'|'+s.questionId));
   const [m,roster,ap,l]=await Promise.all([get('members',s.studentUid),get('classes/'+classCode+'/students',s.studentUid),get('aiMarkingApprovals',s.questionId),tx.get(lock).then(data)]);
   const source=approved(s.questionId,ap),r=ap.rubric;
   if(!roster||!canStudyWritten(m,course(r),r.year)||s.approvalId!==ap.id||s.rubricVersion!==r.version||s.sourceRevision!==r.sourceRevision||l?.attemptId!==attemptId||!source)throw Error('Approval or enrolment changed; review paused.');
   const result=markCriteria(r.criteria,awards,feedback,reviewNote),completedMs=now();if(completedMs<s.submittedMs)throw Error('Invalid review time.');
   const {response,...summary}=s;const final={...summary,...result,status:'teacher-reviewed-final',completedMs,method:'manual'};
   // Final review schema intentionally matches the verified evidence publisher. No automatic mastery update.
   tx.create(finalRef,final);tx.create(audit,{attemptId,classCode,questionId:s.questionId,reviewerUid:a.uid,approvalId:s.approvalId,rubricVersion:s.rubricVersion,awarded:result.awarded,maxMarks:result.maxMarks,completedMs,method:'manual'});
   tx.set(sref,{...summary,status:'teacher-reviewed-final',completedMs});tx.delete(lock);
   return {attemptId,status:final.status,awarded:final.awarded,maxMarks:final.maxMarks,adaptiveLevelChanged:false};
  })
 }
 async function queue({token,classCode}={}){
  const a=await actor(token,'teacher');if(!code(classCode))throw Error('Invalid class.');
  const [cfg,room,t]=await Promise.all([read('aiMarkingConfig','policy'),read('classes',classCode),read('members',a.uid)]);
  if(!policy(cfg)||room?.ownerUid!==a.uid||!teacher(t))throw Error('Queue not authorized.');
  // Bounded query; indexes for status + ordering and retention/reconciliation are future deployment work.
  const snap=await db.collection('aiMarkingClassQueues/'+classCode+'/submissions').where('status','==','pending-review').limit(50).get(),rows=[];
  for(const d of snap.docs){const s=d.data();if(s.classCode!==classCode||s.reviewerUid!==a.uid||!id(s.studentUid))continue;const [m,roster,ap]=await Promise.all([read('members',s.studentUid),read('classes/'+classCode+'/students',s.studentUid),read('aiMarkingApprovals',s.questionId)]);try{const source=approved(s.questionId,ap),r=ap.rubric;if(!roster||!canStudyWritten(m,course(r),r.year)||s.approvalId!==ap.id||s.rubricVersion!==r.version)continue;const req=makeRequest(r,source.question,s.response);rows.push({...s,question:req.question,criteria:req.criteria})}catch{}}
  if((await read('classes',classCode))?.ownerUid!==a.uid||!teacher(await read('members',a.uid))||!policy(await read('aiMarkingConfig','policy')))throw Error('Queue access changed.');
  return {rows,capped:snap.size===50};
 }
 async function feedbackFor({token,attemptId}={}){
  const a=await actor(token,'student');if(!id(attemptId))throw Error('Invalid attempt.');
  const [cfg,s,m]=await Promise.all([read('aiMarkingConfig','policy'),read('aiMarkingFinalReviews',attemptId),read('members',a.uid)]);
  if(!policy(cfg)||s?.studentUid!==a.uid||s.status!=='teacher-reviewed-final'||!canStudyWritten(m,s.course,s.yearGroup))throw Error('Feedback not available.');
  return {attemptId,questionId:s.questionId,course:s.course,yearGroup:s.yearGroup,awarded:s.awarded,maxMarks:s.maxMarks,criteria:s.criteria,feedback:s.feedback,completedMs:s.completedMs,adaptiveLevelChanged:false};
 }
 return {submit,finalize,queue,feedbackFor};
}
