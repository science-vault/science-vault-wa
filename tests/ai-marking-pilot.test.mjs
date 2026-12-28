import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import crypto from 'node:crypto';
import {rubrics} from '../learning-vault-assets/ai-marking-2027/pilot-rubrics.mjs';
import {validateRubric,validateSource,makeRequest,evaluateDraft,teacherReview,estimate,sourceText,sourcePrompt,visualSource,visualAnswer} from '../learning-vault-assets/ai-marking-2027/core.mjs';
import {extract,extractAdvanced,extractVisual,rasterBytes,allocationDraft,masteryMapping} from '../scripts/build-ai-marking-rubrics.mjs';
import {allowed,available,selfReview} from '../learning-vault-assets/ai-marking-2027/student-core.mjs';
import {moderationRole,moderationRows,moderationChecks,makeDecision,exportPacket,parsePacket,importCriteria} from '../learning-vault-assets/ai-marking-2027/moderation-core.mjs';
import {sourceRevision} from '../learning-vault-assets/ai-marking-2027/core.mjs';
import {validMapping,mappedCandidates,evidenceRow,adaptiveSample,projectEvidence} from '../learning-vault-assets/ai-marking-2027/mastery-core.mjs';
import {makeWrittenEvidenceService} from '../scripts/written-evidence-service.mjs';
import {plans,defaultQuotaPolicy,emptyLedger,reserveUsage,settleUsage,usageSummary} from '../learning-vault-assets/ai-marking-2027/quota-core.mjs';
import {makeQuotaAdapter} from '../scripts/ai-quota-adapter.mjs';
import {makeMarkingService} from '../scripts/ai-marking-service.mjs';
const source=r=>JSON.parse(fs.readFileSync(new URL('../'+r.bank,import.meta.url),'utf8')).find(q=>q.id===r.id);
test('each pilot rubric is bound to the original source key and total marks',()=>{for(const r of rubrics){assert.ok(validateRubric(r),r.id);const q=source(r);assert.ok(validateSource(r,q),r.id);assert.ok(!validateSource(r,{...q,sourceKeyFile:'other'}));assert.ok(!validateSource(r,{...q,marks:r.marks+1}));assert.ok(!validateSource(r,{...q,answerHtml:q.answerHtml+'changed'}));assert.ok(!validateRubric({...r,marks:r.marks+1}));}});
const r=rubrics[1],q=source(r),response='Animals and bacteria. Water and temperature.',req=makeRequest(r,q,response);
const good={questionId:r.id,rubricVersion:r.version,feedback:'Two examples for each.',criteria:[{id:'biotic',awarded:1,evidence:'Animals and bacteria',reason:'Two biotic examples.',uncertain:false},{id:'abiotic',awarded:1,evidence:'Water and temperature',reason:'Two abiotic examples.',uncertain:false}]};
test('marks require exact evidence, correct criteria, and bounded values; review is never adaptive',()=>{const d=evaluateDraft(req,good);assert.equal(d.awarded,2);assert.equal(d.adaptiveEligible,false);assert.equal(d.status,'review-required');assert.throws(()=>evaluateDraft(req,{...good,criteria:[{...good.criteria[0],awarded:2},good.criteria[1]]}));assert.throws(()=>evaluateDraft(req,{...good,criteria:[{...good.criteria[0],evidence:'invented'},good.criteria[1]]}));assert.throws(()=>evaluateDraft(req,{...good,criteria:[good.criteria[0],good.criteria[0]]}));assert.throws(()=>evaluateDraft(req,{...good,rubricVersion:99}));const fixed=teacherReview(d,[1,0],'Teacher checked examples.');assert.equal(fixed.awarded,1);assert.equal(fixed.adaptiveEligible,false);assert.throws(()=>teacherReview(d,[2,0],'Invalid.'));assert.throws(()=>makeRequest(r,q,' '));assert.throws(()=>makeRequest(r,q,'x'.repeat(5001)));});
test('live path is fail-closed and backend requires auth, approval, atomic quota and settlement',async()=>{let calls=0;await assert.rejects(makeMarkingService()({}),/disabled/);assert.throws(()=>makeMarkingService({enabled:true}));const deps={enabled:true,authenticate:async()=>({uid:'learner',active:true,role:'student',plan:'free'}),resolveEntitlement:async uid=>({uid,source:'server',status:'active',plan:'free',version:'test',validUntil:Date.now()+60000}),quoteRequest:async()=>({model:'test',pricingVersion:'test',maxOutputTokens:500,maxCostMicros:5000}),resolveApprovedQuestion:async()=>({approved:true,allowed:true,rubric:r,question:q}),reserve:async v=>{assert.equal(v.monthlyLimit,10);return {id:'reservation',allowed:true,maxCostMicros:5000}},markWithProvider:async data=>{calls++;assert.equal(data.response,response);return {result:good,actualCostMicros:3000}},settle:async v=>{assert.equal(v.status,'review-required');assert.equal(v.actualCostMicros,3000);return {status:'settled'}}};const params={token:'test',questionId:r.id,response,requestId:'fixture-request-12345'};await assert.rejects(makeMarkingService({...deps,reserve:async()=>({allowed:false})})(params),/quota/);assert.equal(calls,0);await assert.rejects(makeMarkingService({...deps,authenticate:async()=>({uid:'learner',active:false})})(params),/eligible/);assert.equal(calls,0);const d=await makeMarkingService(deps)(params);assert.equal(calls,1);assert.equal(d.adaptiveEligible,false);});
test('editable cost estimate matches token rates',()=>{const v=estimate({responses:10000});assert.equal(v.usd,9.375);assert.equal(v.aud,14.0625);assert.throws(()=>estimate({responses:-1}));});

test('explicit mark-table extraction preserves source points and rejects ambiguity',()=>{
 const base=source(rubrics[1]);const q={...base,html:'<p>Explain why organisms need water.</p>',text:'Explain why organisms need water.',answerHtml:'<table><thead><tr><th>Description</th><th>Marks</th></tr></thead><tbody><tr><td>Solvent for biochemical reactions.</td><td>1</td></tr><tr><td>Transport of dissolved substances.</td><td>1</td></tr><tr><td>Total</td><td>2</td></tr></tbody></table>'};const draft=extract(q,base.bankFile);assert.ok(draft);assert.equal(draft.criteria.length,2);assert.ok(validateSource(draft,q));assert.equal(extract({...q,answerHtml:q.answerHtml.replace('Transport of dissolved substances.','Any two alternatives')},base.bankFile),null);assert.equal(extract({...q,answerHtml:q.answerHtml.replace('<td>2</td>','<td>3</td>')},base.bankFile),null);assert.equal(extract({...q,marks:3},base.bankFile),null);assert.equal(extract({...q,html:'<p>Draw a graph.</p>',text:'Draw a graph.'},base.bankFile),null);assert.equal(extract({...q,answerHtml:q.answerHtml.replace('Solvent for biochemical reactions.','Brief description')},base.bankFile),null);
});
test('generated bank is source-bound, unique, review-only and excludes scored adaptive questions',()=>{
 const dir=new URL('../learning-vault-assets/ai-marking-2027/rubric-bank.json',import.meta.url);if(!fs.existsSync(dir)){if(process.env.LV_AI_PILOT_PARTIAL==='1')return;throw Error('Build the rubric bank first.')}
 const b=JSON.parse(fs.readFileSync(dir,'utf8'));const counts=new Set();const cache=new Map();const ad=new URL('../learning-vault-assets/adaptive-2027/studio-banks/',import.meta.url);const idx=JSON.parse(fs.readFileSync(new URL('index.js',ad),'utf8').replace(/^globalThis.LVAdaptiveStudio2027=/,'').replace(/;\s*$/,''));const scored=new Set(idx.courses.flatMap(e=>JSON.parse(fs.readFileSync(new URL(e.file,ad),'utf8')).scopes.flatMap(s=>s.questions.map(q=>q.studio.id))));
 for(const r of b.records){assert.ok(!counts.has(r.id)&&!scored.has(r.id),r.id);counts.add(r.id);if(!cache.has(r.bank))cache.set(r.bank,JSON.parse(fs.readFileSync(new URL('../'+r.bank,import.meta.url),'utf8')));const q=cache.get(r.bank).find(x=>x.id===r.id);assert.ok(validateSource(r,q),r.id);assert.equal(r.approval,'draft-review-required');assert.ok(['curated','extracted'].includes(r.kind));}
 assert.equal(b.records.length,b.stats.curated+b.stats.extracted);assert.equal(b.stats.source, b.stats.alreadyScored+b.stats.curated+b.stats.extracted+b.stats.needsReview+b.stats.unsupported);assert.ok(Object.keys(b.stats.subjects).length>=5);assert.ok(b.stats.extracted>0);assert.ok(b.records.some(r=>r.format==='method-table'));assert.ok(b.records.some(r=>r.format==='holistic-bands'));assert.ok(b.stats.visual>0);assert.equal(b.stats.visual,b.records.filter(r=>r.visuals).length);const files=new Set();for(const r of b.records.filter(r=>r.visuals))for(const im of [...r.visuals,...(r.keyVisuals||[])]){const bytes=fs.readFileSync(new URL('../'+im.path,import.meta.url));assert.equal(bytes.length,im.bytes);assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),im.path.match(/\/([a-f0-9]{64})\./)[1]);files.add(im.path)}assert.equal(files.size,b.stats.visualAssets);assert.equal(b.reviewQueue.length,b.stats.needsReview);assert.equal(Object.values(b.stats.reviewReasons).reduce((a,n)=>a+n,0),b.stats.needsReview);for(const v of b.reviewQueue)assert.ok(!counts.has(v.id)&&!scored.has(v.id));const queueIds=new Set(b.reviewQueue.map(v=>v.id)),allocIds=new Set();assert.equal(b.allocationDrafts.length,b.stats.allocationDrafts);assert.equal(b.masteryMappings.length,b.stats.masteryMapped);assert.equal(b.stats.masteryMapped+b.stats.masteryUnmapped,b.records.length+b.allocationDrafts.length);assert.equal(mappedCandidates(b).length,b.masteryMappings.length);assert.ok(b.masteryMappings.length>0);for(const m of b.masteryMappings){assert.ok(validMapping(m));assert.ok(!scored.has(m.questionId));}for(const r of b.allocationDrafts){assert.ok(queueIds.has(r.id)&&!counts.has(r.id)&&!allocIds.has(r.id));allocIds.add(r.id);assert.equal(r.approval,'allocation-required');assert.equal(r.criteria,undefined);if(!cache.has(r.bank))cache.set(r.bank,JSON.parse(fs.readFileSync(new URL('../'+r.bank,import.meta.url),'utf8')));assert.equal(r.sourceRevision,sourceRevision(cache.get(r.bank).find(x=>x.id===r.id)));}
});
test('source math and data tables retain exact annotation and reject unsupported notation',()=>{
 const q={html:'<p>Use <math><semantics><mfrac><mi>a</mi><mi>b</mi></mfrac><annotation encoding="application/x-tex">\\frac{a}{b}</annotation></semantics></math>.</p><p>x<sup>2</sup> and H<sub>2</sub>O.</p><table><tr><th>Time</th><th>Distance</th></tr><tr><td>1</td><td>4</td></tr></table>'};
 const prompt=sourcePrompt(q);assert.ok(prompt.includes('\\frac{a}{b}'));assert.ok(prompt.includes('x^(2)'));assert.ok(prompt.includes('H_(2)O'));assert.ok(prompt.includes('Time | Distance'));assert.equal(sourceText('<math><mfrac><mi>a</mi><mi>b</mi></mfrac></math>'),'(a)/(b)');assert.equal(sourceText('<math><mtable><mtr><mtd><mi>a</mi></mtd></mtr></mtable></math>'),null);assert.equal(sourcePrompt({html:'<p><img src="x"></p>'}),null);assert.equal(sourcePrompt({html:'<table><tr><td colspan="2">x</td></tr></table>'}),null);
});
test('advanced rubric extraction accepts grouped source marks, explicit worked steps and full holistic bands',()=>{
 const base=source(rubrics[1]),q={...base,html:'<p>Calculate the rate.</p>',text:'Calculate the rate.',answerHtml:'<table><tr><th>Part</th><th>Worked solution and marking criteria</th><th>Marks</th></tr><tr><td>(a)</td><td>Use rate = distance/time (1), giving 3 m/s (1).</td><td>2</td></tr></table>'};
 const method=extractAdvanced(q,q.bankFile);assert.equal(method.format,'method-table');assert.equal(method.criteria.length,1);assert.equal(method.criteria[0].marks,2);
 const bands={...q,html:'<p>Explain the process.</p>',text:'Explain the process.',answerHtml:'<table><tr><th>Description</th><th>Marks</th></tr><tr><td>Detailed explanation.</td><td>2</td></tr><tr><td>Brief explanation.</td><td>1</td></tr><tr><td>No answer.</td><td>0</td></tr><tr><td>Total</td><td>2</td></tr></table>'};
 assert.equal(extractAdvanced(bands,q.bankFile).format,'holistic-bands');assert.equal(extractAdvanced({...bands,answerHtml:bands.answerHtml.replace('<td>1</td>','<td>2</td>')},q.bankFile),null);
 const worked={...q,answerHtml:'<h3>Worked solution</h3><p>Use a valid rate equation. [1] Substitute and calculate 3 m/s. [1]</p><h3>Marking guidance</h3><p>Maximum 2 marks.</p>'};
 assert.equal(extractAdvanced(worked,q.bankFile).format,'worked-steps');assert.equal(extractAdvanced({...worked,answerHtml:worked.answerHtml.replace('[1]</p>','[2]</p>')},q.bankFile),null);assert.equal(extractAdvanced({...worked,html:'<p>Draw a graph.</p>',text:'Draw a graph.'},q.bankFile),null);
});

const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jfZkAAAAASUVORK5CYII=';
const picture='<figure><img src="data:image/png;base64,'+png+'"><figcaption>Original stimulus</figcaption></figure>';
const visualQ={...q,figures:1,html:'<p>Use the image below to explain the pattern.</p>'+picture,text:'Use the image below to explain the pattern.',answerHtml:'<p>Use the image below to explain the pattern.</p>'+picture+'<table><tr><th>Description</th><th>Marks</th></tr><tr><td>Correct trend.</td><td>1</td></tr><tr><td>Correct explanation.</td><td>1</td></tr><tr><td>Total</td><td>2</td></tr></table>'};
test('visual source raster and repeated original figure preserved; drawing and extra answer figures excluded',()=>{
 const assets=new Map(),draft=extractVisual(visualQ,visualQ.bankFile,()=>{throw Error('Unexpected local read')},(p,b)=>assets.set(p,b));assert.ok(draft);assert.equal(draft.visuals.length,1);assert.ok(validateSource(draft,visualQ));assert.deepEqual(assets.get(draft.visuals[0].path),Buffer.from(png,'base64'));assert.ok(visualSource(visualQ).prompt.includes('[Original figure 1]'));assert.ok(visualAnswer(visualQ,visualSource(visualQ).refs).includes('[Original figure 1]'));
 const req=makeRequest(draft,visualQ,'Correct trend and explanation.');assert.equal(req.requiresVisualInput,true);assert.equal(req.sourceImages[0].path,draft.visuals[0].path);assert.equal(req.sourceImages[0].role,'question');
 assert.equal(extractVisual({...visualQ,html:'<p>Draw a graph.</p>'+picture,text:'Draw a graph.'},visualQ.bankFile,()=>null,()=>{}),null);
 assert.equal(extractVisual({...visualQ,answerHtml:visualQ.answerHtml+picture.replace('image/png','image/jpeg')},visualQ.bankFile,()=>null,()=>{}),null);
 assert.equal(extractVisual({...visualQ,html:visualQ.html.replace('image/png','image/svg+xml')},visualQ.bankFile,()=>null,()=>{}),null);
 assert.equal(extractVisual({...visualQ,figures:2},visualQ.bankFile,()=>null,()=>{}),null);
 assert.equal(rasterBytes('data:image/jpeg;base64,'+png,()=>null),null);
 assert.ok(!validateSource({...draft,visuals:[{...draft.visuals[0],token:'00000000'}]},visualQ));
});
test('visual requests require verified image bytes and explicit vision capability before quota reservation',async()=>{
 const assets=new Map(),draft=extractVisual(visualQ,visualQ.bankFile,()=>null,(p,b)=>assets.set(p,b));let calls=0,reservations=0;const deps={enabled:true,authenticate:async()=>({uid:'learner',active:true,role:'student',plan:'free'}),resolveEntitlement:async uid=>({uid,source:'server',status:'active',plan:'free',version:'test',validUntil:Date.now()+60000}),quoteRequest:async()=>({model:'test',pricingVersion:'test',maxOutputTokens:500,maxCostMicros:5000}),resolveApprovedQuestion:async()=>({approved:true,allowed:true,rubric:draft,question:visualQ}),reserve:async v=>{reservations++;assert.equal(v.visionImageCount,1);return {allowed:true,id:'res',maxCostMicros:5000}},markWithProvider:async(req,context)=>{calls++;assert.equal(context.images.length,1);assert.equal(context.images[0].mimeType,'image/png');return {result:{questionId:draft.id,rubricVersion:draft.version,feedback:'Review the response.',criteria:draft.criteria.map(c=>({id:c.id,awarded:0,evidence:'',reason:'Not demonstrated.',uncertain:true}))},actualCostMicros:3000}},settle:async()=>({status:'settled'})};
 const params={token:'t',questionId:draft.id,response:'Sample response.',requestId:'visual-fixture-12345'};
 await assert.rejects(makeMarkingService(deps)(params),/Visual marking provider/);
 await assert.rejects(makeMarkingService({...deps,supportsVision:true,resolveSourceImage:async()=>Buffer.from('invalid')})(params),/Source figure/);
 assert.equal(calls,0);assert.equal(reservations,0);
 const r=await makeMarkingService({...deps,supportsVision:true,resolveSourceImage:async p=>assets.get(p)})(params);assert.equal(calls,1);assert.equal(reservations,1);assert.equal(r.adaptiveEligible,false);
});

test('separate marking-guide raster remains independently identified and never substitutes the question image',()=>{
 const alternate=Buffer.from(png,'base64');alternate[alternate.length-1]^=1;const keyPic=picture.replace(png,alternate.toString('base64'));const q2={...visualQ,answerHtml:visualQ.answerHtml.replace(picture,keyPic)};const assets=new Map(),r=extractVisual(q2,q2.bankFile,()=>null,(p,b)=>assets.set(p,b));assert.ok(r);assert.ok(validateSource(r,q2));assert.equal(r.keyVisuals.length,1);assert.notEqual(r.visuals[0].path,r.keyVisuals[0].path);assert.deepEqual(assets.get(r.keyVisuals[0].path),alternate);
 const req=makeRequest(r,q2,'Sample.');assert.deepEqual(req.sourceImages.map(x=>x.role),['question','marking-key']);assert.ok(!validateSource({...r,keyVisuals:[]},q2));
});
test('explicit named groups preserve the original allocation; ambiguous groups do not become rubrics',()=>{
 const w={...q,html:'<p>Explain the process.</p>',text:'Explain the process.',answerHtml:'<h3>Worked solution</h3><p>Explain the relationship and state the result. [2 for explanation and result]</p><h3>Marking guidance</h3><p>Maximum 2 marks.</p>'};
 const d=extractAdvanced(w,r.bank);assert.ok(d);assert.equal(d.criteria[0].marks,2);assert.match(d.criteria[0].description,/Source allocation: explanation and result/);assert.equal(extractAdvanced({...w,answerHtml:w.answerHtml.replace('explanation and result','each explanation')},r.bank),null);
 const u={...w,answerHtml:'<p>Explain the relationship between dissolved particles and temperature in the solution.</p>'};const a=allocationDraft(u,r.bank);assert.ok(a);assert.equal(a.criteria,undefined);assert.equal(a.approval,'allocation-required');assert.equal(a.sourceRevision,sourceRevision(u));assert.equal(allocationDraft({...u,answerHtml:'<p>Draw a graph showing the relationship.</p>'},r.bank),null);
});
test('student written practice respects account access, year and senior subject selection and cannot score',()=>{
 const state={ready:true,user:{uid:'learner',emailVerified:true},member:{role:'student',status:'active',registrationVersion:2,yearGroup:r.year,subjects:[r.subject+' ATAR']}};
 const record={...r,kind:'curated',approval:'draft-review-required'};const bank={records:[record,{...record,year:12},{...record,subject:'Chemistry'},{...record,approval:'allocation-required'}]};
 assert.ok(allowed(state));assert.deepEqual(available(bank,state),[record]);assert.equal(allowed({...state,member:{...state.member,permissions:{'student-quiz.html':false}}}),false);assert.equal(allowed({...state,member:{...state.member,role:'parent'}}),false);assert.equal(allowed({...state,member:{...state.member,status:'pending'}}),false);
 assert.throws(()=>selfReview(record,q,' ',true),/Enter a response/);assert.throws(()=>selfReview(record,q,'Valid attempt.',false),/figures/);const result=selfReview(record,q,'Valid attempt.',true);assert.equal(result.score,null);assert.equal(result.adaptiveEligible,false);assert.equal(result.status,'self-review-only');assert.throws(()=>selfReview({...record,approval:'allocation-required'},q,'Valid attempt.',true),/changed/);
});

test('moderation requires verified owner or specifically enabled teacher; teacher cannot approve',()=>{
 const base={...r,kind:'curated',approval:'draft-review-required'},teacher={ready:true,user:{uid:'teacher',emailVerified:true},member:{role:'teacher',status:'active',registrationVersion:2,permissions:{'rubric-moderation.html':true}}},owner={ready:true,admin:true,user:{uid:'owner',emailVerified:true}},checks=Object.fromEntries(moderationChecks.map(k=>[k,true]));
 assert.equal(moderationRole(teacher),'teacher');assert.equal(moderationRole(owner),'owner');assert.equal(moderationRole({...teacher,member:{...teacher.member,permissions:{}}}),null);assert.equal(moderationRole({...owner,user:{...owner.user,emailVerified:false}}),null);
 const args={state:teacher,base,q,criteria:r.criteria,revision:1,status:'recommended',note:'Source checked.',checks,figuresReady:true};
 const recommendation=makeDecision(args);assert.equal(recommendation.status,'recommended');assert.equal(recommendation.rubric.version,r.version+1);assert.equal(recommendation.liveMarking,false);assert.equal(recommendation.adaptiveEligible,false);assert.equal(recommendation.rubric.approval,'draft-review-required');
 assert.throws(()=>makeDecision({...args,status:'approved-for-pilot'}),/role/);
 assert.throws(()=>makeDecision({...args,checks:{}}),/checklist/);
 assert.throws(()=>makeDecision({...args,figuresReady:false}),/figures/);
 assert.throws(()=>makeDecision({...args,q:{...q,answerHtml:q.answerHtml+'changed'}}),/changed/);
 assert.throws(()=>makeDecision({...args,criteria:[{description:'Wrong allocation',marks:r.marks+1}]}),/Total/);
 const decision=makeDecision({...args,state:owner,status:'approved-for-pilot'});assert.equal(decision.status,'approved-for-pilot');assert.equal(decision.adaptiveEligible,false);
 const packet=exportPacket([decision]),imported=parsePacket(JSON.stringify(packet))[0];assert.equal(imported.verification,'unverified-import');assert.equal(imported.reportedStatus,'approved-for-pilot');assert.equal(imported.status,undefined);assert.equal(imported.rubric,undefined);assert.equal(imported.liveMarking,false);assert.equal(importCriteria(imported,base,q).length,r.criteria.length);
 assert.throws(()=>importCriteria({...imported,sourceRevision:'00000000'},base,q),/does not match/);assert.throws(()=>parsePacket(JSON.stringify(exportPacket([decision,decision]))),/duplicate/);
});
test('moderation permits manual allocation of previously unallocated source guides but never auto-approves',()=>{
 const u={...q,html:'<p>Explain why organisms need water.</p>',text:'Explain why organisms need water.',answerHtml:'<p>Water is a solvent and helps move dissolved substances.</p>'},base=allocationDraft(u,r.bank);assert.ok(base);
 assert.equal(moderationRows({records:[{...r,approval:'draft-review-required'}],allocationDrafts:[base]}).length,1);
 const owner={ready:true,admin:true,user:{uid:'owner',emailVerified:true}},checks=Object.fromEntries(moderationChecks.map(k=>[k,true]));
 const args={state:owner,base,q:u,criteria:[],revision:1,status:'approved-for-pilot',note:'Source checked.',checks,figuresReady:true};
 assert.throws(()=>makeDecision(args),/criterion/);
 const d=makeDecision({...args,criteria:[{description:'Solvent',marks:1},{description:'Transport',marks:1}]});assert.equal(d.rubric.marks,2);assert.equal(d.rubric.approval,'draft-review-required');assert.equal(d.liveMarking,false);
 const returned=makeDecision({...args,status:'changes-requested',checks:{},figuresReady:false});assert.equal(returned.rubric,null);assert.equal(returned.status,'changes-requested');
});

test('mastery mapping binds exact source, reviewed core outcome and curriculum identity',()=>{
 const o=globalThis.LVProgress2027.scopes.find(o=>o.year===r.year&&o.course===r.subject+' ATAR');assert.ok(o);
 const scopes=new Map([[o.id,o]]),m=masteryMapping(r,q,q,scopes,()=>o.id);assert.ok(validMapping(m));assert.equal(m.questionId,r.id);
 assert.equal(masteryMapping(r,q,{...q,answerHtml:q.answerHtml+'changed'},scopes,()=>o.id),null);
 assert.equal(masteryMapping(r,q,q,new Map(),()=>o.id),null);
 assert.equal(masteryMapping(r,q,q,scopes,x=>x===q?null:o.id),null);
});
test('written evidence uses distinct recent mapped questions without changing adaptive branches or mastery',()=>{
 const o=globalThis.LVProgress2027.scopes.find(o=>o.year===r.year&&o.course===r.subject+' ATAR'),now=Date.now();
 const m={questionId:r.id,sourceRevision:r.sourceRevision,bank:r.bank,outcomeId:o.id,course:o.course,year:o.year,marks:2};
 const maps=[m,{...m,questionId:'two'},{...m,questionId:'three'}],a=adaptiveSample(o.id,[3,2,3],now);
 const rows=maps.map((mapping,i)=>evidenceRow({mapping,attemptId:'try'+i,awarded:2,completedMs:now-i,rubricVersion:1}));
 const v=projectEvidence({outcomeId:o.id,adaptive:a,rows,now,trustedMappings:maps});assert.equal(v.written.status,'secure written evidence');assert.equal(v.written.questions,3);assert.equal(v.adaptive.highest,a.highest);assert.equal(v.masteryAwarded,false);assert.equal(v.adaptiveLevelChanged,false);assert.equal(v.liveWrite,false);
 const duplicates=[rows[0],{...rows[0],attemptId:'repeat',completedMs:now-1},{...rows[1],completedMs:now-91*86400000},{...rows[2],sourceRevision:'00000000'}];
 const invalid=projectEvidence({outcomeId:o.id,adaptive:a,rows:duplicates,now,trustedMappings:maps});assert.equal(invalid.written.questions,1);assert.equal(invalid.written.status,'insufficient');
 assert.equal(projectEvidence({outcomeId:o.id,rows,now,mode:'verified-server-review',trustedMappings:maps}).written.questions,0);
 assert.throws(()=>evidenceRow({mapping:m,attemptId:'bad',awarded:3,completedMs:now,rubricVersion:1}),/Invalid/);
});
test('future written evidence service defaults off and only commits authorized, current, fully reviewed marks',async()=>{
 const o=globalThis.LVProgress2027.scopes.find(o=>o.year===r.year&&o.course===r.subject+' ATAR'),now=Date.now(),mapping={questionId:r.id,sourceRevision:r.sourceRevision,bank:r.bank,outcomeId:o.id,course:o.course,year:o.year,marks:r.marks};
 const approval={id:'approved-1',status:'server-approved',rubricVersion:r.version,questionId:r.id,sourceRevision:r.sourceRevision,revoked:false};
 const attempt={id:'attempt-1',studentUid:'student-1',reviewerUid:'teacher-1',status:'teacher-reviewed-final',questionId:r.id,sourceRevision:r.sourceRevision,rubricVersion:r.version,approvalId:approval.id,yearGroup:r.year,course:o.course,criteria:r.criteria.map(c=>({id:c.id,awarded:c.marks,uncertain:false})),awarded:r.marks,maxMarks:r.marks,completedMs:now-1};
 const data={rubric:r,question:q,approval,attempt,mapping};let commits=0;
 const deps={enabled:true,authenticate:async()=>({uid:'teacher-1',role:'teacher',active:true,emailVerified:true}),resolveFinalReview:async()=>data,authorize:async()=>true,commitEvidence:async input=>{commits++;assert.equal(input.row.mode,'verified-server-review');assert.equal(input.row.awarded,r.marks);return {status:'saved'}},now:()=>now};
 const params={token:'test',attemptId:attempt.id,awarded:999};
 await assert.rejects(makeWrittenEvidenceService()(params),/disabled/);
 await assert.rejects(makeWrittenEvidenceService({...deps,authorize:async()=>false})(params),/authorized/);
 await assert.rejects(makeWrittenEvidenceService({...deps,resolveFinalReview:async()=>({...data,approval:{...approval,status:'approved-for-pilot'}})})(params),/approval/);
 await assert.rejects(makeWrittenEvidenceService({...deps,resolveFinalReview:async()=>({...data,attempt:{...attempt,criteria:attempt.criteria.map(c=>({...c,uncertain:true}))}})})(params),/Unresolved/);
 assert.equal(commits,0);const result=await makeWrittenEvidenceService(deps)(params);assert.equal(commits,1);assert.equal(result.masteryAwarded,false);assert.equal(result.adaptiveLevelChanged,false);
});

test('allowance and monthly budget reserve atomically, count failures and reject duplicate IDs',()=>{
 const now=Date.UTC(2027,0,15),policy={enabled:true,siteMonthlyMicros:100000,maxRequestMicros:10000,maxPendingPerLearner:1},entitlement={uid:'learner',source:'server',status:'active',plan:'free',version:'v1',validUntil:Date.UTC(2027,2,1)},quote={model:'sample',pricingVersion:'v1',maxOutputTokens:500,maxCostMicros:5000};let ledger=emptyLedger();
 const req=i=>({uid:'learner',requestId:'fixture-request-'+String(i),questionId:'sample',entitlement,quote,now,policy});
 assert.equal(reserveUsage(ledger,{...req(0),policy:defaultQuotaPolicy}).value.allowed,false);
 assert.equal(reserveUsage(ledger,{...req(0),entitlement:{...entitlement,source:'browser'}}).value.allowed,false);
 for(let i=0;i<plans.free;i++){const a=reserveUsage(ledger,req(i));assert.ok(a.value.allowed);ledger=a.ledger;assert.equal(reserveUsage(ledger,req(i)).value.reason,'duplicate-request');assert.equal(reserveUsage(ledger,req(999)).value.reason,i===plans.free-1?'monthly-allowance':'pending-request');ledger=settleUsage(ledger,{reservationId:a.value.id,outcome:'provider-error',actualCostMicros:null,now}).ledger}
 const s=usageSummary(ledger,'learner',now,'free',policy);assert.equal(s.used,10);assert.equal(s.failed,10);assert.equal(s.remaining,0);assert.equal(s.siteChargedMicros,50000);assert.equal(reserveUsage(ledger,req(10)).value.reason,'monthly-allowance');
 const next=Date.UTC(2027,1,1);assert.equal(usageSummary(ledger,'learner',next,'free',policy).remaining,10);assert.equal(reserveUsage(ledger,{...req(0),now:next}).value.reason,'duplicate-request');assert.ok(reserveUsage(ledger,{...req(10),now:next}).value.allowed);
});
test('settlement is idempotent, spending cap includes pending requests, overrun pauses all reservations',()=>{
 const now=Date.now(),policy={enabled:true,siteMonthlyMicros:8000,maxRequestMicros:6000,maxPendingPerLearner:1},quote={model:'sample',pricingVersion:'v1',maxOutputTokens:500,maxCostMicros:5000},req=(uid,i)=>({uid,requestId:'fixture-request-'+i,questionId:'sample',entitlement:{uid,source:'server',status:'active',plan:'premium',version:'v1',validUntil:now+10000},quote,now,policy});
 const a=reserveUsage(emptyLedger(),req('a',1));assert.ok(a.value.allowed);assert.equal(reserveUsage(a.ledger,req('b',2)).value.reason,'spending-limit');
 const args={reservationId:a.value.id,outcome:'review-required',actualCostMicros:6000,now};const settled=settleUsage(a.ledger,args);assert.equal(settled.value.halted,true);assert.equal(settled.value.chargedMicros,6000);assert.equal(reserveUsage(settled.ledger,req('b',2)).value.reason,'disabled-or-halted');
 const repeated=settleUsage(settled.ledger,args);assert.equal(repeated.value.status,'already-settled');assert.equal(repeated.ledger.entries.length,1);assert.throws(()=>settleUsage(settled.ledger,{...args,actualCostMicros:1}),/Conflicting/);
});
test('server quota transaction rereads current entitlement and prevents concurrent duplicate provider calls',async()=>{
 const now=Date.now(),policy={enabled:true,siteMonthlyMicros:100000,maxRequestMicros:10000,maxPendingPerLearner:1},entitlement={uid:'learner',source:'server',status:'active',plan:'standard',version:'v2',validUntil:now+10000};let ledger=emptyLedger(),chain=Promise.resolve();
 const adapter=makeQuotaAdapter({now:()=>now,transact:(meta,fn)=>{const task=chain.then(()=>{const result=fn({ledger,policy,entitlement});ledger=result.ledger;return result.value});chain=task.catch(()=>{});return task}});
 const req={uid:'learner',plan:'standard',entitlementVersion:'v2',requestId:'fixture-request-1',questionId:'sample',quote:{model:'test',pricingVersion:'v1',maxOutputTokens:500,maxCostMicros:5000}};
 assert.equal((await adapter.reserve({...req,entitlementVersion:'v1'})).allowed,false);
 const results=await Promise.all([adapter.reserve(req),adapter.reserve(req)]);assert.equal(results.filter(x=>x.allowed).length,1);const allowed=results.find(x=>x.allowed);const result=await adapter.settle({reservationId:allowed.id,status:'review-required',actualCostMicros:2000});assert.equal(result.status,'settled');assert.equal(ledger.entries.length,1);assert.equal(ledger.entries[0].chargedMicros,2000);
});
test('marking requires server entitlement, priced reservation, and successful accounting',async()=>{
 let calls=0,settled=0;const now=Date.now(),quote={model:'sample',pricingVersion:'v1',maxOutputTokens:500,maxCostMicros:5000};
 const deps={enabled:true,now:()=>now,authenticate:async()=>({uid:'learner',role:'student',active:true,plan:'premium'}),resolveEntitlement:async(uid)=>({uid,source:'server',status:'active',plan:'free',version:'v1',validUntil:now+1000}),resolveApprovedQuestion:async()=>({approved:true,allowed:true,rubric:r,question:q}),quoteRequest:async()=>quote,reserve:async req=>{assert.equal(req.plan,'free');assert.equal(req.monthlyLimit,10);return {id:'reserved',allowed:true,maxCostMicros:5000}},markWithProvider:async()=>{calls++;return {result:good,actualCostMicros:6000}},settle:async row=>{settled++;assert.equal(row.actualCostMicros,6000);return {status:'settled',halted:true}}};
 const req={token:'test',questionId:r.id,response,requestId:'fixture-request-12345'};
 await assert.rejects(makeMarkingService({...deps,resolveEntitlement:async()=>null})(req),/eligible/);await assert.rejects(makeMarkingService({...deps,quoteRequest:async()=>null})(req),/ceiling/);await assert.rejects(makeMarkingService({...deps,reserve:async()=>({allowed:true,id:'unpriced'})})(req),/quota/);assert.equal(calls,0);
 await assert.rejects(makeMarkingService(deps)(req),/spending review/);assert.equal(calls,1);assert.equal(settled,1);
});
