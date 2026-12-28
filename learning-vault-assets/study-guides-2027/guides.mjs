import {observeAccess} from '../../access-client.mjs?v=2026.10.9-classes';
import {canStudy} from '../../registration-options.mjs?v=2026.10.11-geography';
import {permitted,safeFile,selectGuides,resolveGuide,route,lessonRoute,getRequest} from './core.mjs?v=1';
const host=document.getElementById('study-guides-root'),base=new URL('./data/',import.meta.url),cache=new Map();
let index=null,account=null,identity='',ticket=0,year=0,course='',data=[],guide=null,query='',strand='',message='',loading=false;
const el=(tag,txt='',cls='')=>{const x=document.createElement(tag);if(txt)x.textContent=txt;if(cls)x.className=cls;return x};
const button=(label,fn,quiet=false)=>{const e=el('button',label,quiet?'sg-button sg-quiet':'sg-button');e.type='button';e.addEventListener('click',fn);return e};
const link=(text,href,cls='')=>{const a=el('a',text,cls);a.href=href;return a};
const field=(title,items,val,fn)=>{const lab=el('label',title,'sg-field'),s=el('select');for(const [v,t] of items){const o=el('option',t);o.value=v;s.append(o)}s.value=val;s.addEventListener('change',()=>fn(s.value));lab.append(s);return lab};
const allowed=(c,y)=>permitted(account)&&canStudy(account.member,c,y,account.admin===true);
const years=()=>Object.entries(index?.years||{}).filter(([y,items])=>items.some(c=>allowed(c.course,Number(y)))).map(([y])=>Number(y));
const courses=y=>(index?.years?.[y]||[]).filter(x=>allowed(x.course,y));
async function get(file){if(file!=='index.json'&&!safeFile(file))throw Error('Invalid guide file');if(!cache.has(file)){cache.set(file,fetch(new URL(file,base),{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Study guides could not load');return r.json()}).catch(e=>{cache.delete(file);throw e}))}return cache.get(file)}
function intro(){const head=el('div','','sg-intro'),title=el('h1','Study guides');head.append(title,el('p','Visual topic revision, key ideas, worked examples and quick checks.'));return head}
function status(msg){const p=el('p',msg,'sg-notice');p.setAttribute('role','status');return p}
function setUrl(prog,replace=false){const href=route(prog);if(replace)history.replaceState(null,'',href);else history.pushState(null,'',href)}
async function loadCourse(req={},changeUrl=false){
 const t=++ticket;guide=null;data=[];loading=true;message='';query='';strand='';const yy=years();year=yy.includes(Number(req.year))?Number(req.year):yy[0]||0;const cs=courses(year);course=cs.some(x=>x.course===req.course)?req.course:cs[0]?.course||'';render();
 if(!course){loading=false;message='No study-guide subjects are available for your account.';render();return}
 try{const row=cs.find(x=>x.course===course);const result=await get(row.file);if(t!==ticket||!permitted(account))return;if(result.version!==1||Number(result.year)!==year||result.course!==course||!Array.isArray(result.guides))throw Error('Study guide catalogue does not match the selected course.');data=result.guides;const validRoute=req.year===year&&req.course===course;guide=validRoute?resolveGuide(data,req.guide,req.lesson):null;if(validRoute&&(req.guide||req.lesson)&&!guide)message='This topic guide could not be matched. Select its topic below.';if(changeUrl||!validRoute||guide)setUrl({year,course,guide:guide?.id},true)}
 catch(e){if(t!==ticket)return;message=e.message||'Study guide catalogue could not load.'}
 finally{if(t===ticket){loading=false;render()}}
}
function filters(){
 const panel=el('section','','sg-controls sg-no-print');
 panel.append(field('Year',years().map(y=>[y,'Year '+y]),year,v=>loadCourse({year:Number(v)},true)),field('Subject',courses(year).map(c=>[c.course,c.course]),course,v=>loadCourse({year,course:v},true)));
 if(data.length&&!guide){const labels=[...new Set(data.map(g=>g.strand))];panel.append(field('Strand / content area',[['','All strands'],...labels.map(s=>[s,s])],strand,v=>{strand=v;renderList()}));const lab=el('label','Find a topic','sg-field'),search=el('input');search.type='search';search.placeholder='Search topics and lesson titles';search.value=query;search.addEventListener('input',()=>{query=search.value;renderList()});lab.append(search);panel.append(lab)}
 return panel
}
function openGuide(g){guide=g;message='';setUrl({year,course,guide:g.id});render();host.scrollIntoView({block:'start'})}
function back(){guide=null;setUrl({year,course});render()}
function renderList(){
 const root=document.getElementById('sg-list');if(!root)return;root.replaceChildren();
 const filtered=selectGuides(data,query,strand),h=el('p',filtered.length+' of '+data.length+' topic guides','sg-count');h.setAttribute('role','status');root.append(h);const groups=new Map();for(const g of filtered){if(!groups.has(g.strand))groups.set(g.strand,[]);groups.get(g.strand).push(g)}
 for(const [name,items] of groups){const sec=el('section','','sg-strand');sec.append(el('h2',name));const grid=el('div','','sg-grid');for(const g of items){const item=el('article','','sg-tile'),a=link(g.topic,route({year,course,guide:g.id}),'sg-tile-title');a.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();openGuide(g)});item.append(a,el('p',g.notes[0]?.text?.replace(/\s+/g,' ').slice(0,145)+(g.notes[0]?.text?.length>145?'…':''),'sg-preview'),el('small',g.lessons.length+' lessons consolidated · '+g.practice.length+' revision questions','sg-muted'));grid.append(item)}sec.append(grid);root.append(sec)}
 if(!filtered.length)root.append(status('No matching topics. Try another search or strand.'));
}
function section(title,cls=''){const sec=el('section','',cls?'sg-section '+cls:'sg-section');sec.append(el('h2',title));return sec}
function textBlocks(parent,value){for(const p of String(value||'').split(/\n{2,}/)){if(p.trim())parent.append(el('p',p.trim(),'sg-text'))}}
function questionBlock(q,i,worked){const item=el('article','','sg-q'),top=el('h3',(worked?'Worked example ':'Revision question ')+(i+1)+(q.marks?' · '+q.marks+' suggested marks':''));item.append(top);textBlocks(item,q.prompt);const details=el('details','','sg-answer');details.open=false;details.append(el('summary',worked?'Worked solution / model reasoning':'Reveal answer and explanation'));textBlocks(details,q.answer);item.append(details);return item}
// Keep the revision sheet concise without discarding original teaching explanations.
function shortPoints(text,max=2){
 const lines=String(text||'').replace(/\r/g,'').split(/\n\s*\n+/).flatMap(paragraph=>paragraph.replace(/\n(?!\s*(?:[-•]|\d+[.)])\s)/g,' ').split(/\n+|(?<=[.!?])\s+(?=[A-Z])/)).map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean);
 const complete=lines.filter(x=>x.length>=20&&x.length<=240);
 const pool=complete.length?complete:lines;
 return pool.slice(0,max).map(x=>x.length<=240?x:x.slice(0,237).replace(/\s+\S*$/,'')+'…')
}
function reveal(label){const d=el('details','','sg-expand');d.open=false;d.append(el('summary',label));return d}
function concept(n){const a=el('article','','sg-concept'),points=shortPoints(n.text),list=el('ul','','sg-key-points');a.append(el('h3',n.title));for(const p of points)list.append(el('li',p));a.append(list);
 if(points.join(' ').replace(/\s+/g,' ')!==String(n.text).replace(/\s+/g,' ').trim()){const more=reveal('Read full explanation');textBlocks(more,n.text);a.append(more)}return a
}
function figure(v){
 const f=el('figure','','sg-figure');f.append(el('h3',v.title));let rendered=false;
 if(v.kind==='svg'&&typeof v.svg==='string'&&/^<svg\b/i.test(v.svg)){const img=el('img');img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(v.svg);img.alt=v.caption;img.loading='eager';img.decoding='async';f.append(img);rendered=true}
 else if(v.kind==='physics'){
  if(v.relationship)f.append(el('p',v.relationship,'sg-formula'));
  if(v.model==='flow'){const flow=el('div','','sg-flow');for(const word of v.caption.split(' → '))flow.append(el('span',word));f.append(flow);rendered=true}
  else {const canvas=el('canvas');canvas.setAttribute('role','img');canvas.setAttribute('aria-label',v.caption);try{if(typeof window.PhysicsLessonVisuals2027?.draw==='function'&&window.PhysicsLessonVisuals2027.draw(canvas,v.model,v.key)){f.append(canvas);rendered=true}}catch(_){}}
 }
 if(!rendered)return null;f.append(el('figcaption',v.caption));return f
}
function topicMap(g){
 const f=el('figure','','sg-map'),main=el('div',g.topic,'sg-map-center'),branches=el('div','','sg-map-branches');f.append(main);
 // Branches represent actual topic concepts, not invented causal relationships.
 const notes=g.notes.slice(0,4);for(const n of notes){const b=el('div','','sg-map-node');b.append(el('strong',n.title));const t=shortPoints(n.text,1)[0];if(t)b.append(el('p',t));branches.append(b)}f.append(branches,el('figcaption','Topic concept map · each branch links to a key idea in this guide.'));return f
}
function guideView(g){
 const wrap=el('article','','sg-guide'),tools=el('div','','sg-actions sg-no-print');tools.append(button('← All topic guides',back,true),button('Print / save revision sheet',()=>printGuide(wrap,false)),button('Print full notes & answers',()=>printGuide(wrap,true),true));wrap.append(tools);
 const head=el('header','','sg-hero');head.append(el('p','Year '+g.year+' · '+g.course+' · '+g.strand,'sg-kicker'),el('h2',g.topic),el('p',g.lessons.length+' linked lesson'+(g.lessons.length!==1?'s':'')+' · '+g.practice.length+' revision questions'));wrap.append(head);
 const layout=el('div','','sg-guide-layout'),body=el('div','','sg-content'),aside=el('aside','','sg-sidebar');
 const nav=el('nav','','sg-no-print');nav.setAttribute('aria-label','Guide sections');for(const [id,label] of [['sg-visuals','Visual overview'],['sg-notes','Key ideas'],['sg-worked','Worked examples'],['sg-practice','Revision questions'],['sg-lessons','Full lessons']]){const a=link(label,'#'+id);a.addEventListener('click',e=>{e.preventDefault();document.getElementById(id)?.scrollIntoView({block:'start',behavior:'smooth'})});nav.append(a)}aside.append(nav);
 const visuals=section('Visual overview','sg-visual-section');visuals.id='sg-visuals';const grid=el('div','','sg-figure-grid');const figs=(g.figures||[]).map(figure).filter(Boolean);if(figs.length){grid.append(figs[0]);visuals.append(grid);if(figs.length>1){const d=reveal('More teaching diagrams ('+(figs.length-1)+')'),extra=el('div','','sg-figure-grid');extra.append(...figs.slice(1));d.append(extra);visuals.append(d)}}else visuals.append(topicMap(g));body.append(visuals);
 const notes=section('Key ideas');notes.id='sg-notes';const cards=el('div','','sg-concept-grid');cards.append(...g.notes.slice(0,6).map(concept));notes.append(cards);if(g.notes.length>6){const d=reveal('More key ideas ('+(g.notes.length-6)+')'),grid=el('div','','sg-concept-grid');grid.append(...g.notes.slice(6).map(concept));d.append(grid);notes.append(d)}body.append(notes);
 if(g.pitfalls.length){const pit=section('Watch out','sg-pitfalls');const list=el('ul','','sg-key-points');for(const n of g.pitfalls){const d=reveal(shortPoints(n,1)[0]||'Common mistake');textBlocks(d,n);const li=el('li');li.append(d);list.append(li)}pit.append(list);body.append(pit)}
 const work=section('Worked examples');work.id='sg-worked';g.examples.slice(0,2).forEach((q,i)=>work.append(questionBlock(q,i,true)));if(g.examples.length>2){const d=reveal('More worked examples ('+(g.examples.length-2)+')');g.examples.slice(2).forEach((q,i)=>d.append(questionBlock(q,i+2,true)));work.append(d)}body.append(work);
 const practice=section('Test yourself');practice.id='sg-practice';g.practice.slice(0,3).forEach((q,i)=>practice.append(questionBlock(q,i,false)));if(g.practice.length>3){const d=reveal('More revision questions ('+(g.practice.length-3)+')');g.practice.slice(3).forEach((q,i)=>d.append(questionBlock(q,i+3,false)));practice.append(d)}body.append(practice);
 const ls=section('Full lessons in this topic');ls.id='sg-lessons';const objectives=reveal('Learning goals'),ul=el('ul','','sg-goals');for(const x of g.goals)ul.append(el('li',x));objectives.append(ul);const list=el('ul','','sg-lessons');for(const l of g.lessons){const li=el('li');if(account.member?.permissions?.['topic-hub.html']===false)li.textContent=l.title;else li.append(link(l.title,lessonRoute(g,l)));list.append(li)}ls.append(objectives,list);body.append(ls);layout.append(body,aside);wrap.append(layout);return wrap
}
function printGuide(wrap,full){const details=[...wrap.querySelectorAll('details')],before=details.map(d=>d.open);if(full)details.forEach(d=>d.open=true);const restore=()=>{details.forEach((d,i)=>d.open=before[i]);window.removeEventListener('afterprint',restore)};window.addEventListener('afterprint',restore);try{window.print()}finally{restore()}}
function render(){
 host.replaceChildren(intro());if(!permitted(account)){host.append(status(account?.ready?'Sign in with an approved student or teacher account to access study guides.':'Checking your account…'),link('My account','account.html'));return}
 if(!index){host.append(status(message||'Loading study guide catalogue…'));return}
 host.append(filters());if(message)host.append(status(message));if(loading){host.append(status('Loading topic study guides…'));return}
 if(guide){host.append(guideView(guide));return}
 const list=el('div');list.id='sg-list';host.append(list);renderList()
}
async function start(s){const sig=JSON.stringify([s?.user?.uid,s?.member,s?.admin,s?.ready,s?.error]);if(sig===identity)return;identity=sig;account=s;++ticket;guide=null;data=[];year=0;course='';query='';strand='';message='';loading=false;render();if(!permitted(account))return;const t=++ticket;try{const result=await get('index.json');if(t!==ticket)return;if(result.version!==1||!result.years)throw Error('Invalid study guide catalogue.');index=result;await loadCourse(getRequest(location.search))}
 catch(e){if(t!==ticket)return;message=e.message||'Unable to load guides.';render()}}
if(host){observeAccess(start);window.addEventListener('popstate',()=>{if(permitted(account)&&index)loadCourse(getRequest(location.search))})}
