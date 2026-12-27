const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),base=process.env.LV_SITE_ROOT?path.resolve(root,process.env.LV_SITE_ROOT):root,read=p=>fs.readFileSync(path.join(base,p),'utf8'),run=p=>new Function(read(p))();
const ad='learning-vault-assets/adaptive-2027/',map='learning-vault-assets/adaptive-admin-2027/';
run(ad+'physics-bank.js');run(ad+'catalog.js');run(ad+'engine.js');
const E=globalThis.LVAdaptive2027,C=globalThis.LVAdaptiveCatalog2027,core=new Function(read(map+'core.mjs').replace(/^export /gm,'')+'\nreturn {isOwner,tiers,scopeIndex,getLessons,filterBank,expected,routeMatrix,makePreview,exportBank,csv}')();
const wm={};new Function('window',read('learning-vault-assets/outcomes-2027/physics-map.js'))(wm);const physicsMap=wm.PhysicsOutcomeMap2027;globalThis.PhysicsOutcomeMap2027=physicsMap;
const can=new Function(read('access-policy.mjs').replace(/^export /gm,'')+'\nreturn canOpenPage')(),index=core.scopeIndex(E,C,physicsMap);
const manifests=new Map();for(let y=7;y<=12;y++)manifests.set(y,JSON.parse(read('learning-vault-assets/curriculum-planner/year'+y+'.json')));
for(const e of C.entries){const p=path.join(base,ad+e.file);if(process.env.LV_ADMIN_PARTIAL==='1'&&!fs.existsSync(p))continue;E.registerPractice(JSON.parse(fs.readFileSync(p,'utf8')),e)}
const owner={ready:true,admin:true,user:{uid:'owner',emailVerified:true},error:null},member={ready:true,admin:false,user:{uid:'student',emailVerified:true},member:{role:'student',status:'active',registrationVersion:2,permissions:{'admin-adaptive-map.html':true}}};
test('admin mapping denied to students, teachers, pending and unverified owners regardless of page permission',()=>{
 const page={id:'admin-adaptive-map.html',adminOnly:true,teacherDefault:true,studentDefault:true};
 for(const s of [member,{...member,member:{...member.member,role:'teacher'}},{...owner,ready:false},{...owner,user:{...owner.user,emailVerified:false}},{...owner,error:'unavailable'},null]){assert.equal(core.isOwner(s),false);assert.equal(can(s,page),false);assert.equal(can(s,{id:page.id}),false)}
 assert.ok(core.isOwner(owner)&&can(owner,page));const pages=new Function(read('page-catalog.mjs').replace(/^export /gm,'')+'\nreturn PAGES')();assert.equal(pages.find(p=>p.id===page.id).adminOnly,true);assert.match(read('admin-access.html'),/href="admin-adaptive-map\.html"/);assert.match(read('admin-access.mjs'),/filter\(p=>p\.adminOnly!==true\)/);
});
test('all catalogue scopes map to real lesson IDs and all loaded questions retain five difficulty tiers',()=>{
 assert.equal(index.length,259);assert.equal(new Set(index.map(o=>o.course)).size,24);assert.equal(new Set(index.map(o=>o.id)).size,259);
 let questions=0,other=0;const physics=new Set();
 for(const o of index){const rows=core.getLessons(o,manifests.get(o.year),physicsMap);assert.ok(rows?.length>0,o.id);assert.equal(rows.length,o.lessonCount);for(const r of rows){assert.ok(manifests.get(o.year)[o.course].some(x=>x[0]===r.id),r.id);if(o.course==='Physics ATAR')physics.add(r.id);else other++}
 const pool=E.source.bank[o.id];if(!pool&&process.env.LV_ADMIN_PARTIAL==='1')continue;assert.ok(pool,o.id);assert.deepEqual(pool.map(a=>a.length),core.tiers);
 for(let l=1;l<=5;l++){const items=core.filterBank(E,o.id,l);assert.equal(items.length,core.tiers[l-1]);for(const q of items){assert.equal(q.level,l);assert.ok(q.prompt&&q.why&&q.skill&&q.family);assert.ok(E.mark(q,String(q.answer)));assert.ok(core.expected(q)!==undefined)}questions+=items.length}
 const first=pool[0][0];assert.ok(core.filterBank(E,o.id,0,'',first.id).some(q=>q.id===first.id));assert.ok(core.exportBank(o,[first],E).includes(first.id));assert.equal(core.filterBank(E,o.id,0,'number').length,pool.flat().filter(q=>q.type==='number').length);
 }assert.equal(other,8600);assert.equal(physics.size,280);assert.equal(questions,E.source.outcomes.length*33);if(!process.env.LV_ADMIN_PARTIAL)assert.equal(questions,8547)
});
test('every possible adaptive branch uses the actual selection and marking engine without persistent writes',()=>{
 const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('Admin preview accessed persistent storage')}});
 try{let n=0;for(const o of E.source.outcomes){for(const route of core.routeMatrix(E)){const p=core.makePreview(E,o.id,()=>.42);assert.equal(p.display().length,3);p.step(route.first);p.step(route.second);p.step(2);assert.equal(p.report.correct,route.first+route.second+2);assert.equal(p.report.total,9);assert.deepEqual(p.report.stages.map(s=>s.level),route.levels);assert.deepEqual(p.report.stages.map(s=>s.items.filter(i=>i.correct).length),[route.first,route.second,2]);assert.equal(new Set(E.review(p.report).map(q=>q.id)).size,9);n++}}assert.equal(n,E.source.outcomes.length*9);if(!process.env.LV_ADMIN_PARTIAL)assert.equal(n,2331)}finally{if(previous)Object.defineProperty(globalThis,'localStorage',previous);else delete globalThis.localStorage}
 assert.equal(core.csv([['=1+2','hello "world"']]),'"\'=1+2","hello ""world"""')
});
class NodeMock{
 constructor(tag){this.tagName=tag.toUpperCase();this.nodeType=1;this.children=[];this.events={};this.attrs={};this._text='';this.value='';this.className='';this.dataset={};}
 get textContent(){return this._text+this.children.map(n=>n.textContent).join('')}set textContent(t){this._text=String(t);this.children=[]}
 append(...a){this.children.push(...a)}replaceChildren(...a){this._text='';this.children=a}setAttribute(k,v){this.attrs[k]=v}addEventListener(k,v){this.events[k]=v}descendants(){return this.children.flatMap(n=>[n,...n.descendants()])}click(){if(!this.disabled)return this.events.click?.()}
}
const tick=()=>new Promise(r=>setImmediate(r));
test('admin page renders real answers, simulates a route and clears the audit after logout',async()=>{
 const host=new NodeMock('div'),document={getElementById:id=>host,createElement:t=>new NodeMock(t)},location={search:''},fetch=async url=>({ok:true,json:async()=>manifests.get(11)});let observer;
 const deps={observeAccess:fn=>observer=fn,...core,document,location,fetch};
 const src=read(map+'dashboard.mjs').replace(/^import .*$/gm,'').replaceAll('import.meta.url',"'https://example.test/learning-vault-assets/adaptive-admin-2027/dashboard.mjs'").replace(/await Promise\.all\(\[import\(bankRoot[^\n]+?\]\)\;await import\(bankRoot[^;]+\);/,'await Promise.resolve();');
 assert.ok(!src.includes('import(bankRoot'));
 new Function(...Object.keys(deps),src)(...Object.values(deps));
 const find=(tag,name)=>host.descendants().find(x=>x.tagName===tag&&x.textContent===name);
 await observer(member);assert.match(host.textContent,/Administrator access required/);assert.ok(!host.textContent.includes('Question bank'));
 await observer(owner);await tick();await tick();assert.match(host.textContent,/Adaptive questioning map/);assert.match(host.textContent,/8547/);assert.match(host.textContent,/Explanation/);assert.ok(host.descendants().some(n=>n.tagName==='ARTICLE'));
 find('BUTTON','Branch simulator').click();find('BUTTON','Start route preview').click();find('BUTTON','Simulate 3/3').click();find('BUTTON','Simulate 0/3').click();find('BUTTON','Simulate 2/3').click();assert.match(host.textContent,/Preview complete/);assert.match(host.textContent,/5 \/ 9 simulated correct/);
 find('BUTTON','Linked lessons').click();assert.match(host.textContent,/Curriculum and lesson mapping/);assert.ok(host.descendants().some(n=>n.tagName==='A'&&n.href?.startsWith('topic-hub.html?')));
 await observer({ready:true,admin:false,user:null});assert.match(host.textContent,/Administrator access required/);assert.ok(!host.textContent.includes('Explanation'));
});
