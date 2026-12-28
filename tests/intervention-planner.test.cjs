const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),base=process.env.LV_SITE_ROOT?path.resolve(root,process.env.LV_SITE_ROOT):root,read=p=>fs.readFileSync(path.join(base,p),'utf8'),runner=(p,deps={},finish='')=>new Function(...Object.keys(deps),read(p).replace(/^import .*$/gm,'').replace(/^export /gm,'').replaceAll('import.meta.url',"'https://example.test/learning-vault-assets/interventions-2027/planner.mjs'")+'\n'+finish)(...Object.values(deps));
const prefix='learning-vault-assets/interventions-2027/',pr='learning-vault-assets/progress-2027/';
runner(pr+'scopes.js');runner(pr+'core.js');const A=globalThis.LVProgress2027,wm={};runner('learning-vault-assets/outcomes-2027/physics-map.js',{window:wm});const physics=wm.PhysicsOutcomeMap2027,manifest=y=>JSON.parse(read('learning-vault-assets/curriculum-planner/year'+y+'.json'));
const core=runner(prefix+'core.mjs',{},'return {DAY,access,GROUPS,classify,buildPlan,mappedLessons,lessonHref,evidenceDate,csvPlan,priorityScopes}'),can=runner('access-policy.mjs',{},'return canOpenPage'),page={id:'teacher-interventions.html',teacherDefault:true,studentDefault:false};
const teacher={ready:true,user:{uid:'teacher-a',emailVerified:true},member:{role:'teacher',status:'active',registrationVersion:2,permissions:{}}},scope=A.scopes.find(s=>s.year===7&&s.course==='Science'),now=Date.now(),roster=['low','fresh','consolidate','extend','missing','old','other'].map(id=>({studentUid:id,displayName:'Name '+id,yearGroup:id==='other'?8:7}));
function record(id,a,b,c,repeat=0,age=0,o=scope,ms=now){const l2=a===3?4:a<=1?2:3,l3=l2+(b===3?1:b<=1?-1:0),completedMs=ms-age*core.DAY;return {...A.normalized({version:1,outcomeId:o.id,course:o.course,yearGroup:o.year,startedMs:completedMs-600,completedMs,levels:[3,l2,l3],stageCorrect:[a,b,c],repeatCount:repeat,correct:a+b+c,total:9}),studentUid:id}}
const records=[record('low',0,0,1),record('fresh',3,3,3,1),record('consolidate',2,2,2),record('extend',3,3,3),record('old',3,3,3,0,45),record('low',3,3,3,0,2),record('old',1,1,1,0,60),record('outsider',3,3,3),record('other',3,3,3),record('missing',2,2,2,0,0,scope,now+10*60000),{...record('missing',2,2,2),levels:[3,5,5]},{...record('low',0,0,1)}];
test('Teacher-only permission gate, verified identity, class permission and catalogue route',()=>{
 assert.ok(core.access(teacher));assert.ok(can(teacher,page));
 for(const state of [null,{...teacher,ready:false},{...teacher,error:'nope'},{...teacher,user:{uid:'a',emailVerified:false}},{...teacher,member:{...teacher.member,role:'student',permissions:{[page.id]:true}}},{...teacher,member:{...teacher.member,status:'pending'}},{...teacher,member:{...teacher.member,permissions:{[page.id]:false}}},{...teacher,member:{...teacher.member,permissions:{'teacher-classes.html':false}}}]){assert.equal(core.access(state),false);assert.equal(can(state,page),false)}
 const pages=runner('page-catalog.mjs',{},'return PAGES');const p=pages.find(p=>p.id===page.id);assert.ok(p?.teacherDefault&&!p.studentDefault);
 for(const path of ['teacher-area.html','teacher-classes.html'])assert.ok(read(path).includes('href="teacher-interventions.html"'));
});
test('Scope-specific groups are temporary, roster limited, latest validated evidence only, stale and repeated results separated',()=>{
 const p=core.buildPlan(A,roster,records,scope,{now,freshDays:30}),group=id=>p.groups.find(g=>g.id===id).rows.map(r=>r.uid);
 assert.equal(p.roster,6);assert.equal(p.observed,5);assert.equal(p.stale,1);assert.equal(p.repeated,1);
 assert.deepEqual(group('reteach'),['low']);assert.deepEqual(group('fresh'),['fresh','old']);assert.deepEqual(group('consolidate'),['consolidate']);assert.deepEqual(group('extend'),['extend']);assert.deepEqual(group('unseen'),['missing']);
 assert.equal(p.groups[0].rows[0].attempts,2);assert.equal(p.groups[0].rows[0].previous.correct,9);assert.equal(p.groups[0].rows[0].latest.correct,1);
 const wider=core.buildPlan(A,roster,records,scope,{now,freshDays:60});assert.ok(wider.groups.find(g=>g.id==='extend').rows.some(r=>r.uid==='old'));
 const empty=core.buildPlan(A,roster,[],scope,{now});assert.equal(empty.groups.find(g=>g.id==='unseen').rows.length,6);assert.equal(empty.groups.find(g=>g.id==='reteach').rows.length,0);
 const csv=core.csvPlan(A,p,'=Test class',true);assert.ok(csv.includes("'=Test class")&&csv.includes('Class data capped')&&!csv.includes('outsider')&&!csv.includes('Name other'));assert.equal(csv.split('\r\n').length,7);
});
test('Every one of the 259 adaptive curriculum scopes links to real existing lessons in the correct subject and year',()=>{
 let n=0,count=0;const ph=new Set();for(let y=7;y<=12;y++){const m=manifest(y);for(const s of A.scopes.filter(s=>s.year===y)){const lessons=core.mappedLessons(s,m,physics);assert.ok(lessons?.length,s.id);for(const l of lessons){assert.ok(m[s.course].some(r=>r[0]===l.id),l.id);const u=new URL(core.lessonHref(s,l),'https://example.test/');assert.equal(u.searchParams.get('course'),s.course);assert.equal(u.searchParams.get('year'),String(y));assert.equal(u.searchParams.get('topic'),l.id);if(s.course==='Physics ATAR')ph.add(l.id);else count++}n++}}
 assert.equal(n,259);assert.equal(count,8600);assert.equal(ph.size,280);
});
class NodeMock{
 constructor(tag){this.tagName=tag.toUpperCase();this.nodeType=1;this.children=[];this.events={};this.attrs={};this._text='';this.value='';this.className='';this.dataset={};}
 get textContent(){return this._text+this.children.map(n=>n.textContent).join('')}set textContent(t){this._text=String(t);this.children=[]}
 append(...a){this.children.push(...a)}prepend(...a){this.children.unshift(...a)}replaceChildren(...a){this._text='';this.children=a}setAttribute(k,v){this.attrs[k]=v}addEventListener(k,v){this.events[k]=v}descendants(){return this.children.flatMap(n=>[n,...n.descendants()])}click(){if(!this.disabled)return this.events.click?.()}
}
const tick=()=>new Promise(r=>setImmediate(r));
test('Teacher planner shows owned class only, evidence groups, scope lesson links, CSV and clears on logout',async()=>{
 const host=new NodeMock('section'),document={getElementById:()=>host,createElement:t=>new NodeMock(t)},room={code:'ABCDEFGH',ownerUid:'teacher-a',name:'Test class'},otherRoom={code:'ZZZZZZZZ',ownerUid:'other',name:'Other class'},calls=[];let observer,exported=null,printed=0;
 const ui=runner(pr+'ui.mjs',{document},'return {el,button,link,field,metric,table}');
 runner(prefix+'planner.mjs',{...core,...ui,A,document,window:{print:()=>printed++},observeAccess:fn=>observer=fn,listTeacherClasses:async()=>[room,otherRoom],loadTeacherClass:async(uid,r)=>{calls.push([uid,r.code]);return {students:roster,records,capped:false}},fetch:async()=>({ok:true,json:async()=>manifest(7)}),downloadCsv:(...args)=>exported=args});
 observer({...teacher,member:{...teacher.member,role:'student'}});assert.match(host.textContent,/approved teacher/);assert.equal(calls.length,0);
 observer(teacher);await tick();await tick();await tick();
 assert.deepEqual(calls,[['teacher-a','ABCDEFGH']]);assert.ok(host.textContent.includes(scope.title));assert.ok(host.textContent.includes('Class intervention priorities'));assert.ok(host.textContent.includes('Name low')&&host.textContent.includes('Name missing'));assert.ok(!host.textContent.includes('Other class')&&!host.textContent.includes('Name other'));assert.ok(host.descendants().some(n=>n.tagName==='A'&&n.href.startsWith('topic-hub.html?')));
 const find=t=>host.descendants().find(n=>n.tagName==='BUTTON'&&n.textContent===t);
 find('Print teaching plan').click();assert.equal(printed,1);find('Download group plan CSV').click();assert.ok(exported?.[0].includes(scope.id)&&exported[1].includes('Name low'));
 observer({ready:true,user:null,member:null});assert.ok(!host.textContent.includes('Name low'));assert.ok(host.textContent.includes('Sign in'));
});
test('Changing account during an in-flight roster request discards old class records',async()=>{
 const host=new NodeMock('section'),document={getElementById:()=>host,createElement:t=>new NodeMock(t)},room={code:'ABCDEFGH',ownerUid:'teacher-a',name:'Private class'};let observer,resolve;
 const ui=runner(pr+'ui.mjs',{document},'return {el,button,link,field,metric,table}');
 runner(prefix+'planner.mjs',{...core,...ui,A,document,window:{},observeAccess:fn=>observer=fn,listTeacherClasses:async()=>[room],loadTeacherClass:()=>new Promise(r=>resolve=r),fetch:async()=>({ok:true,json:async()=>manifest(7)}),downloadCsv(){}});
 observer(teacher);await tick();assert.ok(resolve);observer({ready:true,user:null,member:null});resolve({students:roster,records,capped:false});await tick();assert.ok(!host.textContent.includes('Private class')&&!host.textContent.includes('Name low'));
});
