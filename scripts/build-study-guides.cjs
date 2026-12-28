#!/usr/bin/env node
// Build one consolidated, source-grounded revision guide per curriculum topic.
// Reads the same authored content/reader models used by the lesson catalogue.
// Never reads adaptive-assessment banks or reserved mastery checks.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const ROOT=path.resolve(process.argv[2]||path.join(__dirname,'..')),OUT=path.resolve(process.argv[3]||path.join(ROOT,'learning-vault-assets/study-guides-2027/data'));
const read=p=>fs.readFileSync(path.join(ROOT,p),'utf8'),json=p=>JSON.parse(read(p));
const partial=process.env.LV_GUIDES_PARTIAL==='1';
const hub=read('topic-hub.html'),scripts=[...hub.matchAll(/<script[^>]*src="([^"]+)"/g)].map(m=>m[1].split('?')[0]);
const included=scripts.filter(p=>/-atar-course\.js$|^year[789]|^year10-student-lessons|^human-biology-(fresh|textbook|year11)|^business-year1[12]-catalog|learning-vault-assets\/(?:browse-2027|lower-science-2027|lower-hass-maths-2027|senior-hass-maths-2027|science-2027|english-2027|health-2027|quality-2027\/health-pe-models)/.test(p)&&!/player|visuals|\.css$/.test(p)&&!p.includes('physics-2027'));
const W={},D={readyState:'loading',getElementById:()=>null,addEventListener(){},querySelector:()=>null,querySelectorAll:()=>[]},sandbox=vm.createContext({window:W,document:D});
// Load the original instructional diagram libraries already used by the lesson readers.
for(const p of scripts.filter(p=>/^(?:year[78]-student|middle-science|chemistry|human-biology|biology|psychology|applications|methods|specialist|geography|accounting|business|english|pe)-visuals\.js$|^learning-vault-assets\/physics-2027\/lesson-visuals\.js$/.test(p)))vm.runInContext(read(p),sandbox,{filename:p,timeout:10000});
for(const p of included)vm.runInContext(read(p),sandbox,{filename:p,timeout:10000});
const physics=json('learning-vault-assets/physics-2027/catalogue.json'),physById=new Map(physics.map(m=>[m.id,m])),physicsFiles=new Map();
const physicsIndex='learning-vault-assets/physics-2027/interactive-index.js';
if(fs.existsSync(path.join(ROOT,physicsIndex)))vm.runInContext(read(physicsIndex),sandbox,{filename:physicsIndex});
// Convert authored inline TeX into readable, unambiguous notation; keep fraction groups and roots.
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
const tidy=v=>clean(v).replace(/\s+/g,' ').trim();
function cap(v,n=1800){const s=clean(v);if(s.length<=n)return s;const i=Math.max(s.lastIndexOf('\n',n),s.lastIndexOf('. ',n),s.lastIndexOf('; ',n));return (i>n*.65?s.slice(0,i+1):s.slice(0,n).replace(/\s+\S*$/,''))+' …'}
const title=v=>tidy(v).replace(/^\d+[.)]\s*/,'').trim();
function addNote(g,heading,body){heading=title(heading);body=cap(body);if(body.length<24||!heading||g.notes.some(x=>tidy(x.text)===tidy(body)))return;g.notes.push({title:heading,text:body})}
function addGoal(g,t){t=tidy(t);if(t.length>=17&&t.length<400&&!g.goals.includes(t))g.goals.push(t)}
function addQ(g,where,prompt,answer,marks=0){prompt=cap(prompt,1800);answer=cap(answer,2600);if(prompt.length<10||answer.length<3||g.examples.concat(g.practice).some(x=>tidy(x.prompt)===tidy(prompt)))return;g[where].push({prompt,answer,...(Number.isInteger(Number(marks))&&Number(marks)>0?{marks:Number(marks)}:{})})}
function addPit(g,s){s=cap(s,1600);if(s.length>15&&!g.pitfalls.includes(s))g.pitfalls.push(s)}
function bank(g,items){for(const q of items||[]){const [prompt,opts,a,why]=Array.isArray(q)?q:[q.q,q.o,q.a,q.why];if(!Array.isArray(opts)||!Number.isInteger(a)||!opts[a]||!why)continue;addQ(g,'practice',prompt+'\n'+opts.map((o,i)=>String.fromCharCode(65+i)+'. '+o).join('\n'),opts[a]+'. '+why)}}
function question(g,q){if(!q)return;addQ(g,q.practice?'practice':'examples',q.promptHtml||q.prompt,q.stepsHtml?.length?q.stepsHtml:q.steps||q.answer,q.marks)}
// Learning notes and worked responses are drawn only from authored teaching screens.
function moduleGuide(g,items){
 const modules=new Map();
 for(const p of items){const m=p.m;if(!m||Array.isArray(m))continue;const a=modules.get(m.id||m.title)||{m,items:[]};a.items.push(p);modules.set(m.id||m.title,a)}
 for(const {m,items:ps} of modules.values()){
  const isFull=tidy(m.title)===tidy(g.topic)||ps.some(p=>!p.sections?.length);
  const ss=isFull?(m.screens||[]).filter(s=>s.kind==='learn'):[...new Set(ps.flatMap(p=>p.sections||[]))];
  if(m.extra&&m.concept){addNote(g,'Core concept',m.concept);addNote(g,'Interpretation and reasoning',m.answer);addQ(g,'examples','Interpret this illustrative case: '+m.caseText,m.answer)}
  else {
   for(const s of ss){if(/^(start here:|synthesis and retrieval|model analysis:)/i.test(s.title))continue;addNote(g,s.title||'Core concept',s.text||s.html)}
   if(!g.notes.length)for(const s of (m.screens||[]).filter(s=>s.kind==='learn'))addNote(g,s.title,s.text||s.html);
   if(!g.notes.length)for(const p of m.paragraphs||[])addNote(g,m.title,p);
   // Include the exact focus explanation where the catalogue splits a module into several topics.
   if(!isFull)for(const p of ps)if(p.focus&&p.focusText&&!/^core concept and vocabulary/i.test(p.focus))addNote(g,p.focus,p.focusText);
  }
  const scope=String(m.scope||'').split(' · ');for(const x of scope)if(x.length>16&&!/work through|practice and revise/i.test(x))addGoal(g,x);
  for(const x of m.outcomes||[])addGoal(g,x);
  for(const q of m.questions||[])question(g,q);
  bank(g,m.bank);
 }
}
function lowerScience(g,items){
 const by=new Map();for(const p of items){const k=p.ctx?p.ctx[0]:p.m.id;if(!by.has(k))by.set(k,p)}
 for(const p of by.values()){const m=p.m;
  if(p.ctx){const [name,iv,dv,x,y,method,conclusion,improve,apply]=p.ctx;addGoal(g,'Develop a testable investigation of '+name+'.');addNote(g,'Research question','How does '+iv+' relate to '+dv+'?');addNote(g,'Method and safety',method);addNote(g,'Variables and fair testing',improve);const xx=x.split(','),yy=y.split(',');const evidence='Illustrative data ('+iv+' → '+dv+'):\n'+xx.map((v,i)=>v+' → '+yy[i]).join('\n');addNote(g,'Model dataset',evidence);addNote(g,'Interpreting evidence',conclusion);addQ(g,'examples','Interpret the model dataset. '+evidence,conclusion+'\n'+improve);addQ(g,'practice',apply,conclusion+'\n'+improve);continue}
  addGoal(g,m.aim);addNote(g,'Core concept',m.a);addNote(g,'How it works',m.b);
  for(const x of m.extra||[])if(Array.isArray(x)&&!/^source|reference/i.test(x[0]))addNote(g,x[0],x[1]);addQ(g,'examples',m.example,m.solution);
  if(m.calc)addQ(g,'examples',m.calc.q,[m.calc.work,'Final answer: '+m.calc.a+' '+(m.calc.unit||'')]);
  const c=W.LowerScience2027Data?.cases?.[m.id];if(c)addQ(g,'examples',c[1],c[2]);bank(g,m.bank)
 }
}
function lowerOther(g,items){
 const p=items[0],m=p.m,c=g.course;
 if(c==='Mathematics'){addNote(g,'Concept and method',m[1]);const f=m[2];if(typeof f==='function'){for(let i=0;i<10;i++){let a=f(p.seed*3+11*i);if(!Array.isArray(a))continue;addQ(g,i<2?'examples':'practice',a[0],a.slice(1))}}return}
 if(c==='Humanities and Social Sciences'){addNote(g,'Key concept',m[1]);addNote(g,'Evidence and interpretation',m[3]);addQ(g,'examples','Analyse this illustrative case: '+m[2],m[3]);addQ(g,'practice','Explain how '+g.topic+' applies to this case: '+m[2],m[1]+'\n'+m[3]);return}
 if(c==='English'){addNote(g,'Key concept',m[2]);addNote(g,'Reading and interpretation',m[6]);addNote(g,'Evidence to notice',m[5]);addQ(g,'examples','Compare these original teaching extracts.\nA: '+m[3]+'\nB: '+m[4]+'\nExplain how the text choices support an interpretation.',m[6]);addQ(g,'practice',m[7],m[2]+'\nUse the model comparison as guidance: '+m[6]+'\nIndependent responses will vary.');return}
 if(c==='Physical Education'){addNote(g,'Movement principle',m[2]);addNote(g,'Application and feedback',m[4]);addQ(g,'examples',m[3],m[4]);addQ(g,'practice','Explain how the movement principle applies to this teacher-approved task: '+m[5],m[2]+'\n'+m[4]);return}
 addNote(g,'Core concept',m[2]);addNote(g,'Explanation and context',m[3]);if(c==='Health Studies ATAR'){addQ(g,'examples',m[4]+'\n'+m[5],m[6]);addQ(g,'practice',m[7],m[6])}else{addQ(g,'examples','Consider the fictional case: '+m[4],m[5]);addQ(g,'practice',m[6],m[5]+'\nA safe, well-justified response may differ from the model.')}
}
function physicsHtml(id){
 const p=physById.get(id);assert.ok(p,'Physics lesson absent: '+id);
 if(!physicsFiles.has(p.file)){try{const raw=read('learning-vault-assets/physics-2027/'+p.file);physicsFiles.set(p.file,JSON.parse(zlib.gunzipSync(Buffer.from(raw.trim(),'base64')).toString('utf8')))}catch(e){if(!partial)throw e;physicsFiles.set(p.file,{})}}
 return physicsFiles.get(p.file)[id]||''
}
function parsePhysics(g,html,row){
 // Preserve only teaching, revision, conventional worked examples and misconceptions;
 // never expose the separate formal test/exam/portfolio lessons.
 const re=/<h[234]\b[^>]*>([\s\S]*?)<\/h[234]>/gi,hs=[...html.matchAll(re)];let current='';const sections=[];
 for(let i=0;i<hs.length;i++)sections.push({head:title(hs[i][1]),numbered:/^\d+[.)]\s/.test(tidy(hs[i][1])),body:html.slice(hs[i].index+hs[i][0].length,hs[i+1]?.index||html.length)});
 for(const {head,body,numbered} of sections){
  if(/^(learning intentions|success criteria)/i.test(head)){for(const line of clean(body).split('\n'))if(line.length>16&&!/^we are learning|^by the end/i.test(line))addGoal(g,line);current='intro';continue}
  if(/^(daily review|check your understanding|independent practice|homework|lesson summary|exit ticket|part [abc]|resources|references|worksheet|pre-reading)/i.test(head)){current='skip';continue}
  if(/common misconception|common mistake|error analysis/i.test(head)){addPit(g,body);current='pit';continue}
  if(/^detailed worked scenarios$|^worked examples$/i.test(head)){current='work';continue}
  if(/worked example|worked scenario|worked atar|worked solution/i.test(head)){current='work';const t=clean(body);if(t.length>40){
    const split=t.match(/(?:worked solution|solution\s*[—–:]|answer\s*[—–:])/i);const q=split&&split.index>10?t.slice(0,split.index):head+' — '+row[1];const a=split&&split.index>10?t.slice(split.index):t;addQ(g,'examples',q,a);
   }continue}
  if(current==='skip'||current==='work'){if(numbered||!/worksheet|question|practice|answer|working|marking|solution|part [abc]|calculation|feedback/i.test(head)&&body.includes('<p>')&&current==='work'){}else continue}
  if(/question\s*\d|answer|marking|solution|practice|assessment task|test conditions/i.test(head))continue;
  current='notes';if(!/^(applying the model|further model application|study plan|how to use this lesson)/i.test(head))addNote(g,head,body)
 }
 // Assessment review guides only use safe revision notes or teach-topic notes, never test content.
}
function physicsGuide(g,rows,allRows){
 const safe=r=>{const mode=W.PhysicsInteractiveIndex2027?.[r[0]]?.mode;return !['test','exam','portfolio','assessment'].includes(mode)&&!/^Task \d|^Test \d|examination window|scheduled (?:session|assessment)|^practical assessment|^portfolio/i.test(r[1])};
 const sets=[];for(const r of rows.filter(safe)){const html=physicsHtml(r[0]);if(html){const local={notes:[],goals:[],examples:[],practice:[],pitfalls:[]};parsePhysics(local,html,r);for(const n of local.notes)if(!g.notes.some(x=>x.title.toLowerCase()===n.title.toLowerCase()))addNote(g,n.title,n.text);for(const n of local.goals)addGoal(g,n);for(const n of local.pitfalls)addPit(g,n);sets.push(local.examples)}}for(let i=0;i<4;i++)for(const block of sets)if(block[i])addQ(g,'examples',block[i].prompt,block[i].answer,block[i].marks)
 if(!g.notes.length&&!partial&&/assessment|review|revision|examination|folio/i.test(g.topic)){const candidates=allRows.filter(r=>safe(r)&&r[2]===g.strand&&r[3]!==g.topic);for(const r of candidates.slice(0,4)){const h=physicsHtml(r[0]);if(h)parsePhysics(g,h,r)}}
 if(!g.notes.length&&partial)return false;
 return true
}
function itemsFor(c,y){if(c==='Science')return [...W.LowerScience2027Reader.dataset.values()].flat().filter(x=>x.year===y);
 if(c==='Mathematics'||c==='Humanities and Social Sciences')return [...W.LowerHassMathReader.dataset.values()].flat().filter(x=>x.course===c&&x.year===y);
 if(W.Science2027Reader.has(c))return W.Science2027Reader.build(c,y);
 if(W.SeniorHassMathReader.courses.includes(c))return W.SeniorHassMathReader.catalogue(c,y);
 if(c.includes('English'))return W.English2027Reader.catalogue(c,y);
 return W.Health2027Reader.catalogue(c,y)
}
// Reuse only teaching diagrams already mapped to the exact lesson; no quiz illustrations.
const visualDict={'Chemistry ATAR':'ChemistryVisuals','Human Biology ATAR':'HumanBiologyVisuals','Biology ATAR':'BiologyVisuals','Psychology ATAR':'PsychologyVisuals','English ATAR':'EnglishVisuals','Physical Education Studies ATAR':'PEVisuals'};
function collectVisuals(g,items){
 const figures=[],seen=new Set();
 function add(v){
  if(figures.length>=4||!v||!v.title||!v.caption)return;
  const key=v.svg||v.key;if(!key||seen.has(key))return;
  if(v.svg&&(!/^<svg\b/i.test(v.svg)||v.svg.length>90000||/<(?:script|foreignObject|iframe|image)\b/i.test(v.svg)||/\bon\w+\s*=/i.test(v.svg)))return;
  seen.add(key);figures.push(v)
 }
 function svg(src,title,caption){
  try{const markup=src?.startsWith('data:image/svg+xml')?decodeURIComponent(src.slice(src.indexOf(',')+1)):src;
  if(typeof markup==='string')add({kind:'svg',title:tidy(title),caption:tidy(caption||title),svg:markup.trim()})}catch(_){}
 }
 if(g.course==='Physics ATAR'){
  for(const l of g.lessons){const info=W.PhysicsInteractiveIndex2027?.[l.id];if(!['teach','review'].includes(info?.mode))continue;
   for(const key of info.keys||[]){const spec=W.PhysicsLessonVisuals2027?.specs[key];if(spec)add({kind:'physics',key,title:spec.title,caption:spec.caption,relationship:spec.relationship,model:spec.kind})}
  }
 }else for(const p of items||[]){
  if(g.course==='Science'&&!p.ctx){for(const d of W.LowerScience2027Reader.pictures(p).diagrams)svg(d.src,p.title,d.caption)}
  else if(g.course==='Mathematics'){const d=W.LowerHassMathReader.media(p);svg(d.src,g.topic,'Illustrative mathematical model. Use the topic examples for the specific values.')}
  else if(g.course==='English'&&Array.isArray(p.m)){const ids=['analysis','revision','analysis','visual','revision','analysis','structure','structure','context','analysis','argument','analysis','argument','context','structure','digital','revision','structure','visual','analysis','structure','comparison','analysis','oral','digital','revision','genre','analysis','structure','film','argument','context','context','oral','revision','analysis','structure','revision','genre','comparison'];const d=W.EnglishVisuals?.[ids[p.idx]];if(d?.svg)svg(d.svg,d.title,[d.explain,d.limit].filter(Boolean).join(' — ')||d.title)}
  else if(W.SeniorHassMathReader.courses.includes(g.course)&&!Array.isArray(p.m)){
   for(const d of W.SeniorHassMathReader.visuals(p).a)if(!/relate the content to the evidence/i.test(d.caption))svg(d.src,d.title,[d.caption,d.limit].filter(Boolean).join(' — '));
  }else if(visualDict[g.course]&&!Array.isArray(p.m)){
   const dict=W[visualDict[g.course]]||{},sections=p.sections?.length?p.sections:p.m.screens||[];
   const explicit=[...new Set([...sections.map(s=>s.diagram),p.m.diagram].filter(k=>k&&dict[k]))];
   // Fresh Human Biology modules do not carry diagram IDs on their screens;
   // use the lesson reader's existing topic/section affinity mapping instead.
   const keys=explicit.length?explicit:g.course==='Human Biology ATAR'?W.Science2027Reader.visualKeys({...p,sections}).slice(0,2):[];
   for(const k of keys){const d=dict[k];if(d?.svg)svg(d.svg,d.title,[d.explain,d.limit].filter(Boolean).join(' — ')||d.title)}
  }
 }
 g.figures=figures;
}
function finalise(g){
 // Prioritise concise, distinct teaching explanations. Preserve all lesson routes, not duplicate guides.
 g.notes=g.notes.filter(n=>!/^(learning intentions|success criteria|pre-reading|references|resources)$/i.test(n.title)).slice(0,18);
 g.goals=g.goals.slice(0,10);g.examples=g.examples.slice(0,4);g.practice=g.practice.slice(0,8);g.pitfalls=g.pitfalls.slice(0,5);
 if(!g.goals.length)g.goals=g.notes.slice(0,4).map(n=>'Explain '+(n.title==='Core concept'||n.title==='Concept and method'?g.topic:n.title)+' accurately.');
 // Answers are the topic's teaching notes, not generated marks or reserved assessment content.
 for(const n of g.notes){if(g.practice.length>=5)break;addQ(g,'practice','Explain '+(n.title==='Core concept'||n.title==='Concept and method'?g.topic:n.title)+' in your own words.',n.text)}
 if(!g.examples.length&&g.notes.length){const n=g.notes.find(x=>/example|application|evidence|method|model/i.test(x.title))||g.notes[0];addQ(g,'examples','Review and explain the model: '+n.title,n.text)}
 assert.ok(g.notes.length&&g.notes.some(n=>n.text.length>=35)&&g.practice.length&&g.examples.length,'Insufficient instructional content: '+g.year+' '+g.course+' '+g.topic);
 return g
}
fs.mkdirSync(OUT,{recursive:true});const index={version:1,years:{},total:0,lessons:0,illustrated:0,figures:0};
for(let year=7;year<=12;year++){const manifest=json('learning-vault-assets/curriculum-planner/year'+year+'.json'),courses=[];
 for(const [course,rows] of Object.entries(manifest)){
  const key=course.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''),file='y'+year+'-'+key+'.json',map=new Map(),models=course==='Physics ATAR'?null:new Map(itemsFor(course,year).map(x=>[x.id,x]));
  for(const row of rows){const group=JSON.stringify([row[2],row[3]]);if(!map.has(group))map.set(group,[]);map.get(group).push(row)}
  const guides=[];
  for(const rr of map.values()){const [id,,strand,topic]=rr[0],g={id,year,course,strand,topic,lessons:rr.map(r=>({id:r[0],title:r[1]})),goals:[],notes:[],examples:[],practice:[],pitfalls:[]};
   try{
    if(course==='Physics ATAR'){if(!physicsGuide(g,rr,rows))continue;collectVisuals(g,null)}
    else {const items=rr.map(r=>{const p=models.get(r[0]);assert.ok(p,'missing reader lesson '+r[0]);return p});
      if(course==='Science')lowerScience(g,items);
      else if(Array.isArray(items[0].m))lowerOther(g,items);
      else moduleGuide(g,items);
      collectVisuals(g,items)
    }
    guides.push(finalise(g));
   }catch(e){throw Error('Year '+year+' '+course+' / '+topic+' ('+id+'): '+e.message,{cause:e})}
  }
  fs.writeFileSync(path.join(OUT,file),JSON.stringify({version:1,year,course,guides}));
  index.illustrated+=guides.filter(g=>g.figures.length).length;index.figures+=guides.reduce((n,g)=>n+g.figures.length,0);index.total+=guides.length;index.lessons+=guides.reduce((n,g)=>n+g.lessons.length,0);
  courses.push({course,file,count:guides.length});
 }
 index.years[year]=courses;console.log('Year '+year+': '+courses.reduce((n,c)=>n+c.count,0)+' topic study guides')
}
fs.writeFileSync(path.join(OUT,'index.json'),JSON.stringify(index));console.log('Study guide total: '+index.total+' guides; '+index.lessons+' linked lessons; '+index.illustrated+' topics with '+index.figures+' original teaching diagrams/models.');
if(!partial)assert.ok(index.total>=2124&&index.lessons>=8880,'Incomplete guide build');
