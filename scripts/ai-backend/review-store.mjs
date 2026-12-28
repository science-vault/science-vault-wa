// Permanent, source-linked owner approvals and verified evidence. No browser writes.
import {createHash} from 'node:crypto';
import {draftRubric,sourceMatches,moderationChecks} from '../../learning-vault-assets/ai-marking-2027/moderation-core.mjs';
import {canStudyWritten} from './store.mjs';
import {makeWrittenEvidenceService} from '../written-evidence-service.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex'),data=s=>s.exists?s.data():null;
const id=s=>typeof s==='string'&&/^[-a-zA-Z0-9_]{1,150}$/.test(s);
export function makeReviewStore({db,backend,catalogue,enabled=false,now=Date.now}){
 const ref=(c,k)=>db.collection(c).doc(k),read=async(c,k)=>data(await ref(c,k).get());
 async function approve({token,questionId,criteria,note,checks,expectedVersion=0}={}){
  if(!enabled)throw Error('Permanent moderation is disabled.');
  const actor=await backend.authenticate(token);if(actor.role!=='owner'||!actor.emailVerified||!id(questionId)||typeof note!=='string'||!note.trim()||note.length>1500||!moderationChecks.every(k=>checks?.[k]===true))throw Error('Verified owner review required.');
  const source=catalogue.get(questionId);if(!source||!sourceMatches(source.base,source.question))throw Error('Source candidate unavailable.');
  const ar=ref('aiMarkingApprovals',questionId),owner=ref('admins',actor.uid);
  return db.runTransaction(async tx=>{
   const [a,o]=await Promise.all([tx.get(ar),tx.get(owner)]);if(data(o)?.enabled!==true)throw Error('Owner permission changed.');
   const prior=data(a),version=prior?.rubricVersion||0;if(version!==expectedVersion)throw Error('Approval changed; reload before reviewing.');
   const revision=Math.max(1,version+1-source.base.version),rubric=draftRubric(source.base,source.question,criteria,revision);
   const approval={id:hash(questionId+'|'+rubric.version+'|'+rubric.sourceRevision),questionId,sourceRevision:rubric.sourceRevision,rubricVersion:rubric.version,rubric,status:'server-approved',revoked:false,reviewerUid:actor.uid,reviewNote:note.trim(),approvedMs:now()};
   tx.set(ar,approval);return {questionId,approvalId:approval.id,rubricVersion:rubric.version,status:approval.status,liveMarking:false};
  });
 }
 async function resolveFinalReview(attemptId){const a=await read('aiMarkingFinalReviews',attemptId);if(!a||!id(a.questionId))return null;const source=catalogue.get(a.questionId),approval=await read('aiMarkingApprovals',a.questionId);if(!source||!approval)return null;return {attempt:a,approval,rubric:approval.rubric,question:source.question,mapping:source.mapping}}
 async function authorized(actor,studentUid,reviewerUid,course,year,classCode,reader=read){
  if(!id(studentUid)||!id(reviewerUid)||!/^[A-HJ-NP-Z2-9]{8}$/.test(classCode||''))return false;
  const [m,t,room,roster,admin]=await Promise.all([reader('members',studentUid),reader('members',reviewerUid),reader('classes',classCode),reader('classes/'+classCode+'/students',studentUid),reader('admins',actor.uid)]);
  return canStudyWritten(m,course,year)&&t?.role==='teacher'&&t.status==='active'&&t.registrationVersion===2&&t.permissions?.['rubric-moderation.html']===true&&t.permissions?.['teacher-classes.html']!==false&&room?.ownerUid===reviewerUid&&!!roster&&(actor.role==='owner'&&actor.emailVerified&&admin?.enabled===true||actor.role==='teacher'&&actor.emailVerified&&actor.uid===reviewerUid);
 }
 const publish=async ({token,attemptId}={})=>{
  if(!enabled)throw Error('Permanent evidence saving is disabled.');
  const actor=await backend.authenticate(token);
  const service=makeWrittenEvidenceService({enabled:true,authenticate:async()=>actor,resolveFinalReview,now,authorize:async p=>{const a=await read('aiMarkingFinalReviews',attemptId);return !!a&&await authorized(actor,p.studentUid,p.reviewerUid,p.course,p.year,a.classCode)},commitEvidence:async ({studentUid,approvalId,reviewerUid,row})=>db.runTransaction(async tx=>{
   const readTx=async(c,k)=>data(await tx.get(ref(c,k)));
   const [attempt,approval,existing]=await Promise.all([readTx('aiMarkingFinalReviews',attemptId),readTx('aiMarkingApprovals',row.questionId),readTx('aiWrittenEvidence',hash(studentUid+'|'+attemptId))]);
   if(!attempt||attempt.status!=='teacher-reviewed-final'||attempt.studentUid!==studentUid||attempt.reviewerUid!==reviewerUid||attempt.approvalId!==approvalId||attempt.rubricVersion!==row.rubricVersion||attempt.sourceRevision!==row.sourceRevision||attempt.awarded!==row.awarded||attempt.completedMs!==row.completedMs||!approval||approval.id!==approvalId||approval.revoked!==false||approval.status!=='server-approved'||approval.rubricVersion!==row.rubricVersion||!await authorized(actor,studentUid,reviewerUid,row.course,row.year,attempt.classCode,readTx))throw Error('Final review authorization changed.');
   // Recheck all criterion-level awards against the current approved rubric in the transaction.
   const cs=approval.rubric?.criteria;if(!Array.isArray(cs)||!Array.isArray(attempt.criteria)||attempt.criteria.length!==cs.length||new Set(attempt.criteria.map(c=>c.id)).size!==cs.length||cs.some(c=>{const v=attempt.criteria.find(x=>x.id===c.id);return !v||v.uncertain!==false||!Number.isInteger(v.awarded)||v.awarded<0||v.awarded>c.marks})||attempt.criteria.reduce((n,c)=>n+c.awarded,0)!==row.awarded)throw Error('Final criterion marks changed.');
   if(existing){if(existing.approvalId!==approvalId||existing.awarded!==row.awarded||existing.sourceRevision!==row.sourceRevision||existing.rubricVersion!==row.rubricVersion)throw Error('Conflicting evidence publication.');return {status:'already-saved'}}
   tx.create(ref('aiWrittenEvidence',hash(studentUid+'|'+attemptId)),{studentUid,reviewerUid,approvalId,...row,publishedMs:now()});return {status:'saved'};
  })});
  return service({token,attemptId});
 };
 return {approve,publish};
}
