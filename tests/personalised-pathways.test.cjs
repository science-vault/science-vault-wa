const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),base=process.env.LV_SITE_ROOT?path.resolve(root,process.env.LV_SITE_ROOT):root,read=p=>fs.readFileSync(path.join(base,p),'utf8'),run=p=>new Function(read(p))();
const pr='learning-vault-assets/progress-2027/',pw='learning-vault-assets/pathways-2027/',ad='learning-vault-assets/adaptive-2027/';
run(pr+'scopes.js');run(pr+'core.js');run(pw+'core.js');run(ad+'physics-bank.js');run(ad+'catalog.js');run(ad+'engine.js');const A=globalThis.LVProgress2027,P=globalThis.LVPersonalPathway2027,E=globalThis.LVAdaptive2027,C=globalThis.LVAdaptiveCatalog2027;
for(const e of C.entries){const file=path.join(base,ad+e.file);if(process.env.LV_PATHWAY_PARTIAL==='1'&&!fs.existsSync(file))continue;E.registerPractice(JSON.parse(fs.readFileSync(file,'utf8')),e)}
const windowMap={};new Function('window',read('learning-vault-assets/outcomes-2027/physics-map.js'))(windowMap);const physics=windowMap.PhysicsOutcomeMap2027;
function storage(){const m=new Map();return{getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),keys:()=>[...m.keys()]}}
const manifest=y=>JSON.parse(read('learning-vault-assets/curriculum-planner/year'+y+'.json')),scope=A.scopes.find(o=>o.year===7&&o.course==='Science'),now=Date.now(),empty=P.readLocal(storage(),'s');
const row=(e=empty,cloud=[])=>P.build([scope],manifest(7),physics,e,cloud,now)[0];
const make=(a,b,c,t)=>{const l2=E.branch(3,a);return A.normalized({version:1,outcomeId:scope.id,course:scope.course,yearGroup:scope.year,startedMs:t-1000,completedMs:t,levels:[3,l2,E.branch(l2,b)],stageCorrect:[a,b,c],repeatCount:0,correct:a+b+c,total:9})};
const weak=make(0,0,2,now-9000),strong=make(3,3,3,now-1000);
test('all 259 scopes link to real curriculum lessons, unassessed is not weak',()=>{
 const physicsIds=new Set();let n=0,other=0;for(let y=7;y<=12;y++){const m=manifest(y),scopes=A.scopes.filter(o=>o.year===y),rs=P.build(scopes,m,physics,empty);assert.equal(rs.length,scopes.length);for(const r of rs){assert.equal(r.state,'start');assert.ok(r.lessonCount>0&&r.actions[0].href.startsWith('topic-hub.html?'));for(const l of P.mappedLessons(r.o,m,physics)){assert.equal(l.year,y);assert.equal(l.course,r.o.course);assert.ok(m[l.course].some(x=>x[0]===l.id));if(l.course==='Physics ATAR')physicsIds.add(l.id);else other++}n++}}
 assert.equal(n,259);assert.equal(other,8600);assert.equal(physicsIds.size,280)
});
test('evidence progression, due checks, failed-form handling, conflicting evidence and cloud-only guidance',()=>{
 assert.equal(row().state,'start');assert.equal(row({...empty,adaptive:[weak]}).state,'review');assert.equal(row({...empty,adaptive:[strong]}).state,'check');assert.equal(row(empty,[strong]).state,'check');
 const target={id:scope.id,completed:now-1000,correct:4,total:5,repeatCount:2,targetedCount:3,missed:[]};
 assert.equal(row({...empty,adaptive:[weak],targeted:{[scope.id]:target}}).state,'reassess');assert.equal(row({...empty,adaptive:[weak],targeted:{[scope.id]:{...target,correct:2}}}).state,'review');
 const initial=pass=>({initial:{pass,time:now-2*P.DAY}});
 assert.equal(row({...empty,checks:{[scope.id]:initial(true)}}).state,'retention');
 assert.equal(row({...empty,adaptive:[weak],checks:{[scope.id]:{initial:{pass:true,time:now-2000}}}}).state,'waiting');
 assert.equal(row({...empty,adaptive:[strong],checks:{[scope.id]:initial(false)}}).state,'teacher');
 const secure={...initial(true),followup:{pass:true,time:now-10000}};
 assert.equal(row({...empty,checks:{[scope.id]:secure}}).state,'secure');
 const conflict=row({...empty,adaptive:[weak],checks:{[scope.id]:secure}});assert.equal(conflict.state,'review');assert.equal(conflict.check.state,'secure');
 assert.equal(row({...empty,adaptiveActive:{[scope.id]:{started:now-1000}}}).state,'resume');assert.equal(row({...empty,targetedActive:{[scope.id]:{started:now-1000}}}).actions[0].href,P.adaptiveHref(scope,'targeted'));
 assert.equal(P.today([row({...empty,checks:{[scope.id]:secure}})],25).length,0)
});
test('lesson-title match and genuinely weak lesson priority, storage scoped by student account',()=>{
 const lessons=P.mappedLessons(scope,manifest(7),physics),l=lessons.at(-1),k=JSON.stringify([l.course,l.year,l.id]),e={...empty,lesson:{[k]:{finished:true,weak:true,updated:now,weakTime:now}},revision:[{key:k,due:now-1}]};
 assert.equal(P.recommendLesson(lessons,scope,[l.title],e,0).id,l.id);const r=row(e);assert.equal(r.state,'review');assert.equal(r.revision,1);
 const storageA=storage();storageA.setItem('lv-mastery-v1:s',JSON.stringify({version:1,lessons:{[k]:{...l,finished:true,updated:now,attempts:[]}}}));assert.equal(Object.keys(P.readLocal(storageA,'s').lesson).length,1);assert.equal(Object.keys(P.readLocal(storageA,'other').lesson).length,0)
});
function response(attempt,questions,pool,right=true,order=attempt.order){return Object.fromEntries(questions.map(q=>{const b=pool.get(q.id);return [q.id,b.type==='choice'?String((order[q.id].indexOf(b.answer)+(right?0:1))%b.options.length):String(right?b.answer:b.answer+Math.max(1,b.tolerance*2))]}))}
test('targeted practice across all available scope banks matches missed labels, marks five items and never changes mastery or adaptive reports',()=>{
 let count=0;for(const o of E.source.outcomes){const s=storage(),id=o.id,uid='s',pool=new Map(E.source.bank[id].flat().map(q=>[q.id,q]));let a=E.start(s,uid,id,()=>.4,100);
 assert.throws(()=>E.startTargeted(s,uid,id),/in-progress adaptive/);
 for(let i=0;i<3;i++){const stage=a.stages.at(-1),ans=response(a,E.questions(a),pool,false,stage.order),result=E.submit(s,uid,id,100,i,ans,()=>.4,200+i);a=result.attempt}
 const before=E.read(s,uid),p=E.startTargeted(s,uid,id,()=>.4,300),qs=E.targetedQuestions(p);assert.equal(qs.length,5);assert.equal(new Set(p.ids).size,5);assert.ok(p.focus.length&&p.targetedCount>0);assert.ok(qs.every(q=>!('answer'in q)&&!('why'in q)));assert.deepEqual(E.startTargeted(s,uid,id,()=>.1,301),p);assert.throws(()=>E.start(s,uid,id),/targeted practice/);assert.throws(()=>E.submitTargeted(s,'other',id,300,{}),/changed/);
 const ans=response(p,qs,pool);assert.throws(()=>E.submitTargeted(s,uid,id,300,{}),/valid answer/);const result=E.submitTargeted(s,uid,id,300,ans,400);assert.equal(result.correct,5);assert.equal(E.targetedReview(result).length,5);assert.deepEqual(E.read(s,uid).reports,before.reports);assert.equal(E.read(s,uid).targeted.reports[id][0].correct,5);
 for(const q of p.ids)assert.ok(E.read(s,uid).exposure[q]>=1);
 const next=E.start(s,uid,id,()=>.4,500);for(const [i,q] of next.stages[0].ids.entries())if(p.ids.includes(q))assert.equal(next.stages[0].seen[i],true);
 assert.deepEqual(s.keys(),[E.key(uid)]);count++
 }assert.equal(count,process.env.LV_PATHWAY_PARTIAL==='1'?E.source.outcomes.length:259)
});
test('discarded practice keeps questions exposed and unlocks assessment; links are integrated',()=>{
 const s=storage(),o=E.source.outcomes[0],p=E.startTargeted(s,'s',o.id,()=>.2,100);assert.equal(p.targetedCount,0);assert.ok(E.discardTargeted(s,'s',o.id,100));assert.ok(p.ids.every(id=>E.read(s,'s').exposure[id]===1));assert.ok(E.start(s,'s',o.id,()=>.2,200));assert.equal(E.read(s,'s').targeted.reports[o.id],undefined);
 for(const p of ['student-area.html','student-results.html']){const h=read(p);assert.ok(h.includes('id="personalised-pathway"')&&h.includes('pathways-2027/dashboard.mjs')&&h.includes('access-bootstrap.js')&&h.includes('id="course-outcomes"')&&h.includes('id="physics-outcomes"'))}
 assert.ok(read(ad+'dashboard.mjs').includes('showReport(r.report,true)'));assert.ok(read(ad+'dashboard.mjs').includes('E.submitTargeted'));assert.match(read('adaptive-assessment.html'), /adaptive-2027\/engine\.js\?v=[^"\s]+/);assert.ok(read(ad+'engine.js').includes('startTargeted'))
});

class NodeMock{
 constructor(tag){this.tagName=tag.toUpperCase();this.nodeType=1;this.children=[];this.events={};this.attrs={};this._text='';this.value='';this.className='';this.dataset={};this.isConnected=true}
 get textContent(){return this._text+this.children.map(n=>n.textContent).join('')}set textContent(t){this._text=String(t);this.children=[]}
 append(...a){this.children.push(...a)}replaceChildren(...a){this._text='';this.children=a}setAttribute(k,v){this.attrs[k]=v}addEventListener(k,v){this.events[k]=v}descendants(){return this.children.flatMap(n=>[n,...n.descendants()])}click(){if(!this.disabled)return this.events.click?.()}scrollIntoView(){}
}
const tick=()=>new Promise(r=>setImmediate(r));
const moduleRun=(p,deps,finish='')=>new Function(...Object.keys(deps),read(p).replace(/^import .*$/gm,'').replace(/^export /gm,'').replaceAll('import.meta.url',"'https://example.test/learning-vault-assets/module/dashboard.mjs'")+'\n'+finish)(...Object.values(deps));
const find=(h,t,name)=>h.descendants().find(x=>x.tagName===t&&x.textContent.startsWith(name));
test('student pathway view renders actual next actions and clears on account change',async()=>{
 const host=new NodeMock('section'),document={getElementById:()=>host,createElement:t=>new NodeMock(t)},localStorage=storage(),window={addEventListener(){}};
 const raw={id:scope.id,started:weak.startedMs,completed:weak.completedMs,correct:weak.correct,total:9,repeatCount:0,stages:weak.levels.map((level,i)=>({level,correct:weak.stageCorrect[i]})),skills:{Cells:{correct:0,total:2}}};
 localStorage.setItem('lv-adaptive-2027:v1:s',JSON.stringify({version:1,reports:{[scope.id]:[raw]},active:{},exposure:{}}));
 const UI=moduleRun(pr+'ui.mjs',{document},'return {el,button,link,field,metric,dateTime};');let observe;
 globalThis.PhysicsOutcomeMap2027=physics;
 const spaced=moduleRun('learning-vault-assets/revision-plan-2027/spaced-core.mjs',{},'return {buildSchedule,reviewRoute}'),exam=moduleRun('learning-vault-assets/exam-planner-2027/core.mjs',{},'return {dayKey,daysBetween,load}'),auto=moduleRun(pw+'automation.mjs',{...UI,...spaced,...exam,loadExams:exam.load},'return {automatedPanel}');
 moduleRun(pw+'dashboard.mjs',{...UI,...auto,document,window,localStorage,A,observeAccess:fn=>observe=fn,isStudent:s=>s?.member?.role==='student',canStudy:(m,c,y)=>m.yearGroup===y,loadPrivate:async()=>{throw Error('not enabled')},listStudentClasses:async()=>[],loadStudentClass:async()=>({records:[]}),fetch:async()=>({ok:true,json:async()=>manifest(7)})});
 observe({ready:true,user:{uid:'s'},member:{role:'student',yearGroup:7,status:'active'}});await tick();await tick();
 assert.ok(host.textContent.includes('Your personalised learning pathway'));assert.ok(host.textContent.includes('Today’s suggested plan'));assert.ok(host.textContent.includes(scope.title)&&host.textContent.includes('Review recommended'));assert.ok(host.descendants().some(n=>n.tagName==='A'&&n.href===P.adaptiveHref(scope,'targeted')));assert.ok(host.textContent.includes('browser evidence'));
 observe({ready:true,user:null,member:null});assert.ok(!host.textContent.includes(scope.title));assert.ok(host.textContent.includes('Sign in'))
});
test('targeted deep link opens a real five-question form, marks it, links to pathway, and keeps adaptive history separate',async()=>{
 const o=E.source.outcomes.find(x=>x.course==='Physics ATAR'&&x.year===11),host=new NodeMock('section'),document={getElementById:()=>host,createElement:t=>new NodeMock(t)},localStorage=storage(),window={LVAdaptive2027:E,LVAdaptiveCatalog2027:C,localStorage,confirm:()=>true};let observe;
 moduleRun(ad+'dashboard.mjs',{document,window,location:{search:'?outcome='+o.id+'&mode=targeted',reload(){}},observeAccess:fn=>observe=fn,canStudy:(m,c,y)=>m.yearGroup===y&&m.subjects.includes(c),fetch:async()=>({ok:true,json:async()=>manifest(11)}),Progress:A,syncEnabled:()=>false,savePrivate:async()=>{},autoClass:()=>'',listStudentClasses:async()=>[],saveClass:async()=>{},syncMessage:e=>e.message});
 observe({ready:true,user:{uid:'s'},member:{role:'student',yearGroup:11,status:'active',subjects:['Physics ATAR']}});await tick();await tick();assert.ok(host.textContent.includes('Targeted practice'));find(host,'BUTTON','Start five-question practice').click();
 const a=E.read(localStorage,'s').targeted.active[o.id],qs=E.targetedQuestions(a),fields=host.descendants().filter(n=>n.tagName==='FIELDSET'),pool=new Map(E.source.bank[o.id].flat().map(q=>[q.id,q]));assert.equal(fields.length,5);assert.ok(!host.textContent.includes('Expected answer:'));
 for(const [i,q] of qs.entries()){const orig=pool.get(q.id),inputs=fields[i].descendants().filter(n=>n.tagName==='INPUT');if(q.type==='choice'){inputs[a.order[q.id].indexOf(orig.answer)].events.change()}else{inputs[0].value=String(orig.answer);inputs[0].events.input()}}
 host.descendants().find(n=>n.tagName==='FORM').events.submit({preventDefault(){}});
 assert.ok(host.textContent.includes('5 / 5 correct')&&host.textContent.includes('Practice evidence only'));assert.ok(host.descendants().some(n=>n.tagName==='A'&&n.href==='student-results.html#personalised-pathway'));assert.equal(E.read(localStorage,'s').reports[o.id],undefined);assert.equal(E.read(localStorage,'s').targeted.reports[o.id][0].correct,5);
 observe({ready:true,user:null,member:null});assert.ok(!host.textContent.includes('5 / 5 correct'))
});
