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
function intro(){const head=el('div','','sg-intro'),title=el('h1','Study guides');head.append(title,el('p','Consolidated topic notes, worked examples and revision questions.'));return head}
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
function questionBlock(q,i,worked){const item=el('article','','sg-q'),top=el('h3',(worked?'Worked example ':'Revision question ')+(i+1)+(q.marks?' · '+q.marks+' suggested marks':''));item.append(top);textBlocks(item,q.prompt);const details=el('details','','sg-answer');details.open=worked;details.append(el('summary',worked?'Worked solution / model reasoning':'Reveal answer and explanation'));textBlocks(details,q.answer);item.append(details);return item}
function guideView(g){
 const wrap=el('article','','sg-guide'),tools=el('div','','sg-actions sg-no-print');tools.append(button('← All topic guides',back,true),button('Print / save as PDF',()=>printGuide(wrap)));wrap.append(tools);
 const head=el('header','','sg-hero');head.append(el('p','Year '+g.year+' · '+g.course+' · '+g.strand,'sg-kicker'),el('h2',g.topic),el('p',g.lessons.length+' linked lesson'+(g.lessons.length!==1?'s':'')+' · '+g.notes.length+' key concept'+(g.notes.length!==1?'s':'')+' · '+g.practice.length+' revision questions'));wrap.append(head);
 const layout=el('div','','sg-guide-layout'),body=el('div','','sg-content'),aside=el('aside','','sg-sidebar');
 const nav=el('nav','','sg-no-print');nav.setAttribute('aria-label','Guide sections');for(const [id,label] of [['sg-goals','What to know'],['sg-notes','Key concepts'],['sg-worked','Worked examples'],['sg-practice','Revision questions'],['sg-lessons','Full lessons']]){const a=link(label,'#'+id);a.addEventListener('click',e=>{e.preventDefault();document.getElementById(id)?.scrollIntoView({block:'start',behavior:'smooth'})});nav.append(a)}aside.append(nav);
 const goals=section('What you should know');goals.id='sg-goals';const ul=el('ul','','sg-goals');for(const x of g.goals)ul.append(el('li',x));goals.append(ul);body.append(goals);
 const notes=section('Key concepts and explanations');notes.id='sg-notes';for(const n of g.notes){const card=el('article','','sg-concept');card.append(el('h3',n.title));textBlocks(card,n.text);notes.append(card)}body.append(notes);
 if(g.pitfalls.length){const pit=section('Common mistakes and misconceptions','sg-pitfalls');for(const n of g.pitfalls)textBlocks(pit,n);body.append(pit)}
 const work=section('Worked examples and model reasoning');work.id='sg-worked';g.examples.forEach((q,i)=>work.append(questionBlock(q,i,true)));body.append(work);
 const practice=section('Test yourself');practice.id='sg-practice';practice.append(el('p','Attempt each question before revealing the suggested answer. These are revision questions, not a mastery assessment.','sg-muted'));g.practice.forEach((q,i)=>practice.append(questionBlock(q,i,false)));body.append(practice);
 const ls=section('Full lessons in this topic');ls.id='sg-lessons';const list=el('ul','','sg-lessons');for(const l of g.lessons){const li=el('li');if(account.member?.permissions?.['topic-hub.html']===false)li.textContent=l.title;else li.append(link(l.title,lessonRoute(g,l)));list.append(li)}ls.append(list);body.append(ls,el('p','Consolidated from Learning Vault’s existing teaching material. Use the linked lesson for diagrams, extended explanations and additional practice.','sg-muted'));layout.append(body,aside);wrap.append(layout);return wrap
}
function printGuide(wrap){const details=[...wrap.querySelectorAll('details')],before=details.map(d=>d.open);details.forEach(d=>d.open=true);const restore=()=>{details.forEach((d,i)=>d.open=before[i]);window.removeEventListener('afterprint',restore)};window.addEventListener('afterprint',restore);try{window.print()}finally{restore()}}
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
