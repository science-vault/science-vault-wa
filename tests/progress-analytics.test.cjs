const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),base=process.env.LV_SITE_ROOT?path.resolve(root,process.env.LV_SITE_ROOT):root;
const read=p=>fs.readFileSync(path.join(base,p),'utf8'),prefix='learning-vault-assets/progress-2027/';
const run=(file,deps,exports='')=>new Function(...Object.keys(deps),read(prefix+file).replace(/^import .*$/gm,'').replace(/^export /gm,'')+'\n'+exports)(...Object.values(deps));
run('scopes.js',{});run('core.js',{});const A=globalThis.LVProgress2027;
const scope=A.scopes.find(o=>o.year===7&&o.course==='Science'),branch=(l,c)=>Math.max(1,Math.min(5,l+(c===3?1:c<=1?-1:0)));
function report(o=scope,a=0,b=2,c=3,t=1000){return {id:o.id,started:t,completed:t+1000,total:9,correct:a+b+c,repeatCount:0,stages:[{level:3,correct:a,items:[{answer:'private'}]},{level:branch(3,a),correct:b},{level:branch(branch(3,a),b),correct:c}]}}
const record=A.fromReport(report()),member={role:'student',status:'active',registrationVersion:2,yearGroup:7,subjects:[],permissions:{},displayName:'Test learner'},student={ready:true,user:{uid:'student-a'},member};
const teacher={ready:true,user:{uid:'teacher-a',emailVerified:true},member:{role:'teacher',status:'active',registrationVersion:2,permissions:{}}};
const canStudy=(m,c,y)=>m.role==='student'&&m.yearGroup===y&&(y<=10||m.subjects.includes(c));
function storage(){const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}}
test('all 259 scope metadata and all 2,331 branch summaries validate without raw answers',()=>{
 assert.equal(A.scopes.length,259);assert.equal(new Set(A.scopes.map(o=>o.course)).size,24);let n=0;
 for(const o of A.scopes)for(const a of [0,2,3])for(const b of [0,2,3]){const r=A.fromReport(report(o,a,b,2));assert.ok(r);assert.equal(r.correct,a+b+2);assert.equal(r.highest,Math.max(0,...r.levels.filter((_,i)=>r.stageCorrect[i]>=2)));assert.ok(!JSON.stringify(A.payload(r)).includes('private'));assert.equal(A.fromClass({...A.toClass(r),studentUid:'s'}).key,r.key);n++}
 assert.equal(n,2331);
});
test('malformed, unrelated and out-of-scope results are rejected; grading marks stay zero',()=>{
 for(const alteration of [{outcomeId:'unknown'},{yearGroup:12},{course:'Other'},{levels:[3,5,5]},{stageCorrect:[3,5,2]},{correct:8},{repeatCount:10},{completedMs:0},{total:8},{version:2}])assert.equal(A.normalized({...record,...alteration}),null);
 const d=A.toClass(record);assert.equal(d.earned,0);assert.equal(d.max,0);assert.equal(d.selfReported,true);assert.equal(d.taskId,'');assert.ok(A.isAdaptive(d));assert.equal(A.fromClass({...d,earned:3}),null);assert.equal(A.fromClass({...d,yearGroup:11}),null);assert.equal(A.isAdaptive({kind:'quiz',title:'Ordinary quiz',responses:[]}),false);
});
test('local-account isolation, cross-device deduplication, scope-priority and CSV injection protection',()=>{
 const s=storage();s.setItem('lv-adaptive-2027:v1:student-a',JSON.stringify({version:1,reports:{[scope.id]:[report()]}}));
 assert.equal(A.local(s,'student-a').length,1);assert.equal(A.local(s,'student-b').length,0);
 const merged=A.merge([record],[{...record,privateSynced:true}],[{...record,sharedClasses:['ABCDEFGH']},{...record,sharedClasses:['BCDEFGHJ']}]);
 assert.equal(merged.length,1);assert.ok(merged[0].privateSynced);assert.equal(merged[0].sharedClasses.length,2);
 assert.equal(A.merge([{...record,studentUid:'a'},{...record,studentUid:'b'}]).length,2);
 const low=A.fromReport(report(scope,0,0,0,2000));const summary=A.summarize([record,low]);assert.equal(summary.scopes,1);assert.equal(summary.attempts,2);assert.equal(summary.review,1);assert.equal(summary.latest[0].previous.key,record.key);assert.ok(A.csv([['=SUM(1,2)','"x"']]).startsWith('"\'=SUM(1,2)","""x"""'));
});
test('data adapter refuses unauthorized writes, saves immutable summaries, and limits teacher access to owned classes',async()=>{
 let state=student;const writes=new Map(),gets=[],rooms=[{code:'ABCDEFGH',name:'Class A',ownerUid:'teacher-a'},{code:'BCDEFGHJ',name:'Class B',ownerUid:'teacher-b'}],ls=storage();
 const snap=(v)=>({exists:()=>v!==undefined,data:()=>v});
 const D=run('data.mjs',{db:{},getAccessState:()=>state,myClasses:async()=>rooms,canStudy,localStorage:ls,collection:(_, ...p)=>p.join('/'),doc:(_, ...p)=>p.join('/'),query:(p,...c)=>({p,c}),where:(...p)=>p,orderBy:(...p)=>p,limit:n=>n,getDoc:async p=>snap(writes.get(p)),getDocs:async q=>{gets.push(q);return {docs:[],size:0}},setDoc:async(p,v)=>{if(writes.has(p))throw Object.assign(Error('immutable'),{code:'permission-denied'});writes.set(p,v)},serverTimestamp:()=>'<server>'},'return {A,savePrivate,saveClass,listTeacherClasses,loadTeacherClass,autoClass,setAutoClass,syncEnabled,setSync};');
 assert.equal(await D.savePrivate('student-a',record),'saved');assert.equal(await D.savePrivate('student-a',record),'already saved');
 assert.equal(await D.saveClass('student-a',record,'ABCDEFGH',rooms),'saved');assert.equal(await D.saveClass('student-a',record,'ABCDEFGH',rooms),'already saved');
 assert.equal(writes.size,2);assert.ok([...writes.values()].every(x=>!JSON.stringify(x).includes('"answer"')));
 await assert.rejects(()=>D.saveClass('student-a',record,'ZZZZZZZZ',rooms),/joined/);await assert.rejects(()=>D.savePrivate('student-b',record),/account/);
 D.setAutoClass('student-a',record.course,'ABCDEFGH');assert.equal(D.autoClass('student-a',record.course),'ABCDEFGH');assert.equal(D.autoClass('student-b',record.course),'');D.setAutoClass('student-a',record.course,'');assert.equal(D.autoClass('student-a',record.course),'');
 state=teacher;assert.deepEqual((await D.listTeacherClasses('teacher-a')).map(r=>r.code),['ABCDEFGH']);await assert.rejects(()=>D.loadTeacherClass('teacher-a',rooms[1]),/own classes/);assert.equal(gets.length,0);await D.loadTeacherClass('teacher-a',rooms[0]);assert.ok(gets.every(p=>JSON.stringify(p).includes('ABCDEFGH')));await assert.rejects(()=>D.savePrivate('teacher-a',record),/account/);
});
test('student and teacher entry points and grade separation remain present',()=>{
 for(const p of ['student-results.html','teacher-classes.html'])assert.ok(read(p).includes('access-bootstrap.js')&&read(p).includes('progress-2027/progress.css'));
 assert.ok(read('student-results.html').includes('id="adaptive-analytics"'));assert.ok(read('teacher-classes.html').includes('id="adaptive-class-analytics"'));
 assert.ok(read('teacher-classes.mjs').includes('!adaptiveAnalytics.isAdaptive(r)'));assert.ok(read('student-results.mjs').includes('!adaptiveAnalytics.isAdaptive(r)'));
 assert.ok(read('learning-vault-assets/adaptive-2027/dashboard.mjs').includes('showReport(r.report,true)'));
});

class NodeMock{
 constructor(tag){this.tagName=tag.toUpperCase();this.nodeType=1;this.children=[];this.events={};this.attrs={};this._text='';this.value='';this.className='';this.classList={add:n=>this.className+=' '+n,remove:n=>this.className=this.className.replace(n,'')}}
 get textContent(){return this._text+this.children.map(n=>n.textContent).join('')}set textContent(t){this._text=String(t);this.children=[]}
 append(...a){this.children.push(...a)} replaceChildren(...a){this._text='';this.children=a}
 setAttribute(k,v){this.attrs[k]=v}addEventListener(k,v){this.events[k]=v}descendants(){return this.children.flatMap(n=>[n,...n.descendants()])}
 click(){if(!this.disabled)return this.events.click?.()}scrollIntoView(){} remove(){}
}
const tick=()=>new Promise(r=>setImmediate(r));
function dom(id){const host=new NodeMock('section'),classSelect=new NodeMock('select'),body=new NodeMock('body');classSelect.value='ABCDEFGH';return {host,classSelect,document:{body,createElement:t=>new NodeMock(t),getElementById:k=>k===id?host:k==='classSelect'?classSelect:null}}}
function ui(document){return run('ui.mjs',{document},'return {el,button,link,field,metric,date,dateTime,table,href,reportPath,status,section,downloadCsv};')}
function getButton(host,text){return host.descendants().find(n=>n.tagName==='BUTTON'&&n.textContent===text)}
test('student view: local evidence, explicit class consent, parent report and logout',async()=>{
 const {host,document}=dom('adaptive-analytics'),ls=storage(),calls=[],settings=new Map();let observer;
 ls.setItem('lv-adaptive-2027:v1:student-a',JSON.stringify({version:1,reports:{[scope.id]:[report()]}}));
 const room={code:'ABCDEFGH',name:'Class A',ownerUid:'teacher-a'};
 run('student.mjs',{...ui(document),document,window:{confirm:()=>true,print(){},addEventListener(){}},localStorage:ls,observeAccess:fn=>observer=fn,canStudy,A,isStudent:s=>s?.member?.role==='student',allowed:(s,r)=>s?.member?.yearGroup===r.yearGroup,syncEnabled:()=>false,setSync(){},savePrivate:async()=>{},saveClass:async(...args)=>{calls.push(args);return 'saved'},autoClass:(u,c)=>settings.get(u+c)||'',setAutoClass:(u,c,k)=>settings.set(u+c,k),loadPrivate:async()=>{throw Error('permission denied')},listStudentClasses:async()=>[room],loadStudentClass:async()=>({records:[],capped:false}),syncMessage:e=>e.message});
 observer(student);await tick();await tick();assert.ok(host.textContent.includes(scope.title));assert.ok(host.textContent.includes('Private account sync unavailable'));assert.ok(host.textContent.includes('Parent / carer report'));
 const parent=host.descendants().find(n=>n.id==='lv-pa-parent');assert.ok(parent&&!parent.textContent.includes('ABCDEFGH')&&!parent.textContent.includes(member.displayName));
 assert.equal(calls.length,0);const future=host.descendants().find(n=>n.tagName==='INPUT'&&n.parentNode===undefined&&n.type==='checkbox'&&n.checked===false&&n!==undefined);assert.ok(future);
 // Enable future sharing only after an explicit confirmation.
 const shareSection=host.descendants().find(n=>n.tagName==='SECTION'&&n.textContent.startsWith('Share a result with your teacher'));const checkbox=shareSection.descendants().find(n=>n.tagName==='INPUT'&&n.type==='checkbox');checkbox.checked=true;checkbox.events.change();await getButton(host,'Share selected result').click();await tick();
 assert.equal(calls.length,1);assert.equal(calls[0][0],'student-a');assert.equal(calls[0][2],room.code);assert.equal(settings.get('student-a'+scope.course),room.code);assert.ok(host.textContent.includes('Already shared'));
 observer({ready:true,user:null,member:null});assert.ok(!host.textContent.includes(scope.title));assert.ok(host.textContent.includes('Sign in'));
});
test('teacher view: own class topic gaps, missing evidence and logout',async()=>{
 const {host,document}=dom('adaptive-class-analytics'),room={code:'ABCDEFGH',name:'Class A',ownerUid:'teacher-a'};let observer;
 run('teacher.mjs',{...ui(document),document,observeAccess:fn=>observer=fn,A,isTeacher:s=>s?.member?.role==='teacher',listTeacherClasses:async()=>[room],loadTeacherClass:async()=>({students:[{studentUid:'student-a',displayName:'Test learner',yearGroup:7},{studentUid:'student-b',displayName:'No evidence learner',yearGroup:7}],records:[{...A.fromReport(report(scope,0,0,0)),studentUid:'student-a'}],capped:false})});
 observer(teacher);await tick();await tick();assert.ok(host.textContent.includes('Class learning gaps')&&host.textContent.includes(scope.title));assert.ok(host.textContent.includes('No evidence learner')&&host.textContent.includes('No evidence'));
 const b=getButton(host,'Test learner');assert.ok(b);b.click();assert.ok(host.textContent.includes('Test learner · learning profile')&&host.textContent.includes('Review recommended'));
 observer({ready:true,user:null,member:null});assert.ok(!host.textContent.includes('Test learner'));
});
