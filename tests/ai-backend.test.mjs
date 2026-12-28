import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {createFirestoreBackend} from '../scripts/ai-backend/store.mjs';
import {makeReviewStore} from '../scripts/ai-backend/review-store.mjs';
import {createOpenAITextProvider} from '../scripts/ai-backend/provider.mjs';
import {makeBackendHandler} from '../scripts/ai-backend/http.mjs';
import {rubrics} from '../learning-vault-assets/ai-marking-2027/pilot-rubrics.mjs';
import {makeRequest} from '../learning-vault-assets/ai-marking-2027/core.mjs';
import {moderationChecks} from '../learning-vault-assets/ai-marking-2027/moderation-core.mjs';
const r=rubrics[1],q=JSON.parse(fs.readFileSync(new URL('../'+r.bank,import.meta.url),'utf8')).find(x=>x.id===r.id),base={...r,approval:'draft-review-required',kind:'curated'},course=r.subject+' ATAR',o=globalThis.LVProgress2027.scopes.find(o=>o.year===r.year&&o.course===course),now=Date.UTC(2027,0,20);
const mapping={questionId:r.id,sourceRevision:r.sourceRevision,bank:r.bank,outcomeId:o.id,course,year:r.year,marks:r.marks},catalogue=new Map([[r.id,{base,question:q,mapping}]]);
function fixture(){
 const docs=new Map(),put=(p,v)=>docs.set(p,structuredClone(v)),snapshot=p=>({exists:docs.has(p),data:()=>structuredClone(docs.get(p))});let queue=Promise.resolve();
 const db={collection:c=>({doc:k=>({path:c+'/'+k,get:async()=>snapshot(c+'/'+k)})}),runTransaction:fn=>{const run=queue.then(async()=>{const writes=[];const tx={get:async ref=>{assert.equal(writes.length,0,'all reads before writes');return snapshot(ref.path)},set:(ref,value,opts)=>writes.push([ref.path,value,opts?.merge]),create:(ref,value)=>{assert.ok(!docs.has(ref.path));writes.push([ref.path,value,false])}};const result=await fn(tx);for(const [p,v,merge] of writes)put(p,merge?{...docs.get(p),...v}:v);return result});queue=run.catch(()=>{});return run}};
 const auth={verifyIdToken:async(token,revoked)=>{assert.equal(revoked,true);if(!['learner','owner','teacher'].includes(token))throw Error('Revoked token.');return {uid:token,email_verified:true}}};
 put('members/learner',{role:'student',status:'active',registrationVersion:2,yearGroup:r.year,subjects:[course],permissions:{}});
 put('members/teacher',{role:'teacher',status:'active',registrationVersion:2,permissions:{'rubric-moderation.html':true}});
 put('admins/owner',{enabled:true});
 put('classes/ABCDEFGH',{ownerUid:'teacher'});put('classes/ABCDEFGH/students/learner',{active:true});
 put('aiMarkingEntitlements/learner',{uid:'learner',source:'server',status:'active',plan:'free',version:'v1',validUntil:now+600000});
 const backend=createFirestoreBackend({db,auth,catalogue,now:()=>now}),reviews=makeReviewStore({db,backend,catalogue,enabled:true,now:()=>now});
 const quote={model:'test',pricingVersion:'v1',maxOutputTokens:500,maxCostMicros:5000};
 return {docs,put,db,backend,reviews,quote};
}
const checks=Object.fromEntries(moderationChecks.map(k=>[k,true]));
test('server-side owner approval and disabled policy prevent unauthorized reservations',async()=>{
 const {docs,put,backend,reviews,quote}=fixture();await assert.rejects(backend.authenticate('revoked'),/Revoked/);await assert.rejects(backend.status('learner'),/Owner/);assert.equal((await backend.status('owner')).enabled,false);
 const input={token:'owner',questionId:r.id,criteria:r.criteria,note:'Checked source.',checks,expectedVersion:0};
 await assert.rejects(reviews.approve({...input,token:'teacher'}),/owner/i);const a=await reviews.approve(input);assert.equal(a.status,'server-approved');await assert.rejects(reviews.approve(input),/changed/);
 const req={uid:'learner',plan:'free',entitlementVersion:'v1',requestId:'fixture-request-1',questionId:r.id,rubricVersion:a.rubricVersion,sourceRevision:r.sourceRevision,quote};
 assert.equal((await backend.reserve(req)).allowed,false);assert.equal((await backend.resolveApprovedQuestion(r.id,await backend.authenticate('learner'))).allowed,true);
 put('aiMarkingConfig/policy',{enabled:true,halted:false,providerApproved:true,siteMonthlyMicros:9000,maxRequestMicros:5000,maxPendingPerLearner:1});
 const results=await Promise.all([backend.reserve(req),backend.reserve(req)]);assert.equal(results.filter(x=>x.allowed).length,1);const reservation=results.find(x=>x.allowed);assert.equal((await backend.status('owner')).siteReservedMicros,5000);
 assert.equal((await backend.reserve({...req,requestId:'fixture-request-2'})).allowed,false);
 const settle={reservationId:reservation.id,status:'review-required',actualCostMicros:6000};const result=await backend.settle(settle);assert.equal(result.halted,true);assert.equal(result.chargedMicros,6000);assert.equal((await backend.settle(settle)).status,'already-settled');assert.equal((await backend.status('owner')).siteChargedMicros,6000);assert.equal((await backend.status('owner')).siteReservedMicros,0);
 assert.equal((await backend.reserve({...req,requestId:'fixture-request-3'})).allowed,false);assert.equal(docs.get('aiMarkingConfig/policy').enabled,false);
});
test('permanent evidence is transactional, class-scoped and cannot accept preview or changed approvals',async()=>{
 const {docs,put,reviews}=fixture();const a=await reviews.approve({token:'owner',questionId:r.id,criteria:r.criteria,note:'Source reviewed.',checks,expectedVersion:0});const approval=docs.get('aiMarkingApprovals/'+r.id),attempt={id:'attempt-1',studentUid:'learner',reviewerUid:'teacher',classCode:'ABCDEFGH',status:'teacher-reviewed-final',questionId:r.id,sourceRevision:r.sourceRevision,rubricVersion:a.rubricVersion,approvalId:a.approvalId,yearGroup:r.year,course,criteria:approval.rubric.criteria.map(c=>({id:c.id,awarded:c.marks,uncertain:false})),awarded:r.marks,maxMarks:r.marks,completedMs:now-1};
 put('aiMarkingFinalReviews/attempt-1',{...attempt,status:'teacher-reviewed-preview'});await assert.rejects(reviews.publish({token:'teacher',attemptId:attempt.id}),/review/i);
 put('aiMarkingFinalReviews/attempt-1',attempt);const x=await reviews.publish({token:'teacher',attemptId:attempt.id});assert.equal(x.status,'saved');assert.equal(x.masteryAwarded,false);assert.equal((await reviews.publish({token:'teacher',attemptId:attempt.id})).status,'already-saved');
 docs.delete('classes/ABCDEFGH/students/learner');await assert.rejects(reviews.publish({token:'teacher',attemptId:attempt.id}),/authorized/);
 assert.equal([...docs.keys()].filter(k=>k.startsWith('aiWrittenEvidence/')).length,1);
});
test('optional text provider uses structured output and reports cost without exposing student identity',async()=>{
 let calls=0;const req=makeRequest(r,q,'Animals and bacteria. Water and temperature.');
 const config={apiKey:'test-no-real-key',model:'test-model',pricingVersion:'v1',inputMicrosPerMillion:1000000,outputMicrosPerMillion:2000000,inputTokenCeiling:30000,maxOutputTokens:500,privacyApproved:true,fetchImpl:async(url,opts)=>{calls++;assert.equal(url,'https://api.openai.com/v1/responses');const p=JSON.parse(opts.body);assert.equal(p.store,false);assert.equal(p.max_output_tokens,500);assert.equal(p.text.format.strict,true);assert.equal(p.text.format.type,'json_schema');assert.equal(p.tools,undefined);return {ok:true,json:async()=>({status:'completed',usage:{input_tokens:20,output_tokens:10},output:[{type:'message',content:[{type:'output_text',text:'{"feedback":"Review sample."}'}]}]})}}};
 assert.throws(()=>createOpenAITextProvider({...config,privacyApproved:false}),/privacy/);const provider=createOpenAITextProvider(config),quote=await provider.quoteRequest(req);assert.equal(quote.maxCostMicros,31000);await assert.rejects(provider.quoteRequest(req,{images:[{}]}),/Vision/);assert.equal(calls,0);const x=await provider.markWithProvider(req,{quote});assert.equal(x.actualCostMicros,40);assert.equal(calls,1);
});
test('HTTP boundary rejects live requests by default, extra client scores and foreign origins',async()=>{
 const {backend,reviews}=fixture(),handler=makeBackendHandler({backend,reviews});
 async function run(body,origin='https://science-vault.github.io',token='owner'){let result;const headers={};const res={set:(k,v)=>headers[k]=v,status:n=>({json:x=>{result={n,x,headers}},send:x=>{result={n,x,headers}}})};await handler({method:'POST',body,get:k=>({origin,authorization:'Bearer '+token,'content-type':'application/json'}[k])},res);return result}
 assert.equal((await run({action:'mark',questionId:r.id,response:'sample',requestId:'fixture-request-1'})).n,503);assert.equal((await run({action:'approve',questionId:r.id,criteria:[]})).n,503);assert.equal((await run({action:'mark',awarded:100})).n,400);assert.equal((await run({action:'status'},'https://example.com')).n,403);const result=await run({action:'status'});assert.equal(result.n,200);assert.equal(result.x.liveConfigured,false);assert.equal(result.x.permanentWritesConfigured,false);assert.equal(result.headers['Cache-Control'],'no-store');
});
