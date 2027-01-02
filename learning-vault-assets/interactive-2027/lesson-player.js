(function(W,D){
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
function workedReferenceImage(spec){
 if(!spec||typeof spec.alt!=='string'||spec.alt.length<11||!spec.title||!spec.author||!spec.license)return null;
 const safeUrl=(raw,image=false)=>{try{const url=new URL(raw);if(url.protocol!=='https:')return null;if(image&&!['upload.wikimedia.org','thumb.wikimedia.org','openstax.org','assets.openstax.org','cdn.openstax.org'].includes(url.hostname))return null;return url.href}catch(e){return null}};
 const src=safeUrl(spec.src,true),source=safeUrl(spec.source),license=safeUrl(spec.licenseUrl);if(!src||!source||!license)return null;
 const figure=workedNode('figure','lv-we-diagram lv-we-reference-image'),caption=workedNode('figcaption','',spec.title),img=workedNode('img'),credit=workedNode('p',''),sourceLink=workedNode('a','','Original source'),licenseLink=workedNode('a','',spec.license);
 Object.assign(figure.style,{margin:'14px 0',padding:'12px',border:'1px solid #cbd5e1',borderRadius:'12px',background:'#fff',color:'#172554',maxWidth:'100%',boxSizing:'border-box'});
 Object.assign(caption.style,{fontWeight:'700',fontSize:'0.95rem',marginBottom:'8px'});
 img.alt=spec.alt;img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';Object.assign(img.style,{display:'block',width:'100%',maxWidth:'720px',maxHeight:'680px',objectFit:'contain',height:'auto',margin:'0 auto'});
 const fallback=workedNode('p','','Image unavailable here. Open the original source below.');fallback.hidden=true;img.addEventListener('error',()=>{img.hidden=true;img.style.display='none';fallback.hidden=false});
 for(const [link,url] of [[sourceLink,source],[licenseLink,license]]){link.href=url;link.target='_blank';link.rel='noopener noreferrer'}
 credit.append(document.createTextNode(spec.author+' · '),sourceLink,document.createTextNode(' · '),licenseLink);if(spec.note)credit.append(document.createTextNode(' · '+spec.note));Object.assign(credit.style,{fontSize:'0.82rem',margin:'8px 0 0',color:'#475569'});
 figure.append(caption,img,fallback,credit);img.src=src;return figure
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
   detail.append(sum);
   if(course==='Human Biology ATAR'&&item.type==='Exam-style question'&&Array.isArray(item.parts)){
    const technique=workedNode('section','lv-we-existing lv-we-marking'),heading=workedNode('h4','','How to earn the marks'),ul=workedNode('ul');
    for(const [j,part] of item.parts.entries()){
     const command=(part.prompt||'').match(/^\s*(identify|name|state|give|list|outline|describe|explain|compare|contrast|calculate|determine|interpret|analyse|analyze|evaluate|justify|predict|suggest|distinguish|discuss|label|draw)/i)?.[1]?.toLowerCase();
     const instructions={identify:'Name the exact requested structure, process or result.',name:'Use the specific biological term.',state:'Give the requested fact directly.',give:'Provide the requested number of valid points.',list:'Give separate relevant points.',outline:'Give the main steps or features in order.',describe:'State the observed features or sequence; use directional change and data where supplied.',explain:'Link cause, biological mechanism and consequence explicitly.',compare:'Give matched similarities/differences for both items, not separate unrelated descriptions.',contrast:'Use paired differences addressing the same feature.',calculate:'Show the equation or relationship, substitution and result with units.',determine:'Use the information supplied; show reasoning or calculation.',interpret:'Use specific evidence and state the biological implication.',analyse:'Identify the pattern, cite data and explain what it supports.',analyze:'Identify the pattern, cite data and explain what it supports.',evaluate:'Make a supported judgement using evidence and a specific limitation.',justify:'State the decision and link it to evidence or mechanism.',predict:'Give the direction or expected outcome and explain why if requested.',suggest:'Propose an appropriate mechanism, improvement or method linked to the scenario.',distinguish:'State the defining difference between both terms.',discuss:'Develop relevant evidence and reasoning on the requested issue.',label:'Use clear biological labels and point to the intended structure.',draw:'Construct the requested model with accurate structures, labels and arrows.'};
     const hint=item.examTechnique?.[j]||instructions[command]||'Address every element of the prompt using the relevant biological terms and evidence.';
     ul.append(workedNode('li','','('+String.fromCharCode(97+j)+') '+part.marks+(part.marks===1?' mark: ':' marks: ')+hint))
    }technique.append(heading,ul);detail.append(technique)
   }
   for(const spec of item.solutionDiagrams||[]){const diagram=workedDiagram(spec,spec.title||'Solution diagram');if(diagram)detail.append(diagram)}detail.append(steps,final,check);for(const spec of item.solutionImages||[]){const fig=workedReferenceImage(spec);if(fig)detail.append(fig)}article.append(type,name,question);const questionDiagram=workedDiagram(item.questionDiagram,'Question diagram');if(questionDiagram)article.append(questionDiagram);for(const spec of item.questionImages||[]){const fig=workedReferenceImage(spec);if(fig)article.append(fig)}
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

const key='lv-interactive-2027:', instances=new WeakMap(), live=new Set();
const safeGet=(k,d)=>{try{return JSON.parse(W.localStorage.getItem(key+k))??d}catch{return d}};
const safeSet=(k,v)=>{try{W.localStorage.setItem(key+k,JSON.stringify(v))}catch{}};
const clean=s=>String(s??'').replace(/\s+/g,' ').trim();
const all=(n,s)=>Array.from(n.querySelectorAll(s));
const el=(tag,cls,txt)=>{const x=D.createElement(tag);if(cls)x.className=cls;if(txt!=null)x.textContent=txt;return x};
const btn=(txt,fn,cls='')=>{const b=el('button',cls,txt);b.type='button';b.addEventListener('click',fn);return b};
const HEAD='header.s27-chapter-head,header.e27-chapter';
const NAV='nav.s27-chapter-nav';
const WRAP='.s27-reading,.s27-examples,.s27-worksheet,.s27-daily,.e27-practice';
const QUESTION='.s27-question,.e27-question';
const VIS='figure,img,svg,canvas,.lv-cover,[role="img"],.e27-original-diagram';
const stop=/^(lesson|topic|part|section|student|students|learning|practice|question|questions|revision|review|answer|answers|understand|apply|analyse|analysis|evaluate|explain|introduction|concept|content|worked|examples|example|using|about|with|from|into|through|your|their|this|that|these|those|what|where|which|when|year|week|term|assessment|study|general|ATAR)$/i;
const vocab=('acceleration velocity displacement momentum force inertia friction gravity energy power voltage current resistance circuit frequency wavelength refraction reflection diffraction interference density pressure temperature conduction convection radiation atom atomic ion ionic covalent molecule compound element isotope electron proton neutron reaction reactant product catalyst equilibrium oxidation reduction electrolysis precipitation solution solubility concentration stoichiometry titration acid base enzyme substrate protein photosynthesis respiration membrane mitochondria nucleus chromosome allele genotype phenotype inheritance meiosis mitosis evolution selection adaptation ecosystem population competition biodiversity food web osmosis diffusion homeostasis hormone stimulus receptor neuron synapse immunity antibody antigen pathogen plate tectonics erosion deposition weathering strata climate atmosphere sustainability carbon cycle variables independent dependent reliability validity accuracy precision uncertainty correlation causation gradient intercept equation inequality function quadratic polynomial exponential logarithm derivative integral differentiation integration probability distribution mean median variance deviation sample proportion percentage ratio fraction decimal factor multiple reciprocal perimeter area volume angle congruent similarity trigonometry sine cosine tangent vector matrix sequence annuity interest depreciation inflation demand supply elasticity scarcity opportunity cost market equilibrium fiscal monetary taxation budget trade tariff exchange rate externality productivity democracy parliament constitution federation legislation jurisdiction precedent sovereignty citizenship migration settlement urbanisation liveability geography source evidence continuity change perspective bias reliability chronology primary source secondary source colonisation industrialisation revolution globalisation audience purpose register tone imagery metaphor simile personification symbolism motif narrative characterisation setting theme voice syntax diction rhetoric alliteration juxtaposition irony context connotation denotation cohesion thesis contention argument inference interpretation representation discourse identity wellbeing resilience protective factor consent empathy communication nutrition hydration fitness endurance strength flexibility agility coordination balance biomechanics aerobic anaerobic overload recovery intensity tactics strategy performance skill feedback').split('|').flatMap(s=>s.split(' ')).filter(x=>x.length>3&&!stop.test(x));
function words(s){return clean(s).toLowerCase().match(/[a-z][a-z-]{3,}/g)?.filter(t=>!stop.test(t))||[]}
function getBank(meta={}){
 const raw=[meta.m?.bank,meta.m?.checks,meta.m?.questions,meta.bank,meta.checks,meta.question?[meta.question]:[]].flatMap(x=>Array.isArray(x)?x:[]);
 const out=[],seen=new Set();
 for(const v of raw){if(!v)continue;let q,o,a,why;if(Array.isArray(v)){[q,o,a,why]=v}else{q=v.q??v.question??v.prompt;o=v.o??v.options??v.choices;a=v.a??v.answerIndex??v.correctIndex??v.correct;why=v.why??v.explanation??v.feedback}
  if(typeof q!=='string'||!Array.isArray(o)||o.length<2||o.length>6||!o.every(x=>typeof x==='string'&&clean(x)))continue;
  if(typeof a==='string'){const match=o.findIndex(x=>clean(x)===clean(a));a=match}if(!Number.isInteger(a)||a<0||a>=o.length||new Set(o.map(clean)).size!==o.length||seen.has(clean(q)))continue;
  seen.add(clean(q));out.push({q:clean(q),options:o.map(clean),correct:a,why:typeof why==='string'?clean(why):''});
 }
 const title=new Set(words(meta.title||meta.m?.title));const relevance=x=>words(x.q).filter(t=>title.has(t)).length;
 const ranked=out.sort((a,b)=>relevance(b)-relevance(a)).slice(0,12);
 // Lower-school maths uses the exact answers from its authored problem generators.
 if(/^Mathematics$/i.test(String(meta.course||''))&&typeof meta.m?.[2]==='function'&&Number.isFinite(meta.seed)){
  const numeric=[],seenPrompts=new Set();for(let n=0;n<32;n++){let raw;try{raw=meta.m[2](meta.seed*3+101+n)}catch{continue}
   if(!Array.isArray(raw)||typeof raw[0]!=='string'||typeof raw[3]!=='string'||/\b(explain|justify|describe|draw|sketch|interpret|and find|and calculate|write an equation)\b/i.test(raw[0]))continue;
   const a=raw[3].trim().replace(/−/g,'-');if(!/^-?\d+(?:\.\d+)?$/.test(a)||seenPrompts.has(raw[0]))continue;
   seenPrompts.add(raw[0]);numeric.push({type:'number',prompt:raw[0],answer:Number(a),tolerance:0,why:[raw[1],raw[2]].filter(Boolean).join(' ')});if(numeric.length>=10)break
  }ranked.push(...numeric)
 }
 return ranked;
}
function describe(n){return clean(n.matches('h2,h3,h4')?n.textContent:n.querySelector('h2,h3,h4')?.textContent||'')}
function kind(title,nodes){
 const s=title.toLowerCase();if(/learning intention|learning goal|success criter|lesson overview|lesson plan|getting started|pre-reading/.test(s))return 'start';
 if(/resource|reference|bibliograph|source links/.test(s))return 'reference';
 if(/daily review|retrieval|prior knowledge|warm.up/.test(s))return 'review';
 if(/worked|model response|model answer|demonstration/.test(s))return 'worked';
 if(/exit ticket|exit reflection|reflection|self.assess/.test(s))return 'practice';
 if(/practice|worksheet|check for understanding|concept check|your turn|independent|questions|apply|task|investigation/.test(s)||nodes.some(n=>n.matches(QUESTION)||n.querySelector(QUESTION)))return 'practice';
 return 'learn';
}
function plan(page){
 const stages=[],units=[],wrappers=[],nav=[];let current=null;
 const flush=()=>{if(current?.nodes.length){let title=current.title||'Explore the lesson';stages.push({...current,title,kind:kind(title,current.nodes)})}current=null};
 const start=title=>{flush();current={title,nodes:[]}};
 function add(n,title,split){if(split||!current){start(title|| (stages.length?'Explore the lesson':'Getting started'))}else if(title&&current.title==='Getting started'&&!current.nodes.length)current.title=title;current.nodes.push(n);units.push(n)}
 function walk(parent){
  for(const n of Array.from(parent.children)){
   if(n.matches(HEAD))continue;
   if(n.matches(NAV)){nav.push(n);continue}
   if(n.matches('script,style,.lv-ip-ui'))continue;
   if(n.matches(WRAP)&&n.children.length>1){
    flush();wrappers.push(n);let label=describe(n)|| (n.matches('.s27-worksheet,.e27-practice')?'Independent practice':n.matches('.s27-examples')?'Worked examples':'Explore the lesson');current={title:label,nodes:[]};walk(n);flush();continue
   }
   const title=describe(n);
   if(n.matches('h2,h3')){if(current?.nodes.length&&current.nodes.every(x=>x.matches('h2,h3,h4'))) {current.title=title||current.title;add(n,'',false)} else add(n,title,true);continue}
   const major=n.matches('.s27-goal-grid,.s27-preread,.s27-subsection,.s27-visual-study,.s27-references,.e27-question');
   if(n.matches(QUESTION)){
    if(!current?.nodes.length||current.nodes.every(x=>x.matches('h2,h3,h4')))add(n,title||'Practice',false);
    else if(current.nodes.some(x=>x.matches(QUESTION)))add(n,title||'Practice',true);
    else add(n,title||'Practice',false);
   }else if(major){
    if(n.matches('.s27-goal-grid')&&current?.title==='Getting started'){add(n,'',false)}
    else add(n,title|| (n.matches('.s27-subsection')?'Concept explanation':'Explore the lesson'),true);
   }else add(n,title,false);
  }
 }
 walk(page);flush();
 // Preserve every section, including any trailing heading; combine brief heading-only steps with the next step.
 for(let i=0;i<stages.length-1;i++){if(stages[i].nodes.every(n=>n.matches('h2,h3,h4'))){stages[i+1].nodes.unshift(...stages[i].nodes);stages.splice(i--,1)}}
 return {stages,units,wrappers,nav};
}
const methodTerms=new Set('calculate factor substitute rearrange solve equation inequality gradient derivative integral differentiation integration ratio fraction probability measure measurement method procedure evidence compare justify analyse inference interpretation evaluate'.split(' '));
const cautionTerms=new Set('uncertainty limitation bias error misconception risk hazard safety reliability validity'.split(' '));
const relationTerms=new Set('cause consequence change effect correlation causation influence dependent independent equilibrium adaptation competition'.split(' '));
const colourClass=k=>cautionTerms.has(k)?'lv-ip-key lv-ip-caution':methodTerms.has(k)?'lv-ip-key lv-ip-method':relationTerms.has(k)?'lv-ip-key lv-ip-relation':'lv-ip-key';
const clearColours=page=>all(page,'.lv-ip-colour-wrap').forEach(s=>s.replaceWith(D.createTextNode(s.textContent)));
function colour(stage,meta){
 if(!D.createTreeWalker||!W.NodeFilter)return;
 const preferred=Array.from(new Set([...words(meta.title||meta.m?.title),...words(stage.title),...vocab,...methodTerms,...cautionTerms,...relationTerms])).filter(x=>x.length>=4).sort((a,b)=>b.length-a.length);
 if(!preferred.length)return;
 const rx=new RegExp('\\b('+preferred.map(x=>x.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&')).join('|')+')\\b','gi'),seen=new Set();
 for(const root of stage.nodes){
  if(root.matches('figure,table,details,'+QUESTION))continue;
  const ps=root.matches('p,li,dd,dt')?[root]:all(root,'p,li,dd,dt');
  for(const p of ps){
   if(seen.size>=14)return;
   if(p.closest('a,button,summary,details,figure,table,code,pre,svg,math,'+QUESTION)||p.closest('.lv-ip-ui'))continue;
   const walker=D.createTreeWalker(p,W.NodeFilter.SHOW_TEXT),list=[];let text;
   while((text=walker.nextNode()))if(!text.parentElement?.closest('a,button,summary,details,code,pre,svg,math,.lv-ip-colour-wrap'))list.push(text);
   for(const node of list){let s=node.nodeValue,match,last=0,frag=el('span','lv-ip-colour-wrap'),count=0;rx.lastIndex=0;
    while((match=rx.exec(s))&&seen.size<14){let k=match[0].toLowerCase();if(seen.has(k))continue;seen.add(k);frag.append(D.createTextNode(s.slice(last,match.index)),el('span',colourClass(k),match[0]));last=match.index+match[0].length;count++}
    if(count){frag.append(D.createTextNode(s.slice(last)));node.replaceWith(frag)}
   }
  }
 }
}
const typeLabel={start:'Learning goals',review:'Recall',learn:'Learn',worked:'Worked example',practice:'Your turn',reference:'Resources',quiz:'Quick check'};
const prompt={start:'Read the learning intentions and look at the lesson visual.',review:'Try to recall the ideas before checking the notes.',learn:'Read the explanation. Pay attention to highlighted subject vocabulary and the diagrams.',worked:'Follow each step of the model before trying the method on your own.',practice:'Attempt the questions in your notebook or response box before revealing the original solutions.',reference:'Use these source links and references to extend your learning.',quiz:'Choose an answer and check the explanation.'};
// The third learning mode uses reviewed artwork where available. Until then,
// it presents the authored lesson's visual teaching material and brief key points.
function visualModePanel(p,meta,course,year,id,assessment){
 const section=el('section','lv-ip-ui lv-ip-comic-panel'),heading=el('h2','','Visual / Comic summary');section.append(heading);section.hidden=true;
 const key=course+'|'+year+'|'+id,art=W.LessonComicArtwork2027?.[key];
 if(art&&/^learning-vault-assets\/[^"<>]+\.webp$/.test(art.src||'')){
  const img=el('img','lv-ip-comic-art'),link=el('a','lv-ip-comic-full','Open full-size comic');img.src=art.src;img.alt=art.alt||meta.title||'Illustrated lesson summary';img.width=art.width||1122;img.height=art.height||1402;img.loading='lazy';link.href=art.src;link.target='_blank';link.rel='noopener';section.append(img,link);return section;
 }
 if(assessment){section.append(el('p','lv-ip-comic-note','Assessment preparation only. Recall relevant concepts, sketch the models, check units and follow your teacher’s instructions.'));return section}
 section.append(el('p','lv-ip-comic-note','The illustrated comic is being prepared. These key ideas and existing lesson visuals are available now.'));
 const grid=el('div','lv-ip-comic-grid'),seen=new Set();
 const source=p.stages.filter(x=>['start','learn'].includes(x.kind));let count=0;
 for(const stage of source){
  if(count>=6)break;
  const card=el('article','lv-ip-comic-card');let taught=0;
  const title=clean(stage.title);
  if(!title||seen.has(title)||/practice|assessment|test|exam|quiz|worksheet|answers/i.test(title))continue;
  for(const root of stage.nodes){
   if(root.matches(QUESTION+',details,script,style,nav'))continue;
   const images=root.matches('img')?[root]:all(root,'img');
   for(const image of images){
    if(taught>=2)break;
    if(image.closest?.(QUESTION+',details,button'))continue;
    const src=image.currentSrc||image.src||image.getAttribute?.('src');
    if(!src||!(/^(?:https?:|data:image\/(?:webp|png|jpeg);base64,)/i.test(src)||/^(?:\.\/|assets\/|learning-vault-assets\/)/.test(src)))continue;
    if(seen.has(src))continue;const pic=el('img','lv-ip-comic-model');pic.src=src;pic.alt=image.alt||title;pic.loading='lazy';card.append(pic);seen.add(src);taught++;
   }
   if(taught>=2)break;
  }
  let note='';
  for(const root of stage.nodes){
   if(note||root.matches(QUESTION+',details,figure,table,nav'))continue;
   const paragraphs=root.matches('p,li')?[root]:all(root,'p,li');
   for(const node of paragraphs){
    if(node.closest?.(QUESTION+',details,figure,button'))continue;const value=clean(node.textContent);
    if(value.length<18||/^(?:question|answer|task|practice|try|calculate|complete|submit)/i.test(value))continue;
    const first=value.match(/^.{18,240}?[.!?](?:\s|$)/u)?.[0]?.trim()||(value.length<=240?value:'');
    if(first&&!seen.has(first)){note=first;seen.add(first);break}
   }
  }
  if(!taught&&!note)continue;
  card.prepend(el('h3','',title));if(note)card.append(el('p','',note));grid.append(card);seen.add(title);count++;
 }
 if(count)section.append(grid);else section.append(el('p','lv-ip-comic-note','Use Textbook or Interactive mode to explore the full lesson while its visual summary is prepared.'));
 return section;
}
function createInstance(page,meta,options){
 for(const old of Array.from(live))if(!old.page.isConnected||old.page===page){old.dispose();live.delete(old)}
 page.classList.remove('lv-ip-active','lv-ip-comic-active','lv-ip-worked-active');
 all(page,'.lv-ip-off,.lv-ip-section-active').forEach(n=>n.classList.remove('lv-ip-off','lv-ip-section-active'));
 all(page,'.lv-ip-ui').forEach(n=>n.remove());clearColours(page);
 const p=plan(page);if(!p.stages.length)return null;
 const M=W.LessonMastery2027,bank=getBank(meta),x=M?.context(meta,options),uid=M?.account(),record=()=>M?.recordProgress(x,done.size,p.stages.length,uid);
 if(bank.length||x)p.stages.push({title:'Check your understanding',kind:'quiz',nodes:[]});
 const course=options.course||meta.course||meta.c||'Lesson',year=options.year||meta.year||meta.y||'';
 const id=String(meta.id||meta.m?.id||meta.title||page.querySelector('h1')?.textContent||'lesson'), sid='lesson:'+(M?(uid||'preview')+':' :'')+course+':'+year+':'+id;
 let saved=M&&!uid?{}:safeGet(sid,{});if(!saved||typeof saved!=='object')saved={};
 let stage=Math.max(0,Math.min(p.stages.length-1,Number.isInteger(saved.stage)?saved.stage:0));
 let done=new Set((Array.isArray(saved.done)?saved.done:[]).filter(x=>Number.isInteger(x)&&x>=0&&x<p.stages.length)),notes=saved.notes&&typeof saved.notes==='object'?saved.notes:{},rv=saved.quiz&&typeof saved.quiz==='object'?saved.quiz:{};
 const assessment=/^(test|exam|portfolio|assessment)$/i.test(String(meta.mode||meta.m?.mode||''))||/^(?:scheduled )?(assessment|exam|test|portfolio task)\b/i.test(String(meta.title||''));
 let active=false,selectedMode='interactive',printing=null,quizSubmitted=!!saved.quizSubmitted,quizView=null,diagView=null;
 const tool=el('div','lv-ip-ui lv-ip-toolbar'), modes=el('div','lv-ip-mode'), summary=el('div','lv-ip-summary'), progress=el('progress','lv-ip-progress');progress.max=p.stages.length;progress.setAttribute('aria-label','Lesson steps completed');
 const interactive=btn('Interactive lesson',()=>mode(true),'lv-ip-mode-btn'), textbook=btn('Textbook mode',()=>mode(false),'lv-ip-mode-btn'), comic=btn('Visual / Comic',()=>mode('comic'),'lv-ip-mode-btn'),worked=btn('Worked examples',()=>mode('worked'),'lv-ip-mode-btn');modes.setAttribute('role','group');modes.setAttribute('aria-label','Lesson display mode');modes.append(interactive,textbook,comic,worked);
 const status=el('span','lv-ip-status');status.setAttribute('aria-live','polite');summary.append(status,progress);tool.append(modes,summary);
 try{if(uid&&x&&x.course!=='Physics ATAR'){const a=el('a','lv-co-lesson-link','Subject mastery check →');a.href='student-results.html?'+new URLSearchParams({courseOutcomeCourse:x.course,courseOutcomeLesson:x.id})+'#course-outcomes';tool.append(a);const ad=el('a','lv-co-lesson-link','Adaptive practice →');ad.href='adaptive-assessment.html?'+new URLSearchParams({course:x.course,lesson:x.id});tool.append(ad)}}catch(error){console.warn('Optional subject checks unavailable.',error)}
 const bar=el('div','lv-ip-ui lv-ip-stage'), top=el('div','lv-ip-stage-top'), kicker=el('span','lv-ip-kicker'), select=el('select','lv-ip-select');select.setAttribute('aria-label','Jump to lesson step');
 p.stages.forEach((s,i)=>{const o=el('option','',(i+1)+'. '+s.title);o.value=String(i);select.append(o)});
 select.addEventListener('change',()=>go(Number(select.value)));top.append(kicker,select);
 const title=el('h2','lv-ip-title'), desc=el('p','lv-ip-instruction'), visual=el('div','lv-ip-visual');bar.append(top,title,desc,visual);
 const bottom=el('div','lv-ip-ui lv-ip-footer'), activity=el('div','lv-ip-activity'), feedback=el('div','lv-ip-feedback'), controls=el('div','lv-ip-controls');
 const prev=btn('← Previous',()=>go(stage-1),'lv-ip-secondary'), next=btn('Continue →',advance,'lv-ip-primary');
 const note=el('textarea','lv-ip-response');note.rows=4;note.placeholder='Write your response or working here (optional).';note.setAttribute('aria-label','Your response or working');note.addEventListener('input',()=>{notes[stage]=note.value;save()});
 const self=el('input');self.type='checkbox';self.addEventListener('change',()=>{if(self.checked){done.add(stage)}else done.delete(stage);save();record();update()});
 const selfLabel=el('label','lv-ip-self');selfLabel.append(self,D.createTextNode(' I attempted this activity and checked my reasoning against the lesson guidance.'));
 const written=el('div','lv-ip-written');written.append(note,selfLabel);activity.append(written,feedback);controls.append(prev,next);bottom.append(activity,controls);
 const comicPanel=visualModePanel(p,meta,course,year,id,assessment);const original=p.stages.filter(s=>s.kind==='worked'&&!/\b(?:assessment|test|exam(?:ination)?|quiz|worksheet|independent practice)\b/i.test(s.title)).flatMap(s=>s.nodes).filter(n=>!n.matches(QUESTION)&&!n.querySelector(QUESTION)).map(n=>n.cloneNode(true));
 const workedMode=makeWorkedPanel({course,year,id,title:meta.title||meta.m?.title||id,assessment,original});workedMode.panel.classList.add('lv-ip-ui');const header=page.querySelector(HEAD);if(header&&header.parentNode===page)header.after(tool,comicPanel,workedMode.panel,bar);else page.prepend(tool,comicPanel,workedMode.panel,bar);page.append(bottom);
 function save(){if(!M||uid&&uid===M.account())safeSet(sid,{stage,done:Array.from(done),notes,quiz:rv,quizSubmitted})}
 function update(){progress.value=done.size;status.textContent=done.size+' of '+p.stages.length+' steps completed';prev.disabled=stage===0;next.textContent=stage===p.stages.length-1?'Finish lesson':'Continue →';if(active&&p.stages[stage].kind==='quiz')next.disabled=x?(bank.length>0&&!quizSubmitted&&!done.has(stage)):!bank.every((q,i)=>Number.isInteger(rv[i]));else if(active&&p.stages[stage].kind==='practice')next.disabled=!self.checked;else next.disabled=false}
 function clear(){clearColours(page);p.units.forEach(n=>n.classList.remove('lv-ip-off'));p.wrappers.forEach(n=>n.classList.remove('lv-ip-off','lv-ip-section-active'));p.nav.forEach(n=>n.classList.remove('lv-ip-off'))}
 function quiz(){
  if(x){if(!quizView)quizView=M.createCheck(x,bank,'mastery',{onResult(result){quizSubmitted=true;save();update()},onRetry(){quizSubmitted=false;done.delete(stage);save();record();update()}});if(quizView)feedback.replaceChildren(quizView);return}
  const quizBox=el('div','lv-ip-quiz');let score=0;
  bank.forEach((q,i)=>{const item=el('fieldset','lv-ip-quiz-item');item.append(el('legend','',(i+1)+'. '+q.q));q.options.forEach((option,j)=>{
    const b=btn(option,()=>{rv[i]=j;save();render(false)},'lv-ip-option');b.setAttribute('aria-pressed',String(rv[i]===j));
    if(Number.isInteger(rv[i])){if(rv[i]===j)b.classList.add(j===q.correct?'is-correct':'is-incorrect');if(j===q.correct)b.classList.add('is-correct')}item.append(b)
   });
   if(Number.isInteger(rv[i])){const correct=rv[i]===q.correct;if(correct)score++;item.append(el('p',correct?'lv-ip-correct':'lv-ip-incorrect',(correct?'Correct. ':'Not quite. Correct answer: '+q.options[q.correct]+'. ')+(q.why||'')))}
   quizBox.append(item)
  });
  if(bank.every((q,i)=>Number.isInteger(rv[i]))){quizBox.append(el('p','lv-ip-score','Result: '+score+' / '+bank.length+' correct'),btn('Try again',()=>{rv={};done.delete(stage);save();render(false)},'lv-ip-secondary'))}
  feedback.replaceChildren(quizBox)
 }
 function render(scroll){
  if(!active)return;clear();const s=p.stages[stage],selected=new Set(s.nodes);
  p.units.forEach(n=>n.classList.toggle('lv-ip-off',!selected.has(n)));
  p.wrappers.forEach(n=>{const visible=s.nodes.some(x=>n.contains(x));n.classList.toggle('lv-ip-off',!visible);n.classList.toggle('lv-ip-section-active',visible)});
  p.nav.forEach(n=>n.classList.add('lv-ip-off'));select.value=String(stage);kicker.textContent=typeLabel[s.kind]+' · Step '+(stage+1)+' of '+p.stages.length;title.textContent=s.title;desc.textContent=prompt[s.kind];visual.replaceChildren();feedback.replaceChildren();
  // Preserve the authored photographs, diagrams, graphs, and visual texts in the active step.
  if(stage===0&&!s.nodes.some(n=>n.matches(VIS)||n.querySelector(VIS))&&W.LessonCover2027){const fig=el('figure','lv-ip-cover');fig.innerHTML=W.LessonCover2027.render({...meta,title:meta.title||page.querySelector('h1')?.textContent},course);fig.append(el('figcaption','','Topic illustration'));visual.append(fig)}
  if(stage===0&&x&&bank.length>=6){if(!diagView)diagView=M.createCheck(x,bank,'diagnostic');if(diagView)visual.append(diagView)}
  if(s.kind==='learn'||s.kind==='worked'||s.kind==='review'||s.kind==='start')colour(s,meta);
  written.hidden=s.kind!=='practice';self.checked=done.has(stage);note.value=notes[stage]||'';
  if(s.kind==='quiz')quiz();
  update();if(scroll)tool.scrollIntoView({block:'start',behavior:'auto'})
 }
 function go(i){stage=Math.max(0,Math.min(p.stages.length-1,i));save();render(true)}
 function advance(){if(next.disabled)return;done.add(stage);save();record();if(stage<p.stages.length-1)go(stage+1);else {update();feedback.append(el('p','lv-ip-result',done.size===p.stages.length?'Lesson steps complete. Revisit any step or switch to textbook mode.':'Progress saved. You have '+(p.stages.length-done.size)+' unfinished step(s); revisit them using the step selector.'))}}
 function mode(request,persist=true){
  const on=request===true,isComic=request==='comic',isWorked=request==='worked';active=on;selectedMode=on?'interactive':isWorked?'worked':isComic?'comic':'textbook';
  if(persist&&!assessment)safeSet('mode',selectedMode);
  page.classList.toggle('lv-ip-active',on);page.classList.toggle('lv-ip-comic-active',isComic);page.classList.toggle('lv-ip-worked-active',isWorked);
  bar.hidden=bottom.hidden=!on;summary.hidden=!on;comicPanel.hidden=!isComic;workedMode.panel.hidden=!isWorked;
  interactive.setAttribute('aria-pressed',String(on));textbook.setAttribute('aria-pressed',String(!on&&!isComic&&!isWorked));comic.setAttribute('aria-pressed',String(isComic));worked.setAttribute('aria-pressed',String(isWorked));
  if(on)render(false);else clear();if(isWorked)workedMode.open();
 }
 try{const revision=W.LessonRevision2027?.lessonControls(page,x,bank,uid,!assessment);if(revision)tool.append(revision)}catch(error){console.warn('Optional revision tools unavailable.',error)}
 const preferred=safeGet('mode','interactive');mode(assessment?false:preferred==='worked'?'worked':preferred==='comic'?'comic':preferred!=='textbook',false);
 const inst={page,mode,dispose(){clear();page.classList.remove('lv-ip-active','lv-ip-comic-active','lv-ip-worked-active')},beforePrint(){printing=selectedMode;if(selectedMode!=='textbook')mode(false,false)},afterPrint(){if(printing&&printing!=='textbook')mode(printing==='worked'?'worked':printing==='comic'?'comic':true,false);printing=null}};
 live.add(inst);return inst;
}
function mount(page,meta={},options={}){if(!page)return null;try{const x=createInstance(page,meta,options);if(x)instances.set(page,x);return x}catch(err){console.warn('Interactive lesson unavailable; textbook retained.',err);page.classList.remove('lv-ip-active','lv-ip-comic-active','lv-ip-worked-active');all(page,'.lv-ip-off,.lv-ip-section-active').forEach(n=>n.classList.remove('lv-ip-off','lv-ip-section-active'));all(page,'.lv-ip-ui').forEach(n=>n.remove());clearColours(page);return null}}
W.addEventListener('beforeprint',()=>live.forEach(x=>{if(x.page.isConnected&&!x.page.hidden)x.beforePrint()}));
W.addEventListener('afterprint',()=>live.forEach(x=>{if(x.page.isConnected&&!x.page.hidden)x.afterPrint()}));
W.LessonInteractive2027={mount,plan,getBank};
})(window,document);
