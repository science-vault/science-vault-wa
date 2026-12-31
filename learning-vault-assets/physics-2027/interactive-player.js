(function(){
'use strict';

const workedRegistryScript=typeof document!=='undefined'?document.currentScript?.src:null;
const workedFileLoads=new Map();
function workedFile(file){
 if(!workedFileLoads.has(file)){
  const p=fetch(new URL('../worked-examples-2027/'+file,workedRegistryScript||location.href),{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Worked example collection unavailable');return r.json()}).catch(e=>{workedFileLoads.delete(file);throw e});
  workedFileLoads.set(file,p)
 }
 return workedFileLoads.get(file)
}
async function workedLesson(key){
 const base=await workedFile('registry.json');
 if(Array.isArray(base[key]))return base[key];
 const index=await workedFile('shards.json');
 const file=index[key];
 if(file==null)return [];
 if(typeof file!=='string'||!/^shard-[a-z0-9-]+\.json$/.test(file))throw Error('Invalid worked example shard');
 const data=await workedFile(file);
 if(!Array.isArray(data[key]))throw Error('Worked example lesson missing from shard');
 return data[key]
}
function workedNode(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n}
// Native MathML keeps equations selectable, accessible and properly formatted, without an external rendering service.
function workedEquation(expression){
 const ns='http://www.w3.org/1998/Math/MathML',math=document.createElementNS(ns,'math'),row=document.createElementNS(ns,'mrow');
 math.setAttribute('display','block');math.setAttribute('aria-label',expression);
 const node=(tag,value)=>{const e=document.createElementNS(ns,tag);if(value!=null)e.textContent=value;return e};
 function segment(value,target){
 const tokens=String(value).match(/\d+(?:\.\d+)?|[A-Za-zα-ωΑ-Ω]+(?:_[A-Za-z0-9]+)?|[²³]|[^\s]/gu)||[];
 for(const token of tokens){
  if(token==='²'||token==='³'){const prev=target.lastChild;if(prev){const n=node('msup');n.append(prev,node('mn',token==='²'?'2':'3'));target.append(n);continue}}
  if(token.includes('_')){const [base,sub]=token.split('_');const n=node('msub');n.append(node('mi',base),node(sub.match(/^\d+$/)?'mn':'mi',sub));target.append(n)}
  else if(/^\d/.test(token))target.append(node('mn',token));
  else if(/^[A-Za-zα-ωΑ-Ω]+$/u.test(token))target.append(node(token.length===1?'mi':'mtext',token));
  else target.append(node('mo',token));
 }}
 const chunks=String(expression).split('=');
 chunks.forEach((part,i)=>{if(i)row.append(node('mo','='));const pieces=part.trim().split(/\s+\/\s+/);if(pieces.length===2){const fraction=node('mfrac'),numerator=node('mrow'),denominator=node('mrow');segment(pieces[0],numerator);segment(pieces[1],denominator);fraction.append(numerator,denominator);row.append(fraction)}else segment(part,row)});
 math.append(row);const box=workedNode('div','lv-we-equation');box.append(math);return box
}
// Diagram primitives are native canvas, with accessible descriptions and no external image dependencies.
function workedDiagram(spec,heading){
 if(!spec||!Array.isArray(spec.elements)||!spec.elements.length||typeof spec.alt!=='string')return null;
 const fig=workedNode('figure','lv-we-diagram'),caption=workedNode('figcaption','',heading||spec.title||'Diagram'),canvas=workedNode('canvas');
 Object.assign(fig.style,{margin:'14px 0',padding:'12px',border:'1px solid #cbd5e1',borderRadius:'12px',background:'#fff',color:'#172554',maxWidth:'100%',boxSizing:'border-box'});
 Object.assign(caption.style,{fontWeight:'700',fontSize:'0.9rem',marginBottom:'8px'});
 const w=Math.max(200,Math.min(800,Number(spec.w)||520)),h=Math.max(120,Math.min(520,Number(spec.h)||260));
 canvas.width=w*2;canvas.height=h*2;Object.assign(canvas.style,{display:'block',width:'100%',maxWidth:w+'px',height:'auto',margin:'0 auto'});
 canvas.setAttribute('role','img');canvas.setAttribute('aria-label',spec.alt);canvas.textContent=spec.alt;
 const g=canvas.getContext?.('2d');if(!g)return null;
 const palette={ink:'#172554',object:'#475569',surface:'#64748b',force:'#b91c1c',motion:'#047857',field:'#1d4ed8',dimension:'#78530d',muted:'#64748b',fill:'#dbeafe',paper:'#ffffff'};
 const col=x=>palette[x]||palette.ink,pt=a=>Array.isArray(a)&&a.length===2&&a.every(Number.isFinite);
 function line(a,b,arrow){if(!pt(a)||!pt(b))return;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();if(arrow){const ang=Math.atan2(b[1]-a[1],b[0]-a[0]),s=10;g.beginPath();g.moveTo(...b);g.lineTo(b[0]-s*Math.cos(ang-.45),b[1]-s*Math.sin(ang-.45));g.lineTo(b[0]-s*Math.cos(ang+.45),b[1]-s*Math.sin(ang+.45));g.closePath();g.fill()}}
 g.scale(2,2);g.fillStyle='#ffffff';g.fillRect(0,0,w,h);g.lineCap='round';g.lineJoin='round';
 for(const o of spec.elements.slice(0,200)){
  if(!o||typeof o!=='object')continue;
  g.save();g.strokeStyle=col(o.c);g.fillStyle=col(o.c);g.lineWidth=Math.max(1,Math.min(5,Number(o.width)||2));g.setLineDash(o.dash?[6,5]:[]);
  if(o.t==='line'||o.t==='arrow')line(o.a,o.b,o.t==='arrow');
  else if(o.t==='path'&&Array.isArray(o.points)&&o.points.length>1&&o.points.every(pt)){g.beginPath();g.moveTo(...o.points[0]);for(const p of o.points.slice(1))g.lineTo(...p);if(o.close)g.closePath();if(o.fill){g.fillStyle=col(o.fill);g.fill()}g.stroke()}
  else if(o.t==='arc'&&pt(o.at)&&Number.isFinite(o.r)&&o.r>0){g.beginPath();g.arc(o.at[0],o.at[1],o.r,(Number(o.start)||0)*Math.PI/180,(Number(o.end)||360)*Math.PI/180,!!o.ccw);g.stroke()}
  else if(o.t==='circle'&&pt(o.at)&&Number.isFinite(o.r)&&o.r>0){g.beginPath();g.arc(o.at[0],o.at[1],o.r,0,2*Math.PI);if(o.fill){g.fillStyle=col(o.fill);g.fill()}g.stroke()}
  else if(o.t==='rect'&&pt(o.at)&&pt(o.size)){if(o.fill){g.fillStyle=col(o.fill);g.fillRect(...o.at,...o.size)}g.strokeRect(...o.at,...o.size)}
  else if(o.t==='text'&&pt(o.at)&&typeof o.text==='string'){g.font=(o.bold?'700 ':'500 ')+Math.max(11,Math.min(23,Number(o.font)||15))+'px system-ui,sans-serif';g.textAlign=['left','center','right'].includes(o.align)?o.align:'left';g.textBaseline='middle';g.fillText(o.text.slice(0,140),...o.at)}
  g.restore()
 }
 fig.append(caption,canvas);if(spec.note){const desc=workedNode('p','',spec.note);Object.assign(desc.style,{margin:'8px 0 0',fontSize:'0.82rem',color:'#475569'});fig.append(desc)}
 return fig
}
async function workedDiagramOverlay(key,items){
 try{
  const manifest=await workedFile('diagram-index.json'),file=manifest[key];
  if(typeof file!=='string'||!/^diagrams-[a-z0-9-]+\.json$/.test(file))return items;
  const records=(await workedFile(file))[key];
  if(!records||typeof records!=='object')return items;
  return items.map(item=>{const overlay=Object.prototype.hasOwnProperty.call(records,item.title)?records[item.title]:null;return overlay?{...item,questionDiagram:item.questionDiagram||overlay.questionDiagram,solutionDiagrams:item.solutionDiagrams||overlay.solutionDiagrams}:item})
 }catch(e){return items}
}

function makeWorkedPanel({course,year,id,title,assessment,original}){
 const panel=workedNode('section','lv-we-panel'),h=workedNode('h2','','Worked examples · '+title),status=workedNode('p','lv-we-status'),result=workedNode('div','lv-we-collection');
 panel.hidden=true;panel.append(h,status,result);
 if(assessment){status.textContent='Assessment preparation only. Revisit the worked examples in the relevant teaching lessons outside the supervised assessment.';return {panel,open(){}}}
 const renderExisting=()=>{
  if(!original?.length){result.append(workedNode('p','lv-we-note','Detailed worked examples for this lesson are being prepared. Use the original lesson explanations in the meantime.'));return}
  const section=workedNode('details','lv-we-existing'),summary=workedNode('summary','','Worked examples already in the original lesson');section.append(summary);
  const intro=workedNode('p','lv-we-note','These existing examples are available while the expanded question-type collection is being developed. They do not indicate that every question type has been covered.');section.append(intro);
  original.forEach(n=>{const clone=n.cloneNode(true);if(clone.removeAttribute)clone.removeAttribute('id');clone.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));clone.querySelectorAll('script,button,input,textarea,select').forEach(x=>x.remove());clone.querySelectorAll('details').forEach(x=>x.open=true);section.append(clone)});result.append(section)
 };
 let started=false;
 async function open(){
  if(started)return;started=true;status.textContent='Loading lesson-specific worked examples…';
  const k=course+'|'+year+'|'+id;let items;try{items=await workedLesson(k);if(items.length)items=await workedDiagramOverlay(k,items)}catch(e){started=false;status.textContent='The expanded question collection could not load. Switch modes and return to retry.';result.replaceChildren();renderExisting();return}
  if(!panel.isConnected)return;
  result.replaceChildren();
  if(!items.length){status.textContent='Expanded question-type coverage is being prepared for this lesson.';renderExisting();return}
  status.textContent=items.length+' detailed worked examples · Choose a question type or work through them all.';
  const controls=workedNode('div','lv-we-controls'),label=workedNode('label','','Question type'),select=workedNode('select'),types=[...new Set(items.map(x=>x.type))];
  label.append(select);for(const t of ['All question types',...types]){const o=workedNode('option','',t);o.value=t;select.append(o)}select.value='All question types';controls.append(label);result.append(controls);
  const list=workedNode('div','lv-we-list');result.append(list);
  const draw=()=>{list.replaceChildren();for(const [i,item] of items.entries()){
   if(select.value!=='All question types'&&select.value!==item.type)continue;
   const article=workedNode('article','lv-we-card'),type=workedNode('p','lv-we-type',item.type),name=workedNode('h3','',(i+1)+'. '+item.title),question=workedNode('p','lv-we-question',item.question);
   const detail=workedNode('details','lv-we-solution'),sum=workedNode('summary','','Show step-by-step solution'),steps=workedNode('ol','lv-we-steps');
   for(const step of item.steps||[]){const li=workedNode('li'),explanation=workedNode('p','',step.explanation);li.append(explanation);if(step.equation)li.append(workedEquation(step.equation));const stepDiagram=workedDiagram(step.diagram,step.diagram?.title||'Solution diagram');if(stepDiagram)li.append(stepDiagram);steps.append(li)}
   const final=workedNode('div','lv-we-answer');final.append(workedNode('strong','','Final answer'),workedNode('p','',item.answer));
   const check=workedNode('div','lv-we-check');check.append(workedNode('strong','','Check your understanding / avoid this error'),workedNode('p','',item.check));
   detail.append(sum);for(const spec of item.solutionDiagrams||[]){const diagram=workedDiagram(spec,spec.title||'Solution diagram');if(diagram)detail.append(diagram)}detail.append(steps,final,check);article.append(type,name,question);const questionDiagram=workedDiagram(item.questionDiagram,'Question diagram');if(questionDiagram)article.append(questionDiagram);
   if(Number.isInteger(item.marks)&&item.marks>0&&Array.isArray(item.parts)&&item.parts.length){
    type.textContent=item.type+' · '+item.marks+' marks';
    const parts=workedNode('ol','lv-we-parts');parts.setAttribute('type','a');
    for(const part of item.parts){const li=workedNode('li','',part.prompt+' ('+part.marks+(part.marks===1?' mark)':' marks)'));parts.append(li)}
    article.append(parts);
    if(Array.isArray(item.marking)&&item.marking.length){const guide=workedNode('section','lv-we-existing lv-we-marking'),heading=workedNode('h4','','Suggested marking key · '+item.marks+' marks'),ul=workedNode('ul');
     for(const row of item.marking){ul.append(workedNode('li','','('+row.part+') '+row.marks+(row.marks===1?' mark: ':' marks: ')+row.criteria))}
     guide.append(heading,ul);detail.append(guide)}
   }
   article.append(detail);list.append(article)
  }};
  select.addEventListener('change',draw);draw();renderExisting()
 }
 return {panel,open}
}

const W=window, index=W.PhysicsInteractiveIndex2027||{}, bank=W.PhysicsMasteryBank2027?.topics||{};
const api={mount,buildMastery,scoreMastery};
const visuals=W.PhysicsLessonVisuals2027;
W.PhysicsInteractive2027=api;
if(typeof W.addEventListener==="function")W.addEventListener("beforeprint",()=>api.showTextbook?.());
function hash(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
function buildMastery(id){
 const row=index[id];if(!row)return [];
 const items=[], seen=new Set();
 const add=q=>{if(!q.prompt||seen.has(q.prompt))return;seen.add(q.prompt);const item={...q,id:'q'+items.length};if(q.type==='choice'){const order=q.options.map((v,i)=>({v,i})).sort((a,b)=>hash(id+q.prompt+a.i)-hash(id+q.prompt+b.i));item.options=order.map(o=>o.v);item.answer=order.findIndex(o=>o.i===q.answer)}items.push(item)};
 for(const q of row.quiz||[])add({prompt:q[0],options:q[1],answer:q[2],explanation:q[3],type:'choice'});
 for(const k of row.keys)for(const q of bank[k]?.items||[])add(q);
 return items.slice(0,10);
}
function correct(q,value){if(value===undefined||value===null||String(value).trim()==='')return false;if(q.type==='choice')return String(q.answer)===String(value);const v=Number(value);return Number.isFinite(v)&&Math.abs(v-q.answer)<=Math.max(Math.abs(q.answer)*.015,1e-12)}
function scoreMastery(items,answers){return items.reduce((n,q)=>n+Number(correct(q,answers[q.id])),0)}
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
function button(txt,fn,cls){const b=el('button',cls,txt);b.type='button';b.addEventListener('click',fn);return b}
function stored(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
function save(key,v){try{localStorage.setItem(key,JSON.stringify(v))}catch{}}
function stagePlan(content,row){
 const labels={sigfig:'Significant figures',fbd:'Free-body diagrams',workg:'Gravitational work',ohm:'Ohm’s law',circle:'Circular motion',half:'Half-life',efield:'Electric fields',bcharge:'Magnetic force on a charge',bwire:'Magnetic force on a wire',photo:'Photoelectric effect',gamma:'Lorentz factor',debroglie:'Matter waves',flux:'Magnetic flux',faraday:'Faraday’s law',lenz:'Lenz’s law',bigbang:'Big Bang evidence'};
 const stages=[],add=(title,kind,nodes=[],extra={})=>{if(nodes.length||kind==='reason'||kind==='mastery')stages.push({id:'s'+stages.length,title,kind,nodes,...extra})};
 const sec=id=>content.querySelector('section#'+id+', #'+id);
 const hero=content.querySelector('.qhero'),goals=sec('goals'),review=sec('review'),concepts=sec('concepts');
 if(hero&&goals)add('Learning goals','read',[hero,goals]);else if(goals)add('Learning goals','read',[goals]);
 if(review)add('Daily review','attempt',[review]);
 if(concepts){
  const kids=[...concepts.children].filter(n=>n.tagName!=='H2'&&!n.classList.contains('timing'));
  let group=[],title='Understand the concept';for(const n of kids){
   if(n.tagName==='H3'&&group.length){add(title,'read',group,{concept:true});group=[]}
   if(n.tagName==='H3')title=n.textContent.replace(/^\s*\d+\.\s*/,'');
   if(n.classList.contains('qquiz')){if(group.length)add(title,'read',group,{concept:true});group=[];add('Check your understanding','attempt',[n]);title='Important details'}else group.push(n);
  }if(group.length)add(title,'read',group,{concept:true});
 }
 // Preserve intact sections (including the projectile simulation) and all original event handlers.
 const sim=sec('sim');if(sim)add('Explore the simulation','read',[sim]);
 for(const k of row.keys)if(bank[k])add('Explore · '+(visuals?.specs?.[k]?.title||labels[k]||k.charAt(0).toUpperCase()+k.slice(1)),'reason',[],{key:k});
 for(const [id,title,kind] of [['examples','Worked example','example'],['practice','Independent practice','attempt'],['exam','Exam-style application','attempt'],['exit','Exit ticket','attempt'],['resources','Further reading','read']]){
  const s=sec(id);if(!s)continue;
  const cards=[...s.children].filter(n=>n.classList.contains('example'));
  if(cards.length>1){let pending=[];for(const n of [...s.children].filter(n=>n.tagName!=='H2'&&!n.classList.contains('timing'))){pending.push(n);if(n.classList.contains('example')){const number=cards.indexOf(n)+1;add(id==='examples'?(number===1?'I do · Worked example':'We do · Worked example '+number):title+' '+number,kind,pending);pending=[]}}if(pending.length)add(title+' · Additional material','read',pending)}
  else add(title,kind,[s]);
 }
 // In fallback teaching documents, preserve every top-level block rather than inventing a lesson.
 if(!goals&&!concepts&&!review){let group=[],title='Read and understand';for(const n of [...content.children]){if(n.tagName==='H2'&&group.length){add(title,'read',group);group=[]}if(n.tagName==='H2')title=n.textContent;group.push(n)}if(group.length)add(title,'read',group)}
 add('Mastery check','mastery');return stages;
}
function mount(page,content,meta,options={}){
 const row=index[meta.id];if(!row||!content)return false;
 const stages=stagePlan(content,row),items=buildMastery(meta.id);
 if(stages.length<2||items.length<1)return false;
 const M=W.LessonMastery2027,x=M?.context(meta,{course:'Physics ATAR',year:meta.year}),uid=M?.account(),pool=items.map(q=>({...q,tolerance:q.type==='number'?Math.max(Math.abs(q.answer)*.015,1e-12):0}));
 const assessment=['test','exam','portfolio'].includes(row.mode),key='lv-physics-interactive-v1:'+(M?(uid||'preview')+':' :'')+meta.id;
 const defaults={stage:0,done:{},answers:{},notes:{},self:{},score:null,submitted:false};
 let state={...defaults,...(M&&!uid?{}:stored(key,{}))};for(const k of ['done','answers','notes','self'])if(!state[k]||typeof state[k]!=='object')state[k]={};
 let cur=Math.min(stages.length-1,Math.max(0,Number(state.stage)||0)),moves=[],active=false,clearColours=()=>{},quizView=null,diagView=null;
 const firstConcept=stages.findIndex(s=>s.concept);const loadPhoto=options.photo;
 function safeVisual(fn){try{return fn()}catch(e){console.warn('Optional Physics lesson visual unavailable.',e);return false}}
 const toolbar=el('div','p27-ip-toolbar'),modes=el('div','p27-ip-modes'),modeStatus=el('p','p27-ip-mode-desc');
 const interactive=button(assessment?'Revision pathway':'Interactive lesson',()=>setMode(true),'p27-ip-mode'),textbook=button('Textbook mode',()=>setMode(false),'p27-ip-mode');
 const comicPanel=page.querySelector('.lv-comic-summary'),comic=comicPanel?button('Visual / Comic',()=>setMode('comic'),'p27-ip-mode'):null;
 const worked=button('Worked examples',()=>setMode('worked'),'p27-ip-mode'), originalExamples=content.querySelector('section#examples');
 const workedMode=makeWorkedPanel({course:'Physics ATAR',year:meta.year,id:meta.id,title:meta.title,assessment,original:originalExamples?[originalExamples.cloneNode(true)]:[]});
 modes.setAttribute('role','group');modes.setAttribute('aria-label','Lesson display mode');modes.append(interactive,textbook);if(comic)modes.append(comic);modes.append(worked);
 toolbar.append(modes,modeStatus);
 try{const revision=W.LessonRevision2027?.lessonControls(content,x,pool,uid,false);if(revision)toolbar.append(revision)}catch(error){console.warn('Optional revision tools unavailable.',error)}
 try{const outcomes=W.PhysicsOutcome2027?.lessonControls(x);if(outcomes)toolbar.append(outcomes)}catch(error){console.warn('Optional topic checks unavailable.',error)}
 const colourKey=el('div','p27-ip-colour-key');colourKey.append(el('span','p27-ip-key-term','Key vocabulary'),el('span','p27-ip-key-equation','Key relationships'),el('span','p27-ip-key-condition','Conditions & misconceptions'));toolbar.append(colourKey);colourKey.hidden=true;
 if(assessment)toolbar.append(el('p','p27-ip-warning','Scheduled assessment: follow your teacher’s instructions. The interactive pathway contains revision and preparation only; it is not the actual assessment and its results are not assessment marks.'));
 const layout=el('div','p27-ip-layout'),side=el('aside','p27-ip-sidebar'),progress=el('div','p27-ip-progress'),nav=el('nav','p27-ip-steps'),main=el('div','p27-ip-main'),top=el('div','p27-ip-stage-top'),heading=el('h2','p27-ip-heading'),counter=el('span','p27-ip-counter'),host=el('div','p27-ip-stage'),foot=el('div','p27-ip-footer'),msg=el('p','p27-ip-message');
 nav.setAttribute('aria-label','Lesson steps');msg.setAttribute('aria-live','polite');heading.tabIndex=-1;
 const back=button('Previous step',()=>go(cur-1),'p27-ip-secondary'),next=button('Continue',advance,'p27-ip-primary');
 foot.append(back,next);top.append(counter,heading);side.append(progress,nav);main.append(top,host,msg,foot);layout.append(side,main);
 content.append(layout);page.insertBefore(toolbar,comicPanel||content);page.insertBefore(workedMode.panel,content);layout.hidden=true;
 function persist(){state.stage=cur;if(!M||uid&&uid===M.account())save(key,state)}
 function record(){M?.recordProgress(x,stages.filter(s=>state.done[s.id]).length,stages.length,uid)}
 function restore(){safeVisual(clearColours);clearColours=()=>{};for(const {node,anchor} of moves)if(anchor.parentNode)anchor.replaceWith(node);moves=[];host.replaceChildren()}
 function move(nodes){for(const node of nodes){if(!node.parentNode)continue;const anchor=document.createComment('physics interactive stage');node.before(anchor);moves.push({node,anchor});host.append(node)}}
 function updateProgress(){
  const complete=stages.filter(s=>state.done[s.id]).length,percent=Math.round(complete/stages.length*100);
  progress.replaceChildren(el('strong','',complete+' of '+stages.length+' steps complete'));
  const track=el('div','p27-ip-track'),bar=el('div','p27-ip-bar');bar.style.width=percent+'%';track.append(bar);track.setAttribute('role','progressbar');track.setAttribute('aria-label','Lesson progress');track.setAttribute('aria-valuenow',String(percent));track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');progress.append(track);
  nav.replaceChildren();stages.forEach((s,i)=>{const b=button((state.done[s.id]?'✓ ':String(i+1)+'. ')+s.title,()=>go(i),'p27-ip-step');if(i===cur)b.setAttribute('aria-current','step');nav.append(b)});
 }
 function working(s){
  const panel=el('div','p27-ip-work'),h=el('h3','','Your response'),p=el('p','','Attempt the questions before revealing the worked answers. You may type your reasoning here or use your workbook.');
  if(s.kind==='reason')p.textContent='Explain the idea in your own words, including when the model can be used.';
  const textarea=el('textarea','p27-ip-notes');textarea.rows=3;textarea.placeholder='Write your reasoning, setup or calculation…';textarea.setAttribute('aria-label','Your working for '+s.title);textarea.value=state.notes[s.id]||'';
  textarea.addEventListener('input',()=>{state.notes[s.id]=textarea.value;persist()});
  const label=el('label','p27-ip-check'),check=el('input');check.type='checkbox';check.checked=!!state.self[s.id];check.addEventListener('change',()=>{state.self[s.id]=check.checked;if(!check.checked)delete state.done[s.id];persist();record();updateProgress()});
  label.append(check,document.createTextNode(s.kind==='reason'?' I explained the principle and checked my reasoning against the explanation.':' I attempted the questions and checked my reasoning against the worked answers.'));panel.append(h,p,textarea,label);host.append(panel);
 }
 const labs={
 motion:['Constant acceleration','Initial speed (m/s)',0,20,5,'Acceleration (m/s²)',-3,5,2,(u,a)=>['After 4 s: '+(u+4*a).toFixed(1)+' m/s','Displacement: '+(4*u+8*a).toFixed(1)+' m'],'v = u + at; s = ut + ½at²; t = 4 s.'],
 force:['Net force','Mass (kg)',1,20,5,'Acceleration (m/s²)',0,10,3,(m,a)=>['Net force: '+(m*a).toFixed(1)+' N'],'F_net = ma.'],
 circle:['Centripetal acceleration','Speed (m/s)',1,20,8,'Radius (m)',1,20,4,(v,r)=>['Acceleration: '+(v*v/r).toFixed(2)+' m/s²'],'a = v²/r; changing speed has a squared effect.'],
 projectile:['Level-ground projectile','Launch speed (m/s)',5,40,20,'Launch angle (°)',5,85,45,(v,d)=>{let a=d*Math.PI/180;return ['Range: '+(v*v*Math.sin(2*a)/9.8).toFixed(2)+' m','Flight time: '+(2*v*Math.sin(a)/9.8).toFixed(2)+' s']},'Equal launch and landing heights; air resistance ignored; g = 9.8 m/s².'],
 wave:['Wave relationship','Frequency (Hz)',1,20,5,'Wavelength (m)',1,10,2,(f,l)=>['Wave speed: '+(f*l).toFixed(1)+' m/s'],'v = fλ; frequency and wavelength cannot both vary independently if speed is fixed.'],
 ohm:['Ohmic circuit','Voltage (V)',0,24,12,'Resistance (Ω)',1,24,6,(v,r)=>['Current: '+(v/r).toFixed(2)+' A','Power: '+(v*v/r).toFixed(2)+' W'],'I = V/R, P = VI. Assume a constant resistance.'],
 half:['Radioactive decay','Elapsed time (h)',0,24,8,'Half-life (h)',1,12,4,(t,h)=>['Fraction remaining: '+(100*2**(-t/h)).toFixed(2)+'%'],'N/N₀ = (½)^(t/T½); predicts population averages.'],
 gamma:['Special relativity','Speed (% of c)',0,99,80,'Proper time (s)',1,10,5,(v,t)=>{let g=1/Math.sqrt(1-(v/100)**2);return ['Lorentz factor: '+g.toFixed(3),'Lab elapsed time: '+(t*g).toFixed(3)+' s']},'γ = 1/√(1−v²/c²), Δt = γΔτ.'],
 transformer:['Ideal transformer','Primary voltage (V)',1,24,12,'Secondary / primary turns ratio',1,8,2,(v,n)=>['Secondary voltage: '+(v*n).toFixed(1)+' V'],'V_s/V_p = N_s/N_p for an ideal transformer.'],
 thermal:['Heating energy','Water mass (kg)',1,10,2,'Temperature rise (°C)',1,40,15,(m,t)=>['Energy: '+(m*4.18*t).toFixed(1)+' kJ'],'Q = mcΔT; liquid water c ≈ 4.18 kJ/(kg·K), no phase change.'],
 gravity:['Inverse-square field','Distance from centre (Earth radii)',1,10,2,'Central mass (Earth masses)',1,10,1,(r,m)=>['Field strength: '+(9.8*m/(r*r)).toFixed(2)+' N/kg'],'g = GM/r² using Earth reference values; spherical mass model.']
 };
 labs.fall=['Free fall from rest','Time (s)',0,10,3,'Gravitational acceleration (m/s²)',1,15,10,(t,g)=>['Downward speed: '+(t*g).toFixed(1)+' m/s','Distance: '+(.5*g*t*t).toFixed(1)+' m'],'v = gt; s = ½gt², ignoring air resistance.'];
 labs.horizontal=['Horizontal launch','Horizontal speed (m/s)',1,30,10,'Height (m)',1,30,5,(v,h)=>['Time of flight: '+Math.sqrt(2*h/9.8).toFixed(2)+' s','Range: '+(v*Math.sqrt(2*h/9.8)).toFixed(2)+' m'],'t = √(2h/g); x = vt, ignoring air resistance.'];
 labs.time=labs.gamma; labs.accel=labs.circle; labs.decay=labs.half; labs.calorimetry=labs.thermal;
 function lab(k){const d=labs[k];if(!d)return;const panel=el('div','p27-ip-lab'),values=[d[4],d[8]],result=el('div','p27-ip-lab-result');panel.append(el('h3','',d[0]),el('p','','Predict the change before adjusting either slider.'));
 for(let i=0;i<2;i++){const off=i*4+1,label=el('label','p27-ip-slider-label'),caption=el('span',''),slider=el('input');slider.type='range';slider.min=d[off+1];slider.max=d[off+2];slider.step='1';slider.value=d[off+3];const refresh=()=>{values[i]=+slider.value;caption.textContent=d[off]+': '+slider.value;result.replaceChildren(...d[9](...values).map(x=>el('strong','',x)))};slider.addEventListener('input',refresh);label.append(caption,slider);panel.append(label);refresh()}panel.append(result,el('p','',d[10]));host.append(panel)}
 function reason(s){const a=bank[s.key],p=el('div','p27-ip-reason');p.append(el('h3','','The principle behind the calculation'),el('p','',a.reason),el('p','p27-ip-prompt','Before continuing, explain the principle in your own words. What assumption or condition makes it valid?'));host.append(p);safeVisual(()=>visuals?.model(host,s.key,loadPhoto));lab(s.key);working(s)}
 function mastery(){
  if(x){
   if(!quizView)quizView=M.createCheck(x,pool,'mastery',{onResult(result){state.score=result.earned;state.masterMax=result.max;state.submitted=true;if(result.earned>=Math.ceil(result.max*.8))state.done[stages[cur].id]=true;else delete state.done[stages[cur].id];persist();record();updateProgress()},onRetry(){state.score=null;state.submitted=false;delete state.done[stages[cur].id];persist();record();updateProgress()}});
   if(quizView)host.append(quizView);return
  }
  const target=Math.ceil(items.length*.8),panel=el('div','p27-ip-mastery');
  panel.append(el('p','p27-ip-prompt','Answer all '+items.length+' questions. Achieve at least '+target+' correct to complete this step. Numerical answers are accepted within 1.5% of the expected value.'));
  for(const [i,q] of items.entries()){
   const card=el('fieldset','p27-ip-question'),legend=el('legend','',(i+1)+'. '+q.prompt);card.append(legend);
   if(q.type==='choice')q.options.forEach((option,j)=>{const label=el('label','p27-ip-option'),input=el('input');input.type='radio';input.name='p27-master-'+q.id;input.value=String(j);input.checked=String(state.answers[q.id])===String(j);input.disabled=state.submitted;input.addEventListener('change',()=>{state.answers[q.id]=j;persist()});label.append(input,document.createTextNode(' '+option));card.append(label)});
   else{const label=el('label','p27-ip-numeric','Your answer'+(q.unit&&q.unit!=='—'?' ('+q.unit+')':'')+': '),input=el('input');input.type='number';input.step='any';input.value=state.answers[q.id]??'';input.disabled=state.submitted;input.addEventListener('input',()=>{state.answers[q.id]=input.value;persist()});label.append(input);card.append(label)}
   if(state.submitted){const ok=correct(q,state.answers[q.id]),f=el('div','p27-ip-feedback '+(ok?'is-correct':'is-retry'));f.append(el('strong','',ok?'Correct':'Review this answer'),el('p','',q.explanation||'Review the relevant concept.'));if(!ok)f.append(el('p','','Expected: '+(q.type==='choice'?q.options[q.answer]:q.answer+(q.unit&&q.unit!=='—'?' '+q.unit:''))));card.append(f)}
   panel.append(card);
  }
  if(state.submitted){panel.prepend(el('div','p27-ip-result '+(state.score>=target?'is-correct':'is-retry'),state.score+' / '+items.length+' correct · '+(state.score>=target?'Mastery achieved':'Keep practising and retry')));panel.append(button('Retry mastery check',()=>{state.answers={};state.score=null;state.submitted=false;delete state.done[stages[cur].id];persist();render()},'p27-ip-secondary'))}
  else panel.append(button('Submit answers',()=>{if(items.some(q=>state.answers[q.id]===undefined||String(state.answers[q.id]).trim()==='')){msg.textContent='Answer every question before submitting.';return}state.score=scoreMastery(items,state.answers);state.submitted=true;if(state.score>=target)state.done[stages[cur].id]=true;persist();render()},'p27-ip-primary'));
  host.append(panel);
 }
 function render(){
  restore();const s=stages[cur];counter.textContent='Step '+(cur+1)+' of '+stages.length;heading.textContent=s.title;msg.textContent='';
  if(s.kind==='reason')reason(s);else if(s.kind==='mastery')mastery();else{move(s.nodes);if(s.kind==='attempt'||s.kind==='example')working(s);else if(cur===0||(cur===firstConcept&&!host.querySelector('figure,img,svg,canvas')))safeVisual(()=>visuals?.photo(host,loadPhoto,cur===0));}
  if(cur===0&&x&&pool.length>=6){if(!diagView)diagView=M.createCheck(x,pool,'diagnostic');if(diagView)host.prepend(diagView)}
  if(s.kind==='reason'||(s.kind==='read'&&(s.concept||cur===0)))clearColours=safeVisual(()=>visuals?.highlight(host,s.key?[s.key]:row.keys))||(()=>{});
  back.disabled=cur===0;next.textContent=cur===stages.length-1?'Finish lesson':'Continue';updateProgress();persist();
 }
 function go(i){if(i<0||i>=stages.length)return;cur=i;render();heading.focus({preventScroll:true});layout.scrollIntoView({block:'start',behavior:'smooth'})}
 function advance(){const s=stages[cur];if(['attempt','example','reason'].includes(s.kind)&&!state.self[s.id]){msg.textContent='Complete the attempt and confirm your self-check before continuing.';return}if(s.kind==='mastery'&&(!state.submitted||state.score<Math.ceil((state.masterMax||items.length)*.8))){msg.textContent='Complete the mastery check and reach the target score before finishing.';return}state.done[s.id]=true;persist();record();updateProgress();if(cur<stages.length-1){go(cur+1);return}let outstanding=stages.findIndex(t=>!state.done[t.id]);if(outstanding>=0){go(outstanding);msg.textContent='Mastery achieved. Complete the remaining steps to finish the lesson.';return}msg.textContent='Lesson complete! You can return to any step or review the full textbook.';next.textContent='Completed';}
 function setMode(request,remember=true){
  const isComic=request==='comic'&&!!comicPanel,isWorked=request==='worked',on=request===true;active=on;
  colourKey.hidden=!on;interactive.setAttribute('aria-pressed',String(on));textbook.setAttribute('aria-pressed',String(!on&&!isComic&&!isWorked));comic?.setAttribute('aria-pressed',String(isComic));worked.setAttribute('aria-pressed',String(isWorked));workedMode.panel.hidden=!isWorked;
  if(comicPanel)comicPanel.hidden=!isComic;
  content.hidden=isComic||isWorked;if(isComic||isWorked)content.classList.add('lv-comic-mode-content-hidden');else content.classList.remove('lv-comic-mode-content-hidden');
  if(on){layout.hidden=false;content.classList.add('p27-ip-active');render();modeStatus.textContent='Learn in short steps, apply the physics, and check your mastery. Progress is saved on this device.'}
  else{restore();layout.hidden=true;content.classList.remove('p27-ip-active');modeStatus.textContent=isWorked?'Learn through distinct question types and detailed model solutions.':isComic?'Study the illustrated summary and visual models. Switch back any time to continue your saved lesson.':'Read the original complete lesson, including explanations, diagrams, practice questions and worked solutions.'}
  if(isWorked)workedMode.open();if(remember&&!assessment)save('lv-physics-view-mode',isWorked?'worked':isComic?'comic':on?'interactive':'textbook');
 }
 api.showTextbook=()=>{if(page.contains(toolbar))setMode(false,false)};
 try{const preference=stored('lv-physics-view-mode','interactive');setMode(assessment?false:preference==='worked'?'worked':preference==='comic'&&comic?'comic':preference!=='textbook',false)}catch(e){restore();content.hidden=false;content.classList.remove('p27-ip-active','lv-comic-mode-content-hidden');if(comicPanel)comicPanel.hidden=false;layout.remove();toolbar.remove();workedMode.panel.remove();return false}
 return true;
}
})();
