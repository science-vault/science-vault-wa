// Build review-only rubric candidates. No student data, API, or paid calls.
import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {rubrics as curated} from '../learning-vault-assets/ai-marking-2027/pilot-rubrics.mjs';
import {sourceBank,sourceRevision,validateSource} from '../learning-vault-assets/ai-marking-2027/core.mjs';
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
export function build(root){
 const read=p=>fs.readFileSync(path.join(root,p),'utf8'),json=p=>JSON.parse(read(p)),ctx=vm.createContext({});
 vm.runInContext(read('practice-studio-catalog.js'),ctx);
 const ad='learning-vault-assets/adaptive-2027/studio-banks/',ctx2=vm.createContext({});
 vm.runInContext(read(ad+'index.js'),ctx2);
 const scoreIds=new Set(ctx2.LVAdaptiveStudio2027.courses.flatMap(e=>json(ad+e.file).scopes.flatMap(s=>s.questions.map(q=>q.studio?.id).filter(Boolean))));
 const rows=ctx.PracticeStudioCatalog.indices.flatMap(p=>json(p)),seen=new Set(),byId=new Map(),hashes=new Set(),cache=new Map(),records=[],stats={source:0,alreadyScored:0,curated:0,extracted:0,needsReview:0,unsupported:0,subjects:{},years:{}};
 const load=bank=>{if(!cache.has(bank)){if(!/^practice-studio-[a-z0-9-]+\.json$/.test(bank))throw Error('Invalid source path');cache.set(bank,new Map(json(bank).map(q=>[q.id,q])))}return cache.get(bank)};
 const add=(r,q,kind)=>{records.push({...r,kind,title:q.text,scopeTopics:q.topics||[],approval:'draft-review-required'});stats[kind]++;stats.subjects[r.subject]=(stats.subjects[r.subject]||0)+1;stats.years[r.year]=(stats.years[r.year]||0)+1};
 // Preserve curated drafts only when their complete frozen key matches. No mark splitting inferred.
 const curatedByID=new Map(curated.map(r=>[r.id,r]));
 for(const m of rows){
  if(!m?.id||seen.has(m.id)||(m.hash&&hashes.has(m.hash)))continue;seen.add(m.id);if(m.hash)hashes.add(m.hash);stats.source++;
  if(scoreIds.has(m.id)){stats.alreadyScored++;continue}
  if(m.markingMode==='automatic'||m.scsa?.optional||m.scsa?.foundation){stats.unsupported++;continue}
  const bank=sourceBank(m);if(!bank){stats.unsupported++;continue}
  const q=load(bank).get(m.id);if(!q||q.id!==m.id||q.year!==m.year||q.subject!==m.subject||q.marks!==m.marks||q.markingMode!=='manual'||(m.sourceKeyFile&&m.sourceKeyFile!==q.sourceKeyFile)){stats.unsupported++;continue}
  const r=curatedByID.get(m.id);
  if(r){if(!validateSource(r,q))throw Error('Curated rubric source changed: '+r.id);add(r,q,'curated');continue}
  const draft=extract(q,bank);
  if(draft)add(draft,q,'extracted');else stats.needsReview++;
 }
 for(const r of curated){if(!seen.has(r.id))throw Error('Curated rubric not found in Practice Studio index: '+r.id)}
 records.sort((a,b)=>a.year-b.year||a.subject.localeCompare(b.subject)||a.id.localeCompare(b.id));
 const out=path.join(root,'learning-vault-assets/ai-marking-2027/rubric-bank.json');
 fs.writeFileSync(out,JSON.stringify({version:1,stats,records}));
 console.log('AI marking rubric audit:',JSON.stringify(stats));return {stats,records};
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url)build(path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'));
