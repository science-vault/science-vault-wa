// Server-only integration contract. Not a deployed endpoint. Do not import into browser.
// Production must inject real authentication, approved rubric store, atomic reservation,
// provider and audited settlement. The paid path is disabled by default.
import {createHash} from 'node:crypto';
import {makeRequest,evaluateDraft,planCaps} from '../learning-vault-assets/ai-marking-2027/core.mjs';
export function makeMarkingService({enabled=false,authenticate,resolveApprovedQuestion,reserve,markWithProvider,settle,supportsVision=false,resolveSourceImage}={}){
 if(enabled&&[authenticate,resolveApprovedQuestion,reserve,markWithProvider,settle].some(x=>typeof x!=='function'))throw Error('Live marking dependencies are incomplete.');
 return async function submit({token,questionId,response,requestId}={}){
  if(enabled!==true)throw Error('Live AI marking is disabled.');
  if(typeof token!=='string'||typeof questionId!=='string'||!/^[-a-zA-Z0-9_]{1,150}$/.test(questionId)||typeof requestId!=='string'||!/^[-a-zA-Z0-9_]{16,100}$/.test(requestId))throw Error('Invalid marking request.');
  const user=await authenticate(token);
  if(!user?.uid||user.active!==true||user.role!=='student'||!Object.hasOwn(planCaps,user.plan))throw Error('Account not eligible for AI marking.');
  const source=await resolveApprovedQuestion(questionId,user);
  if(!source||source.approved!==true||source.rubric?.id!==questionId||source.allowed!==true)throw Error('Question is not approved for AI marking.');
  const request=makeRequest(source.rubric,source.question,response);
  const images=[];
  if(request.requiresVisualInput){
   if(supportsVision!==true||typeof resolveSourceImage!=='function')throw Error('Visual marking provider is not configured. Teacher review required.');
   for(const im of request.sourceImages){const bytes=await resolveSourceImage(im.path);const expected=im.path.match(/\/([a-f0-9]{64})\.(png|jpeg|webp|gif)$/);if(!expected||!Buffer.isBuffer(bytes)||bytes.length!==im.bytes||createHash('sha256').update(bytes).digest('hex')!==expected[1])throw Error('Source figure could not be verified. Teacher review required.');images.push({mimeType:'image/'+expected[2],bytes,role:im.role,figure:im.figure});}
  }
  // reserve must be atomic and idempotent, enforce per-UID/month quota and site spend cap,
  // and reject duplicate IDs. Only a positive reservation allows the provider invocation.
  const reservation=await reserve({uid:user.uid,plan:user.plan,monthlyLimit:planCaps[user.plan],requestId,questionId,visionImageCount:images.length,visionImageBytes:images.reduce((n,x)=>n+x.bytes.length,0)});
  if(!reservation?.id||reservation.allowed!==true)throw Error('Marking quota or spending limit reached.');
  let draft;
  try{
   const result=await markWithProvider(request,{images});
   draft=evaluateDraft(request,result);
  }catch(e){
   await settle({reservationId:reservation.id,status:'review-required-error'});
   throw Error('AI marking could not be validated. Teacher review required.');
  }
  await settle({reservationId:reservation.id,status:'review-required'});
  return draft;
 }
}
