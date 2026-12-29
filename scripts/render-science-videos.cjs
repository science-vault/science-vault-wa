#!/usr/bin/env node
'use strict';
// Original Learning Vault narrated micro-lessons. Source: existing teaching
// catalogue, authored lesson text and original Physics visual models.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),zlib=require('node:zlib'),vm=require('node:vm'),cp=require('node:child_process'),assert=require('node:assert/strict');
const ROOT=path.resolve(process.argv[2]||'.'),OUT=path.resolve(process.argv[3]||'.lesson-video-cache'),mode=process.argv[4]||'',PHYS=path.join(ROOT,'learning-vault-assets/physics-2027');
const file=p=>fs.readFileSync(p,'utf8'),json=p=>JSON.parse(file(p));fs.mkdirSync(OUT,{recursive:true});
const slug=process.argv[5]||'physics-y11',chem=slug==='chemistry-y12',year=chem?12:11,course=chem?'Chemistry ATAR':'Physics ATAR';
assert.ok(['physics-y11','chemistry-y12'].includes(slug),slug);
const catalogue=chem?[]:json(path.join(PHYS,'catalogue.json')).filter(x=>x.year===year),plan=json(path.join(ROOT,'learning-vault-assets/curriculum-planner/year'+year+'.json'))[course];
if(!chem)assert.equal(catalogue.length,plan.length);assert.equal(plan.length,chem?136:144);
const context={window:{},document:{readyState:'loading',addEventListener(){},getElementById(){return null}}};vm.createContext(context);
if(chem){for(const f of ['chemistry-atar-course.js','chemistry-visuals.js','learning-vault-assets/science-2027/reader.js'])vm.runInContext(file(path.join(ROOT,f)),context,{filename:f});}
else for(const name of ['lesson-visuals.js','interactive-index.js'])vm.runInContext(file(path.join(PHYS,name)),context,{filename:name});
const VIS=context.window.PhysicsLessonVisuals2027,INDEX=context.window.PhysicsInteractiveIndex2027,cache=new Map();
function mathText(source){
 let s=String(source).replace(/\\(?:left|right|displaystyle|textstyle)\b/g,'').replace(/\\sqrt\{\}\s*/g,'√').replace(/\\(?:,|;|!|quad|qquad)/g,' ').replace(/\\ /g,' ');
 const group=(str,start)=>{if(str[start]!=='{')return null;let n=1,i=start+1;for(;i<str.length;i++){if(str[i]==='{')n++;else if(str[i]==='}'&&!--n)return [str.slice(start+1,i),i+1]}return null};
 for(let i=0;i<s.length;i++){
  const match=s.slice(i).match(/^\\(frac|dfrac|tfrac|sqrt|text|mathrm|mathbf|operatorname)\s*/);if(!match)continue;
  const a=group(s,i+match[0].length);if(!a)continue;const kind=match[1];let end=a[1],v=mathText(a[0]);
  if(/frac/.test(kind)){const b=group(s,end);if(!b)continue;end=b[1];v='('+v+')/('+mathText(b[0])+')'}else if(kind==='sqrt')v='√('+v+')';
  s=s.slice(0,i)+v+s.slice(end);i+=v.length-1
 }
 const symbols={times:'×',cdot:'·',div:'÷',pm:'±',mp:'∓',le:'≤',leq:'≤',ge:'≥',geq:'≥',neq:'≠',approx:'≈',rightarrow:'→',to:'→',infty:'∞',theta:'θ',alpha:'α',beta:'β',gamma:'γ',lambda:'λ',mu:'μ',rho:'ρ',sigma:'σ',Delta:'Δ',omega:'ω',pi:'π',sum:'Σ',circ:'°',sin:'sin',cos:'cos',tan:'tan',log:'log',ln:'ln'};
 return s.replace(/\\_/g,'_').replace(/\\([A-Za-z]+)/g,(_,x)=>symbols[x]||x).replace(/\^\{([^{}]+)\}/g,'^($1)').replace(/_\{([^{}]+)\}/g,'_($1)').replace(/[{}]/g,'').trim()
}
function clean(v){
 if(Array.isArray(v))return v.map(clean).filter(Boolean).join('\n');
 if(typeof v!=='string'&&typeof v!=='number')return '';
 return String(v).replace(/<math\b[^>]*>[\s\S]*?<\/math>/gi,m=>{const a=m.match(/<annotation\b[^>]*>([\s\S]*?)<\/annotation>/i);return a?mathText(a[1]):m.replace(/<msqrt\b[^>]*>([\s\S]*?)<\/msqrt>/gi,'√($1)')}).replace(/\$(?!\d)([^$\n]{1,250})\$/g,(_,x)=>mathText(x)).replace(/<sup\b[^>]*>([\s\S]*?)<\/sup>/gi,'^($1)').replace(/<sub\b[^>]*>([\s\S]*?)<\/sub>/gi,'_($1)').replace(/<annotation\b[^>]*>[\s\S]*?<\/annotation>/gi,'').replace(/<(script|style|svg)\b[^>]*>[\s\S]*?<\/\1>/gi,'').replace(/<img\b[^>]*>/gi,'').replace(/<\/(?:p|li|div|tr|h[1-6]|blockquote)>|<br\s*\/?>/gi,'\n').replace(/<\/(?:td|th)>/gi,' · ').replace(/<[^>]+>/g,'').replace(/&(#x?[0-9a-f]+|amp|lt|gt|quot|apos|nbsp|ndash|mdash|times|minus|le|ge);/gi,(_,x)=>{if(x[0]==='#'){const n=x[1].toLowerCase()==='x'?parseInt(x.slice(2),16):parseInt(x.slice(1),10);return Number.isFinite(n)&&n<=0x10ffff?String.fromCodePoint(n):''}return {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',ndash:'–',mdash:'—',times:'×',minus:'−',le:'≤',ge:'≥'}[x.toLowerCase()]||''}).replace(/[ \t\r]+/g,' ').replace(/ *\n */g,'\n').replace(/\n{3,}/g,'\n\n').trim()
}
const tidy=s=>String(s||'').replace(/\s+/g,' ').trim();
function sentences(s){return tidy(s).split(/(?<=[.!?])\s+(?=[A-Z])/).filter(Boolean)}
function brief(s,max=240){let a=sentences(s),keep=[];for(const x of a){if(keep.join(' ').length+x.length+1>max)break;keep.push(x)}return keep.join(' ')||''}
function sections(raw){const matches=[...raw.matchAll(/<h[234]\b[^>]*>([\s\S]*?)<\/h[234]>/gi)];return matches.map((m,i)=>({heading:tidy(clean(m[1])).replace(/^\d+[.)]\s*/,''),raw:raw.slice(m.index+m[0].length,matches[i+1]?.index??raw.length)}))}
function teachingFor(m){
 if(!cache.has(m.file))cache.set(m.file,JSON.parse(zlib.gunzipSync(Buffer.from(file(path.join(PHYS,m.file)).trim(),'base64')).toString('utf8')));
 const raw=cache.get(m.file)[m.id];assert.equal(typeof raw,'string',m.id);
 const ss=sections(raw),h=ss.find(x=>/^learning intentions/i.test(x.heading)),obj=clean(h?.raw||'').split('\n').map(tidy).find(x=>x.length>20&&!/^(We are learning|By the end)/i.test(x))||'';
 const stop=ss.findIndex(x=>/^worked examples|^worked example\s+\d/i.test(x.heading));
 const notes=ss.slice(0,stop<0?ss.length:stop).filter(x=>!/(?:learning intentions|success criteria|daily review|pre.reading|check your|assessment|portfolio task|exam window|test \d|teacher|worked|practice|resources|model selection|summary|exit ticket|homework)/i.test(x.heading)).map(x=>({title:x.heading,text:brief(clean(x.raw),265)})).filter(x=>x.text&&x.text.length>35&&!/official task|confidential|school assessment policy|scheduled week|assessment conditions|check your answers/i.test(x.text));
 const examples=ss.filter(x=>/^worked example\s+\d/i.test(x.heading)&&clean(x.raw).length>55);const ex=examples.find(x=>/worked solution\s*[—–:-]?\s*working/i.test(clean(x.raw)))||examples[0];
 let worked=null;if(ex){const txt=clean(ex.raw),parts=txt.split(/worked solution\s*[—–:-]?\s*working/i);if(parts.length>1){const prompt=brief(parts[0],255),steps=parts[1].split(/\n+/).map(tidy).filter(x=>x.length>2&&x.length<=185).slice(0,3);if(prompt&&steps.length)worked={prompt,steps}}else{const all=brief(txt,380);if(all&&all.length===tidy(txt).length)worked={prompt:'Worked application from this lesson',steps:[all]}}}
 return {obj:brief(obj,170)||obj.slice(0,160),notes:notes.slice(0,3),worked};
}
function plans(){
 return plan.map(row=>{
  const [id,title,strand,topic,term,week,lesson]=row,m=catalogue.find(x=>x.id===id),idx=INDEX[id];assert.ok(m&&idx&&idx.keys.length,id);
  const models=idx.keys.map(k=>({key:k,...VIS.specs[k]})).filter(x=>x.title);assert.ok(models.length,id);
  const teaching=idx.mode==='teach',d=teaching?teachingFor(m):{obj:'',notes:[],worked:null},scenes=[];
  if(teaching){
   scenes.push({type:'intro',heading:title,lines:[d.obj||'Explain the central principle and connect it to the physical model.'],speech:'Today: '+title+'. '+(d.obj||'Explain the central principle and connect it to the physical model.')});
   for(const v of models.slice(0,Math.min(models.length,2)))scenes.push({type:'diagram',heading:v.title,model:v.key,relationship:v.relationship,lines:[v.caption],speech:v.title+'. '+v.caption+' Use the relationship shown on screen.'});
   for(const n of d.notes.slice(0,2))scenes.push({type:'concept',heading:n.title,lines:[n.text],speech:n.text});
   if(d.worked){scenes.push({type:'example',heading:'Worked example',lines:[d.worked.prompt],speech:'Consider the worked example on screen. Identify the known quantities and the physical relationship.'});scenes.push({type:'steps',heading:'Work through the solution',lines:d.worked.steps,speech:'Compare your reasoning with these worked steps. Check the direction, units and assumptions, and refer to the full lesson for complete detail.'})}
   const check=d.notes[0]?.title||models[0].title;scenes.push({type:'check',heading:'Check your understanding',lines:['Explain '+check.toLowerCase()+' in your own words.','What assumptions or conditions make the model valid?','Try the practice questions in the full lesson.'],speech:'Pause and explain '+check.toLowerCase()+' in your own words. What assumptions make the model valid? Then try the practice questions in the full lesson.'});
  }else{
   // Never decode or quote actual assessments, feedback, marking keys, task data or reserved checks.
   const label=idx.mode==='feedback'?'Reflection and feedback':'Assessment preparation';
   let lines=idx.mode==='feedback'?['Review the feedback supplied by your teacher.','Identify one misconception and correct it using your lesson notes.','Try a different practice problem independently.']:['Review the relevant teaching lessons before the session.','Use only resources permitted by your teacher.','Follow the school assessment conditions.'];
   scenes.push({type:'intro',heading:label,lines:[title,'This video provides general preparation or reflection only.'],speech:label+'. This is a general support video, not the official task or an answer key.'});
   for(const v of models.slice(0,2))scenes.push({type:'diagram',heading:v.title,model:v.key,relationship:v.relationship,lines:[v.caption],speech:'Review this previously taught model. '+v.caption});
   scenes.push({type:'check',heading:label,lines,speech:lines.join(' ')});
  }
  assert.ok(scenes.length>=3);return {id,title,topic,strand,term,week,lesson,mode:idx.mode,scenes};
 });
}
function chemistryPlans(){
 const W=context.window,R=W.Science2027Reader,V=W.ChemistryVisuals,items=R.build(course,year);
 assert.equal(items.length,plan.length);
 const byId=new Map(plan.map(r=>[r[0],r]));
 const summary=(text,max=265)=>{text=tidy(clean(text));return brief(text,max)||brief(text,max+90)||text;};
 const words=t=>new Set(t.toLowerCase().match(/[a-z]{4,}/g)||[]);
 const affinity=(a,b)=>{const aa=words(a),bb=words(b);return [...aa].filter(x=>bb.has(x)).length};
 return items.map(i=>{
  const row=byId.get(i.id);assert.ok(row,i.id);assert.equal(i.title,row[1],i.id+' catalogue title');const review=i.mode==='review',focus=i.sections[0]?.title||i.title;
  const scenes=[],notes=i.sections.filter(s=>s.kind==='learn'&&s.text).slice(0,2);
  const goal='Explain '+focus.toLowerCase()+' using the particle, symbolic or observable evidence in this lesson.';
  scenes.push({type:'intro',heading:i.title,lines:[review?'Consolidate previously learned ideas. '+goal:goal],speech:(review?'Review lesson. ':'Today: ')+i.title+'. '+goal});
  const keys=R.visualKeys(i).filter(k=>V[k]?.svg).slice(0,2);assert.ok(keys.length,i.id+' missing diagrams');
  for(const k of keys){const v=V[k],caption=summary(v.explain,220),limit=summary(v.limit,180);scenes.push({type:'diagram',heading:v.title,model:k,relationship:caption,lines:[limit||'Use this model to explain the underlying chemical principle.'],speech:v.title+'. '+caption+(limit?' Model limitation: '+limit:'')});}
  for(const n of notes){const content=summary(n.text,290);if(content)scenes.push({type:'concept',heading:n.title,lines:[content],speech:content});}
  // Only the ordinary teaching worked example, never the curriculum assessment or quiz bank.
  const q=(i.m.questions||[]).filter(q=>q.practice===false&&q.prompt&&Array.isArray(q.steps)&&q.steps.length).sort((a,b)=>affinity(i.title,b.title+' '+b.prompt)-affinity(i.title,a.title+' '+a.prompt))[0];
  if(q&&!review){
   const prompt=tidy(clean(q.prompt)).replace(/\s*\(\d+ marks?\)\s*$/i,'');
   const steps=q.steps.map(s=>tidy(clean(s)).replace(/^\[\d+\]\s*/,'')).filter(Boolean).slice(0,3);
   if(prompt.length<=390&&steps.every(s=>s.length<=200)){scenes.push({type:'example',heading:'Worked example',lines:[prompt],speech:prompt+' Pause and form your own explanation.'});scenes.push({type:'steps',heading:'Work through the solution',lines:steps,speech:steps.join(' ')});}
  }
  scenes.push({type:'check',heading:'Check your understanding',lines:['Explain '+focus.toLowerCase()+' in your own words.','Connect an observation to the chemical model.','Try the practice questions in the full lesson.'],speech:'Pause and explain '+focus.toLowerCase()+' in your own words. Connect an observation to the chemical model. Then try the practice questions in the full lesson.'});
  return {id:i.id,title:i.title,topic:row[3],strand:row[2],term:i.term,week:i.week,lesson:i.lesson,mode:review?'review':'teach',scenes};
 });
}
const P=chem?chemistryPlans():plans();if(mode==='--plan'){fs.writeFileSync(path.join(OUT,'plan.json'),JSON.stringify(P,null,2));console.log(P.length+' lesson video plans; '+P.filter(x=>x.mode==='teach').length+' teaching; '+P.filter(x=>x.mode!=='teach').length+' safe support.');process.exit(0)}
const {createCanvas,Image}=require('@napi-rs/canvas');
const W=960,H=540,C={bg:'#f6f7f3',ink:'#18384d',muted:'#506a7e',teal:'#08786e',blue:'#2866a9',orange:'#b86b24',border:'#d4e3e4',paper:'#ffffff',light:'#eaf5ef'};
function rect(ctx,x,y,w,h,fill,r=14,stroke=null){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.stroke()}}
function txt(ctx,s,x,y,size=24,color=C.ink,bold=false){ctx.font=(bold?'700 ':'400 ')+size+'px DejaVu Sans';ctx.fillStyle=color;ctx.textBaseline='top';ctx.fillText(s,x,y)}
function wrap(ctx,s,width,size,bold=false){ctx.font=(bold?'700 ':'400 ')+size+'px DejaVu Sans';const out=[];let row='';for(const word of tidy(s).split(' ')){let t=row?row+' '+word:word;if(ctx.measureText(word).width>width){if(row){out.push(row);row=''}let part='';for(const ch of word){if(part&&ctx.measureText(part+ch).width>width){out.push(part);part=ch}else part+=ch}row=part}else if(ctx.measureText(t).width>width&&row){out.push(row);row=word}else row=t}if(row)out.push(row);return out}
function block(ctx,s,x,y,width,height,size=29,color=C.ink,bold=false,min=16){let lines;while(size>=min){lines=wrap(ctx,s,width,size,bold);if(lines.length*size*1.26<=height&&lines.every(l=>ctx.measureText(l).width<=width+1))break;size--}if(size<min)throw Error('Text does not fit: '+s.slice(0,180));for(const l of lines){txt(ctx,l,x,y,size,color,bold);y+=size*1.26}return y;}
function paint(p,s,i,f=1){
 const canvas=createCanvas(W,H),ctx=canvas.getContext('2d');ctx.fillStyle=C.bg;ctx.fillRect(0,0,W,H);
 txt(ctx,'LEARNING VAULT',34,18,17,C.teal,true);txt(ctx,'YEAR '+year+' ATAR '+(chem?'CHEMISTRY':'PHYSICS'),687,18,14,C.muted,true);
 ctx.strokeStyle=C.border;ctx.beginPath();ctx.moveTo(34,46);ctx.lineTo(926,46);ctx.stroke();
 const tag={intro:'LESSON OVERVIEW',diagram:'VISUAL MODEL',concept:'KEY CONCEPT',example:'WORKED EXAMPLE',steps:'WORKED STEPS',check:'QUICK CHECK'}[s.type];
 txt(ctx,tag,34,58,14,C.teal,true);block(ctx,s.heading,34,80,890,75,34,C.ink,true,18);
 rect(ctx,34,165,892,319,C.paper,15,C.border);
 if(s.type==='diagram'){
  const spec=chem?context.window.ChemistryVisuals[s.model]:VIS.specs[s.model];let diagram,ok;
  if(chem){diagram=new Image();diagram.src=Buffer.from(spec.svg);ok=diagram.width>0&&diagram.height>0;assert.ok(ok,'Invalid chemistry model '+s.model);}else{diagram=createCanvas(1200,600);ok=VIS.draw(diagram,spec.kind,s.model);}
  rect(ctx,46,180,565,288,'#f3f9fc',11,C.border);ctx.save();ctx.beginPath();ctx.rect(46,180,565*f,282);ctx.clip();
  if(ok){const scale=Math.min(565/diagram.width,282/diagram.height),dw=diagram.width*scale,dh=diagram.height*scale;ctx.drawImage(diagram,46+(565-dw)/2,180+(282-dh)/2,dw,dh);}else{const nodes=spec.caption.split(' → ');nodes.forEach((v,j)=>{let y=195+j*245/Math.max(1,nodes.length);rect(ctx,63,y,530,Math.min(58,245/nodes.length-6),'#e4f2ed',10);block(ctx,v,74,y+6,505,Math.min(46,245/nodes.length-10),21,C.ink,true,12)})}ctx.restore();
  block(ctx,s.relationship,629,188,280,chem?144:94,chem?20:24,C.teal,true,chem?13:16);
  ctx.strokeStyle=C.border;ctx.beginPath();ctx.moveTo(629,chem?336:292);ctx.lineTo(908,chem?336:292);ctx.stroke();
  block(ctx,s.lines[0],629,chem?346:306,280,chem?116:153,20,C.ink,false,chem?13:15);
 }else{
  const lines=s.lines;let y=185,remain=282;for(let j=0;j<lines.length;j++){let area=Math.floor(remain/(lines.length-j));if(j<Math.ceil(f*lines.length)){const col=s.type==='steps'&&j===lines.length-1?C.light:(j%2===0?'#edf5f7':'#f2f5f6');rect(ctx,52,y,855,area-8,col,11);if(lines.length>1){rect(ctx,63,y+12,34,34,C.teal,10);txt(ctx,String(j+1),74,y+16,20,'white',true)}block(ctx,lines[j],lines.length>1?110:70,y+14,lines.length>1?779:821,area-26,lines.length===1?34:25,C.ink,s.type==='steps',16)}y+=area;remain-=area}
 }
 rect(ctx,34,497,892,9,'#d9e6e4',5);rect(ctx,34,497,892*(i+1)/p.scenes.length,9,C.teal,5);
 const foot='T'+p.term+' · W'+p.week+' · Lesson '+p.lesson+'  |  '+p.id;txt(ctx,foot,34,514,13,C.muted);txt(ctx,String(i+1)+' / '+p.scenes.length,870,513,13,C.muted,true);return canvas.toBuffer('image/png');
}
function cmd(bin,args){let r=cp.spawnSync(bin,args,{encoding:'utf8',maxBuffer:8*1024*1024});if(r.status!==0)throw Error(bin+' '+r.stderr);return r.stdout}
const ff=(...args)=>cmd('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','1',...args]);
const duration=p=>Number(cmd('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',p]).trim());
function narration(s){return String(s).replace(/[₀₁₂₃₄₅₆₇₈₉]/g,c=>'0123456789'['₀₁₂₃₄₅₆₇₈₉'.indexOf(c)]).replace(/⇌|⇄/g,' in reversible equilibrium with ').replace(/→/g,' yields ').replace(/⁺/g,' plus ').replace(/⁻/g,' minus ').replace(/[‘’]/g,"'").replace(/[–—]/g,', ').replace(/²/g,' squared').replace(/³/g,' cubed').replace(/¹/g,' to the power one').replace(/√/g,' square root of ').replace(/×/g,' times ').replace(/Σ/g,' sum of ').replace(/Δ/g,' change in ').replace(/θ/g,' theta ').replace(/γ/g,' gamma ').replace(/λ/g,' wavelength ').replace(/μ/g,' micro ').replace(/τ/g,' torque ').replace(/Ω/g,' ohms ').replace(/°/g,' degrees ').replace(/≈/g,' approximately ').replace(/≤/g,' less than or equal to ').replace(/≥/g,' greater than or equal to ').replace(/−/g,' minus ').replace(/=/g,' equals ').replace(/\//g,' per ').replace(/[^\x20-\x7e]/g,' ').replace(/\s+/g,' ').trim()}
function stamp(t){let ms=Math.round(t*1000);return [Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60].map(x=>String(x).padStart(2,'0')).join(':')+'.'+String(ms%1000).padStart(3,'0')}
function captionSegments(txt){const words=tidy(txt).split(' '),parts=[];let line='';for(const w of words){if(line.length+w.length>90&&line){parts.push(line);line=w}else line+=(line?' ':'')+w}if(line)parts.push(line);return parts}
function render(p){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lv-video-')),imgs=[],aud=[],vtt=['WEBVTT',''];let elapsed=0;
 try {
  for(const [i,s] of p.scenes.entries()){
   let st=path.join(dir,'s'+i+'.txt'),wav=path.join(dir,'s'+i+'.wav'),raw=path.join(dir,'raw'+i+'.wav');fs.writeFileSync(st,narration(s.speech));
   ff('-f','lavfi','-i','flite=textfile='+st+':voice=slt','-ar','22050','-ac','1',raw);
   let d=Math.max(3,duration(raw)+.65);ff('-i',raw,'-af','apad=pad_dur=1','-t',String(d),'-ar','22050','-ac','1',wav);d=duration(wav);aud.push("file '"+wav+"'");
   // Diagram reveal advances over the first 0.8s; the finished model then holds
   // for the entire explanation. Multi-step answers appear progressively.
   const reveals=s.type==='diagram'?8:s.type==='steps'||s.type==='check'?Math.min(s.lines.length,3):1;
   for(let j=1;j<=reveals;j++){const name=path.join(dir,'frame'+i+'-'+j+'.png');fs.writeFileSync(name,paint(p,s,i,j/reveals));let dur=j===reveals?d-(reveals-1)*.10:.10;imgs.push("file '"+name+"'\nduration "+dur.toFixed(4));if(j===reveals&&i===p.scenes.length-1)imgs.push("file '"+name+"'")}
   const caps=captionSegments(s.speech),total=caps.reduce((a,x)=>a+x.length,0);let start=elapsed;caps.forEach((x,j)=>{let end=j===caps.length-1?elapsed+d:start+d*x.length/total;vtt.push(stamp(start)+' --> '+stamp(end),x,'');start=end});elapsed+=d;
  }
  const il=path.join(dir,'images.txt'),al=path.join(dir,'audio.txt');fs.writeFileSync(il,imgs.join('\n')+'\n');fs.writeFileSync(al,aud.join('\n')+'\n');
  const out=path.join(OUT,p.id+'.mp4');ff('-f','concat','-safe','0','-i',il,'-f','concat','-safe','0','-i',al,'-vf','fps=5,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','31','-g','50','-threads','2','-c:a','aac','-b:a','20k','-ar','16000','-ac','1','-movflags','+faststart','-shortest',out);
  fs.writeFileSync(path.join(OUT,p.id+'.vtt'),vtt.join('\n'));assert.ok(duration(out)>10&&fs.statSync(out).size>10000);return {title:p.title,file:p.id+'.mp4',captions:p.id+'.vtt',duration:Math.round(duration(out)),mode:p.mode};
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
if(mode==='--validate'){let n=0;for(const p of P)for(const [i,s] of p.scenes.entries()){try{paint(p,s,i);n++}catch(e){throw Error(p.id+' '+s.heading+': '+e.message)}}console.log('Validated '+n+' scene layouts for '+P.length+' lessons.');process.exit(0)}
const manifest={version:1,year,course,videos:{}};
if(mode==='--merge'){for(const f of fs.readdirSync(OUT).filter(x=>new RegExp('^'+slug+'-shard-\\d+\\.json$').test(x)))Object.assign(manifest.videos,json(path.join(OUT,f)).videos);assert.equal(Object.keys(manifest.videos).length,P.length);for(const [id,v] of Object.entries(manifest.videos)){assert.ok(fs.statSync(path.join(OUT,v.file)).size>10000);assert.ok(fs.statSync(path.join(OUT,v.captions)).size>30);assert.ok(P.some(p=>p.id===id))}fs.writeFileSync(path.join(OUT,slug+'.json'),JSON.stringify(manifest));console.log('Validated '+Object.keys(manifest.videos).length+' generated clips.');process.exit(0)}
const shard=mode.match(/^--shard=(\d+)\/(\d+)$/);for(const [pi,p] of P.entries()){if(shard&&pi%Number(shard[2])!==Number(shard[1]))continue;if(mode.startsWith('--only=')&&p.id!==mode.slice(7))continue;try{manifest.videos[p.id]=render(p);console.log(p.id,manifest.videos[p.id].duration+'s')}catch(e){throw Error(p.id+' '+p.title+': '+e.message,{cause:e})}}
if(mode.startsWith('--only='))console.log('Single video check passed');else if(shard)fs.writeFileSync(path.join(OUT,slug+'-shard-'+shard[1]+'.json'),JSON.stringify(manifest));else{assert.equal(Object.keys(manifest.videos).length,P.length);fs.writeFileSync(path.join(OUT,slug+'.json'),JSON.stringify(manifest));console.log('Rendered '+Object.keys(manifest.videos).length+' new clips.')}
