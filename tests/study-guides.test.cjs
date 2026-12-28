const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.env.LV_SITE_ROOT||path.join(__dirname,'..')),read=p=>fs.readFileSync(path.join(root,p),'utf8'),json=p=>JSON.parse(read(p));
const dir='learning-vault-assets/study-guides-2027/',index=json(dir+'data/index.json');
const run=(p,deps={},finish='')=>new Function(...Object.keys(deps),read(p).replace(/^import .*$/gm,'').replace(/^export /gm,'').replaceAll('import.meta.url',"'https://example.test/learning-vault-assets/study-guides-2027/guides.mjs'")+'\n'+finish)(...Object.values(deps));
const core=run(dir+'core.mjs',{},'return {permitted,safeFile,norm,selectGuides,resolveGuide,route,lessonRoute,getRequest}');
const student={ready:true,user:{uid:'student'},member:{role:'student',status:'active',registrationVersion:2,yearGroup:7}};
test('one substantial study guide per exact year, course, strand and curriculum topic, with all lesson IDs preserved',()=>{
 let count=0,lessonCount=0,illustrated=0,figures=0;for(let y=7;y<=12;y++){
  const manifest=json('learning-vault-assets/curriculum-planner/year'+y+'.json');
  assert.deepEqual(index.years[y].map(x=>x.course).sort(),Object.keys(manifest).sort());
  for(const c of index.years[y]){
   assert.ok(core.safeFile(c.file));const doc=json(dir+'data/'+c.file);assert.equal(doc.year,y);assert.equal(doc.course,c.course);
   const groups=new Map();for(const row of manifest[c.course]){const key=JSON.stringify([row[2],row[3]]);if(!groups.has(key))groups.set(key,[]);groups.get(key).push({id:row[0],title:row[1]})}
   assert.equal(doc.guides.length,groups.size);assert.equal(c.count,groups.size);const seen=new Set();
   for(const g of doc.guides){const k=JSON.stringify([g.strand,g.topic]);assert.ok(!seen.has(k));seen.add(k);assert.deepEqual(g.lessons,groups.get(k));assert.equal(g.id,g.lessons[0].id);assert.equal(g.year,y);assert.equal(g.course,c.course);
    assert.ok(g.goals.length&&g.notes.length&&g.examples.length&&g.practice.length,'Empty topic '+g.topic);
    for(const n of g.notes)assert.ok(n.title&&n.text.length>=24,g.topic);
    for(const q of [...g.examples,...g.practice])assert.ok(q.prompt.length>=10&&q.answer.length>=3,g.topic);
    assert.ok(!JSON.stringify(g).includes('data:image/'),'Large embedded image in guide');
    for(const l of g.lessons)assert.equal(core.resolveGuide(doc.guides,'',l.id).id,g.id);
    assert.ok(Array.isArray(g.figures),g.topic);
    if(g.figures.length)illustrated++;figures+=g.figures.length;assert.ok(g.figures.length<=4);
    for(const v of g.figures){assert.ok(v.title&&v.caption);assert.ok(v.kind==='svg'&&v.svg.startsWith('<svg')||v.kind==='physics'&&v.key&&v.model)}
    count++;lessonCount+=g.lessons.length
   }
  }
 }
 assert.equal(illustrated,index.illustrated);assert.equal(figures,index.figures);assert.ok(illustrated>250,'Too few original teaching figures');assert.equal(count,index.total);assert.equal(lessonCount,index.lessons);assert.ok(count>=2124);assert.ok(lessonCount>=8880)
});
test('subject-specific explanations, sample worked calculations, and real topic resolutions',()=>{
 const p=json(dir+'data/y12-physics-atar.json').guides.find(g=>g.topic==='Projectile motion');
 assert.ok(p.figures.some(v=>v.kind==='physics'&&/projectile/i.test(v.title)));assert.ok(p.lessons.length>1);assert.ok(p.notes.some(n=>/horizontal projectile/i.test(n.title)&&/a_x=0/.test(n.text)));assert.ok(p.notes.some(n=>/range/i.test(n.title)&&/sin/.test(n.text)));assert.ok(p.examples.some(q=>q.answer.includes('√')&&q.answer.includes('0.495 s')));
 const m=json(dir+'data/y12-mathematics-methods-atar.json').guides.find(g=>g.topic==='Why e is special and exponential derivatives');assert.ok(m.notes.some(n=>/derivative/i.test(n.title)));assert.ok(m.examples.length>=2);assert.ok(m.examples.some(e=>/\^/.test(e.prompt+e.answer)));
 const s=json(dir+'data/y7-science.json').guides.find(g=>g.topic==='Characteristics of Living Things');assert.ok(s.notes.some(n=>n.text.includes('MR N GREWW')));assert.ok(s.examples.some(q=>q.prompt.includes('bushfire')));
 assert.equal(core.selectGuides([p,s],'projectile').length,1);assert.equal(core.resolveGuide([p,s],'',p.lessons.at(-1).id),p);assert.equal(core.getRequest('?year=12&course=Physics+ATAR').course,'Physics ATAR');assert.ok(core.lessonRoute(p,p.lessons[0]).includes('topic-hub.html?'));
 assert.ok(!core.safeFile('../x.json'))
});
test('approved access and existing subject restrictions are preserved',()=>{
 assert.equal(core.permitted(student),true);for(const role of ['parent','other'])assert.equal(core.permitted({...student,member:{...student.member,role}}),false);
 const teacher={...student,user:{uid:'teacher',emailVerified:true},member:{role:'teacher',status:'active',registrationVersion:2}};assert.equal(core.permitted(teacher),true);assert.equal(core.permitted({...teacher,user:{uid:'teacher'}}),false);assert.equal(core.permitted({...student,member:{...student.member,permissions:{'study-guides.html':false}}}),false);
 assert.equal(core.permitted({...student,member:{...student.member,permissions:{'topic-hub.html':false}}}),false);
 const policy=run('access-policy.mjs',{},'return {canOpenPage}');for(const s of [student,teacher,{...student,member:{...student.member,role:'parent'}}])assert.equal(policy.canOpenPage(s,{id:'study-guides.html'}),core.permitted(s));
 for(const p of ['topic-hub.html','student-area.html','student-results.html','exam-planner.html','site-shell.js','page-catalog.mjs'])assert.ok(read(p).includes('study-guides.html'),p);
 assert.ok(read('study-guides.html').includes('guides.mjs'));assert.ok(read(dir+'lesson-link.js').includes('data-study-guide'))
});
class NodeMock{
 constructor(t){this.tagName=t.toUpperCase();this.children=[];this.events={};this._text='';this.value='';this.dataset={};this.style={};this.attrs={}}
 get textContent(){return this._text+this.children.map(n=>n.textContent).join('')}set textContent(v){this._text=String(v);this.children=[]}
 append(...a){this.children.push(...a)}replaceChildren(...a){this._text='';this.children=a}setAttribute(k,v){this.attrs[k]=v}addEventListener(k,v){this.events[k]=v}
 descendants(){return this.children.flatMap(n=>[n,...n.descendants()])}querySelectorAll(t){return this.descendants().filter(x=>x.tagName===t.toUpperCase())}
 scrollIntoView(){}
 click(){return this.events.click?.({preventDefault(){}})}
}
test('library opens one guide from any linked lesson, displays answers on demand and clears on logout',async()=>{
 const h=new NodeMock('main'),document={getElementById:id=>id==='study-guides-root'?h:h.descendants().find(n=>n.id===id)||null,createElement:t=>new NodeMock(t)},location={search:'?year=7&course=Science&lesson=ls-y7-bio-w01-l2'},history={pushState(){},replaceState(){}},window={addEventListener(){},removeEventListener(){},print(){}};
 let observe;run(dir+'guides.mjs',{...core,document,location,history,window,observeAccess:fn=>observe=fn,canStudy:(m,c,y)=>m.yearGroup===y,fetch:async u=>({ok:true,json:async()=>json(dir+'data/'+new URL(u).pathname.split('/').at(-1))})});
 observe({ready:true,user:null,member:null});assert.ok(h.textContent.includes('Sign in'));
 observe(student);await new Promise(r=>setImmediate(r));await new Promise(r=>setImmediate(r));assert.ok(h.textContent.includes('Characteristics of Living Things'));assert.ok(h.textContent.includes('Test yourself'));assert.ok(h.textContent.includes('Visual overview'));assert.ok(h.textContent.includes('Key ideas'));assert.ok(h.querySelectorAll('IMG').length||h.querySelectorAll('FIGURE').length);assert.ok(h.querySelectorAll('details').some(x=>x.open===false));
 const b=h.descendants().find(x=>x.tagName==='BUTTON'&&x.textContent==='← All topic guides');assert.ok(b);b.click();assert.ok(h.textContent.includes('42 of 42 topic guides'));assert.ok(h.descendants().find(x=>x.tagName==='A'&&x.textContent==='Characteristics of Living Things'));
 observe({ready:true,user:null,member:null});assert.ok(!h.textContent.includes('Characteristics of Living Things'))
});