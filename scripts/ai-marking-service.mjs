// Server-only integration contract. Not a deployed endpoint. Do not import into browser.
// Production must inject real authentication, approved rubric store, atomic reservation,
// provider and audited settlement. The paid path is disabled by default.
import {createHash} from 'node:crypto';
import {validEntitlement,validQuote} from '../learning-vault-assets/ai-marking-2027/quota-core.mjs';
import {makeRequest,evaluateDraft,planCaps} from '../learning-vault-assets/ai-marking-2027/core.mjs';
export function makeMarkingService({enabled=false,authenticate,resolveEntitlement,resolveApprovedQuestion,quoteRequest,reserve,markWithProvider,settle,supportsVision=false,resolveSourceImage,now=Date.now}={}){
 if(enabled&&[authenticate,resolveEntitlement,resolveApprovedQuestion,quoteRequest,reserve,markWithProvider,settle,now].some(x=>typeof x!=='function'))throw Error('Live marking dependencies are incomplete.');
 return async function submit({token,questionId,response,requestId}={}){
  if(enabled!==true)throw Error('Live AI marking is disabled.');
  if(typeof token!=='string'||typeof questionId!=='string'||!/^[-a-zA-Z0-9_]{1,150}$/.test(questionId)||typeof requestId!=='string'||!/^[-a-zA-Z0-9_]{16,100}$/.test(requestId))throw Error('Invalid marking request.');
  const user=await authenticate(token);
  if(!user?.uid||user.active!==true||user.role!=='student')throw Error('Account not eligible for AI marking.');
  const entitlement=await resolveEntitlement(user.uid);if(!validEntitlement(entitlement,user.uid,now()))throw Error('Account not eligible for AI marking.');
  const source=await resolveApprovedQuestion(questionId,user);
  if(!source||source.approved!==true||source.rubric?.id!==questionId||source.allowed!==true)throw Error('Question is not approved for AI marking.');
  const request=makeRequest(source.rubric,source.question,response);
  const images=[];
  if(request.requiresVisualInput){
   if(supportsVision!==true||typeof resolveSourceImage!=='function')throw Error('Visual marking provider is not configured. Teacher review required.');
   for(const im of request.sourceImages){const bytes=await resolveSourceImage(im.path);const expected=im.path.match(/\/([a-f0-9]{64})\.(png|jpeg|webp|gif)$/);if(!expected||!Buffer.isBuffer(bytes)||bytes.length!==im.bytes||createHash('sha256').update(bytes).digest('hex')!==expected[1])throw Error('Source figure could not be verified. Teacher review required.');images.push({mimeType:'image/'+expected[2],bytes,role:im.role,figure:im.figure});}
  }
  // quoteRequest must conservatively price the entire provider call, including images,
  // reasoning and configured maximum output. Provider adapter must enforce the same bound.
  const quote=await quoteRequest(request,{images});if(!validQuote(quote))throw Error('Provider cost ceiling unavailable.');
  const reservation=await reserve({uid:user.uid,plan:entitlement.plan,entitlementVersion:entitlement.version,monthlyLimit:planCaps[entitlement.plan],requestId,questionId,rubricVersion:source.rubric.version,sourceRevision:source.rubric.sourceRevision,quote,visionImageCount:images.length,visionImageBytes:images.reduce((n,x)=>n+x.bytes.length,0)});
  if(!reservation?.id||reservation.allowed!==true||reservation.maxCostMicros!==quote.maxCostMicros)throw Error('Marking quota or spending limit reached.');
  let draft,actualCostMicros=null,status='provider-error',providerFailed=false;
  try{
   // No automatic provider retries; only a new authorized reservation permits another call.
   const envelope=await markWithProvider(request,{images,quote,reservationId:reservation.id});
   actualCostMicros=Number.isSafeInteger(envelope?.actualCostMicros)&&envelope.actualCostMicros>=0&&envelope.actualCostMicros<=1e12?envelope.actualCostMicros:null;
   status='review-required-error';
   draft=evaluateDraft(request,envelope?.result);status='review-required';
  }catch(e){providerFailed=true}
  // Always settle; an unknown cost retains the entire reservation. A provider overrun halts
  // further reservations in the reference ledger. Never issue a result after accounting fails.
  const receipt=await settle({reservationId:reservation.id,status,actualCostMicros});
  if(!receipt||!['settled','already-settled'].includes(receipt.status)||receipt.halted===true||actualCostMicros!==null&&actualCostMicros>quote.maxCostMicros)throw Error('AI marking paused for spending review.');
  if(providerFailed)throw Error('AI marking could not be validated. Teacher review required.');
  return draft;
 }
}
