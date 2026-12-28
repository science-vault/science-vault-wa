// Server-only future integration. No deployment, database adapter, credentials or live writes.
import {validateSource} from '../learning-vault-assets/ai-marking-2027/core.mjs';
import {validMapping,evidenceRow} from '../learning-vault-assets/ai-marking-2027/mastery-core.mjs';
const id=v=>typeof v==='string'&&/^[-a-zA-Z0-9_]{1,150}$/.test(v);
export function makeWrittenEvidenceService({enabled=false,authenticate,resolveFinalReview,authorize,commitEvidence,now=Date.now}={}){
 if(enabled===true&&[authenticate,resolveFinalReview,authorize,commitEvidence,now].some(f=>typeof f!=='function'))throw Error('Verified evidence dependencies incomplete.');
 return async function publish({token,attemptId}={}){
  if(enabled!==true)throw Error('Verified written-evidence saving is disabled.');
  if(typeof token!=='string'||!id(attemptId))throw Error('Invalid evidence request.');
  const actor=await authenticate(token);
  if(!actor?.uid||actor.active!==true||actor.emailVerified!==true||!['teacher','owner'].includes(actor.role))throw Error('Verified moderator required.');
  // Resolve all marks, question data, source mapping and approval on the server, never from the client.
  const data=await resolveFinalReview(attemptId);
  if(!data||data.attempt?.id!==attemptId||!id(data.attempt.studentUid)||data.attempt.status!=='teacher-reviewed-final'||!id(data.attempt.reviewerUid)||!id(data.approval?.id)||data.approval.status!=='server-approved'||data.approval.rubricVersion!==data.rubric?.version||data.approval.questionId!==data.rubric?.id||data.approval.sourceRevision!==data.rubric?.sourceRevision||data.approval.revoked!==false)throw Error('Final verified review and current server approval required.');
  const {attempt,rubric,question,mapping}=data;
  if(!validateSource(rubric,question)||!validMapping(mapping)||mapping.questionId!==rubric.id||mapping.sourceRevision!==rubric.sourceRevision||mapping.bank!==rubric.bank||mapping.year!==rubric.year||mapping.marks!==rubric.marks||mapping.course!==(rubric.year>=11?rubric.subject+' ATAR':rubric.subject)||attempt.questionId!==rubric.id||attempt.rubricVersion!==rubric.version||attempt.approvalId!==data.approval.id||attempt.sourceRevision!==rubric.sourceRevision||attempt.yearGroup!==mapping.year||attempt.course!==mapping.course)throw Error('Source, approved rubric or curriculum mapping mismatch.');
  if(!Array.isArray(attempt.criteria)||attempt.criteria.length!==rubric.criteria.length||new Set(attempt.criteria.map(c=>c?.id)).size!==rubric.criteria.length)throw Error('Final criterion marks are incomplete.');
  let awarded=0;for(const c of rubric.criteria){const v=attempt.criteria.find(x=>x?.id===c.id);if(!v||!Number.isInteger(v.awarded)||v.awarded<0||v.awarded>c.marks||v.uncertain!==false)throw Error('Unresolved or invalid criterion marks.');awarded+=v.awarded}
  if(attempt.awarded!==awarded||attempt.maxMarks!==rubric.marks||!Number.isSafeInteger(attempt.completedMs)||attempt.completedMs<1||attempt.completedMs>now())throw Error('Invalid final score or completion time.');
  // authorize must check current class/learner membership, approved subject, reviewer permission
  // and that the review is not withdrawn. commitEvidence must atomically recheck approval and review
  // versions, deduplicate by learner + attempt ID, and store a dedicated evidence record, not a testlet.
  if(await authorize({actor,studentUid:attempt.studentUid,reviewerUid:attempt.reviewerUid,course:mapping.course,year:mapping.year,attemptId})!==true)throw Error('Not authorized to publish this learner evidence.');
  const row=evidenceRow({mapping,attemptId,awarded,completedMs:attempt.completedMs,rubricVersion:rubric.version,mode:'verified-server-review'});
  const receipt=await commitEvidence({studentUid:attempt.studentUid,approvalId:data.approval.id,reviewerUid:attempt.reviewerUid,row});
  if(!receipt||!['saved','already-saved'].includes(receipt.status))throw Error('Evidence could not be committed.');
  return {status:receipt.status,attemptId,outcomeId:row.outcomeId,masteryAwarded:false,adaptiveLevelChanged:false};
 }
}
