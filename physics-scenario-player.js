/* Scenario player retains the approved lesson's navigation, feedback and accessible diagrams. */
(function(){'use strict';
const G=9.8,VERSION='2026.10.13-year11-complete',registry=[];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const math=(eq,note='')=>'<div class="pp-equation">'+eq+(note?'<small>'+note+'</small>':'')+'</div>';
const note=(label,text,tone='blue')=>'<aside class="pp-note '+tone+'"><b>'+label+'</b><p>'+text+'</p></aside>';
const pair=(a,b)=>'<div class="pp-pair"><section>'+a+'</section><section>'+b+'</section></div>';
const steps=items=>'<ol class="pp-working">'+items.map(([heading,body])=>'<li><b>'+heading+'</b><div>'+body+'</div></li>').join('')+'</ol>';
const paper=(label)=>'<label class="pp-written">'+label+'<textarea data-pp-draft="'+esc(label)+'" rows="4" placeholder="Use paper or write your reasoning here."></textarea></label>';
const reveal=(title,body)=>'<details class="pp-reveal"><summary>'+title+'</summary>'+body+'</details>';
const PHOTO='<figure class="pp-photo"><img src="assets/physics/lesson-photos/projectile-basketball.webp" width="1000" height="667" alt="A basketball in flight just above a hoop" loading="eager" decoding="async"><figcaption>A shot looks like one motion. We will describe it using two directions.<details><summary>Photo credit</summary>Noah Silliman / <a href="https://unsplash.com/photos/time-lapse-photography-of-ball-about-to-shoot-on-basketball-hoop-EcTL3VkgId4" target="_blank" rel="noopener">Unsplash</a></details></figcaption></figure>';
let graphic=0;
function svg(label,body,h=400){const id='pp-arrow-'+(++graphic);return '<figure class="pp-diagram"><div class="pp-diagram-viewport"><svg class="pp-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 '+h+'" role="img" aria-label="'+esc(label)+'"><title>'+esc(label)+'</title><defs><marker id="'+id+'" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="context-stroke"/></marker></defs>'+body.replaceAll('ARROW',id)+'</svg></div><figcaption><button type="button" class="pp-diagram-zoom" data-pp-zoom aria-label="Enlarge '+esc(label)+'">Enlarge diagram ↗</button></figcaption></figure>';}
const text=(x,y,s,color='#18374d',anchor='start')=>'<text x="'+x+'" y="'+y+'" fill="'+color+'" text-anchor="'+anchor+'" font-family="Arial,sans-serif" font-size="19">'+esc(s)+'</text>';
const line=(x,y,a,b,color='#526d82',dash=false)=>'<path d="M'+x+' '+y+'L'+a+' '+b+'" stroke="'+color+'" stroke-width="3" fill="none"'+(dash?' stroke-dasharray="6 6"':'')+'/>';
const arrow=(x,y,a,b,color='#0b8774')=>'<path d="M'+x+' '+y+'L'+a+' '+b+'" stroke="'+color+'" stroke-width="4" fill="none" marker-end="url(#ARROW)"/>';
const ball=(x,y,r=10,color='#e48d2a')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'" stroke="#18374d" stroke-width="2"/>';
function flight(u,angle,g=G,height=0){const rad=angle*Math.PI/180,ux=u*Math.cos(rad),uy=u*Math.sin(rad),time=(uy+Math.sqrt(uy*uy+2*g*height))/g;return {ux,uy,time,range:ux*time,peak:uy*uy/(2*g),at:t=>({x:ux*t,y:uy*t-.5*g*t*t,vx:ux,vy:uy-g*t})};}
function curve(f,toX,toY){return Array.from({length:81},(_,i)=>{const p=f.at(f.time*i/80);return(i?'L':'M')+toX(p.x).toFixed(2)+' '+toY(p.y).toFixed(2)}).join(' ');}
function components(u=10,angle=30){const r=angle*Math.PI/180,scale=34,ox=145,oy=310,x=ox+u*Math.cos(r)*scale,y=oy-u*Math.sin(r)*scale;return svg('Velocity triangle: resultant u, horizontal component ux, vertical component uy and angle to horizontal',arrow(ox,oy,x,oy,'#0b8774')+arrow(x,oy,x,y,'#2a6bb2')+arrow(ox,oy,x,y,'#c87518')+'<path d="M'+(x-18)+' '+oy+'V'+(oy-18)+'H'+x+'" fill="none" stroke="#526d82" stroke-width="2"/><path d="M'+(ox+60)+' '+oy+'A60 60 0 0 0 '+(ox+60*Math.cos(r))+' '+(oy-60*Math.sin(r))+'" fill="none" stroke="#c87518" stroke-width="2"/>'+text(220,289,'θ = '+angle+'°')+text((ox+x)/2,355,'ux: horizontal', '#0b8774','middle')+text(x+20,(oy+y)/2,'uy: vertical','#2a6bb2')+text(175,150,'u: launch velocity','#a05910')+text(75,35,'One velocity. Two perpendicular components.')+text(75,385,'Angle θ is measured from the horizontal. Schematic triangle.'));}
function forces(){return svg('Free-body diagram after release: the only modelled force is weight downward',ball(350,140,35)+arrow(350,175,350,300,'#c87518')+text(405,155,'ball after release')+text(375,260,'weight: W = mg','#a05910')+text(75,45,'FORCES ON THE BALL')+text(75,365,'No hand force after release. Air resistance is neglected.'));}
function axes(){const f=flight(10,30),s=58,ox=90,oy=310;return svg('Launch point is the origin; positive x is right, positive y is up',arrow(ox,oy,680,oy,'#0b8774')+arrow(ox,oy,ox,70,'#2a6bb2')+'<path d="'+curve(f,x=>ox+x*s,y=>oy-y*s)+'" stroke="#c87518" stroke-width="4" fill="none"/>'+ball(ox,oy)+text(105,345,'launch: x = 0, y = 0')+text(585,345,'+x (right)','#0b8774')+text(105,75,'+y (up)','#2a6bb2')+text(405,180,'positive y: above launch')+text(405,385,'below launch → negative y'));}
function snapshots(){const ox=90,oy=90,s=60;let b=arrow(75,90,650,90,'#0b8774')+arrow(75,90,75,25,'#2a6bb2');for(let i=0;i<=5;i++){const t=i*.2,x=ox+6*t*s,y=oy+.5*G*t*t*s;b+=ball(x,y,10)+text(x+15,y+24,t.toFixed(1)+' s');}b+=line(90,55,162,55)+line(162,55,234,55)+[90,162,234].map(x=>line(x,49,x,61)).join('')+text(290,50,'equal horizontal gaps: 1.20 m')+text(115,445,'Vertical gaps grow: the downward speed is increasing.')+text(95,480,'uₓ = 6.00 m/s; uᵧ = 0; snapshots every 0.20 s.');return svg('Equal-time snapshots have equal horizontal gaps and increasing downward gaps',b,515);}
function dropScene(t=.5){const sy=48,dy=.5*G*t*t*sy,y=80+dy,x=340+3*t*sy;return svg('Dropped and horizontally launched balls have the same height at the same time',line(90,329.2,665,329.2)+line(90,80,210,80)+line(295,80,405,80)+ball(150,y,14,'#2a6bb2')+ball(x,y,14,'#0b8774')+line(150,y,x,y,'#526d82',true)+text(90,45,'Dropped: uₓ = 0','#2a6bb2')+text(335,45,'Launched: uₓ = 3.00 m/s','#0b8774')+text(100,350,'Same launch height; both uᵧ = 0; same g.')+text(260,395,'time = '+t.toFixed(2)+' s')+text(530,135,'Same y at')+text(530,163,'the same time.'),430);}
function xMotion(){let b=line(75,225,700,225);for(let i=0;i<3;i++){let x=120+i*225;b+=ball(x,225)+arrow(x,210,x+105,210,'#0b8774')+text(x,278,['0 s','0.50 s','1.00 s'][i],'#18374d','middle');}return svg('Horizontal projection with equal velocity arrows at equal time intervals',b+text(70,45,'HORIZONTAL PROJECTION — not the complete path')+text(70,95,'vₓ = uₓ = 8.66 m/s throughout','#0b8774')+text(70,350,'aₓ = 0: no horizontal resultant force in this model.'));}
function apex(){const f=flight(10,30),s=59,ox=85,oy=310,t=f.uy/G,p=f.at(t),x=ox+p.x*s,y=oy-p.y*s;return svg('At the apex: horizontal velocity remains nonzero, vertical velocity is zero and acceleration is downward',line(65,310,690,310)+'<path d="'+curve(f,x=>ox+x*s,y=>oy-y*s)+'" stroke="#b9c7d2" stroke-width="4" fill="none"/>'+ball(x,y,14)+arrow(x+18,y,x+155,y,'#0b8774')+arrow(x,y+20,x,y+120,'#c87518')+text(x+40,y-25,'vₓ = 8.66 m/s','#0b8774')+text(x+35,y+60,'aᵧ = −9.80 m/s²','#a05910')+text(75,95,'At the top: vᵧ = 0')+text(75,395,'The ball has not stopped. Only its vertical velocity is zero.'),430);}
function yTerms(){return svg('Signed contributions to vertical displacement at 0.40 seconds',line(270,45,270,340,'#9aadb9',true)+arrow(270,100,570,100,'#2a6bb2')+arrow(270,200,152.4,200,'#c87518')+arrow(270,300,452.4,300,'#0b8774')+text(25,100,'launch term')+text(25,200,'gravity term')+text(25,300,'net Δy')+text(365,85,'+2.00 m','#2a6bb2')+text(315,185,'−0.784 m','#a05910')+text(485,305,'+1.216 m','#0b8774')+text(80,375,'These are signed terms in y, not force arrows.'));}
function cliff(height=15,distance=281,moon=true){const ox=110,oy=95,endx=650,endy=315;let path=Array.from({length:51},(_,i)=>{const f=i/50;return(i?'L':'M')+(ox+(endx-ox)*f).toFixed(2)+' '+(oy+(endy-oy)*f*f).toFixed(2)}).join(' ');return svg('Horizontal launch with labelled vertical drop and horizontal displacement',line(55,oy,ox,oy)+line(ox,oy,ox,endy)+line(55,endy,700,endy)+'<path d="'+path+'" stroke="#c87518" stroke-width="4" fill="none"/>'+ball(ox,oy)+ball(endx,endy)+arrow(ox+15,oy,ox+145,oy,'#0b8774')+arrow(75,oy,75,endy,'#2a6bb2')+line(ox,355,endx,355)+text(175,65,'uₓ = ?; uᵧ = 0')+text(135,205,'Δy = −'+Number(height).toFixed(moon?1:2)+' m','#2a6bb2')+text(345,382,'Δx = +'+Number(distance).toFixed(moon?0:1)+' m','#0b8774','middle')+text(450,45,moon?'Moon: g = 1.62 m/s²':'Earth: g = 9.80 m/s²')+text(95,425,'Axes: +x right, +y up. Schematic, not to scale.'),450);}
function compareAngles(){const a=flight(10,30),b=flight(10,60),s=58,ox=85,oy=315;return svg('Equal-speed launches at 30 and 60 degrees share a range but have different heights and flight times',line(65,oy,710,oy)+'<path d="'+curve(a,x=>ox+x*s,y=>oy-y*s)+'" fill="none" stroke="#0b8774" stroke-width="4"/><path d="'+curve(b,x=>ox+x*s,y=>oy-y*s)+'" fill="none" stroke="#2a6bb2" stroke-width="4"/>'+text(70,40,'Same speed: 10.0 m/s; same launch and landing height')+text(405,355,'60°: taller, longer flight','#2a6bb2')+text(70,355,'30°: flatter, shorter flight','#0b8774')+text(155,405,'Both ranges ≈ 8.84 m. Equal x and y scales.'),440);}
function check(key,q,options,correct,reasons){return '<fieldset class="pp-check" data-pp-choice="'+esc(key)+'" data-correct="'+correct+'"><legend>'+q+'</legend>'+options.map((o,i)=>'<label><input type="radio" name="pp-'+esc(key)+'" value="'+i+'"> <span>'+o+'</span></label>').join('')+'<button type="button" class="pp-button" data-pp-check>Check my reasoning</button><p class="pp-feedback" role="status" aria-live="polite"></p>'+reasons.map((r,i)=>'<template data-reason="'+i+'">'+r+'</template>').join('')+'</fieldset>';}
function number(key,q,value,unit,why,tol=.025){return '<div class="pp-number" data-pp-number="'+esc(key)+'" data-answer="'+value+'" data-tolerance="'+tol+'"><label>'+q+'<span class="pp-number-entry"><input type="number" step="any" inputmode="decimal" aria-label="'+esc(q)+'"> <b>'+unit+'</b></span></label><button class="pp-button" type="button" data-pp-number-check>Check</button><p class="pp-feedback" role="status" aria-live="polite"></p><template>'+why+'</template></div>';}
function sim(mode='launch'){return '<div class="pp-sim" data-pp-sim="'+mode+'"><div class="pp-sim-controls">'+(mode==='launch'?'<label>Launch speed <input data-pp-u type="range" min="6" max="20" step="1" value="10"><output data-pp-u-label>10 m/s</output></label><label>Launch angle <input data-pp-angle type="range" min="15" max="75" step="5" value="30"><output data-pp-angle-label>30°</output></label>':'<label>Gravity <select data-pp-g><option value="9.8">Earth: 9.80 m/s²</option><option value="1.62">Moon: 1.62 m/s²</option></select></label>')+'<label>Time through flight <input data-pp-time type="range" min="0" max="100" step="1" value="0"><output data-pp-time-label>0.00 s</output></label></div><div data-pp-scene></div><div class="pp-sim-readout" aria-live="polite"></div><p class="pp-caption">Drag the time control. This is a calculated model; air resistance is neglected.</p></div>';}

function register(spec){const ID=spec.id,pages=spec.pages,bank=spec.bank,chapters=spec.chapters;
let uid='',memory=null;
const oldSet=window.PhysicsFocused?.setAccount;
if(oldSet)window.PhysicsFocused.setAccount=function(account){oldSet.call(this,account);uid=String(account||'');memory=null;};
function state(){if(memory)return memory;try{memory=uid?JSON.parse(localStorage.getItem('physics-pilot:'+uid+':'+ID)||'null'):null;}catch{}if(!memory||typeof memory!=='object'||!memory.answers||typeof memory.answers!=='object'||Array.isArray(memory.answers))memory={index:0,answers:{}};return memory;}
function save(){if(!uid)return;try{localStorage.setItem('physics-pilot:'+uid+':'+ID,JSON.stringify(state()));}catch{}}
function answerKey(root,key){return (root.dataset.ppPage||'check')+':'+key;}
function wire(root){
 if(spec.wire)spec.wire(root);
 root.onclick=event=>{const trigger=event.target.closest?.('[data-pp-zoom]');if(!trigger)return;const source=trigger.closest('figure').querySelector('svg');const dialog=document.createElement('dialog');dialog.className='pp-diagram-dialog';const prefix='pp-zoom-'+(++graphic);dialog.innerHTML='<header><b>Read the labelled diagram</b><button type="button" class="pp-button pp-secondary">Close</button></header><p>On a small screen, swipe the diagram sideways to read every label.</p><div class="pp-dialog-scene">'+source.outerHTML.replace(/pp-arrow-(\d+(?:-reading-\d+)?)/g,prefix+'-$1')+'</div>';document.body.appendChild(dialog);dialog.querySelector('button').onclick=()=>dialog.close();dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();};

 root.querySelectorAll('[data-pp-draft]').forEach(field=>{const key=answerKey(root,'draft:'+field.dataset.ppDraft);field.value=state().answers[key]||'';field.addEventListener('input',()=>{state().answers[key]=field.value;save();});});
 root.querySelectorAll('[data-pp-choice]').forEach(q=>{const key=answerKey(root,'choice:'+q.dataset.ppChoice);const stored=state().answers[key];q.querySelectorAll('input').forEach(i=>{i.checked=stored!==undefined&&String(i.value)===String(stored);i.addEventListener('change',()=>{state().answers[key]=i.value;save();});});q.querySelector('[data-pp-check]').onclick=()=>{const selected=q.querySelector('input:checked'),out=q.querySelector('.pp-feedback');if(!selected){out.textContent='Choose an explanation first.';return;}const right=Number(selected.value)===Number(q.dataset.correct);out.className='pp-feedback '+(right?'right':'review');out.textContent=(right?'Correct. ':'Reconsider this: ')+(q.querySelector('[data-reason="'+selected.value+'"]')?.innerHTML||'');};});
 root.querySelectorAll('[data-pp-number]').forEach(q=>{const field=q.querySelector('input'),key=answerKey(root,'number:'+q.dataset.ppNumber);field.value=state().answers[key]??'';field.addEventListener('input',()=>{state().answers[key]=field.value;save();});q.querySelector('[data-pp-number-check]').onclick=()=>{const out=q.querySelector('.pp-feedback');if(field.value.trim()===''){out.textContent='Enter a value first. Keep the shown unit.';return;}const value=Number(field.value),right=Number.isFinite(value)&&Math.abs(value-Number(q.dataset.answer))<=Number(q.dataset.tolerance);out.className='pp-feedback '+(right?'right':'review');out.textContent=right?'Correct. '+q.querySelector('template').innerHTML:'Check the component, signs and calculator brackets. Open the working hint if needed.';if(!right&&!q.querySelector('.pp-number-hint')){const help=document.createElement('details');help.className='pp-number-hint pp-reveal';help.innerHTML='<summary>Show a specific working hint</summary><p>'+q.querySelector('template').innerHTML+'</p>';q.append(help);}};});
 root.querySelectorAll('[data-pp-drop]').forEach(q=>{const input=q.querySelector('input');input.oninput=()=>{q.querySelector('[data-pp-drop-scene]').innerHTML=dropScene(Number(input.value));};});
 root.querySelectorAll('[data-pp-sim]').forEach(q=>{
  const mode=q.dataset.ppSim;const controls=[...q.querySelectorAll('input,select')];
  function update(){const u=mode==='launch'?Number(q.querySelector('[data-pp-u]').value):20,angle=mode==='launch'?Number(q.querySelector('[data-pp-angle]').value):0,g=mode==='launch'?G:Number(q.querySelector('[data-pp-g]').value),height=mode==='launch'?0:15;
   const f=flight(u,angle,g,height),p=Number(q.querySelector('[data-pp-time]').value)/100,t=f.time*p,point=f.at(t),scale=Math.min(470/Math.max(f.range,1),230/Math.max(f.peak+height,1)),ox=85,oy=300-height*scale;
   let body=line(65,300,705,300)+'<path d="'+curve(f,x=>ox+x*scale,y=>oy-y*scale)+'" stroke="#b3c7d1" stroke-width="3" stroke-dasharray="7 6" fill="none"/>';
   const x=ox+point.x*scale,y=oy-point.y*scale;
   body+=ball(x,y,12)+arrow(x+15,y,x+15+Math.min(110,f.ux*5),y,'#0b8774');if(Math.abs(point.vy)>.05)body+=arrow(x,y,x,y-Math.max(-60,Math.min(60,point.vy*8)),'#2a6bb2');
   body+=text(75,35,'Velocity: green = horizontal, blue = vertical')+text(75,395,'Equal x/y scales. Velocity arrows indicate direction, not a distance.');q.querySelector('[data-pp-scene]').innerHTML=svg('Calculated projectile position and horizontal and vertical velocity directions',body,430);
   q.querySelector('[data-pp-time-label]').textContent=t.toFixed(2)+' s';if(mode==='launch'){q.querySelector('[data-pp-u-label]').textContent=u.toFixed(0)+' m/s';q.querySelector('[data-pp-angle-label]').textContent=angle+'°';}
   q.querySelector('.pp-sim-readout').innerHTML='<span><b>x</b> '+point.x.toFixed(2)+' m</span><span><b>Δy</b> '+point.y.toFixed(2)+' m</span><span><b>vₓ</b> '+point.vx.toFixed(2)+' m/s</span><span><b>vᵧ</b> '+point.vy.toFixed(2)+' m/s</span><span><b>Flight time</b> '+f.time.toFixed(2)+' s</span><span><b>Range</b> '+f.range.toFixed(2)+' m</span>';
  }controls.forEach(i=>i.addEventListener('input',update));update();
 });
}

function printWorksheet(withKey=false){return '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>'+esc(spec.title)+'</title><style>@page{size:A4;margin:18mm}body{font:12pt/1.6 Arial;color:#18374d}section{break-inside:avoid;margin:25px 0}table{width:100%;border-collapse:collapse}td,th{border:1px solid #8d9ca8;padding:8px;text-align:left}.writing{height:230px;background:repeating-linear-gradient(white,white 29px,#bbc8d1 30px)}svg{width:100%;max-height:260px}button{display:none}</style></head><body><h1>'+esc(spec.title)+'</h1><p>Name: _______________________ Date: ______________</p><p>'+esc(spec.constants)+'</p>'+spec.practice.map((q,i)=>'<section><h2>Question '+(i+1)+' · '+q.points.length+' marks</h2><p>'+esc(q.q)+'</p>'+(q.diagram||'')+(withKey?'<table><thead><tr><th>Expected working and reasoning</th><th>Marks</th></tr></thead><tbody>'+q.points.map(p=>'<tr><td>'+esc(p)+'</td><td>1</td></tr>').join('')+'</tbody></table>':'<div class="writing"></div>')+'</section>').join('')+'<p>Original exam-style practice and suggested guide — Learning Vault WA. Accept equivalent valid working.</p></body></html>';}
function masterMarkup(includeReview){return '<div class="pp-page"><p>Answer before checking. You can use the feedback to revisit the relevant idea.</p><div class="pp-master-questions">'+bank.map((q,i)=>'<fieldset data-pp-master-q="'+i+'"><legend>'+String(i+1)+'. '+esc(q.q)+'</legend>'+q.o.map((o,j)=>'<label><input type="radio" name="pp-master-'+i+'" value="'+j+'"> '+esc(o)+'</label>').join('')+'<p class="pp-feedback" role="status"></p></fieldset>').join('')+'</div><button type="button" class="pp-button" data-pp-mark-master>Check all answers</button><p class="pp-master-result" role="status" aria-live="polite"></p>'+(includeReview?'<button class="pp-button pp-secondary" type="button" data-pp-review>Return to the reference</button>':'')+'</div>';}
function wireMaster(root,onMarked=()=>{}){root.querySelector('[data-pp-mark-master]').onclick=()=>{let correct=0;root.querySelectorAll('[data-pp-master-q]').forEach(f=>{const q=bank[Number(f.dataset.ppMasterQ)],selected=f.querySelector('input:checked'),ok=selected&&Number(selected.value)===q.a;if(ok)correct++;const out=f.querySelector('.pp-feedback');out.className='pp-feedback '+(ok?'right':'review');out.textContent=(ok?'Correct. ':selected?'Review: ':'No answer selected. ')+q.explain;});root.querySelector('.pp-master-result').textContent=correct===bank.length?''+bank.length+'/'+bank.length+' concepts correct. Now check that your written solutions explain the method.':correct+'/'+bank.length+' concepts correct. Read the explanations, revise your choices and check again.';onMarked(correct===bank.length);};}
function readingMarkup(html,index){
 return html.replace(/pp-arrow-(\d+)/g,'pp-arrow-$1-reading-'+index);
}
function mountReading(host,textbook){
 const anchors=pages.map((p,i)=>['physics-reading-'+(i+1),p.title]);
 const nav=[...(textbook?[['physics-textbook-heading','Topic textbook']]:[]),...anchors,['physics-reading-check','Check understanding']];
 host.innerHTML='<div class="pp-tools"><button type="button" class="pp-button pp-secondary" data-pp-print>Print practice</button><button type="button" class="pp-button pp-secondary" data-pp-print-key>Print worked key</button></div>'+
  '<article class="sv-screen pp-reading" data-physics-reading><header><p class="pp-pilot-label">YEAR '+info.year+' ATAR PHYSICS</p><h2>'+esc(spec.title)+'</h2><p>'+esc(spec.subtitle)+'</p></header>'+
  '<nav aria-label="In this lesson"><details><summary>In this lesson</summary><ul>'+nav.map(([id,title])=>'<li><a href="#'+id+'">'+esc(title)+'</a></li>').join('')+'</ul></details></nav>'+
  (textbook||'')+pages.map((p,i)=>'<section class="pp-reading-section" data-pp-page="'+i+'"><h3 id="'+anchors[i][0]+'" tabindex="-1">'+esc(p.title)+'</h3>'+readingMarkup(p.html,i)+'</section>').join('')+
  '<section class="pp-reading-section" data-pp-page="master"><h3 id="physics-reading-check" tabindex="-1">Check understanding</h3>'+masterMarkup(false)+'</section></article>';
 const reading=host.querySelector('[data-physics-reading]');
 reading.style.cssText='max-width:960px;margin-inline:auto;line-height:1.65;';
 reading.querySelectorAll('.pp-reading-section:not([data-pp-page="master"])').forEach(section=>{
  section.style.cssText='border-top:1px solid #b7d7d3;margin-top:2rem;padding-top:1rem;';
  section.querySelectorAll('[data-pf-reviewed]').forEach(input=>input.closest('label')?.remove());
  section.querySelectorAll('[data-pp-choice] input[type=radio]').forEach(input=>{input.name=section.dataset.ppPage+'-'+input.name;});
  wire(section);
 });
 const first=reading.querySelector('[data-pp-page="0"]');
 reading.querySelector('.physics-textbook')?.addEventListener('click',first.onclick);
 reading.querySelector('nav').addEventListener('click',event=>{
  const link=event.target.closest('a');
  if(!link)return;
  const heading=document.getElementById(link.hash.slice(1));
  if(!heading)return;
  event.preventDefault();
  heading.focus({preventScroll:true});
  heading.scrollIntoView({block:'start'});
 });
 reading.dataset.masterPassed=String(state().masterPassed===true);
 wireMaster(reading.querySelector('[data-pp-page="master"]'),passed=>{
  if(passed){state().masterPassed=true;save();}
  reading.dataset.masterPassed=String(state().masterPassed===true);
  window.dispatchEvent(new Event('vault-journey-updated'));
 });
 wirePrint(host);
}
function wirePrint(host){
 for(const [selector,key]of [['[data-pp-print]',false],['[data-pp-print-key]',true]])host.querySelector(selector).onclick=()=>{const w=window.open('','_blank');if(!w)return;w.document.open();w.document.write(printWorksheet(key));w.document.close();w.focus();w.print();};
}
function mount(topic,host){
 document.body.classList.add('senior-lms-open');
 const textbook=Number(info.year)===11?window.Year11PhysicsChapters?.forTopic(spec.parent):window.Year12TextbookScenarios?.forPhysics(spec.parent);
 return mountReading(host,textbook);
}

const entry={id:ID,parentTopic:spec.parent,title:spec.title,icon:window.PhysicsFocused.parents[spec.parent].topic.icon,subtitle:pages.length+' sections · labelled models · explained scenarios · guided practice'};
const info=window.PhysicsFocused.parents[spec.parent],group=window.PhysicsFocused.sequences[info.year][info.unit].find(g=>g.parent.id===spec.parent);
const oldEntry=window.PhysicsFocused.lessons.find(e=>e.id===ID);
if(oldEntry)Object.assign(oldEntry,entry);else window.PhysicsFocused.lessons.push({...entry,year:info.year,unit:info.unit});
const tile=group.lessons.find(e=>e.id===ID);if(tile)Object.assign(tile,entry);else group.lessons.push(entry);
const existing=window['Year'+info.year+'PhysicsLessons'][ID]||{};
Object.assign(existing,{title:spec.title,parentTopic:spec.parent,screens:pages,bank,wire,scenarioVersion:VERSION,focus:spec.focus,theory:spec.summary});
window['Year'+info.year+'PhysicsLessons'][ID]=existing;
const player=window['Year'+info.year+'PhysicsPlayer'],oldBuild=player.build;player.build=(topic,host)=>topic.id===ID?mount(topic,host):oldBuild(topic,host);
const result={...spec,year:info.year,unit:info.unit,wire,scenarioWire:spec.wire,mount,worksheet:printWorksheet};registry.push(result);return result;
}
window.PhysicsScenarioCourse={version:VERSION,registry,register,helpers:{esc,math,note,pair,steps,paper,reveal,svg,text,line,arrow,ball,flight,curve,components,forces,axes,apex,cliff,compareAngles,check,number,sim}};
})();
