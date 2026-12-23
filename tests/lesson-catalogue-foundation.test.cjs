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
 querySelector(q){return this.descendants().find(x=>x.matches(q))||null}
 descendants(){return this.children.flatMap(x=>[x,...x.descendants()])}
 setAttribute(k,v){this.attrs[k]=v}
 addEventListener(k,f){this.events[k]=f}
 click(){this.events.click?.()}
 focus(){}scrollIntoView(){} getContext(){return new Proxy({}, {get:()=>()=>{},set:()=>true})}
}
const map=new Map(),document={createElement:t=>new Node(t),createTextNode:t=>new Node('#text',t),createComment:t=>new Node('#comment',t)};
const W={},ctx=vm.createContext({window:W,document,localStorage:{getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)}});
for(const f of ['mastery-bank','interactive-index','lesson-visuals','interactive-player'])vm.runInContext(read('learning-vault-assets/physics-2027/'+f+'.js'),ctx);
async function exercise(id,assessment){
 const page=new Node('article'),content=new Node('div');page.append(content);const hero=new Node('div');hero.className='qhero';content.append(hero);
 const sections={};const holder=assessment?new Node('details'):content;if(assessment)content.append(holder);
 for(const key of ['goals','review','concepts','examples','sim','practice','exam','exit','resources']){let s=new Node('section');s.id=key;s.append(new Node('h2',key));holder.append(s);sections[key]=s}
 const concept=new Node('h3','Concept A'),para=new Node('p','Explanation'),choice=new Node('div');choice.className='qquiz';sections.concepts.append(concept,para,choice);
 const example1=new Node('div');example1.className='example';const example2=new Node('div');example2.className='example';sections.examples.append(example1,example2);
 const original=content.descendants().map(x=>x);assert(W.PhysicsInteractive2027.mount(page,content,{id},{photo:async()=>({src:'data:image/webp;base64,abcd',alt:'Physics experiment illustration'})}));const modes=page.querySelector('.p27-ip-modes').children,nav=content.querySelector('.p27-ip-steps'),textbook=modes[1],interactive=modes[0];
 assert.equal(modes[assessment?1:0].attrs['aria-pressed'],'true');
 interactive.click();await new Promise(r=>setImmediate(r));assert(content.querySelector('.p27-ip-photo'));assert(content.querySelector('img').alt==='Physics experiment illustration');assert(content.classList.contains('p27-ip-active'));assert(content.querySelector('#goals')===sections.goals);
 let model=false;for(const step of [...nav.children]){step.click();await new Promise(r=>setImmediate(r));assert(content.querySelector('.p27-ip-stage').children.length>0);if(content.querySelector('.p27-ip-visual-model'))model=true}assert(model,'topic visual missing');
 textbook.click();assert(!content.classList.contains('p27-ip-active'));assert(!content.querySelector('.p27-ip-photo'));assert(!content.querySelector('.p27-ip-visual-model'));assert(content.querySelector('#goals')===sections.goals);assert(sections.concepts.children.includes(concept));assert(sections.concepts.children.includes(para));assert(sections.examples.children.includes(example1));assert.deepEqual(content.descendants().filter(x=>original.includes(x)),original);
}

await exercise('y11-t1-w05-l1',false);await exercise(Object.entries(W.PhysicsInteractiveIndex2027).find(([,r])=>r.mode==='test')[0],true);
});


test('Shared interactive player preserves original teaching and questions in all six reader families',()=>{
 const base='learning-vault-assets/', player=base+'interactive-2027/lesson-player.js';
 const readers=['science-2027','lower-science-2027','lower-hass-maths-2027','senior-hass-maths-2027','english-2027','health-2027'];
 assert.ok(scripts.includes(player));for(const r of readers){const file=base+r+'/reader.js';assert.ok(scripts.indexOf(player)<scripts.indexOf(file),r+' loaded before shared player');assert.match(read(file),/LessonInteractive2027\?\.mount\(/);new vm.Script(read(file))}
 class N{
  constructor(tag,txt=''){this.tagName=tag.toUpperCase();this.textContent=txt;this.className='';this._children=[];this.parentNode=null;this.attrs={};this.events={};this.hidden=false;this.value='';this.checked=false}
  get children(){return this._children.filter(x=>x.tagName!=='#TEXT')}
  get isConnected(){return true}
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
  querySelectorAll(q){return this.descendants().filter(x=>x.matches(q))}
  querySelector(q){return this.querySelectorAll(q)[0]||null}
  setAttribute(k,v){this.attrs[k]=String(v)}
  addEventListener(k,f){this.events[k]=f}
  click(){this.events.click?.()}
  scrollIntoView(){}
 }
 const map=new Map(),listeners={},document={createElement:t=>new N(t),createTextNode:s=>new N('#text',s)};
 const W={localStorage:{getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)},addEventListener:(k,fn)=>listeners[k]=fn};
 const ctx=vm.createContext({window:W,document,console});vm.runInContext(read(player),ctx);
 const A=W.LessonInteractive2027;
 const bank=A.getBank({title:'Cell membrane',m:{bank:[{q:'What crosses the cell membrane?',o:['Water','A whole cell'],a:0,why:'Water can move by osmosis.'},['Which is a cell structure?',['Membrane','Rock'],0,'A membrane is a cell structure.'],{q:'Invalid',o:['A','B'],a:8}]}});
 assert.equal(bank.length,2);assert.equal(bank[0].correct,0);
 for(const name of readers){
  const page=new N('article'),mk=(tag,cls,txt)=>{const n=new N(tag,txt);n.className=cls||'';return n};
  const english=/english|health/.test(name),header=mk('header',english?'e27-chapter':'s27-chapter-head');header.append(new N('h1','Cell membrane'));page.append(header);
  const goal=mk('section','s27-goal-grid');goal.append(new N('h2','Learning goals'),new N('p','Describe the membrane.'));page.append(goal);
  const wrap=mk('section','s27-reading');const heading=new N('h2','Concept instruction'),sub=mk('div','s27-subsection');const para=new N('p','Water can cross a membrane.'),figure=new N('figure'),img=new N('img');figure.append(img);sub.append(new N('h3','Membrane structure'),para,figure);wrap.append(heading,sub);page.append(wrap);
  const practice=mk('section',english?'e27-practice':'s27-worksheet'),question=mk('div',english?'e27-question':'s27-question'),solution=new N('details');question.append(new N('p','Explain why water crosses the membrane.'),solution);practice.append(new N('h2','Independent practice'),question);page.append(practice);
  const ref=mk('section','s27-references');ref.append(new N('h2','References'),new N('p','Resource link'));page.append(ref);
  const original=page.descendants().slice(),meta={id:name,title:'Cell membrane',m:{bank:[['Which is a cell structure?',['Membrane','Rock'],0,'A membrane is a cell structure.']]}};
  const plan=A.plan(page);assert.ok(plan.stages.length>=3);assert.equal(new Set(plan.stages.flatMap(s=>Array.from(s.nodes))).size,plan.units.length);assert.ok(plan.units.includes(sub));assert.ok(plan.units.includes(question));
  const inst=A.mount(page,meta,{course:name,year:11});assert.ok(inst,name+' did not mount');assert.ok(page.classList.contains('lv-ip-active'));
  const pick=page.querySelector('.lv-ip-select'),visited=new Set();
  for(let i=0;i<pick.children.length;i++){pick.value=String(i);pick.events.change();for(const n of plan.units)if(!n.classList.contains('lv-ip-off'))visited.add(n)}
  assert.equal(visited.size,plan.units.length,name+' hides an original teaching block permanently');assert.ok(page.querySelector('.lv-ip-quiz'));page.querySelector('.lv-ip-option').click();assert.ok(page.querySelector('.lv-ip-correct'));assert.match(page.querySelector('.lv-ip-score').textContent,/1 \/ 1/);
  const modes=page.querySelector('.lv-ip-mode').children;modes[1].click();assert.ok(!page.classList.contains('lv-ip-active'));assert.equal(page.querySelectorAll('.lv-ip-off').length,0);assert.deepEqual(page.descendants().filter(n=>original.includes(n)),original);assert.ok(page.querySelector('details')===solution);assert.ok(page.querySelector('img')===img);
  modes[0].click();listeners.beforeprint();assert.equal(page.querySelectorAll('.lv-ip-off').length,0);listeners.afterprint();assert.ok(page.classList.contains('lv-ip-active'));
  modes[1].click();map.delete('lv-interactive-2027:mode');
 }
});
