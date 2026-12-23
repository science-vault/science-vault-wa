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
 assert.match(read('learning-vault-assets/physics-2027/reader.js'),/PhysicsInteractive2027\?\.mount\(page,content,m\)/);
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
 const W={LessonBrowse2027:{matches:()=>true,topics:()=>{},topic:()=>'',group:()=> 'Physics'},PhysicsQuality2027:{render:async(content,meta,raw)=>{assert.ok(raw.length>100);return true}},PhysicsInteractive2027:{mount(page,content,meta){mounts.push(meta.id)},showTextbook(){printed.push('textbook')}},print(){printed.push('print')}};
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
