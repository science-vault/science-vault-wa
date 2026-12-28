import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {createFirestoreBackend} from '../scripts/ai-backend/store.mjs';
import {makeReviewStore} from '../scripts/ai-backend/review-store.mjs';
import {rubrics} from '../learning-vault-assets/ai-marking-2027/pilot-rubrics.mjs';
import {moderationChecks} from '../learning-vault-assets/ai-marking-2027/moderation-core.mjs';
const r=rubrics[1],q=JSON.parse(fs.readFileSync(new URL('../'+r.bank,import.meta.url),'utf8')).find(x=>x.id===r.id),base={...r,approval:'draft-review-required',kind:'curated'},course=r.subject+' ATAR',o=globalThis.LVProgress2027.scopes.find(o=>o.year===r.year&&o.course===course),now=Date.UTC(2027,0,20);
const mapping={questionId:r.id,sourceRevision:r.sourceRevision,bank:r.bank,outcomeId:o.id,course,year:r.year,marks:r.marks},catalogue=new Map([[r.id,{base,question:q,mapping}]]);
function fixture(){
 const docs=new Map(),put=(p,v)=>docs.set(p,structuredClone(v)),snapshot=p=>({exists:docs.has(p),data:()=>structuredClone(docs.get(p))});let queue=Promise.resolve();
 const db={collection:c=>({doc:k=>({path:c+'/'+k,get:async()=>snapshot(c+'/'+k)}),where:(field,op,value)=>({limit:n=>({get:async()=>{const ds=[...docs.entries()].filter(([k,v])=>k.startsWith(c+'/')&&k.slice(c.length+1).indexOf('/')===-1&&v[field]===value).slice(0,n).map(([k])=>snapshot(k));return {docs:ds,size:ds.length}}})})}),runTransaction:fn=>{const run=queue.then(async()=>{const writes=[];const tx={get:async ref=>{assert.equal(writes.length,0,'all reads before writes');return snapshot(ref.path)},set:(ref,value,opts)=>writes.push([ref.path,value,opts?.merge]),create:(ref,value)=>{assert.ok(!docs.has(ref.path));writes.push([ref.path,value,false])},delete:ref=>writes.push([ref.path,null,false])};const result=await fn(tx);for(const [p,v,merge] of writes){if(v===null)docs.delete(p);else put(p,merge?{...docs.get(p),...v}:v)}return result});queue=run.catch(()=>{});return run}};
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
import {makeManualReview} from '../scripts/ai-backend/manual-review.mjs';
import {markCriteria,decision,sampleQueue} from '../learning-vault-assets/marking-workflow-2027/core.mjs';
import {buildRevision,session,routes} from '../learning-vault-assets/revision-plan-2027/core.mjs';
import {priorityScopes} from '../learning-vault-assets/interventions-2027/core.mjs';
import {adaptiveSample} from '../learning-vault-assets/ai-marking-2027/mastery-core.mjs';
import {canOpenPage} from '../access-policy.mjs';
const A=globalThis.LVProgress2027;
test('sample marking accepts bounded complete criterion decisions only and never changes mastery',()=>{
 const a=sampleQueue(now)[0],awards=a.rubric.map(c=>({id:c.id,awarded:c.marks}));
 assert.throws(()=>decision(a,awards.slice(1),'Feedback','Note',now));assert.throws(()=>markCriteria(a.rubric,awards.map(c=>({...c,awarded:20})),'Feedback','Note'));assert.throws(()=>markCriteria(a.rubric,awards,'','Note'));
 const d=decision(a,awards,'Clear feedback.','Checked independently.',now);assert.equal(d.awarded,3);assert.equal(d.status,'sample-reviewed');assert.equal(d.adaptiveEligible,false);assert.throws(()=>decision({...a,status:d.status},awards,'Feedback','Note',now));
});
test('manual submit/finalize is fail-closed, roster scoped, version-bound, audit-once and publishes separate evidence',async()=>{
 const {db,backend,reviews,docs,put}=fixture(),service=makeManualReview({db,backend,catalogue,enabled:true,now:()=>now});
 const args={token:'learner',classCode:'ABCDEFGH',questionId:r.id,requestId:'manual-request-00001',response:'Animals and bacteria. Water and temperature.'};
 await assert.rejects(makeManualReview({db,backend,catalogue}).submit(args),/disabled/);
 await assert.rejects(service.submit(args));
 const approval=await reviews.approve({token:'owner',questionId:r.id,criteria:r.criteria,note:'Source checked.',checks,expectedVersion:0});
 put('aiMarkingConfig/policy',{manualReviewApproved:true,retentionApproved:true});
 await assert.rejects(service.submit({...args,token:'teacher'}),/authorized/);
 const res=await Promise.allSettled([service.submit(args),service.submit(args)]);assert.equal(res.filter(x=>x.status==='fulfilled').length,1);
 const attemptId=res.find(x=>x.status==='fulfilled').value.attemptId,params={token:'teacher',classCode:args.classCode,attemptId,awards:docs.get('aiMarkingApprovals/'+r.id).rubric.criteria.map(c=>({id:c.id,awarded:c.marks})),feedback:'Well explained.',reviewNote:'Source checked.'};
 const queued=await service.queue({token:'teacher',classCode:args.classCode});assert.equal(queued.rows.length,1);assert.equal(queued.rows[0].id,attemptId);await assert.rejects(service.queue({token:'learner',classCode:args.classCode}));await assert.rejects(service.finalize({...params,token:'learner'}),/authorized/);
 await assert.rejects(service.finalize({...params,awards:params.awards.map(c=>({...c,awarded:99}))}));
 docs.delete('classes/ABCDEFGH/students/learner');await assert.rejects(service.finalize(params),/changed/);put('classes/ABCDEFGH/students/learner',{studentUid:'learner'});
 const final=await service.finalize(params);assert.equal(final.awarded,r.marks);assert.equal(final.adaptiveLevelChanged,false);await assert.rejects(service.finalize(params));assert.equal([...docs.keys()].filter(k=>k.startsWith('aiMarkingReviewAudit/')).length,1);assert.equal(docs.get('aiMarkingFinalReviews/'+attemptId).rubricVersion,approval.rubricVersion);assert.equal(docs.get('aiMarkingClassQueues/ABCDEFGH/submissions/'+attemptId).response,undefined);
 await assert.rejects(service.feedbackFor({token:'teacher',attemptId}));assert.equal((await service.feedbackFor({token:'learner',attemptId})).feedback,'Well explained.');assert.equal([...docs.keys()].filter(k=>k.startsWith('aiWrittenEvidence/')).length,0);
 assert.equal((await reviews.publish({token:'teacher',attemptId})).status,'saved');
});
test('student revision validates scopes and summaries; missing, stale and repeated evidence are not mastery',()=>{
 const [x,y,z,w]=A.scopes.filter(o=>o.year===7).slice(0,4);
 const low=adaptiveSample(x.id,[0,1,0],now-100),old=adaptiveSample(y.id,[3,3,3],now-45*86400000),repeated={...adaptiveSample(z.id,[3,3,3],now-200),repeatCount:2};
 const invalid={...low,correct:9},outside=adaptiveSample(A.scopes.find(o=>o.year===8).id,[0,0,0],now-500);
 const plan=buildRevision(A,[low,low,invalid,old,repeated,outside],[x,y,z,w],{now});assert.equal(plan.observed,3);assert.equal(plan.priority,1);assert.equal(plan.fresh,2);assert.equal(plan.unseen,1);assert.equal(plan.rows[0].scope.id,x.id);assert.equal(plan.rows[0].attempts,1);assert.equal(plan.masteryAwarded,false);
 const small=session(plan.rows,15);assert.equal(small.chosen[0].scope.id,x.id);assert.equal(small.partial,true);assert.equal(small.minutes,15);assert.ok(routes(x).written.includes(encodeURIComponent(x.id)));
});
test('class priority ranks only validated shared results of current roster learners',()=>{
 const [x,y]=A.scopes.filter(o=>o.year===7).slice(0,2);const students=[{studentUid:'a',yearGroup:7},{studentUid:'b',yearGroup:7}];
 const attempt={...adaptiveSample(x.id,[0,0,0],now-1000),studentUid:'a'},out={...adaptiveSample(y.id,[0,0,0],now-2000),studentUid:'outside'};
 const rows=priorityScopes(A,students,[attempt,attempt,out],[x,y],{now});assert.equal(rows.length,1);assert.equal(rows[0].review,1);assert.equal(rows[0].unseen,1);
});
test('new page gates prevent students opening teacher marking or teachers opening private revision',()=>{
 const mk=role=>({ready:true,user:{uid:role,emailVerified:true},member:{role,status:'active',registrationVersion:2,permissions:{}}});
 assert.equal(canOpenPage(mk('student'),{id:'personal-revision.html'}),true);assert.equal(canOpenPage(mk('teacher'),{id:'personal-revision.html',teacherDefault:true}),false);assert.equal(canOpenPage(mk('student'),{id:'teacher-marking.html',studentDefault:true}),false);assert.equal(canOpenPage(mk('teacher'),{id:'teacher-marking.html'}),true);const t=mk('teacher');t.member.permissions['teacher-marking.html']=false;assert.equal(canOpenPage(t,{id:'teacher-marking.html'}),false);
});
