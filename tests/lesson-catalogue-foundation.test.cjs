const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),zlib=require('node:zlib');
const root=path.resolve(process.env.LV_SITE_ROOT||path.join(__dirname,'..')),read=p=>fs.readFileSync(path.join(root,p),'utf8'),json=p=>JSON.parse(read(p));
const hub=read('topic-hub.html');
assert.ok(!/access-bootstrap\.js/.test(read('curriculum-library.html')),'Public curriculum catalogue must not receive a login gate');
assert.ok(/access-bootstrap\.js/.test(hub),'Private lesson hub must retain its login gate');
const scripts=[...hub.matchAll(/<script[^>]*src="([^"]+)"/g)].map(m=>m[1].split('?')[0]);
const manifest=y=>json('learning-vault-assets/curriculum-planner/year'+y+'.json');
const physics=json('learning-vault-assets/physics-2027/catalogue.json');
const htmlRefs=source=>[...source.matchAll(/(?:src|href)="([^"]+)"/g)].map(m=>m[1].split(/[?#]/)[0]).filter(p=>/\.(?:js|mjs|css)$/.test(p)&&!/^https?:/.test(p));
test('Deployed lesson hub and curriculum catalogue have their local scripts and styles',()=>{
 for(const file of ['topic-hub.html','curriculum-library.html','curriculum-planner.html','interactive-physics-motion.html']){
   for(const ref of htmlRefs(read(file)))assert.ok(fs.statSync(path.join(root,ref)).isFile(),file+' missing '+ref);
 }
});
test('Every Physics lesson ID has a non-empty, decompressible teaching document',()=>{
 const byFile=new Map();
 for(const lesson of physics){assert.match(lesson.id,/^y(11|12)-t[1-4]-w\d{2}-l[1-4]$/);assert.ok(!lesson.file.includes('..'));const group=byFile.get(lesson.file)||[];group.push(lesson.id);byFile.set(lesson.file,group)}
 for(const [file,ids] of byFile){
  let content=jsonPhysics(file);assert.deepEqual(Object.keys(content).sort(),ids.slice().sort(),file+' lesson IDs differ from catalogue');
  for(const id of ids)assert.ok(typeof content[id]==='string'&&content[id].trim().length>100,id+' empty teaching document');
 }
 function jsonPhysics(file){return JSON.parse(zlib.gunzipSync(Buffer.from(read('learning-vault-assets/physics-2027/'+file).trim(),'base64')).toString('utf8'))}
});
test('Planner and public catalogue match live reader IDs and lesson titles for every course',()=>{
 const W={},D={readyState:'loading',getElementById:()=>null,addEventListener:()=>{},querySelector:()=>null,querySelectorAll:()=>[]},sandbox=vm.createContext({window:W,document:D});
 const included=scripts.filter(p=>/-atar-course\.js$|^year[789]|^year10-student-lessons|^human-biology-(fresh|textbook|year11)|^business-year1[12]-catalog|learning-vault-assets\/(?:browse-2027|lower-science-2027|lower-hass-maths-2027|senior-hass-maths-2027|science-2027|english-2027|health-2027|quality-2027\/health-pe-models)/.test(p)&&!/player|visuals|\.css$/.test(p)&&!p.includes('physics-2027'));
 for(const p of included)vm.runInContext(read(p),sandbox,{filename:p,timeout:10000});
 assert.ok(W.LVAuthoredBusinessATAR.length>0,'authored Business source was not preserved');
 assert.ok(W.LVAuthoredBusinessATAR.every(m=>m.screens.length>0),'authored Business teaching screens missing');
 assert.ok(W.BusinessATAR.some(m=>m.sourceLesson),'legacy Business references unexpectedly lost');
 let total=0,combinations=0;
 for(const y of [7,8,9,10,11,12]){
  const data=manifest(y);
  for(const [c,rows] of Object.entries(data)){
   combinations++;total+=rows.length;assert.ok(rows.length,c+' empty');
   let items;
   if(c==='Physics ATAR')items=physics.filter(x=>x.year===y);
   else if(c==='Science')items=[...W.LowerScience2027Reader.dataset.values()].flat().filter(x=>x.year===y);
   else if(['Mathematics','Humanities and Social Sciences'].includes(c))items=[...W.LowerHassMathReader.dataset.values()].flat().filter(x=>x.course===c&&x.year===y);
   else if(W.Science2027Reader.has(c))items=W.Science2027Reader.build(c,y);
   else if(W.SeniorHassMathReader.courses.includes(c))items=W.SeniorHassMathReader.catalogue(c,y);
   else if(c.includes('English'))items=W.English2027Reader.catalogue(c,y);
   else items=W.Health2027Reader.catalogue(c,y);
   const map=new Map(items.map(x=>[x.id,x.title]));
   assert.equal(items.length,map.size,c+' reader has duplicate IDs');
   assert.equal(rows.length,map.size,'Year '+y+' '+c+' reader and manifest count differ');
   const unique=new Set();
   for(const row of rows){const [id,title,strand,topic,term,week,slot]=row;assert.ok(id&&title&&strand&&topic,'incomplete metadata '+c+' '+id);assert.ok(!unique.has(id),'duplicate catalogue ID '+c+' '+id);unique.add(id);assert.ok(Number.isInteger(week)&&Number.isInteger(slot),'invalid lesson sequence '+id);assert.equal(map.get(id),title,'Year '+y+' '+c+' '+id+' title or ID mismatch')}
  }
 }
 assert.ok(total>=8880,'lessons disappeared from current catalogue');assert.ok(combinations>=60,'course/year combinations disappeared');
 console.log('Verified '+total+' distinct lesson routes across '+combinations+' course/year combinations.');
});
test('Lesson account return is confined to the local topic hub',()=>{
 let account=read('account.mjs'),start=account.indexOf('function lessonReturn()'),end=account.indexOf('async function returnIfAllowed',start);assert.ok(start>0&&end>start);const source=account.slice(start,end);
 const check=nextParam=>vm.runInNewContext(source+';lessonReturn()',{nextParam,location:{href:'https://example.test/science-vault-wa/account.html'},URL});
 assert.equal(check('topic-hub.html?course=Physics+ATAR&year=11&topic=y11-t1-w01-l1'),'https://example.test/science-vault-wa/topic-hub.html?course=Physics+ATAR&year=11&topic=y11-t1-w01-l1');
 for(const bad of ['https://bad.example','//bad.example','../topic-hub.html','topic-hub.html/../evil.html','topic-hub.html.evil','javascript:alert(1)'])assert.equal(check(bad),null,bad);
});

test('Interactive physics sample is public, linked and leaves full lesson access intact',()=>{const page=read('interactive-physics-motion.html');assert.ok(!/access-bootstrap\.js|site-shell\.js/.test(page),'Public sample unexpectedly gated or wrapped');assert.deepEqual([...page.matchAll(/data-stage="(\d+)"/g)].map(m=>Number(m[1])),Array.from({length:15},(_,i)=>i));assert.match(page,/topic-hub\.html\?course=Physics\+ATAR&year=11&unit=All\+strands&topic=y11-t1-w05-l1/);assert.ok(manifest(11)['Physics ATAR'].some(r=>r[0]==='y11-t1-w05-l1'));assert.match(read('curriculum-library.js'),/interactive-physics-motion\.html/);new vm.Script(read('interactive-physics-motion.js'));});

test('Expanded lesson preserves theory and practice, and has a ten-item mastery check',()=>{
 const html=read('interactive-physics-motion.html'),js=read('interactive-physics-motion.js');
 for(const term of ['Equation 1','Equation 2','Equation 3','Equation 4','Vertical motion','ATAR-style examination practice','written-answer','reading-content'])assert.ok(html.toLowerCase().includes(term.toLowerCase()),'Missing '+term);
 const catalog=js.slice(js.indexOf('const $='),js.indexOf('let state=fresh()'));
 const evaluation=js.slice(js.indexOf('function valid('),js.indexOf('function mark('));
 const model=vm.runInNewContext(catalog+';let state=fresh();'+evaluation+';({questions,state,valid,correct,isFinished,groups,TOTAL,PASS,stages})');
 assert.equal(model.stages.length,15);assert.equal(model.TOTAL,10);assert.equal(model.PASS,8);
 const ids=new Set();
 for(const [group,questions] of Object.entries(model.questions)){
  assert.match(html,new RegExp('id="'+group+'-questions"'));
  for(const q of questions){assert.ok(!ids.has(q.id));ids.add(q.id);model.state.answers[q.id]=q.options?q.answer:String(q.answer);assert.ok(model.correct(q),q.id);model.state.checked[q.id]=true}
 }
 assert.equal(ids.size,42);
 model.state.mastery=7;assert.equal(model.isFinished(13),false);
 model.state.mastery=8;assert.equal(model.isFinished(13),true);
 assert.equal(model.isFinished(12),false);model.state.written='Written attempt';model.state.examReviewed=true;assert.equal(model.isFinished(12),true);
});

test('All 280 Physics lessons load interactive mastery without replacing the textbook',()=>{
 const W={},sandbox=vm.createContext({window:W});
 for(const p of ['mastery-bank.js','interactive-index.js','interactive-player.js'])vm.runInContext(read('learning-vault-assets/physics-2027/'+p),sandbox,{filename:p});
 const index=W.PhysicsInteractiveIndex2027,bank=W.PhysicsMasteryBank2027.topics,api=W.PhysicsInteractive2027;
 assert.equal(Object.keys(bank).length,100);
 for(const [k,v] of Object.entries(bank)){assert.ok(v.reason.length>40,k);assert.equal(v.items.length,3,k)}
 assert.deepEqual(Object.keys(index).sort(),physics.map(m=>m.id).sort());
 let total=0;
 for(const m of physics){
  const row=index[m.id];assert.ok(row.keys.length);for(const k of row.keys)assert.ok(bank[k],m.id+' missing '+k);
  const questions=api.buildMastery(m.id);assert.ok(questions.length>=5&&questions.length<=10,m.id);total+=questions.length;
  const all={};for(const q of questions){assert.ok(q.explanation&&q.prompt);if(q.type==='number')assert.ok(Number.isFinite(q.answer));else assert.ok(Number.isInteger(q.answer)&&q.answer>=0&&q.answer<q.options.length);all[q.id]=q.answer}
  assert.equal(api.scoreMastery(questions,all),questions.length,m.id);assert.equal(api.scoreMastery(questions,{}),0,m.id);
 }
 assert.ok(total>=1400);
 assert.equal(Object.values(index).filter(r=>['test','exam','portfolio'].includes(r.mode)).length,25);
 assert.match(read('learning-vault-assets/physics-2027/reader.js'),/PhysicsInteractive2027\?\.mount\(page,content,m,\{photo:/);
 assert.match(read('learning-vault-assets/physics-2027/interactive-player.js'),/Textbook mode/);
 assert.match(read('learning-vault-assets/physics-2027/interactive-player.js'),/anchor\.replaceWith\(node\)/);
 console.log('Verified '+physics.length+' Physics lessons, '+total+' lesson mastery items and '+Object.keys(bank).length+' topic models.');
});

test('Physics reader starts, lists and opens both year levels, including print controls',async()=>{
 const prefix='learning-vault-assets/physics-2027/',els=new Map();
 class Element{
  constructor(tag='div'){this.tagName=tag.toUpperCase();this.children=[];this.events={};this.dataset={};this.hidden=false;this.value='';this.className='';this.textContent=''}
  append(...nodes){this.children.push(...nodes)}
  replaceChildren(...nodes){this.children=nodes}
  querySelector(s){if(s.startsWith('.'))return this.children.find(n=>n.className===s.slice(1))||null;return null}
  addEventListener(name,fn){this.events[name]=fn}
  focus(){}
  scrollIntoView(){}
 }
 const rootEl=new Element('section');rootEl.querySelector=s=>{if(!els.has(s))els.set(s,new Element());return els.get(s)};
 const D={currentScript:{src:'https://example.test/science-vault-wa/'+prefix+'reader.js'},getElementById:id=>id==='physics-2027'?rootEl:null,createElement:tag=>new Element(tag)};
 const opened=[],mounts=[],listed=[],printed=[];
 const W={LessonBrowse2027:{matches:()=>true,topics:()=>{},topic:()=>'',group:()=> 'Physics'},PhysicsQuality2027:{render:async(content,meta,raw)=>{assert.ok(raw.length>100);return true}},PhysicsInteractive2027:{mount(page,content,meta,options){assert.equal(typeof options.photo,'function');mounts.push(meta.id)},showTextbook(){printed.push('textbook')}},print(){printed.push('print')}};
 const fetch=async u=>{const p=new URL(u).pathname.split('/'+prefix)[1];if(p.startsWith('thumbs/'))return{ok:false};const body=read(prefix+p);return{ok:true,json:async()=>JSON.parse(body),text:async()=>body}};
 const ctx=vm.createContext({window:W,document:D,fetch,URL,Response,Blob,DecompressionStream,Uint8Array,atob,console,location:{href:'https://example.test/science-vault-wa/topic-hub.html'},history:{pushState(){}}});
 vm.runInContext(read(prefix+'reader.js'),ctx,{filename:prefix+'reader.js'});
 assert.ok(W.Physics2027Reader,'Reader failed to register; lesson catalogue cannot open');
 for(const year of [11,12]){
  const first=physics.find(x=>x.year===year);await W.Physics2027Reader.select(year,'All strands',{onList:items=>listed.push(items.length),onOpen:m=>opened.push(m.id)},first.id);
  assert.equal(W.Physics2027Reader.active().id,first.id);
  assert.equal(els.get('.p27-page').children[0].textContent,first.title);
  assert.equal(els.get('.p27-status').textContent,'');
 }
 assert.deepEqual(listed,[144,136]);
 assert.deepEqual(mounts,opened);
 assert.equal(opened.length,2);
 els.get('.p27-print').events.click();assert.deepEqual(printed,['textbook','print']);
});

test('Every Physics lesson has an illustrative image; the topic visual bank is complete',()=>{
 const prefix='learning-vault-assets/physics-2027/',W={},ctx=vm.createContext({window:W});
 for(const p of ['mastery-bank.js','interactive-index.js','lesson-visuals.js'])vm.runInContext(read(prefix+p),ctx,{filename:p});
 const V=W.PhysicsLessonVisuals2027,B=W.PhysicsMasteryBank2027.topics;
 assert.deepEqual(Object.keys(V.specs).sort(),Object.keys(B).sort());
 let diagramCount=0;
 for(const [k,s] of Object.entries(V.specs)){
  assert.ok(s.title&&s.terms.length>=3&&s.relationship&&s.kind&&s.caption,k);
  if(s.kind==='flow'){assert.ok(s.caption.split(' → ').length>=3,k);continue}
  const context=new Proxy({}, {get:(o,p)=>(...args)=>{assert.ok(args.every(v=>typeof v!=='number'||Number.isFinite(v)),k+' invalid drawing coordinate')},set:()=>true});
  assert.equal(V.draw({getContext:()=>context},s.kind,k),true,'diagram missing '+k);diagramCount++;
 }
 assert.equal(diagramCount,91);
 const photos=new Map();
 for(const year of [11,12])for(const term of [1,2,3,4]){
  const entries=json(prefix+'thumbs/y'+year+'-t'+term+'.json');
  for(const [id,p] of Object.entries(entries)){assert.match(p.src,/^data:image\/(webp|jpeg|png);base64,/);assert.ok(p.alt.trim().length>10,id);photos.set(id,p)}
 }
 for(const m of physics)assert.ok(photos.has(m.id),'Missing photo '+m.id);
 const parts=V.tokens('Horizontal velocity stays constant when ignoring air resistance.', ['projectile','horizontal']);
 assert.ok(parts.some(p=>p.kind==='term'&&p.text==='Horizontal velocity'));
 assert.ok(parts.some(p=>p.kind==='condition'&&p.text==='ignoring air resistance'));
 assert.equal(parts.map(p=>p.text).join(''),'Horizontal velocity stays constant when ignoring air resistance.');
 assert.match(hub,/lesson-visuals\.js\?v=1/);
 assert.match(read(prefix+'interactive-player.js'),/safeVisual\(clearColours\)/); 
});

test('Interactive pictures and model diagrams render and textbook mode restores all original nodes',async()=>{
class Node{
 constructor(tag='',txt=''){this.tagName=tag.toUpperCase();this.textContent=txt;this._children=[];this.parentNode=null;this.className='';this.style={};this.attrs={};this.events={};this.hidden=false;this.classList={contains:x=>this.className.split(' ').includes(x),add:x=>{if(!this.classList.contains(x))this.className+=' '+x},remove:x=>this.className=this.className.split(' ').filter(y=>y!==x).join(' ')}}
 get children(){return this._children.filter(x=>x.tagName!=='#COMMENT'&&x.tagName!=='#TEXT')}
 get lastChild(){return this._children.at(-1)}
 get isConnected(){return true}
 cloneNode(deep=false){const n=new Node(this.tagName,this.textContent);n.className=this.className;n.id=this.id;n.attrs={...this.attrs};n.hidden=this.hidden;if(deep)n.append(...this._children.map(x=>x.cloneNode(true)));return n}
 removeAttribute(k){delete this.attrs[k];if(k==='id')delete this.id}
 detach(){if(this.parentNode){const a=this.parentNode._children;a.splice(a.indexOf(this),1);this.parentNode=null}}
 append(...nodes){for(let n of nodes){n.detach();n.parentNode=this;this._children.push(n)}}
 prepend(n){n.detach();n.parentNode=this;this._children.unshift(n)}
 before(n){this.parentNode.insertBefore(n,this)}
 insertBefore(n,r){n.detach();const i=this._children.indexOf(r);n.parentNode=this;this._children.splice(i,0,n)}
 replaceWith(n){this.parentNode.insertBefore(n,this);this.detach()}
 replaceChildren(...a){for(const n of [...this._children])n.detach();this.append(...a)}
 remove(){this.detach()}
 contains(n){return this===n||this._children.some(x=>x.contains(n))}
 matches(q){return q.split(',').some(s=>{s=s.trim();if(s.startsWith('.'))return this.classList.contains(s.slice(1));if(s.includes('#'))return this.id===s.split('#')[1]&&(!s.split('#')[0]||this.tagName===s.split('#')[0].toUpperCase());return this.tagName===s.toUpperCase()})}
 querySelectorAll(q){return this.descendants().filter(x=>q==='[id]'?!!x.id:x.matches(q))}
 querySelector(q){return this.querySelectorAll(q)[0]||null}
 descendants(){return this.children.flatMap(x=>[x,...x.descendants()])}
 setAttribute(k,v){this.attrs[k]=v}
 addEventListener(k,f){this.events[k]=f}
 click(){this.events.click?.()}
 focus(){}scrollIntoView(){} getContext(){return new Proxy({}, {get:()=>()=>{},set:()=>true})}
}
const map=new Map(),document={createElement:t=>new Node(t),createElementNS:(ns,t)=>{assert.equal(ns,'http://www.w3.org/1998/Math/MathML');return new Node(t)},createTextNode:t=>new Node('#text',t),createComment:t=>new Node('#comment',t)};
const workedRegistry=json('learning-vault-assets/worked-examples-2027/registry.json'),workedIndex=json('learning-vault-assets/worked-examples-2027/shards.json'),workedBase={...workedRegistry},shardKey='Physics ATAR|12|y12-t1-w01-l1';delete workedBase[shardKey];const W={},ctx=vm.createContext({window:W,document,URL,location:{href:'https://example.invalid/learning-vault-assets/physics-2027/interactive-player.js'},fetch:async(url)=>({ok:true,json:async()=>{const file=String(url).split('/').pop();if(file==='registry.json')return workedBase;if(file==='shards.json')return {...workedIndex,[shardKey]:'shard-test-fixture.json'};if(file==='shard-test-fixture.json')return {[shardKey]:workedRegistry[shardKey]};return json('learning-vault-assets/worked-examples-2027/'+file)}}),localStorage:{getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)}});
for(const f of ['mastery-bank','interactive-index','lesson-visuals','interactive-player'])vm.runInContext(read('learning-vault-assets/physics-2027/'+f+'.js'),ctx);
async function exercise(id,assessment){
 const page=new Node('article'),content=new Node('div');page.append(content);const hero=new Node('div');hero.className='qhero';content.append(hero);
 const sections={};const holder=assessment?new Node('details'):content;if(assessment)content.append(holder);
 for(const key of ['goals','review','concepts','examples','sim','practice','exam','exit','resources']){let s=new Node('section');s.id=key;s.append(new Node('h2',key));holder.append(s);sections[key]=s}
 const concept=new Node('h3','Concept A'),para=new Node('p','Explanation'),choice=new Node('div');choice.className='qquiz';sections.concepts.append(concept,para,choice);
 const example1=new Node('div');example1.className='example';const example2=new Node('div');example2.className='example';sections.examples.append(example1,example2);
 const comicPanel=new Node('details');comicPanel.className='lv-comic-summary';page.insertBefore(comicPanel,content);const original=content.descendants().map(x=>x);assert(W.PhysicsInteractive2027.mount(page,content,{id,year:Number(id.slice(1,3)),title:W.PhysicsInteractiveIndex2027[id].title},{photo:async()=>({src:'data:image/webp;base64,abcd',alt:'Physics experiment illustration'})}));const modes=page.querySelector('.p27-ip-modes').children,nav=content.querySelector('.p27-ip-steps'),textbook=modes[1],interactive=modes[0],comic=modes[2],worked=modes[3];assert.equal(modes.length,4,'All four Physics learning modes must be present');assert.equal(worked.textContent,'Worked examples');assert.ok(comic,'Third Physics learning mode missing');
 assert.equal(modes[assessment?1:0].attrs['aria-pressed'],'true');
 interactive.click();await new Promise(r=>setImmediate(r));assert(content.querySelector('.p27-ip-photo'));assert(content.querySelector('img').alt==='Physics experiment illustration');assert(content.classList.contains('p27-ip-active'));assert(content.querySelector('#goals')===sections.goals);
 let model=false;for(const step of [...nav.children]){step.click();await new Promise(r=>setImmediate(r));assert(content.querySelector('.p27-ip-stage').children.length>0);if(content.querySelector('.p27-ip-visual-model'))model=true}assert(model,'topic visual missing');
 comic.click();assert.equal(comic.attrs['aria-pressed'],'true');assert.equal(comicPanel.hidden,false);assert.equal(content.hidden,true);assert(!content.classList.contains('p27-ip-active'));assert.deepEqual(content.descendants().filter(x=>original.includes(x)),original);worked.click();await new Promise(r=>setImmediate(r));assert.equal(worked.attrs['aria-pressed'],'true');const workedPanel=page.querySelector('.lv-we-panel');assert.equal(workedPanel.hidden,false);assert.equal(comicPanel.hidden,true);assert.equal(content.hidden,true);assert.equal(workedPanel.querySelectorAll('.lv-we-card').length,(()=>{const k='Physics ATAR|'+Number(id.slice(1,3))+'|'+id;const shard=workedIndex[k];const entries=workedRegistry[k]||(shard?json('learning-vault-assets/worked-examples-2027/'+shard)[k]:null)||[];if(assessment){assert.ok(entries.every(e=>e.type==='Assessment preparation'),'Assessment registry must not contain worked assessment answers');return 0}return entries.length})());if(id==='y12-t1-w01-l1'){assert.ok(workedPanel.querySelector('math'));assert.ok(workedPanel.querySelector('mfrac'));assert.ok(workedPanel.querySelector('.lv-we-answer'));const firstCard=workedPanel.querySelector('.lv-we-card'),firstQuestion=firstCard.children.find(n=>n.classList.contains('lv-we-diagram')),firstSolution=firstCard.querySelector('.lv-we-solution');assert.ok(firstQuestion,'question diagram must be visible in the question card');assert.ok(firstSolution.querySelector('.lv-we-diagram'),'solution FBD must be inside the reveal');assert.equal(firstQuestion.querySelector('canvas').attrs.role,'img');assert.ok(firstQuestion.querySelector('canvas').attrs['aria-label']);const select=workedPanel.querySelector('select');select.value='Rearranging';select.events.change();assert.equal(workedPanel.querySelectorAll('.lv-we-card').length,1);select.value='Exam-style question';select.events.change();assert.equal(workedPanel.querySelectorAll('.lv-we-card').length,workedRegistry['Physics ATAR|12|y12-t1-w01-l1'].filter(x=>x.type==='Exam-style question').length);assert.ok(workedPanel.querySelector('.lv-we-parts'));assert.ok(workedPanel.querySelector('.lv-we-marking'))}if(assessment)assert.match(workedPanel.querySelector('.lv-we-status').textContent,/Assessment preparation only/);assert.deepEqual(content.descendants().filter(x=>original.includes(x)),original);interactive.click();assert.equal(workedPanel.hidden,true);assert.equal(comicPanel.hidden,true);assert.equal(content.hidden,false);textbook.click();assert(!content.classList.contains('p27-ip-active'));assert(!content.querySelector('.p27-ip-photo'));assert(!content.querySelector('.p27-ip-visual-model'));assert(content.querySelector('#goals')===sections.goals);assert(sections.concepts.children.includes(concept));assert(sections.concepts.children.includes(para));assert(sections.examples.children.includes(example1));assert.deepEqual(content.descendants().filter(x=>original.includes(x)),original);
}

await exercise('y11-t1-w05-l1',false);map.clear();await exercise('y12-t1-w01-l1',false);map.clear();await exercise(Object.entries(W.PhysicsInteractiveIndex2027).find(([,r])=>r.mode==='test')[0],true);
});


test('Shared interactive player preserves original teaching and questions in all six reader families',async()=>{
 const base='learning-vault-assets/', player=base+'interactive-2027/lesson-player.js';
 const readers=['science-2027','lower-science-2027','lower-hass-maths-2027','senior-hass-maths-2027','english-2027','health-2027'];
 assert.ok(scripts.includes(player));for(const r of readers){const file=base+r+'/reader.js';assert.ok(scripts.indexOf(player)<scripts.indexOf(file),r+' loaded before shared player');assert.match(read(file),/LessonInteractive2027\?\.mount\(/);new vm.Script(read(file))}
 class N{
  constructor(tag,txt=''){this.tagName=tag.toUpperCase();this.textContent=txt;this.className='';this._children=[];this.parentNode=null;this.attrs={};this.events={};this.hidden=false;this.value='';this.checked=false}
  get children(){return this._children.filter(x=>x.tagName!=='#TEXT')}
  get isConnected(){return true}
  cloneNode(deep=false){const n=new N(this.tagName,this.textContent);n.className=this.className;n.id=this.id;n.attrs={...this.attrs};n.hidden=this.hidden;if(deep)n.append(...this._children.map(x=>x.cloneNode(true)));return n}
  removeAttribute(k){delete this.attrs[k];if(k==='id')delete this.id}
  get classList(){const n=this;return {contains:c=>n.className.split(' ').includes(c),add(...cs){n.className=Array.from(new Set([...n.className.split(' ').filter(Boolean),...cs])).join(' ')},remove(...cs){n.className=n.className.split(' ').filter(c=>!cs.includes(c)).join(' ')},toggle(c,v){const add=v??!this.contains(c);this[add?'add':'remove'](c);return add}}}
  detach(){if(this.parentNode){this.parentNode._children.splice(this.parentNode._children.indexOf(this),1);this.parentNode=null}}
  append(...a){a.forEach(n=>{n.detach();n.parentNode=this;this._children.push(n)})}
  prepend(...a){a.reverse().forEach(n=>{n.detach();n.parentNode=this;this._children.unshift(n)})}
  after(...a){let parent=this.parentNode,pos=parent._children.indexOf(this)+1;for(let n of a){n.detach();n.parentNode=parent;parent._children.splice(pos++,0,n)}}
  remove(){this.detach()}
  replaceChildren(...a){this._children.slice().forEach(n=>n.detach());this.append(...a)}
  replaceWith(n){const p=this.parentNode,i=p._children.indexOf(this);this.detach();p._children.splice(i,0,n);n.parentNode=p}
  matches(q){return q.split(',').some(raw=>{const s=raw.trim();if(s==='[role="img"]')return this.attrs.role==='img';if(s.startsWith('.'))return this.classList.contains(s.slice(1));const [tag,cls]=s.split('.');return this.tagName===tag.toUpperCase()&&(!cls||this.classList.contains(cls))})}
  contains(n){return this===n||this._children.some(x=>x.contains(n))}
  descendants(){return this.children.flatMap(x=>[x,...x.descendants()])}
  querySelectorAll(q){return this.descendants().filter(x=>q==='[id]'?!!x.id:x.matches(q))}
  querySelector(q){return this.querySelectorAll(q)[0]||null}
  setAttribute(k,v){this.attrs[k]=String(v)}
  addEventListener(k,f){this.events[k]=f}
  click(){this.events.click?.()}
  scrollIntoView(){}
 }
 const map=new Map(),listeners={},document={createElement:t=>new N(t),createTextNode:s=>new N('#text',s)};
 const W={localStorage:{getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)},addEventListener:(k,fn)=>listeners[k]=fn};
 const ctx=vm.createContext({window:W,document,console,URL,location:{href:'https://example.invalid/learning-vault-assets/interactive-2027/lesson-player.js'},fetch:async()=>({ok:true,json:async()=>({})}),URLSearchParams});vm.runInContext(read(player),ctx);
 vm.runInContext(read('learning-vault-assets/mastery-2027/mastery.js'),ctx); W.LessonMastery2027.setAccount({ready:true,user:{uid:'student'},member:{role:'student',status:'active',yearGroup:11,subjects:readers}},()=>true);vm.runInContext(read('learning-vault-assets/revision-2027/revision.js'),ctx); const A=W.LessonInteractive2027;
 const bank=A.getBank({title:'Cell membrane',m:{bank:[{q:'What crosses the cell membrane?',o:['Water','A whole cell'],a:0,why:'Water can move by osmosis.'},['Which is a cell structure?',['Membrane','Rock'],0,'A membrane is a cell structure.'],{q:'Invalid',o:['A','B'],a:8}]}});
 assert.equal(bank.length,2);assert.equal(bank[0].correct,0);
 for(const name of readers){
  const page=new N('article'),mk=(tag,cls,txt)=>{const n=new N(tag,txt);n.className=cls||'';return n};
  const english=/english|health/.test(name),header=mk('header',english?'e27-chapter':'s27-chapter-head');header.append(new N('h1','Cell membrane'));page.append(header);
  const goal=mk('section','s27-goal-grid');goal.append(new N('h2','Learning goals'),new N('p','Describe the membrane.'));page.append(goal);
  const wrap=mk('section','s27-reading');const heading=new N('h2','Concept instruction'),sub=mk('div','s27-subsection');const para=new N('p','Water can cross a membrane.'),figure=new N('figure'),img=new N('img');figure.append(img);sub.append(new N('h3','Membrane structure'),para,figure);wrap.append(heading,sub);page.append(wrap);
  const workedSource=mk('section','s27-examples');workedSource.append(new N('h2','Worked examples'),new N('p','Modelled membrane explanation.'));page.append(workedSource);
   const practice=mk('section',english?'e27-practice':'s27-worksheet'),question=mk('div',english?'e27-question':'s27-question'),solution=new N('details');question.append(new N('p','Explain why water crosses the membrane.'),solution);practice.append(new N('h2','Independent practice'),question);page.append(practice);
  const ref=mk('section','s27-references');ref.append(new N('h2','References'),new N('p','Resource link'));page.append(ref);
  const original=page.descendants().slice(),meta={id:name,title:'Cell membrane',m:{bank:[['Which is a cell structure?',['Membrane','Rock'],0,'A membrane is a cell structure.']]}};
  const plan=A.plan(page);assert.ok(plan.stages.length>=3);assert.equal(new Set(plan.stages.flatMap(s=>Array.from(s.nodes))).size,plan.units.length);assert.ok(plan.units.includes(sub));assert.ok(plan.units.includes(question));
  const inst=A.mount(page,meta,{course:name,year:11});assert.ok(inst,name+' did not mount');assert.ok(page.classList.contains('lv-ip-active'));assert.ok(page.querySelector('.lv-revision-lesson'));assert.ok(page.querySelectorAll('.lv-co-lesson-link').some(a=>a.href?.startsWith('adaptive-assessment.html?')),name+' missing adaptive practice link');
  const pick=page.querySelector('.lv-ip-select'),visited=new Set();
  for(let i=0;i<pick.children.length;i++){pick.value=String(i);pick.events.change();for(const n of plan.units)if(!n.classList.contains('lv-ip-off'))visited.add(n)}
  assert.equal(visited.size,plan.units.length,name+' hides an original teaching block permanently');assert.ok(page.querySelector('.lv-mastery-check'));const check=page.querySelector('.lv-mastery-check');check.querySelector('.lv-mastery-btn').click();const radios=check.querySelectorAll('input');const correct=radios.find(r=>String(r.parentNode._children[1]?.textContent).trim()==='Membrane');assert.ok(correct);correct.events.change();check.querySelector('.lv-mastery-btn').click();assert.match(check.querySelector('.lv-mastery-result').textContent,/1 \/ 1 correct/);assert.equal(W.LessonMastery2027.load().lessons[W.LessonMastery2027.key({course:name,year:11,id:name})].attempts.at(-1).earned,1);assert.ok(Object.values(W.LessonRevision2027.load().cards).some(c=>c.lesson.course===name&&c.question.prompt==='Which is a cell structure?'));
  const modes=page.querySelector('.lv-ip-mode').children;assert.equal(modes.length,4,name+' all four learning modes must be present');assert.equal(modes[3].textContent,'Worked examples');modes[2].click();assert.ok(page.classList.contains('lv-ip-comic-active'));assert.equal(page.querySelector('.lv-ip-comic-panel').hidden,false);assert.equal(modes[2].attrs['aria-pressed'],'true');modes[3].click();await new Promise(r=>setImmediate(r));assert.ok(page.classList.contains('lv-ip-worked-active'));const workedPanel=page.querySelector('.lv-we-panel');assert.equal(workedPanel.hidden,false);assert.equal(modes[3].attrs['aria-pressed'],'true');assert.equal(page.querySelector('.lv-ip-comic-panel').hidden,true);assert.ok(workedPanel.descendants().some(n=>n.textContent==='Modelled membrane explanation.'));assert.ok(!workedPanel.descendants().some(n=>n.textContent==='Explain why water crosses the membrane.'));modes[1].click();assert.equal(workedPanel.hidden,true);assert.ok(!page.classList.contains('lv-ip-worked-active'));assert.ok(!page.classList.contains('lv-ip-comic-active'));assert.equal(page.querySelector('.lv-ip-comic-panel').hidden,true);assert.ok(!page.classList.contains('lv-ip-active'));assert.equal(page.querySelectorAll('.lv-ip-off').length,0);assert.deepEqual(page.descendants().filter(n=>original.includes(n)),original);assert.ok(practice.querySelector('details')===solution);assert.ok(page.querySelector('img')===img);
  modes[0].click();listeners.beforeprint();assert.equal(page.querySelectorAll('.lv-ip-off').length,0);listeners.afterprint();assert.ok(page.classList.contains('lv-ip-active'));
  modes[1].click();map.delete('lv-interactive-2027:mode');
 }
});


test('Lesson mastery distinguishes diagnostic, fresh assessment evidence, repeats, progress, and account isolation',()=>{
 const storage=new Map(),W={localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}};
 const ctx=vm.createContext({window:W,document:{},URLSearchParams});vm.runInContext(read('learning-vault-assets/mastery-2027/mastery.js'),ctx);const M=W.LessonMastery2027;
 const access=uid=>({ready:true,user:{uid},member:{role:'student',status:'active',yearGroup:11}}),allowed=(m,c,y)=>y===m.yearGroup&&c==='Physics ATAR';
 const a={id:'y11-t1-w01-l1',title:'SI units',course:'Physics ATAR',year:11};
 const b={...a,id:'y11-t1-w01-l2',title:'Unit conversions'};
 const raw=Array.from({length:12},(_,i)=>({prompt:'Convert practice measurement '+i,options:['Correct unit '+i,'Wrong unit '+i],answer:0,explanation:'Use the SI unit.'}));
 const bank=M.normalise(raw),answers=(items,yes=true)=>Object.fromEntries(Array.from(items,q=>[q.id,yes?q.answer:1-q.answer]));
 M.setAccount(access('one'),allowed);assert.equal(M.account(),'one');
 let d=M.select(M.load(),a,bank,'diagnostic');assert.equal(d.length,3);
 let da=M.recordAttempt(a,'diagnostic',d,answers(d),M.account(),1000);assert.equal(da.earned,3);assert.equal(da.status,'Diagnostic completed');
 let m=M.select(M.load(),a,bank,'mastery');assert.equal(m.length,6);assert.ok(m.every(q=>!d.some(x=>x.id===q.id)));
 assert.equal(M.recordAttempt(a,'mastery',m,{},M.account(),2000),null,'incomplete answers must not score');
 let r=M.recordAttempt(a,'mastery',m,answers(m),M.account(),2000);
 assert.equal(r.fresh,6);assert.equal(r.status,'Mastery demonstrated');
 const retry=M.recordAttempt(b,'mastery',m,answers(m),M.account(),3000);assert.equal(retry.fresh,0);assert.equal(retry.status,'Developing','repeated module questions never increase mastery in a sibling lesson');
 const review=M.recordAttempt(a,'mastery',m,answers(m,false),M.account(),4000);assert.equal(review.fresh,0);assert.equal(review.status,'Mastery demonstrated','practice repeats do not replace independent evidence');
 const later=M.select(M.load(),a,bank,'mastery');assert.equal(later.filter(q=>![...d,...m].some(x=>x.id===q.id)).length,3);
 const follow=M.recordAttempt(a,'mastery',later,answers(later),M.account(),86400000+3000);assert.equal(follow.status,'Secure');assert.equal(follow.fresh,3);
 assert.equal(M.status(M.load().lessons[M.key(a)],86400000*9),'Follow-up due');
 assert.equal(M.recordProgress(a,4,4),true);assert.equal(M.load().lessons[M.key(a)].finished,true);
 assert.equal(M.recordProgress({...a,year:12},1,4),false,'outside approved year');
 assert.equal(M.recordProgress(a,5,4),false);
 assert.equal(M.markShared(a,follow.id),true);assert.equal(M.load().lessons[M.key(a)].attempts.at(-1).shared,true);
 const n=M.normalise([{prompt:'Calculate force in N',type:'number',answer:24,tolerance:.36,unit:'N',why:'Multiply mass by acceleration.'}])[0];
 assert.ok(M.mark(n,'24.2'));assert.equal(M.mark(n,'25'),false);assert.equal(M.mark(n,''),false);
 assert.equal(M.normalise([raw[0],raw[0],{q:'Invalid',options:['A','B'],answer:4}]).length,1);
 assert.match(M.href(a),/topic=y11-t1-w01-l1/);
 M.setAccount(access('two'),allowed);assert.equal(Object.keys(M.load().lessons).length,0);assert.equal(M.recordProgress(a,1,4,'one'),false);
 assert.equal(M.recordAttempt(a,'mastery',m,answers(m),'one'),null);
 M.setAccount({ready:true,user:{uid:'teacher'},member:{role:'teacher',status:'active'}},allowed);assert.equal(M.account(),null);assert.equal(M.recordProgress(a,1,4),false);
 M.setAccount(access('one'),allowed);assert.ok(M.load().lessons[M.key(a)].finished);
 assert.ok([...storage.keys()].every(k=>k.startsWith('lv-mastery-v1:')));
});
test('Mastery learner dashboard and all lesson player integrations are linked without replacing the login gate',()=>{
 const p='learning-vault-assets/mastery-2027/mastery.js';
 assert.ok(scripts.indexOf(p)>=0&&scripts.indexOf(p)<scripts.indexOf('learning-vault-assets/physics-2027/interactive-player.js'));
 assert.ok(scripts.indexOf(p)<scripts.indexOf('learning-vault-assets/interactive-2027/lesson-player.js'));
 assert.match(hub,/LessonMastery2027\?\.setAccount\(access,canStudy\)/);
 for(const file of ['student-area.html','student-results.html']){
  const html=read(file);assert.match(html,/access-bootstrap\.js/);assert.match(html,/id="lesson-mastery"/);
  for(const ref of htmlRefs(html).filter(p=>p.includes('mastery-2027')))assert.ok(fs.statSync(path.join(root,ref)).isFile(),ref);
 }
 const player=read('learning-vault-assets/interactive-2027/lesson-player.js'),physicsPlayer=read('learning-vault-assets/physics-2027/interactive-player.js');
 for(const source of [player,physicsPlayer]){assert.match(source,/M\.createCheck\(x,.*'mastery'/);assert.match(source,/M\.createCheck\(x,.*'diagnostic'/);assert.match(source,/recordProgress/);new vm.Script(source)}
});

test('Lower Mathematics includes authentic numeric questions with worked answer evidence',()=>{
 const W={},ctx=vm.createContext({window:W,document:{}});W.addEventListener=()=>{};
 vm.runInContext(read('learning-vault-assets/lower-hass-maths-2027/maths.js'),ctx);
 vm.runInContext(read('learning-vault-assets/interactive-2027/lesson-player.js'),ctx);
 const bank=W.LessonInteractive2027.getBank({course:'Mathematics',title:'Operations with integers',seed:3,m:W.LowerMathData.types.integer});
 assert.ok(bank.length>=4);assert.ok(bank.every(q=>q.type==='number'&&Number.isFinite(q.answer)&&q.why.length>10));
});


test('Personalised revision schedules real attempted questions, recall, and writes no new mastery evidence',()=>{
 const map=new Map(),W={localStorage:{getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)}},ctx=vm.createContext({window:W,document:{},URLSearchParams,console});
 for(const p of ['mastery-2027/mastery.js','revision-2027/revision.js'])vm.runInContext(read('learning-vault-assets/'+p),ctx);
 const M=W.LessonMastery2027,R=W.LessonRevision2027,account=uid=>({ready:true,user:{uid},member:{role:'student',status:'active',yearGroup:11,subjects:['Physics ATAR']}});
 M.setAccount(account('student-a'),(m,c,y)=>m.subjects.includes(c)&&y===m.yearGroup);
 const x={id:'y11-t1-w01-l1',title:'Units and measurement',course:'Physics ATAR',year:11},now=Date.UTC(2026,11,23,8);
 const qs=M.normalise([{prompt:'Which is the SI unit of length?',options:['metre','second'],answer:0,why:'Length is measured in metres.'},{type:'number',prompt:'Convert 2 km to m.',answer:2000,unit:'m',why:'Multiply kilometres by 1000.'}]);
 const answers={[qs[0].id]:1,[qs[1].id]:2000};
 assert.ok(M.recordAttempt(x,'mastery',qs,answers,M.account(),now).saved);
 let model=R.load(),cards=Object.values(model.cards);
 assert.equal(cards.length,2);assert.equal(R.due(model,()=>true,now).length,1);assert.equal(R.upcoming(model,()=>true,now).length,1);
 const missed=cards.find(c=>c.question.type==='choice'),correct=cards.find(c=>c.question.type==='number');
 assert.equal(missed.due,now);assert.equal(correct.due,now+R.DAY);
 const evidence=JSON.stringify(M.load());
 assert.equal(R.review(missed.id,'again',M.account(),now).due,now+10*R.MIN);
 assert.equal(R.review(missed.id,'good',M.account(),now),null,'a card cannot be rescheduled before it is due');
 assert.equal(R.review(missed.id,'good',M.account(),now+10*R.MIN).due,now+10*R.MIN+R.DAY);
 assert.equal(R.review(correct.id,'good',M.account(),now+R.DAY).due,now+4*R.DAY);
 assert.equal(JSON.stringify(M.load()),evidence,'revision is not independent mastery evidence');
 assert.equal(R.reviewedToday(R.load(),()=>true,now),1);
 assert.ok(R.setGoal(5));assert.equal(R.load().goal,5);assert.equal(R.setGoal(7),false);
 const long=R.schedule({stage:5,reviews:12,lapses:1},'easy',now);assert.equal(long.due,now+60*R.DAY);
 const modelPrompt='Explain how measurement uncertainty affects the precision of a reported quantity.';
 const written=R.writtenPair(modelPrompt,'State the range of possible values.\nReport the estimated uncertainty alongside the result.');
 assert.equal(written.type,'written');assert.match(written.answer,/alongside the result/);
 assert.equal(R.addWritten(x,[written],M.account(),now).added,1);
 assert.equal(R.addWritten(x,[written],M.account(),now).added,0,'written cards are deduplicated');
 assert.equal(R.addWritten({...x,year:12},[written],M.account(),now).saved,false);
 assert.ok(R.plan(R.load(),()=>true,now,5).some(c=>c.question.type==='written'));
 assert.equal(R.plan(R.load(),()=>false,now,5).length,0);
 const old=R;delete W.LessonRevision2027;const older=M.normalise([{prompt:'Convert 5 s to milliseconds.',type:'number',answer:5000,unit:'ms',why:'Multiply seconds by 1000.'}]);
 M.recordAttempt(x,'diagnostic',older,{[older[0].id]:5000},M.account(),now);W.LessonRevision2027=old;
 assert.equal(R.hydrate(x,older,M.account(),now+R.DAY),1);assert.equal(R.hydrate(x,older,M.account(),now+R.DAY),0);
 assert.ok(R.remove(missed.id));assert.equal(R.hydrate(x,qs,M.account(),now+R.DAY),0,'opening a lesson does not resurrect a removed card');
 assert.ok(!R.load().cards[missed.id]);
 M.setAccount(account('student-b'),(m,c,y)=>m.subjects.includes(c)&&y===m.yearGroup);
 assert.equal(Object.keys(R.load().cards).length,0);assert.equal(Object.keys(R.load('student-a').cards).length,0);
 assert.equal(R.review(correct.id,'good','student-a',now+R.DAY),null);
 assert.equal(R.addWritten(x,[written],'student-a',now).saved,false);
 M.setAccount(account('student-a'),(m,c,y)=>m.subjects.includes(c)&&y===m.yearGroup);
 assert.ok(Object.keys(R.load().cards).length>=2);
 const keys=[];JSON.stringify(R.load(),(key,value)=>{keys.push(key);return value});assert.ok(!keys.some(k=>['studentAnswer','responses','answers','drafts'].includes(k)),'no student answers persisted');
});
test('Written review cards use actual standalone question and revealed solution, not generated filler',()=>{
 const W={},ctx=vm.createContext({window:W,document:{},console});vm.runInContext(read('learning-vault-assets/mastery-2027/mastery.js'),ctx);vm.runInContext(read('learning-vault-assets/revision-2027/revision.js'),ctx);
 const R=W.LessonRevision2027;
 const elem=(tag,t,children=[],cls='')=>({tagName:tag,textContent:t,children,classList:{contains:s=>s===cls},matches:()=>false,querySelector:()=>null});
 const h=elem('H3','Question'),prompt=elem('P','Explain the role of an independent judiciary in the separation of powers.'),
 model=elem('P','An independent judiciary interprets and applies laws impartially, without direction from the executive.'),
 solution=elem('DETAILS','Reveal model answer',[elem('SUMMARY','Reveal model answer'),model],'lv-solution'),
 wrapper=elem('SECTION','',[h,prompt,solution]);
 const cards=R.extractWritten({querySelectorAll:()=>[wrapper]},[]);
 assert.equal(cards.length,1);assert.equal(cards[0].prompt,prompt.textContent);assert.equal(cards[0].answer,model.textContent);
 prompt.querySelector=()=>({tagName:'IMG'});assert.equal(R.extractWritten({querySelectorAll:()=>[wrapper]},[]).length,0,'image-dependent question must remain in original lesson');
});
test('Revision tools are loaded after mastery, before lesson readers, and on existing protected student dashboards',()=>{
 const p='learning-vault-assets/revision-2027/revision.js',mastery='learning-vault-assets/mastery-2027/mastery.js';
 assert.ok(scripts.indexOf(mastery)>=0&&scripts.indexOf(mastery)<scripts.indexOf(p)&&scripts.indexOf(p)<scripts.indexOf('learning-vault-assets/interactive-2027/lesson-player.js'));
 assert.ok(scripts.indexOf(p)<scripts.indexOf('learning-vault-assets/physics-2027/interactive-player.js'));
 for(const file of ['student-area.html','student-results.html']){
  const html=read(file);assert.match(html,/access-bootstrap\.js/);assert.match(html,/id="daily-revision"/);
  for(const ref of htmlRefs(html).filter(p=>p.includes('revision-2027')))assert.ok(fs.statSync(path.join(root,ref)).isFile(),ref);
 }
 assert.match(read(mastery),/LessonRevision2027\?\.recordAttempt/);
 for(const player of ['interactive-2027/lesson-player.js','physics-2027/interactive-player.js'])assert.match(read('learning-vault-assets/'+player),/LessonRevision2027\?\.lessonControls/);
});

test('Daily revision dashboard performs a real recall session and marked retrieval practice',()=>{
const revisionRead=p=>read('learning-vault-assets/'+p);
class N{
 constructor(tag,t=''){this.tagName=tag.toUpperCase();this._text=t;this.children=[];this.dataset={};this.events={};this.attrs={};this.value='';this.open=false;this.className=''}
 get textContent(){return this._text+this.children.map(x=>x.textContent).join('')}set textContent(t){this._text=t;this.children=[]}
 append(...a){this.children.push(...a)}replaceChildren(...a){this._text='';this.children=a}setAttribute(k,v){this.attrs[k]=v}addEventListener(k,fn){this.events[k]=fn}
 descendants(){return this.children.flatMap(x=>[x,...x.descendants()])}click(){this.events.click?.()}contains(n){return n===this||this.descendants().includes(n)}
}
const host=new N('section'),document={getElementById:id=>id==='daily-revision'?host:null,createElement:t=>new N(t),createTextNode:t=>new N('#text',t),activeElement:null},map=new Map();
const W={localStorage:{getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)},addEventListener(){}};
const access={ready:true,user:{uid:'student'},member:{role:'student',status:'active',yearGroup:11,subjects:['Physics ATAR']}};
const canStudy=(m,c,y)=>m.subjects.includes(c)&&m.yearGroup===y;
const ctx=vm.createContext({window:W,document,URLSearchParams,console,setInterval(){},observeAccess:fn=>fn(access),canStudy,readPathway:()=>({skills:{}})});
for(const p of ['mastery-2027/mastery.js','revision-2027/revision.js'])vm.runInContext(revisionRead(p),ctx);
const M=W.LessonMastery2027,R=W.LessonRevision2027,x={id:'y11-t1-w01-l1',course:'Physics ATAR',year:11,title:'Units'};
M.setAccount(access,canStudy);const q=M.normalise([{prompt:'Which is the SI unit of time?',options:['second','meter'],answer:0,why:'Time is measured in seconds.'}]);M.recordAttempt(x,'mastery',q,{[q[0].id]:1});
R.addWritten(x,[{prompt:'Explain why consistent units are useful in measuring physical quantities.',answer:'Consistent units make measurements comparable.'}]);
vm.runInContext(revisionRead('revision-2027/dashboard.mjs').replace(/^import .*$/gm,''),ctx);
const find=(tag,prefix)=>host.descendants().find(n=>n.tagName===tag.toUpperCase()&&n.textContent.trim().startsWith(prefix));assert.ok(find('button','Start revision'));find('button','Start revision').click();assert.ok(find('button','Reveal answer'));find('button','Reveal answer').click();assert.ok(find('button','Good'));find('button','Good').click();find('button','Reveal answer').click();find('button','Good').click();assert.ok(host.textContent.includes('Session complete'));assert.equal(R.reviewedToday(R.load()),2);assert.equal(R.due(R.load()).length,0);
find('button','Back to revision plan').click();
// Another genuine missed objective item becomes available immediately.
const q2=M.normalise([{prompt:'Convert 10 seconds to milliseconds.',type:'number',answer:10000,unit:'ms',why:'Multiply seconds by 1000.'}]);M.recordAttempt(x,'mastery',q2,{[q2[0].id]:10});
const selects=host.descendants().filter(n=>n.tagName==='SELECT'),style=selects.at(-1);style.value='practice';style.events.change();
find('button','Start revision').click();const input=host.descendants().find(n=>n.tagName==='INPUT'&&n.type==='number');assert.ok(input);input.value='10000';input.events.input();find('button','Check my answer').click();assert.ok(host.textContent.includes('Correct'));find('button','Next · schedule').click();assert.ok(host.textContent.includes('Session complete'));assert.equal(R.reviewedToday(R.load()),3);
});



test('Physics 2027 core outcome mapping covers all lessons and dedicated assessment forms',()=>{
 const window={},ctx=vm.createContext({window});
 for(const file of ['physics-map.js','assessment-bank.js'])vm.runInContext(read('learning-vault-assets/outcomes-2027/'+file),ctx);
 const m=window.PhysicsOutcomeMap2027,b=window.PhysicsOutcomeBank2027;assert.equal(m.outcomes.length,31);assert.equal(Object.keys(m.lessons).length,280);
 assert.equal(Object.values(b).flat().length,217);
 const prompts=new Set(),items=new Set();
 for(const l of physics){const r=m.lessons[l.id];assert.ok(r&&r.year===l.year&&r.title===l.title&&r.outcomes.length,l.id);assert.ok(r.keys.every(k=>r.outcomes.some(id=>m.outcomes.find(o=>o.id===id&&o.year===l.year&&o.keys.includes(k)))))}
 for(const o of m.outcomes){const q=b[o.id];assert.equal(q.map(x=>x.stage+':'+x.level).join(','),'initial:K,initial:K,initial:A,initial:A,initial:T,followup:A,followup:T');for(const x of q){assert.ok(!items.has(x.id)&&!prompts.has(x.prompt),x.id);items.add(x.id);prompts.add(x.prompt);assert.ok(x.why.length>10);assert.ok(x.type==='number'?Number.isFinite(x.answer)&&x.tolerance>0&&x.unit:x.options.length===3&&new Set(x.options).size===3&&x.answer>=0&&x.answer<3)}}
});
test('Physics independent check requires transfer, prevents repeats, gates delayed follow-up and isolates student accounts',()=>{
 const storage=new Map(),window={localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},dispatchEvent(){},CustomEvent:function(){}},ctx=vm.createContext({window,document:{},console});
 for(const file of ['learning-vault-assets/mastery-2027/mastery.js','learning-vault-assets/outcomes-2027/physics-map.js','learning-vault-assets/outcomes-2027/assessment-bank.js','learning-vault-assets/outcomes-2027/engine.js'])vm.runInContext(read(file),ctx);
 const M=window.LessonMastery2027,O=window.PhysicsOutcome2027;
 const set=(uid,y=11,role='student',subjects=['Physics ATAR'])=>M.setAccount({ready:true,user:{uid},member:{role,status:'active',yearGroup:y,subjects}},(m,c,y)=>m.yearGroup===y&&m.subjects.includes(c));
 const answers=(id,phase)=>Object.fromEntries(O.questions(id,phase).map(q=>[q.id,String(q.answer)])),now=1700000000000;
 set('one');const id='11-motion',ans=answers(id,'initial');
 assert.equal(O.stage(id,O.load(),now),'initial');assert.equal(O.submit(id,'followup',answers(id,'followup'),'one',now),null);
 assert.equal(O.submit(id,'initial',{},'one',now),null);assert.equal(O.submit('12-projectile','initial',answers('12-projectile','initial'),'one',now),null);
 const weak='11-forces',wa=answers(weak,'initial');const transfer=O.questions(weak,'initial').find(q=>q.level==='T');wa[transfer.id]='0';
 const failed=O.submit(weak,'initial',wa,'one',now);assert.equal(failed.earned,4);assert.equal(failed.pass,false);assert.equal(O.stage(weak,O.load(),now),'review');assert.equal(O.submit(weak,'initial',answers(weak,'initial'),'one',now+O.DAY),null);
 const first=O.submit(id,'initial',ans,'one',now);assert.ok(first.saved&&first.pass);assert.equal(O.stage(id,O.load(),now+O.DAY-1),'waiting');assert.equal(O.submit(id,'initial',ans,'one',now+1),null);
 const fa=answers(id,'followup');assert.equal(O.submit(id,'followup',fa,'one',now+O.DAY-1),null);assert.equal(O.stage(id,O.load(),now+O.DAY),'followup');assert.ok(O.submit(id,'followup',fa,'one',now+O.DAY).pass);assert.equal(O.stage(id,O.load(),now+O.DAY),'secure');
 const tiny=O.questions('11-nuclear','initial').find(q=>q.type==='number'&&q.answer<1e-10);assert.equal(O.correct(tiny,'0'),false);assert.equal(O.correct(tiny,String(tiny.answer)),true);
 set('two');assert.equal(Object.keys(O.load().checks).length,0);assert.equal(Object.keys(O.load('one').checks).length,0);assert.equal(O.submit(id,'initial',ans,'one',now),null);
 set('teacher',11,'teacher');assert.equal(O.stage(id),'unavailable');assert.equal(O.submit(id,'initial',ans,'teacher',now),null);
});
test('Physics assessment entry points retain original lesson modes and student access gate',()=>{
 for(const file of ['student-area.html','student-results.html']){const s=read(file);assert.ok(s.includes('id="physics-outcomes"')&&s.includes('outcomes-2027/dashboard.mjs')&&s.includes('access-bootstrap.js'))}
 const player=read('learning-vault-assets/physics-2027/interactive-player.js');assert.ok(player.includes('Textbook mode')&&player.includes('PhysicsOutcome2027?.lessonControls'));assert.ok(hub.includes('outcomes-2027/engine.js'));assert.ok(read('learning-vault-assets/mastery-2027/mastery.js').includes('PhysicsOutcome2027?.recordLessonEvidence'))
});


test('All non-Physics course strands map exactly to the 2027 lesson catalogue, with separate assessment banks',()=>{
 const W={},ctx=vm.createContext({window:W});vm.runInContext(read('learning-vault-assets/course-outcomes-2027/map.js'),ctx);vm.runInContext(read('learning-vault-assets/course-outcomes-2027/engine.js'),ctx);
 const O=W.CourseOutcome2027,rows=O.rows,ids=new Set(),prompts=new Set();let courses=0,lessons=0,topics=0,qs=0;
 for(let y=7;y<=12;y++){
  const manifest=json('learning-vault-assets/curriculum-planner/year'+y+'.json'),bank=json('learning-vault-assets/course-outcomes-2027/year'+y+'.json');
  assert.equal(O.registerBank(y,bank),true);
  for(const [c,rs] of Object.entries(manifest)){if(c==='Physics ATAR')continue;courses++;
   const groups=rows.filter(o=>o.year===y&&o.course===c),strands=[...new Set(rs.map(r=>r[2]))];assert.equal(groups.length,strands.length,c+' '+y);
   for(const s of strands){const matches=groups.filter(o=>o.strand===s);assert.equal(matches.length,1,c+' '+y+' '+s);const o=matches[0],l=rs.filter(r=>r[2]===s);assert.equal(o.lessonCount,l.length);assert.equal(o.topicCount,new Set(l.map(r=>r[3])).size);lessons+=l.length;topics+=o.topicCount;
    const items=bank[o.id];assert.equal(items.length,7);for(const q of items){assert.ok(!ids.has(q.id)&&!prompts.has(q.prompt.toLowerCase()),q.id);assert.ok(q.why.length>=10,q.id);ids.add(q.id);prompts.add(q.prompt.toLowerCase());qs++}
   }
  }
 }
 assert.equal(courses,58);assert.equal(rows.length,228);assert.equal(lessons,8600);assert.equal(topics,2069);assert.equal(qs,1596);
});
test('Universal core check engine validates access, transfer evidence, delayed fresh form and browser account isolation',()=>{
 const storage=new Map(),W={localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},dispatchEvent(){},CustomEvent:function(){}},ctx=vm.createContext({window:W,console});
 for(const p of ['learning-vault-assets/course-outcomes-2027/map.js','learning-vault-assets/course-outcomes-2027/engine.js'])vm.runInContext(read(p),ctx);const O=W.CourseOutcome2027;
 for(const y of [7,11,12])assert.ok(O.registerBank(y,json('learning-vault-assets/course-outcomes-2027/year'+y+'.json')));
 const access=(uid,year,subjects,role='student')=>({ready:true,user:{uid},member:{yearGroup:year,status:'active',role,subjects}}),can=(m,c,y)=>m.role==='student'&&m.yearGroup===y&&(y<=10||m.subjects.includes(c));
 O.setAccess(access('a',11,['Chemistry ATAR']),can);assert.equal(O.list().length,8);
 const id='y11-ch11stoich',other='y11-bio11eco',answers=(id,phase)=>Object.fromEntries(O.questions(id,phase).map(q=>[q.id,String(q.answer)])),now=1700000000000;
 assert.equal(O.stage(other),'unavailable');assert.equal(O.questions(other,'initial').length,0);assert.equal(O.submit(other,'initial',{},'a',now),null);
 assert.equal(O.submit(id,'followup',answers(id,'followup'),'a',now),null);
 assert.equal(O.submit(id,'initial',{},'a',now),null);
 const weak='y11-ch11atom',wa=answers(weak,'initial'),transfer=O.questions(weak,'initial').find(q=>q.level==='T');wa[transfer.id]=String((transfer.answer+1)%transfer.options.length);
 const fail=O.submit(weak,'initial',wa,'a',now);assert.equal(fail.earned,4);assert.equal(fail.pass,false);assert.equal(O.stage(weak,O.load(),now),'review');assert.equal(O.submit(weak,'initial',answers(weak,'initial'),'a',now+1),null);
 const r=O.submit(id,'initial',answers(id,'initial'),'a',now);assert.ok(r?.saved&&r.pass);assert.equal(O.stage(id,O.load(),now+O.DAY-1),'waiting');assert.equal(O.submit(id,'followup',answers(id,'followup'),'a',now+O.DAY-1),null);assert.ok(O.submit(id,'followup',answers(id,'followup'),'a',now+O.DAY).pass);assert.equal(O.stage(id,O.load(),now+O.DAY),'secure');assert.equal(O.submit(id,'followup',answers(id,'followup'),'a',now+O.DAY+1),null);
 O.setAccess(access('b',11,['Chemistry ATAR']),can);assert.equal(Object.keys(O.load().checks).length,0);assert.equal(Object.keys(O.load('a').checks).length,0);
 O.setAccess(access('c',7,[]),can);assert.equal(O.list().length,21);assert.equal(O.stage(id),'unavailable');
 O.setAccess(access('d',12,['Mathematics Methods ATAR']),can);assert.equal(O.list().length,6);
 const q=O.questions('y12-discrete12','initial').find(q=>q.type==='number');assert.equal(O.correct(q,'0x2'),false);assert.equal(O.correct(q,String(q.answer)),true);
 O.setAccess(access('e',11,['Chemistry ATAR'],'teacher'),can);assert.equal(O.list().length,0)
});
test('Exam-style worked questions have complete part allocations and solutions',()=>{
 const dir='learning-vault-assets/worked-examples-2027/',registry=json(dir+'registry.json'),index=json(dir+'shards.json'),seen=new Set(Object.keys(registry));
 for(const file of new Set(Object.values(index))){
   assert.match(file,/^shard-[a-z0-9-]+\.json$/);
   const rows=json(dir+file);
   for(const [key,items] of Object.entries(rows)){assert.equal(index[key],file,'Shard index mismatch '+key);assert(!seen.has(key),'Duplicate worked lesson '+key);assert(Array.isArray(items)&&items.length>0);seen.add(key);registry[key]=items}
 }
 for(const key of Object.keys(index))assert(seen.has(key)&&Array.isArray(registry[key]),'Indexed lesson absent '+key);
 for(const items of Object.values(registry))for(const x of items.filter(v=>v.type==='Exam-style question')){
   assert(Number.isInteger(x.marks)&&x.marks>0,x.title+' total marks');
   assert(Array.isArray(x.parts)&&x.parts.length>=2,x.title+' parts');
   assert(Array.isArray(x.marking)&&x.marking.length===x.parts.length,x.title+' marking key');
   assert.equal(x.parts.reduce((n,p)=>n+p.marks,0),x.marks,x.title+' total');
   x.parts.forEach((p,i)=>{assert(Number.isInteger(p.marks)&&p.marks>0&&p.prompt);assert.equal(x.marking[i].marks,p.marks);assert.equal(x.marking[i].part,String.fromCharCode(97+i));assert.ok(x.marking[i].criteria)});
   assert(x.steps.length>=2&&x.steps.every(s=>s.explanation)&&x.answer&&x.check,x.title+' fully worked');
 }
 for(const id of ['y12-t1-w01-l1','y12-t1-w01-l2','y12-t1-w01-l3','y12-t1-w01-l4','y12-t1-w02-l1','y12-t1-w02-l2','y12-t1-w02-l3','y12-t1-w02-l4'])assert(registry['Physics ATAR|12|'+id].filter(x=>x.type==='Exam-style question').length>=2,id+' exam question coverage');
});
test('Universal subject mastery entry points retain Physics and all lesson modes',()=>{
 for(const name of ['student-area.html','student-results.html']){const h=read(name);assert.ok(h.includes('id="physics-outcomes"')&&h.includes('id="course-outcomes"')&&h.includes('course-outcomes-2027/dashboard.mjs')&&h.includes('access-bootstrap.js'))}
 const player=read('learning-vault-assets/interactive-2027/lesson-player.js');assert.ok(player.includes('Textbook mode')&&player.includes('courseOutcomeLesson:x.id')&&player.includes('Adaptive practice →'));assert.match(hub,/interactive-2027\/lesson-player\.js\?v=[^"<>]+/);assert.ok(player.includes('Worked examples')&&player.includes('Visual / Comic')&&player.includes('Interactive lesson'));
});

// Run adaptive analytics regressions against the published artifact.
require('./progress-analytics.test.cjs');

// Verify personalised pathways against the actual Pages artifact.
require('./personalised-pathways.test.cjs');

// Verify the admin-only adaptive question inspection and simulator.
require('./adaptive-admin-map.test.cjs');

// Verify teacher intervention grouping, permissions and curriculum mapping.
require('./intervention-planner.test.cjs');

// Parent role, compact report validation and parent consent / revocation regressions.
require('./parent-dashboard.test.cjs');

// Student exam-preparation scheduling and access regressions.
require('./exam-planner.test.cjs');

// Topic-level study guide material and curriculum coverage.
require('./study-guides.test.cjs');

// Advanced analytics, readiness and automated recommendation regressions.
require('./advanced-learning.test.cjs');

// Private assignments, diagnostic pathways, differentiation and aggregate leadership reporting.
require('./learning-studio.test.cjs');

// Remediation, weekly evidence, teacher gradebook, goals and licensing planning.
require('./progress-suite.test.cjs');

// Notification, achievement, onboarding, launch-readiness and accessibility regressions.
require('./launch-suite.test.cjs');

test('Worked-example diagram data maps to real questions and is accessible',()=>{
 const dir='learning-vault-assets/worked-examples-2027/',base=json(dir+'registry.json'),index=json(dir+'shards.json'),diagrams=json(dir+'diagram-index.json'),registry={...base};
 for(const name of new Set(Object.values(index)))Object.assign(registry,json(dir+name));
 const validate=d=>{assert(d&&typeof d.alt==='string'&&d.alt.length>10,'Diagram needs accessible description');assert(Array.isArray(d.elements)&&d.elements.length>0,'Diagram is empty');assert(d.elements.every(e=>['line','arrow','path','circle','rect','text','arc'].includes(e.t)),'Unknown diagram primitive')};
 const check=item=>{if(item.questionDiagram)validate(item.questionDiagram);for(const s of item.solutionDiagrams||[])validate(s);for(const s of item.steps||[])if(s.diagram)validate(s.diagram)};
 let count=0;
 for(const name of new Set(Object.values(diagrams))){assert.match(name,/^diagrams-[a-z0-9-]+\.json$/);for(const [key,rows] of Object.entries(json(dir+name))){assert.equal(diagrams[key],name);assert(registry[key],'Diagram lesson key absent');for(const [title,item] of Object.entries(rows)){assert(registry[key].some(q=>q.title===title),'Diagram question title absent: '+title);check(item);count++}}}
 assert(count>=26,'Initial mechanics diagram retrofit missing');
 for(const items of Object.values(registry))for(const item of items)check(item);
 assert(registry['Physics ATAR|12|y12-t2-w09-l4'].every(item=>item.questionDiagram),'New magnetic force questions need question diagrams');
});
