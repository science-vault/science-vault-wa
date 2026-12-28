// Build review-only rubric candidates. No student data, API, or paid calls.
import fs from 'node:fs';import crypto from 'node:crypto';import path from 'node:path';import vm from 'node:vm';
import {fileURLToPath,pathToFileURL} from 'node:url';
import studioBuilder from './build-adaptive-studio.cjs';
import {rubrics as curated} from '../learning-vault-assets/ai-marking-2027/pilot-rubrics.mjs';
import {sourceBank,sourceRevision,validateSource,sourceText,sourcePrompt,visualSource,visualAnswer,visualKeySource,requiresDrawing} from '../learning-vault-assets/ai-marking-2027/core.mjs';
const entities={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',ndash:'–',mdash:'—',rsquo:'’',lsquo:'‘',rdquo:'”',ldquo:'“',times:'×',minus:'−',deg:'°'};
export function plain(s){return String(s??'').replace(/<\/?(?:br|p|div|li)\b[^>]*>/gi,' ').replace(/<[^>]*>/g,'').replace(/&(#x[\da-f]+|#\d+|[a-z][a-z\d]*);/gi,(all,x)=>{if(x[0]!=='#')return entities[x.toLowerCase()]??all;const n=x[1].toLowerCase()==='x'?parseInt(x.slice(2),16):Number(x.slice(1));return Number.isInteger(n)&&n>=0&&n<=0x10ffff?String.fromCodePoint(n):all}).replace(/\s+/g,' ').trim()}
const visual=/<(?:img|svg|canvas|math|object|iframe|video|audio|script|style)\b/i;
const unsupported=/\b(?:draw|sketch|plot|label|annotate|graph|diagram|shown below|shown above|refer to question|previous question|calculate|determine the value|show (?:your |all )?working|equation|formula|simplify|solve|prove)\b/i;
const uncertain=/\b(?:teacher (?:review|required)|marking guide (?:unavailable|missing)|no (?:marking guide|answer key)|mark allocation (?:unclear|unknown)|source correction|source issue)\b/i;
// Only explicit two-column criteria/mark tables. Any ambiguity fails closed.
export function extract(q,bank){
 if(!q?.sourceKeyFile||q.markingMode!=='manual'||q.options?.length||q.figures||q.scsa?.optional||q.scsa?.foundation||q.typedAnswers?.fullQuestion||!Number.isInteger(q.marks)||q.marks<1||q.marks>12||!q.html||!q.answerHtml||visual.test(q.html)||visual.test(q.answerHtml)||/<table\b/i.test(q.html)||unsupported.test(q.text)||uncertain.test(plain(q.answerHtml)))return null;
 const tables=q.answerHtml.match(/<table\b[^>]*>[\s\S]*?<\/table>/gi)||[];if(!tables.length||tables.length>6)return null;
 const criteria=[];
 for(const [i,t] of tables.entries()){
  if(/\b(?:rowspan|colspan)\s*=|<table\b[\s\S]*<table\b/i.test(t))return null;
  const rows=[...t.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map(r=>[...r[1].matchAll(/<(td|th)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map(c=>plain(c[2])));
  if(!rows.length||rows.some(r=>r.length!==2))return null;
  let sum=0,total=null,index=0;
  for(const [j,[desc,mark]] of rows.entries()){
   if(j===0&&/^(?:description|criteria|criterion|marking criteria)$/i.test(desc)&&/^marks?$/i.test(mark))continue;
   const n=mark.match(/^(\d+)(?:\s+marks?)?$/i);if(!n)return null;
   const m=Number(n[1]);
   if(/^total(?: marks?)?\s*:?\s*$/i.test(desc)){if(j!==rows.length-1||total!==null||m!==sum)return null;total=m;continue}
   // Exclude holistic bands, optional alternative criteria and ambiguous marks.
   if(m<1||m>4||!desc||desc.length>1000||/&(?:#?\w+);/.test(desc)||/\b(?:any\s+\d|any\s+(?:one|two|three|four)|maximum|up to|either|alternative|mark range|no attempt|incorrect attempt|limited description|brief description|detailed description|otherwise|or equivalent)\b/i.test(desc)||/\\(?:frac|begin|mathrm|left|right)\b/.test(desc))return null;
   sum+=m;criteria.push({id:'t'+(i+1)+'c'+(++index),description:(tables.length>1?'Marking table '+(i+1)+': ':'')+desc,marks:m});
  }
  if(!sum)return null;
 }
 if(criteria.reduce((n,c)=>n+c.marks,0)!==q.marks||criteria.length>12||new Set(criteria.map(c=>c.description)).size!==criteria.length)return null;
 const r={id:q.id,sourceRevision:sourceRevision(q),version:1,year:q.year,subject:q.subject,bank,sourceKey:q.sourceKeyFile,marks:q.marks,criteria};
 return validateSource(r,q)?r:null;
}

// Stage 3: method/extended tables, explicit worked-step allocations, and complete holistic bands.
const missingVisual=/\b(?:draw|sketch|plot|label|annotate|graph|diagram|photograph|refer to question|previous question|shown above|shown opposite)\b/i;
const disallowedMarkup=/<(?:img|svg|canvas|object|iframe|video|audio|script|style)\b/i;
const ambiguous=/\b(?:any\s+\d|any\s+(?:one|two|three|four)|maximum|up to|either|alternative|mark range|no attempt|incorrect attempt|limited description|brief description|detailed description|otherwise)\b/i;
const markValue=s=>{const m=s.match(/^(\d+)(?:\s+marks?)?$/i);return m?Number(m[1]):null};
const totalLabel=s=>/^total(?: marks?)?\s*:?\s*$/i.test(s);
function rawRows(t){
 if(/<table\b[\s\S]*<table\b/i.test(t))return null;
 const out=[...t.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map(r=>[...r[1].matchAll(/<(td|th)\b([^>]*)>([\s\S]*?)<\/\1>/gi)].map(c=>({attrs:c[2],text:sourceText(c[3])})));
 return out.length&&out.every(r=>r.length&&r.every(c=>c.text!==null))?out:null;
}
function advancedBase(q,bank){
 if(!q?.sourceKeyFile||q.markingMode!=='manual'||q.options?.length||q.figures||q.scsa?.optional||q.scsa?.foundation||q.typedAnswers?.fullQuestion||!Number.isInteger(q.marks)||q.marks<1||q.marks>20||!q.html||!q.answerHtml||disallowedMarkup.test(q.html)||disallowedMarkup.test(q.answerHtml)||uncertain.test(plain(q.answerHtml)))return null;
 const prompt=sourcePrompt(q);if(!prompt||missingVisual.test(prompt)||/\b(?:figure|image|chart|table)\s+(?:below|above|provided|shown)\b/i.test(prompt)&&!/<table\b/i.test(q.html))return null;
 return {id:q.id,sourceRevision:sourceRevision(q),version:1,year:q.year,subject:q.subject,bank,sourceKey:q.sourceKeyFile,marks:q.marks};
}
function complete(base,q,criteria,format){
 if(!criteria?.length||criteria.length>20||criteria.reduce((n,c)=>n+c.marks,0)!==q.marks||new Set(criteria.map(c=>c.description)).size!==criteria.length)return null;
 const r={...base,format,criteria};return validateSource(r,q)?r:null;
}
function pointTables(tables){
 const criteria=[];
 for(const [i,t] of tables.entries()){
  if(/\b(?:rowspan|colspan)\s*=/i.test(t))return null;
  const rows=rawRows(t);if(!rows||rows.some(r=>r.length!==2))return null;
  let sum=0,index=0;
  for(const [j,r] of rows.entries()){
   const [desc,mark]=r.map(c=>c.text);
   if(j===0&&/^(?:description|criteria|criterion|marking criteria)$/i.test(desc)&&/^marks?$/i.test(mark))continue;
   const n=markValue(mark);if(n===null)return null;
   if(totalLabel(desc)){if(j!==rows.length-1||n!==sum)return null;continue}
   if(n<1||n>6||!desc||desc.length>1800||ambiguous.test(desc))return null;
   sum+=n;criteria.push({id:'t'+(i+1)+'c'+(++index),description:(tables.length>1?'Marking table '+(i+1)+': ':'')+desc,marks:n});
  }
  if(!sum)return null;
 }
 return criteria;
}
function methodParts(tables){
 if(tables.length!==1||/\b(?:rowspan|colspan)\s*=/i.test(tables[0]))return null;
 const rows=rawRows(tables[0]);if(!rows||rows.length<2||rows.some(r=>r.length!==3))return null;
 const [a,b,c]=rows[0].map(x=>x.text);if(!/^part$/i.test(a)||!/^worked solution and marking criteria$/i.test(b)||!/^marks?$/i.test(c))return null;
 const criteria=[],labels=new Set();
 for(const [j,r] of rows.slice(1).entries()){
  const [part,desc,mark]=r.map(x=>x.text),n=markValue(mark);
  if(n===null||n<1||n>20||!desc||desc.length>1850||(!part&&rows.length>2)||labels.has(part))return null;
  labels.add(part);criteria.push({id:'part'+(j+1),marks:n,description:(part?'Part '+part+': ':'')+desc+'\nSource marks for this whole part: '+n+'. Apply the source’s stated method criteria; do not infer extra split marks.'});
 }
 return criteria;
}
function holistic(tables,total){
 if(tables.length!==1)return null;const rows=rawRows(tables[0]);if(!rows||rows.length<3)return null;
 if(rows[0].length!==2||!/^(?:description|criteria|criterion|marking criteria)$/i.test(rows[0][0].text)||!/^marks?$/i.test(rows[0][1].text))return null;
 const bands=[],notes=[];let after=false;
 for(const r of rows.slice(1)){
  if(r.length===2){
   if(after||r.some(x=>/\b(?:colspan|rowspan)\s*=/i.test(x.attrs)))return null;
   const [desc,mark]=r.map(c=>c.text),n=markValue(mark);
   if(totalLabel(desc)){if(n!==total||!bands.length)return null;after=true;continue}
   if(n===null||!desc||n!==total-bands.length)return null;
   bands.push({n,desc});
  }else if(r.length===1&&/\bcolspan=["']?2(?:["'\s]|$)/i.test(r[0].attrs)&&bands.length>=total){
   after=true;notes.push(r[0].text);
  }else return null;
 }
 if(total<2||!bands.length||bands[0].n!==total||![0,1].includes(bands.at(-1).n))return null;
 // Consecutive mutually exclusive levels, not additive points; notes are source examples only.
 const desc='Select ONE performance band, not the sum of bands:\n'+bands.map(b=>b.n+' marks: '+b.desc).join('\n')+(notes.length?'\nSource examples / notes (not separate marks): '+notes.join('\n'):'');
 return desc.length<=5000?[{id:'band',marks:total,description:desc}]:null;
}
function workedSteps(q){
 const m=q.answerHtml.match(/<h3\b[^>]*>\s*Worked solution\s*<\/h3>([\s\S]*?)<h3\b[^>]*>\s*Marking guidance\s*<\/h3>([\s\S]*)$/i);if(!m)return null;
 const body=sourceText(m[1]),guidance=sourceText(m[2]);if(!body||!guidance||!new RegExp('^Maximum\\s+'+q.marks+'\\s+marks?\\b','i').test(guidance))return null;
 const marks=[...body.matchAll(/\[(\d+)(?:\s+for\s+([^\[\];]+))?\]/gi)];if(!marks.length||marks.length>20)return null;
 let end=0;const criteria=[];
 for(const [i,v] of marks.entries()){
  const desc=body.slice(end,v.index).trim(),n=Number(v[1]);if(!desc||desc.length>1850||n<1||n>20||/\[[^\]]+\]/.test(desc)||v[2]&&/\b(?:each|per|up to|or|another)\b|\d+\s*(?:marks?|for)/i.test(v[2]))return null;
  criteria.push({id:'step'+(i+1),marks:n,description:desc+(v[2]?'\nSource allocation: '+v[2].trim():'')});end=v.index+v[0].length;
 }
 // Do not silently discard unallocated worked solution or ambiguous bracket marks.
 if(body.slice(end).trim()&&!/^(?:Accept\b|Equivalent\b|Outcome depends\b)/i.test(body.slice(end).trim()))return null;
 if(body.slice(end).trim())criteria.at(-1).description+='\nSource note (no separate marks): '+body.slice(end).trim();
 return criteria;
}
export function extractAdvanced(q,bank){
 const base=advancedBase(q,bank);if(!base)return null;
 const tables=q.answerHtml.match(/<table\b[^>]*>[\s\S]*?<\/table>/gi)||[];
 if(tables.length>0&&tables.length<=10){
  const bands=complete(base,q,holistic(tables,q.marks),'holistic-bands');if(bands)return bands;
  const parts=complete(base,q,methodParts(tables),'method-table');if(parts)return parts;
  const points=complete(base,q,pointTables(tables),/<math\b/i.test(q.answerHtml)||/\b(?:calculate|determine|solve|formula|working|equation)\b/i.test(q.text)?'method-table':'extended-points');if(points)return points;
 }
 if(!tables.length)return complete(base,q,workedSteps(q),'worked-steps');
 return null;
}

// Stage 4: original visual stimuli for written responses. Never score student drawings.
const localRaster=/^assets\/(?:human-biology|physics|chemistry|practice-mathematics|labelling)\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+\.(?:png|jpe?g|webp|gif)$/i;
export function rasterBytes(src,readAsset){
 let kind,bytes;
 const m=src.match(/^data:image\/(png|jpeg|webp|gif);base64,([A-Za-z0-9+/=]+)$/i);
 if(m){kind=m[1].toLowerCase();bytes=Buffer.from(m[2],'base64');if(bytes.toString('base64')!==m[2])return null}
 else if(localRaster.test(src)&&!src.includes('..')){kind=src.split('.').at(-1).toLowerCase().replace('jpg','jpeg');try{bytes=readAsset(src)}catch{return null}}
 else return null;
 if(!Buffer.isBuffer(bytes)||bytes.length<12||bytes.length>2*1024*1024)return null;
 const ok=kind==='png'?bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):kind==='jpeg'?bytes[0]===255&&bytes[1]===216&&bytes[2]===255:kind==='gif'?/^GIF8[79]a$/.test(bytes.subarray(0,6).toString()):bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP';
 if(!ok)return null;
 return {path:'learning-vault-assets/ai-marking-2027/rubric-images/'+crypto.createHash('sha256').update(bytes).digest('hex')+'.'+kind,bytes};
}
export function extractVisual(q,bank,readAsset,saveAsset){
 if(!q?.sourceKeyFile||q.markingMode!=='manual'||q.options?.length||q.scsa?.optional||q.scsa?.foundation||q.typedAnswers?.fullQuestion||!Number.isInteger(q.marks)||q.marks<1||q.marks>20||!q.html||!q.answerHtml)return null;
 const v=visualSource(q);if(!v)return null;
 const key=visualKeySource(q,v.refs);if(!key||uncertain.test(plain(key.html)))return null;const answer=key.html;
 // Preserve distinct marking-guide images separately, without assuming they match the question.
 const refs=[...v.refs,...key.refs],files=refs.map(x=>rasterBytes(x.src,readAsset));if(files.some(x=>!x)||files.length>12||files.reduce((n,x)=>n+x.bytes.length,0)>8*1024*1024)return null;
 const manifest=files.map((x,i)=>({path:x.path,bytes:x.bytes.length,token:refs[i].token}));const visuals=manifest.slice(0,v.refs.length),keyVisuals=manifest.slice(v.refs.length);
 const base={id:q.id,sourceRevision:sourceRevision(q),version:1,year:q.year,subject:q.subject,bank,sourceKey:q.sourceKeyFile,marks:q.marks,visuals,...(keyVisuals.length?{keyVisuals}:{})};
 const tables=answer.match(/<table\b[^>]*>[\s\S]*?<\/table>/gi)||[];let r=null;
 const accept=(criteria,format)=>{
  if(!criteria||criteria.some(c=>requiresDrawing.test(c.description)||/\b(?:on diagram|on graph|see diagram|see graph|correctly drawn|correctly plotted|correctly labelled|refer to figure|diagram mark)\b/i.test(c.description)))return null;
  return complete(base,q,criteria,format);
 };
 if(tables.length&&tables.length<=10){
  r=accept(holistic(tables,q.marks),'holistic-bands')||accept(methodParts(tables),'method-table')||accept(pointTables(tables),/<math\b/i.test(answer)||/\b(?:calculate|determine|solve|formula|working|equation)\b/i.test(v.prompt)?'method-table':'extended-points');
 }else if(!tables.length){
  r=accept(workedSteps({...q,answerHtml:answer}),'worked-steps');
 }
 if(r)for(const x of files)saveAsset(x.path,x.bytes);
 return r;
}

function reviewReason(q){
 if(!q.sourceKeyFile||!q.answerHtml)return 'Missing source key or source key filename';
 if(q.figures||/<img\b/i.test(q.html)){const v=visualSource(q);if(requiresDrawing.test(q.text)||!v&&requiresDrawing.test(plain(q.html)))return 'Student drawing, graph or labelled response requires teacher review';if(!v)return 'Original visual stimulus or layout unsupported';if(!visualKeySource(q,v.refs))return 'Marking-guide visual or layout unsupported';return 'Visual reference has no complete supported mark allocation'}
 if(disallowedMarkup.test(q.html)||disallowedMarkup.test(q.answerHtml)||missingVisual.test(q.text))return 'Figure, graph or practical response requires dedicated review';
 if(!Number.isInteger(q.marks)||q.marks<1||q.marks>20)return 'Mark total outside pilot limits';
 if(!sourcePrompt(q))return 'Source notation or layout cannot be preserved safely';
 if(uncertain.test(plain(q.answerHtml)))return 'Source key flagged for teacher review';
 return 'No complete explicit mark allocation detected';
}

// Stage 5: preserve answer guides without inventing any per-point marks.
export function allocationDraft(q,bank){
 const base=advancedBase(q,bank);if(!base||requiresDrawing.test(sourcePrompt(q))||requiresDrawing.test(plain(q.answerHtml)))return null;
 const prompt=sourcePrompt(q),guide=sourceText(q.answerHtml,{tables:true});
 if(!guide||guide.length<25||guide.length>12000||guide===prompt||guide===q.text||uncertain.test(guide))return null;
 const text=guide.startsWith(prompt)?guide.slice(prompt.length).trim():guide;
 if(text.length<25||text===q.text||/^(?:answer unavailable|no answer|not provided|see (?:the )?(?:marking key|source|diagram))\b/i.test(text))return null;
 return {...base,title:q.text,scopeTopics:q.topics||[],guide:text,approval:'allocation-required',kind:'unallocated-source-guide'};
}
// Reuse the same reviewed source-to-outcome mapping as adaptive Practice Studio.
export function masteryMapping(record,indexRow,q,scopes,resolve=studioBuilder.scope){
 const id=resolve(indexRow),sourceId=resolve(q),o=scopes.get(id),course=record.year>=11?record.subject+' ATAR':record.subject;
 if(!id||sourceId!==id||!o||o.year!==record.year||o.course!==course||indexRow.id!==record.id||q.id!==record.id||q.year!==record.year||q.subject!==record.subject||q.marks!==record.marks||sourceRevision(q)!==record.sourceRevision)return null;
 return {questionId:record.id,sourceRevision:record.sourceRevision,bank:record.bank,outcomeId:id,course,year:record.year,marks:record.marks};
}
export function build(root){
 const read=p=>fs.readFileSync(path.join(root,p),'utf8'),json=p=>JSON.parse(read(p)),ctx=vm.createContext({});
 vm.runInContext(read('practice-studio-catalog.js'),ctx);
 vm.runInContext(read('learning-vault-assets/progress-2027/scopes.js'),ctx);const masteryScopes=new Map(ctx.LVProgressScopes2027.map(o=>[o.id,o]));const coreCtx=vm.createContext({});for(const p of ['learning-vault-assets/adaptive-2027/physics-bank.js','learning-vault-assets/adaptive-2027/catalog.js'])vm.runInContext(read(p),coreCtx);const coreIDs=new Set([...coreCtx.LVAdaptiveBank2027.outcomes,...coreCtx.LVAdaptiveCatalog2027.entries.flatMap(e=>e.scopes)].map(o=>o.id));for(const id of masteryScopes.keys())if(!coreIDs.has(id))masteryScopes.delete(id);
 const ad='learning-vault-assets/adaptive-2027/studio-banks/',ctx2=vm.createContext({});
 vm.runInContext(read(ad+'index.js'),ctx2);
 const scoreIds=new Set(ctx2.LVAdaptiveStudio2027.courses.flatMap(e=>json(ad+e.file).scopes.flatMap(s=>s.questions.map(q=>q.studio?.id).filter(Boolean))));
 const rows=ctx.PracticeStudioCatalog.indices.flatMap(p=>json(p)),seen=new Set(),byId=new Map(),hashes=new Set(),cache=new Map(),records=[],reviewQueue=[],allocationDrafts=[],masteryMappings=[],stats={source:0,alreadyScored:0,curated:0,extracted:0,needsReview:0,unsupported:0,subjects:{},years:{},formats:{},reviewReasons:{},visual:0,visualKey:0,visualAssets:0,allocationDrafts:0,masteryMapped:0,masteryUnmapped:0};
 const load=bank=>{if(!cache.has(bank)){if(!/^practice-studio-[a-z0-9-]+\.json$/.test(bank))throw Error('Invalid source path');cache.set(bank,new Map(json(bank).map(q=>[q.id,q])))}return cache.get(bank)};
 const imageSet=new Set();const readAsset=src=>fs.readFileSync(path.join(root,src));const saveAsset=(src,bytes)=>{const f=path.join(root,src);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,bytes);imageSet.add(src)};
 const map=(r,m,q)=>{const mapped=masteryMapping(r,m,q,masteryScopes);if(mapped)masteryMappings.push(mapped)};
 const add=(r,q,kind)=>{if(r.visuals)stats.visual++;if(r.keyVisuals?.length)stats.visualKey++;records.push({...r,kind,title:q.text,scopeTopics:q.topics||[],approval:'draft-review-required'});stats[kind]++;const format=r.format||(kind==='curated'?'curated':'explicit-points');stats.formats[format]=(stats.formats[format]||0)+1;stats.subjects[r.subject]=(stats.subjects[r.subject]||0)+1;stats.years[r.year]=(stats.years[r.year]||0)+1};
 // Preserve curated drafts only when their complete frozen key matches. No mark splitting inferred.
 const curatedByID=new Map(curated.map(r=>[r.id,r]));
 for(const m of rows){
  if(!m?.id||seen.has(m.id)||(m.hash&&hashes.has(m.hash)))continue;seen.add(m.id);if(m.hash)hashes.add(m.hash);stats.source++;
  if(scoreIds.has(m.id)){stats.alreadyScored++;continue}
  if(m.markingMode==='automatic'||m.scsa?.optional||m.scsa?.foundation){stats.unsupported++;continue}
  const bank=sourceBank(m);if(!bank){stats.unsupported++;continue}
  const q=load(bank).get(m.id);if(!q||q.id!==m.id||q.year!==m.year||q.subject!==m.subject||q.marks!==m.marks||q.markingMode!=='manual'||(m.sourceKeyFile&&m.sourceKeyFile!==q.sourceKeyFile)){stats.unsupported++;continue}
  const r=curatedByID.get(m.id);
  if(r){if(!validateSource(r,q))throw Error('Curated rubric source changed: '+r.id);add(r,q,'curated');map(r,m,q);continue}
  const draft=extract(q,bank)||extractAdvanced(q,bank)||extractVisual(q,bank,readAsset,saveAsset);
  if(draft){add(draft,q,'extracted');map(draft,m,q)}else{stats.needsReview++;const reason=reviewReason(q);stats.reviewReasons[reason]=(stats.reviewReasons[reason]||0)+1;reviewQueue.push({id:q.id,year:q.year,subject:q.subject,bank,sourceKey:q.sourceKeyFile||null,marks:q.marks,title:String(q.text||'').slice(0,400),reason});if(reason==='No complete explicit mark allocation detected'){const candidate=allocationDraft(q,bank);if(candidate){allocationDrafts.push(candidate);map(candidate,m,q)}}}
 }
 for(const r of curated){if(!seen.has(r.id))throw Error('Curated rubric not found in Practice Studio index: '+r.id)}
 stats.masteryMapped=masteryMappings.length;stats.masteryUnmapped=records.length+allocationDrafts.length-masteryMappings.length;stats.allocationDrafts=allocationDrafts.length;stats.visualAssets=imageSet.size;records.sort((a,b)=>a.year-b.year||a.subject.localeCompare(b.subject)||a.id.localeCompare(b.id));
 const out=path.join(root,'learning-vault-assets/ai-marking-2027/rubric-bank.json');
 fs.writeFileSync(out,JSON.stringify({version:1,stats,records,reviewQueue,allocationDrafts,masteryMappings}));
 console.log('AI marking rubric audit:',JSON.stringify(stats));return {stats,records};
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url)build(path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'));
