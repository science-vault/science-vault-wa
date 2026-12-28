// Moderation packets are portable review records, never server authorization.
import {validateSource,validateRubric,sourceRevision,sourceBank,sourcePrompt,sourceText,visualSource,visualAnswer,requiresDrawing} from './core.mjs';
import {canOpenPage} from '../../access-policy.mjs';
const text=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.length<=n;
const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const states=['recommended','changes-requested','rejected','approved-for-pilot'];
export const moderationChecks=Object.freeze(['source','allocation','fairness','visuals']);
export function moderationRole(state){if(!canOpenPage(state,{id:'rubric-moderation.html'}))return null;return state.admin===true?'owner':'teacher'}
export function moderationRows(catalogue){const rows=[...(catalogue?.records||[]),...(catalogue?.allocationDrafts||[])],seen=new Set();return rows.filter(r=>{if(!r||seen.has(r.id)||!/^practice-studio-[a-z0-9-]+\.json$/.test(r.bank)||!integer(r.marks,1,20)||!['draft-review-required','allocation-required'].includes(r.approval))return false;seen.add(r.id);return true})}
export function sourceMatches(base,q){
 return !!(base&&q&&q.id===base.id&&q.year===base.year&&q.subject===base.subject&&q.marks===base.marks&&sourceBank(q)===base.bank&&q.sourceKeyFile===base.sourceKey&&sourceRevision(q)===base.sourceRevision&&q.markingMode==='manual'&&!q.options?.length&&!q.scsa?.optional&&!q.scsa?.foundation&&!q.typedAnswers?.fullQuestion&&(base.approval==='allocation-required'? !q.figures&&!!sourcePrompt(q)&&!!sourceText(q.answerHtml,{tables:true}) :validateSource(base,q)));
}
export function reviewMaterial(base,q){
 if(!sourceMatches(base,q))throw Error('Original question or answer guide changed. Rebuild the source catalogue.');
 const prompt=base.visuals?visualSource(q).prompt:sourcePrompt(q)||q.text;
 if(!prompt||requiresDrawing.test(prompt))throw Error('Question requires dedicated drawing or practical moderation.');
 const key=base.visuals?visualAnswer(q,visualSource(q).refs,base.keyVisuals||[]):q.answerHtml;
 const guide=sourceText(key,{tables:true});
 if(!guide)throw Error('Source guide cannot be safely displayed. Dedicated moderation required.');
 return {prompt,guide};
}
export function draftRubric(base,q,criteria,revision){
 if(!sourceMatches(base,q))throw Error('Source revision does not match.');
 if(!integer(revision,1,9999)||!Array.isArray(criteria)||!criteria.length||criteria.length>20)throw Error('Enter valid criterion rows.');
 const candidate={id:base.id,version:base.version+revision,year:base.year,subject:base.subject,bank:base.bank,sourceKey:base.sourceKey,sourceRevision:base.sourceRevision,marks:base.marks,format:base.format||'extended-points',...(base.visuals?{visuals:base.visuals}:{}),...(base.keyVisuals?{keyVisuals:base.keyVisuals}:{}),criteria:criteria.map((c,i)=>({id:'criterion'+(i+1),description:typeof c?.description==='string'?c.description.trim():'',marks:c?.marks})),approval:'draft-review-required',kind:'moderated-draft'};
 if(!validateRubric(candidate)||!validateSource(candidate,q))throw Error('Every criterion needs a description and positive whole marks. Total must equal '+base.marks+'.');
 return candidate;
}
export function makeDecision({state,base,q,criteria,revision,status,note,checks,figuresReady}){
 const role=moderationRole(state);
 if(!role)throw Error('Moderation access required.');
 if(!states.includes(status)||status==='approved-for-pilot'&&role!=='owner'||status==='recommended'&&role!=='teacher')throw Error('Decision is not available to your role.');
 if(!text(note,1500))throw Error('Enter a moderation note.');
 reviewMaterial(base,q);
 const complete=status==='approved-for-pilot'||status==='recommended';
 if(complete&&(!figuresReady||!moderationChecks.every(k=>checks?.[k]===true)))throw Error('Review every checklist item and load all original figures first.');
 const rubric=complete?draftRubric(base,q,criteria,revision):null;
 if(!integer(revision,1,9999))throw Error('Invalid review revision.');
 return {questionId:base.id,sourceRevision:base.sourceRevision,bank:base.bank,revision,status,role,note:note.trim(),checks:Object.fromEntries(moderationChecks.map(k=>[k,checks?.[k]===true])),rubric,recordedAt:new Date().toISOString(),liveMarking:false,adaptiveEligible:false};
}
export function exportPacket(decisions){if(!Array.isArray(decisions)||decisions.length>500)throw Error('Export at most 500 decisions at a time.');return {schema:'lv-rubric-moderation-v1',decisions,liveMarking:false,adaptiveEligible:false}}
export function parsePacket(raw){
 if(typeof raw!=='string'||raw.length>12*1024*1024)throw Error('Review packet is too large.');
 let packet;try{packet=JSON.parse(raw)}catch{throw Error('Invalid review packet JSON.')}
 if(packet?.schema!=='lv-rubric-moderation-v1'||!Array.isArray(packet.decisions)||packet.decisions.length>500)throw Error('Unsupported review packet.');
 const seen=new Set(),entries=[];
 for(const d of packet.decisions){
  if(!d||!text(d.questionId,150)||!/^([a-f0-9]{8})$/.test(d.sourceRevision)||!/^practice-studio-[a-z0-9-]+\.json$/.test(d.bank)||!integer(d.revision,1,9999)||!states.includes(d.status)||!text(d.note,1500)||seen.has(d.questionId))throw Error('Malformed or duplicate review decision.');
  const criteria=d.rubric===null?null:d.rubric?.criteria;
  if(criteria!==null&&(!Array.isArray(criteria)||criteria.length>20||!criteria.length||criteria.some(c=>!text(c?.description,5000)||!integer(c.marks,1,20))))throw Error('Malformed imported criteria.');
  seen.add(d.questionId);entries.push({questionId:d.questionId,sourceRevision:d.sourceRevision,bank:d.bank,revision:d.revision,reportedStatus:d.status,note:d.note,criteria:criteria?.map(c=>({description:c.description,marks:c.marks}))||null,verification:'unverified-import',liveMarking:false,adaptiveEligible:false});
 }
 return entries;
}
export function importCriteria(entry,base,q){
 if(!entry||entry.verification!=='unverified-import'||entry.questionId!==base.id||entry.sourceRevision!==base.sourceRevision||entry.bank!==base.bank||!sourceMatches(base,q))throw Error('Imported review does not match the current source.');
 if(!entry.criteria)return null;
 return draftRubric(base,q,entry.criteria,entry.revision).criteria;
}
