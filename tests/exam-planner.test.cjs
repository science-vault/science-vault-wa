const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),base=process.env.LV_SITE_ROOT?path.resolve(root,process.env.LV_SITE_ROOT):root,read=p=>fs.readFileSync(path.join(base,p),'utf8');
const pr='learning-vault-assets/progress-2027/',ep='learning-vault-assets/exam-planner-2027/';
const run=p=>new Function(read(p))();
run(pr+'scopes.js');run(pr+'core.js');run('learning-vault-assets/pathways-2027/core.js');
const A=globalThis.LVProgress2027,P=globalThis.LVPersonalPathway2027;
const w={};new Function('window',read('learning-vault-assets/outcomes-2027/physics-map.js'))(w);const physics=w.PhysicsOutcomeMap2027;
const moduleRun=(p,deps={},finish='')=>new Function(...Object.keys(deps),read(p).replace(/^import .*$/gm,'').replace(/^export /gm,'').replaceAll('import.meta.url',"'https://example.test/learning-vault-assets/exam-planner-2027/planner.mjs'")+'\n'+finish)(...Object.values(deps));
const E=moduleRun(ep+'core.mjs',{},'return {access,dayKey,parseDay,addDays,daysBetween,formatDay,newState,key,sanitize,load,save,validateExam,plan,mark,undo,calendarCsv}');
const manifest=y=>JSON.parse(read('learning-vault-assets/curriculum-planner/year'+y+'.json'));
const today='2027-01-04',now=E.parseDay(today).getTime(),storage=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),keys:()=>[...m.keys()]}},empty=P.readLocal(storage(),'s');
const scopes=A.scopes.filter(o=>o.year===7),rows=P.build(scopes,manifest(7),physics,empty,[],now);
const exam=(id,course,date,scopeIds)=>({id,course,date,scopeIds});
const student=(uid='s')=>({ready:true,user:{uid},member:{role:'student',status:'active',registrationVersion:2,yearGroup:7}});
test('dates, validation and account-specific browser storage',()=>{
 assert.equal(E.addDays('2027-02-28',1),'2027-03-01');assert.equal(E.addDays('2028-02-28',1),'2028-02-29');assert.equal(E.parseDay('2027-02-29'),null);assert.equal(E.daysBetween('2027-10-30','2027-11-02'),3);
 assert.equal(E.access(student()),true);for(const role of ['teacher','admin','parent'])assert.equal(E.access({...student(),member:{...student().member,role}}),false);assert.equal(E.access({...student(),member:{...student().member,permissions:{'exam-planner.html':false}}}),false);
 const o=scopes[0],x=exam('one',o.course,'2027-01-10',[o.id]),s=storage(),state={...E.newState(),exams:[x]};assert.equal(E.validateExam(x,scopes,today),'');assert.ok(E.validateExam({...x,date:'2027-01-03'},scopes,today));assert.ok(E.validateExam({...x,scopeIds:['not-a-scope']},scopes,today));
 E.save(s,'s',state);assert.deepEqual(E.load(s,'s',scopes).state,state);assert.equal(E.load(s,'another',scopes).state.exams.length,0);assert.equal(E.load(s,'s',[]).state.exams.length,0)
});
test('every mapped curriculum scope schedules a real activity without invented mastery',()=>{
 let count=0;for(let y=7;y<=12;y++){const ss=A.scopes.filter(o=>o.year===y),m=manifest(y),rr=P.build(ss,m,physics,empty,[],now);for(const o of ss){const state={...E.newState(),exams:[exam('one',o.course,'2027-01-11',[o.id])]};const p=E.plan(P,rr,state,today);assert.equal(p.summary[0].scopes,1);assert.equal(p.summary[0].sampled,0);assert.equal(p.summary[0].secure,0);const t=p.scheduled.find(x=>x.phase==='primary');assert.ok(t,o.id);assert.equal(t.state,'start');assert.ok(t.href.startsWith('topic-hub.html?'));const r=rr.find(x=>x.o.id===o.id);assert.ok(m[o.course].some(x=>x[0]===r.lesson.id));assert.equal(t.href,P.lessonHref(r.lesson));count++}}
 assert.equal(count,259)
});
test('shared daily capacity, deadline precedence, spaced recall, permissions and completion',()=>{
 const science=scopes.filter(o=>o.course==='Science'),math=scopes.filter(o=>o.course==='Mathematics');assert.ok(science.length&&math.length);
 const state={...E.newState(),settings:{dailyMinutes:25,weekends:false,horizon:14},exams:[exam('near','Science','2027-01-05',science.map(o=>o.id)),exam('later','Mathematics','2027-01-12',math.map(o=>o.id))]};
 const p=E.plan(P,rows,state,today);assert.ok(p.scheduled.length);assert.equal(p.scheduled[0].examId,'near');assert.ok(p.summary[0].unplanned>0);
 for(const d of p.days){assert.ok(d.used<=25);assert.ok(d.tasks.length<=5);assert.equal(new Set(d.tasks.map(t=>t.scopeId)).size,d.tasks.length);if(d.off)assert.equal(d.tasks.length,0);for(const t of d.tasks){assert.ok(t.day<t.deadline);if(t.phase==='review'){const pre=p.scheduled.find(x=>x.examId===t.examId&&x.scopeId===t.scopeId&&x.phase==='primary');assert.ok(pre&&E.daysBetween(pre.day,t.day)>=2)}}}
 const first=p.days[0].tasks[0];const marked=E.mark(state,first,today),after=E.plan(P,rows,marked,today);assert.equal(after.completed.length,1);assert.ok(after.usedToday>=first.minutes);assert.ok(!after.days[0].tasks.some(t=>t.scopeId===first.scopeId));assert.ok(!after.scheduled.some(t=>t.key===first.key));assert.deepEqual(E.undo(marked,first.key),state);assert.throws(()=>E.mark(state,{...first,day:'2027-01-05'},today));
 const blocked=E.plan(P,rows,state,today,()=>false);assert.equal(blocked.scheduled.length,0);assert.equal(blocked.blocked.length,science.length+math.length);assert.ok(E.calendarCsv(A,after).includes('Self-marked studied'));
 const single={...E.newState(),exams:[exam('one','Science','2027-01-11',[science[0].id])]};const sp=E.plan(P,rows,single,today);assert.ok(sp.scheduled.some(x=>x.phase==='review'&&E.daysBetween(sp.scheduled[0].day,x.day)>=2))
});
test('existing evidence guides priority and delayed checks never open early',()=>{
 const o=scopes.find(o=>o.course==='Science'),r=E.newState(),state={...r,exams:[exam('one',o.course,'2027-01-11',[o.id])]};
 const r1=P.build([o],manifest(7),physics,{...empty,checks:{[o.id]:{initial:{pass:true,time:now-1000}}}},[],now);
 assert.equal(r1[0].state,'waiting');const p=E.plan(P,r1,state,today),t=p.scheduled.find(x=>x.phase==='primary');assert.ok(t&&t.day>=E.dayKey(new Date(r1[0].check.due)));assert.equal(p.summary[0].secure,0);
 const secure=P.build([o],manifest(7),physics,{...empty,checks:{[o.id]:{initial:{pass:true,time:now-2*P.DAY},followup:{pass:true,time:now-2000}}}},[],now);
 assert.equal(E.plan(P,secure,state,today).summary[0].secure,1);assert.equal(E.plan(P,secure,state,today).summary[0].sampled,0)
});
class NodeMock{
 constructor(tag){this.tagName=tag.toUpperCase();this.nodeType=1;this.children=[];this.events={};this.attrs={};this._text='';this.value='';this.style={};this.className='';this.dataset={};this.isConnected=true}
 get textContent(){return this._text+this.children.map(n=>n.textContent).join('')}set textContent(t){this._text=String(t);this.children=[]}
 append(...a){this.children.push(...a)}replaceChildren(...a){this._text='';this.children=a}setAttribute(k,v){this.attrs[k]=v}addEventListener(k,v){this.events[k]=v}descendants(){return this.children.flatMap(n=>[n,...n.descendants()])}click(){if(!this.disabled)return this.events.click?.()}scrollIntoView(){}
}
const tick=()=>new Promise(r=>setImmediate(r));
test('student page creates exam, marks study and isolates accounts with optional cloud unavailable',async()=>{
 const host=new NodeMock('section'),document={getElementById:()=>host,createElement:t=>new NodeMock(t)},localStorage=storage(),window={addEventListener(){},confirm:()=>true,print(){}};
 const UI=moduleRun(pr+'ui.mjs',{document},'return {el,button,link,field,metric,table};');let observe;const {access:canAccess,...core}=E;
 moduleRun(ep+'planner.mjs',{...UI,...core,...moduleRun(ep+'readiness.mjs',UI,'return {readinessPanel}'),canAccess,downloadCsv(){},document,window,localStorage,A,observeAccess:fn=>observe=fn,canStudy:(m,c,y)=>m.yearGroup===y,loadPrivate:async()=>{throw Error('not enabled')},fetch:async()=>({ok:true,json:async()=>manifest(7)})});
 observe({ready:true,user:null,member:null});assert.ok(host.textContent.includes('Sign in'));
 observe(student('s'));await tick();await tick();assert.ok(host.textContent.includes('cloud summaries are unavailable'));
 const find=name=>host.descendants().find(n=>n.tagName==='BUTTON'&&n.textContent===name);
 find('Add exam to my planner').click();assert.ok(host.textContent.includes('Upcoming exams'));assert.ok(host.textContent.includes('Exam readiness evidence'));assert.ok(host.textContent.includes('14-day study calendar'));assert.ok(find('Mark studied'));find('Mark studied').click();assert.ok(host.textContent.includes('not a mastery result'));assert.ok(find('Undo'));find('Undo').click();assert.ok(find('Mark studied'));
 assert.equal(E.load(localStorage,'s',scopes).state.exams.length,1);observe(student('other'));await tick();await tick();assert.ok(host.textContent.includes('Add your first exam'));assert.equal(E.load(localStorage,'other',scopes).state.exams.length,0);
 observe({ready:true,user:null,member:null});assert.ok(!host.textContent.includes('Upcoming exams'));assert.ok(host.textContent.includes('Sign in'))
});
test('planner entry points and student-only hard gate are published',()=>{
 for(const f of ['student-area.html','student-results.html','site-shell.js','page-catalog.mjs','page-catalog-builder.py','access-policy.mjs'])assert.ok(read(f).includes('exam-planner.html'),f);
 assert.ok(read('exam-planner.html').includes('exam-planner-2027/planner.mjs'));assert.ok(read('privacy.html').toLowerCase().includes('personal exam preparation planner'))
});
