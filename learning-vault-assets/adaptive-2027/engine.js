/* Separate, local-only adaptive diagnostic evidence. Never writes mastery data. */
(function(G){
'use strict';
if(typeof module==='object'&&module.exports&&typeof require==='function')require('./structured-checker.js');
const Structured=()=>G.LVAdaptiveStructured2027;
const labels=['','Foundation','Developing','Curriculum level','Advanced','Extension'];
const initial=G.LVAdaptiveBank2027;
const source={...initial,outcomes:[...initial.outcomes],bank:{...initial.bank}}, byId=new Map(source.outcomes.map(o=>[o.id,o]));
const all=new Map(Object.values(source.bank).flat(2).map(q=>[q.id,q]));
const key=uid=>'lv-adaptive-2027:v1:'+encodeURIComponent(uid);
const empty=()=>({version:1,exposure:{},active:{},reports:{},targeted:{active:{},reports:{}}});
function read(storage,uid){if(!uid)throw Error('Sign in first.');const raw=storage.getItem(key(uid));if(!raw)return empty();const s=JSON.parse(raw);if(s.version!==1||!s.exposure||!s.active||!s.reports)throw Error('Adaptive data is unavailable in this browser.');if(!s.targeted)s.targeted={active:{},reports:{}};if(!s.targeted.active||!s.targeted.reports)throw Error('Targeted practice data is unavailable in this browser.');return s}
function write(storage,uid,s){storage.setItem(key(uid),JSON.stringify(s))}
function shuffle(a,rand){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.max(0,Math.min(.999999999,rand()))*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function branch(level,correct){return Math.max(1,Math.min(5,level+(correct===3?1:correct<=1?-1:0)))}
const isNumber=raw=>(typeof raw==='string'||typeof raw==='number')&&/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(String(raw).trim())&&Number.isFinite(Number(raw));
function validate(q,raw){
 if(q.type==='structured')return !!Structured()?.validResponse(q.fields,raw);
 if(q.type==='multi-number')return Array.isArray(raw)&&raw.length===q.fields.length&&raw.every(isNumber);
 if(typeof raw!=='string'&&typeof raw!=='number')return false;
 const t=String(raw).trim();return q.type==='choice'?/^(0|[1-9]\d*)$/.test(t)&&Number(t)<q.options.length:isNumber(raw)
}
function mark(q,raw){if(!validate(q,raw))return false;if(q.type==='structured')return Structured().mark(q.fields,raw);if(q.type==='multi-number')return q.fields.every((f,i)=>Math.abs(Number(raw[i])-f.answer)<=f.tolerance);return q.type==='choice'?Number(raw)===q.answer:Math.abs(Number(raw)-q.answer)<=q.tolerance}
function valueFor(q,raw,order){return q.type==='choice'?order[Number(raw)]:q.type==='structured'?raw.map(x=>x.trim()):q.type==='multi-number'?raw.map(Number):Number(raw)}
function answerText(q,value){if(q.type==='choice')return q.options[value];if(q.type==='multi-number'||q.type==='structured')return q.fields.map((f,i)=>f.label+': '+value[i]).join('; ');return q.studio?q.unit+': '+value:value+' '+q.unit}
function display(q,order){return {id:q.id,prompt:q.prompt,type:q.type,unit:q.unit,level:q.level,skill:q.skill,images:q.images,tables:q.tables,fields:q.type==='structured'?Structured().publicFields(q.fields):q.type==='multi-number'?q.fields.map(f=>({label:f.label})):undefined,options:q.type==='choice'?order.map(i=>q.options[i]):undefined}}
function feedback(q,i,level){return {...i,level,prompt:q.prompt,skill:q.skill,images:q.images,tables:q.tables,answerText:answerText(q,i.answer),expected:answerText(q,q.type==='structured'?Structured().correctValues(q.fields):q.type==='multi-number'?q.fields.map(f=>f.answer):q.answer),why:q.why}}
function select(model,id,level,attempt,rand){
 const existing=new Set(attempt.stages.flatMap(s=>s.ids)),pool=shuffle(source.bank[id][level-1],rand).filter(q=>!existing.has(q.id)),picked=[],families=new Set(),prior=new Set(attempt.stages.flatMap(s=>s.ids.flatMap(q=>all.get(q)?.coverage||[]))),used=new Set();
 const overlap=(q,set)=>(q.coverage||[]).filter(x=>set.has(x)).length;
 while(picked.length<3){
  if(!pool.length)throw Error('Not enough different questions for this testlet.');
  // Prioritize unexposed items, then diversify problem structures.
  pool.sort((a,b)=>Number(!!model.exposure[a.id])-Number(!!model.exposure[b.id])+0||overlap(a,used)-overlap(b,used)||overlap(a,prior)-overlap(b,prior)||Number(families.has(a.family))-Number(families.has(b.family))||Number(model.exposure[a.id]||0)-Number(model.exposure[b.id]||0));
  const q=pool.shift();picked.push(q);families.add(q.family);for(const base of q.coverage||[])used.add(base);
 }
 const seen=picked.map(q=>!!model.exposure[q.id]);
 for(const q of picked)model.exposure[q.id]=(model.exposure[q.id]||0)+1;
 // Store shuffled display order, so reload does not change an answer's meaning.
 const order={};
 for(const q of picked)if(q.type==='choice')order[q.id]=q.fixedOrder?q.options.map((_,i)=>i):shuffle(q.options.map((_,i)=>i),rand);
 return {level,ids:picked.map(q=>q.id),seen,order};
}
function start(storage,uid,id,rand=Math.random,now=Date.now()){
 if(!byId.has(id))throw Error('This topic is not available for your course.');
 const model=read(storage,uid);if(model.active[id])return model.active[id];if(model.targeted.active[id])throw Error('Finish or discard your targeted practice before starting another assessment for this scope.');
 const attempt={id,started:now,stages:[]};
 attempt.stages.push(select(model,id,3,attempt,rand));model.active[id]=attempt;write(storage,uid,model);return attempt
}
function questions(attempt){
 const s=attempt.stages.at(-1);if(!s||s.items)return [];
 return s.ids.map(id=>{const q=all.get(id);return display(q,s.order[id])})
}
function report(attempt,now){
 const stages=attempt.stages.map(s=>({level:s.level,correct:s.items.filter(i=>i.correct).length,items:s.items}));
 const items=stages.flatMap(s=>s.items.map(i=>({...i,level:s.level}))),correct=items.filter(i=>i.correct).length;
 let points=0,maxPoints=0;const skills={};
 for(const i of items){maxPoints+=i.level;if(i.correct)points+=i.level;const name=all.get(i.id).skill;const k=skills[name]??={correct:0,total:0};k.total++;if(i.correct)k.correct++}
 const demonstrated=stages.filter(s=>s.correct>=2).map(s=>s.level);
 return {id:attempt.id,started:attempt.started,completed:now,stages,correct,total:items.length,points,maxPoints,highest:demonstrated.length?Math.max(...demonstrated):null,repeatCount:items.filter(i=>i.seen).length,skills};
}
function submit(storage,uid,id,attemptStarted,index,answers,rand=Math.random,now=Date.now()){
 const model=read(storage,uid),attempt=model.active[id];
 if(!attempt||attempt.started!==attemptStarted||attempt.stages.length-1!==index)throw Error('This testlet has changed. Reopen your assessment.');
 const stage=attempt.stages[index];if(stage.items)throw Error('This testlet was already submitted.');
 stage.items=stage.ids.map((qid,i)=>{
  const q=all.get(qid),raw=answers[qid];if(!validate(q,raw))throw Error('Please enter a valid answer for every question.');
  const value=valueFor(q,raw,stage.order[qid]);
  return {id:qid,answer:value,correct:mark(q,value),seen:stage.seen[i]};
 });
 if(attempt.stages.length<3){attempt.stages.push(select(model,id,branch(stage.level,stage.items.filter(i=>i.correct).length),attempt,rand));write(storage,uid,model);return {done:false,attempt}}
 const result=report(attempt,now);delete model.active[id];model.reports[id]=[result,...(model.reports[id]||[])].slice(0,5);write(storage,uid,model);return {done:true,report:result};
}
function review(result){
 return result.stages.flatMap(s=>s.items.map(i=>{const q=all.get(i.id);return feedback(q,i,s.level)}))
}
function registerPractice(bundle,entry){
 const assert=(ok)=>{if(!ok)throw Error('The practice bank is incomplete or out of date. Refresh and try again.')};
 assert(bundle?.version===1&&bundle.year===entry.year&&bundle.course===entry.course&&Array.isArray(bundle.scopes)&&bundle.scopes.length===entry.scopes.length);
 const expected=new Map(entry.scopes.map(m=>[m.id,m])),built=[];
 const exists=entry.scopes.filter(m=>byId.has(m.id));
 if(exists.length){assert(exists.length===entry.scopes.length&&exists.every(m=>byId.get(m.id).course===entry.course&&byId.get(m.id).year===entry.year));return;}
 for(const {meta,items,levels} of bundle.scopes){
  const m=expected.get(meta.id);assert(m&&meta.year===entry.year&&meta.course===entry.course&&meta.strand===m.strand);expected.delete(meta.id);
  assert(Array.isArray(items)&&Array.isArray(levels)&&levels.length===5&&levels.every((l,i)=>l.length===[3,9,9,9,3][i]));
  const readBase=(i)=>{assert(Number.isInteger(i)&&i>=0&&i<items.length);const b=items[i];assert(Array.isArray(b));if(b[0]==='number'){assert(b.length===8&&Number.isFinite(b[3])&&Number.isFinite(b[6])&&b[6]>=0&&[1,2,4,5,7].every(j=>typeof b[j]==='string'&&b[j].trim()));}else{assert(b.length===7&&b.every(x=>typeof x==='string'&&x.trim())&&new Set(b.slice(2,5)).size===3);}return b;};
  const pool=levels.map((recipes,l)=>recipes.map((r,i)=>{
   assert(Array.isArray(r)&&(r.length===1||r.length===3));const b=readBase(r[0]),id=meta.id+'-l'+(l+1)+'-q'+(i+1),base={id,level:l+1,coverage:[meta.id+':base'+r[0]]};
   if(r.length===1){
    if(b[0]==='number')return {...base,type:'number',skill:b[1],prompt:b[2],answer:b[3],unit:b[4],why:b[5],tolerance:b[6],family:b[7]};
    return {...base,type:'choice',skill:b[0],prompt:b[1],options:b.slice(2,5),answer:0,why:b[5],family:b[6]};
   }
   const c=readBase(r[1]),seed=r[2];assert(r[0]!==r[1]&&b[0]!=='number'&&c[0]!=='number'&&Number.isInteger(seed)&&seed>=0&&seed<8);
   const a=seed&1,d=(seed>>1)&1,w=3+((seed>>2)&1),optsA=[b[2],b[w]],optsB=[c[2],c[w]];
   if(a)optsA.reverse();if(d)optsB.reverse();
   return {...base,coverage:[...base.coverage,meta.id+':base'+r[1]],type:'choice',skill:b[0]+' + '+c[0],family:b[0]+' + '+c[0],prompt:'Case A: '+b[1]+'\nA1. '+optsA[0]+'\nA2. '+optsA[1]+'\n\nCase B: '+c[1]+'\nB1. '+optsB[0]+'\nB2. '+optsB[1]+'\n\nSelect the pair of responses that are both correct.',options:['A1 + B1','A1 + B2','A2 + B1','A2 + B2'],answer:a*2+d,why:'Case A: '+b[2]+' — '+b[5]+'\n\nCase B: '+c[2]+' — '+c[5]};
  }));
  built.push([{...m,mode:'practice',objective:m.strand+' · formative strand review'},pool]);
 }
 assert(expected.size===0);
 for(const [m,pool] of built){source.outcomes.push(m);source.bank[m.id]=pool;byId.set(m.id,m);for(const q of pool.flat())all.set(q.id,q);}
}
// Practice Studio imports add questions to existing tiers, never change legacy IDs.
const studioRegistered=new Set();
function registerStudio(bundle,entry){
 const assert=ok=>{if(!ok)throw Error('Practice Studio questions are incomplete or out of date. Refresh and try again.')};
 const tag=entry.year+'|'+entry.course;
 assert(bundle?.version===1&&bundle.year===entry.year&&bundle.course===entry.course&&Array.isArray(bundle.scopes));
 if(studioRegistered.has(tag))return;
 const pending=[],ids=new Set(),scopes=new Set();let count=0;
 const nonempty=x=>typeof x==='string'&&x.trim().length>0;
 for(const s of bundle.scopes){
  const meta=byId.get(s.id);assert(meta&&meta.year===entry.year&&meta.course===entry.course&&!scopes.has(s.id)&&Array.isArray(s.questions)&&Number.isInteger(s.companion)&&s.companion>=0);scopes.add(s.id);
  for(const q of s.questions){
   assert(q&&/^studio-[a-f0-9]{24}$/.test(q.id)&&!all.has(q.id)&&!ids.has(q.id)&&[2,3,4].includes(q.level)&&['choice','number','multi-number','structured'].includes(q.type));
   assert([q.prompt,q.why,q.skill,q.family,q.studio?.id,q.studio?.difficulty].every(nonempty)&&Array.isArray(q.coverage)&&q.coverage.length>=1&&q.coverage.length<=5&&q.coverage.every(nonempty));
   const raster=/^(?:learning-vault-assets\/adaptive-2027\/studio-banks\/images\/[a-f0-9]{64}\.(?:png|jpeg|webp|gif)$|assets\/(?:human-biology|physics|chemistry|practice-mathematics|labelling)\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+\.(?:png|jpe?g|webp|gif)$)/i;
   assert(q.images===undefined||Array.isArray(q.images)&&q.images.length>=1&&q.images.length<=4&&q.images.every(x=>typeof x==='string'&&raster.test(x)&&!x.includes('..')));
   assert(q.tables===undefined||Array.isArray(q.tables)&&q.tables.length>=1&&q.tables.length<=2&&q.tables.every(t=>typeof t.header==='boolean'&&Array.isArray(t.rows)&&t.rows.length>=2&&t.rows.length<=30&&Array.isArray(t.rows[0])&&t.rows[0].length>=1&&t.rows[0].length<=12&&t.rows.every(r=>Array.isArray(r)&&r.length===t.rows[0].length&&r.every(v=>typeof v==='string'&&v.length<=350))));
   const numberField=f=>nonempty(f?.label)&&Number.isFinite(f.answer)&&Number.isFinite(f.tolerance)&&f.tolerance>=0;
   if(q.type==='choice')assert(q.fixedOrder===true&&Array.isArray(q.options)&&q.options.length>=2&&q.options.length<=8&&q.options.every(nonempty)&&new Set(q.options).size===q.options.length&&Number.isInteger(q.answer)&&q.answer>=0&&q.answer<q.options.length);
   else if(q.type==='number')assert(numberField({label:q.unit,answer:q.answer,tolerance:q.tolerance}));
   else if(q.type==='structured')assert(Structured()?.validFields(q.fields));
   else assert(Array.isArray(q.fields)&&q.fields.length>=2&&q.fields.length<=6&&q.fields.every(numberField)&&new Set(q.fields.map(f=>f.label)).size===q.fields.length);
   ids.add(q.id);pending.push([s.id,q]);count++;
  }
 }
 assert(count===entry.count);
 for(const [id,q] of pending){source.bank[id][q.level-1].push(q);all.set(q.id,q)}
 studioRegistered.add(tag);
}
function studioCount(id){return G.LVAdaptiveStudio2027?.counts?.[id]||{scored:0,companion:0}}
function studioEntry(year,course){return G.LVAdaptiveStudio2027?.courses?.find(e=>e.year===year&&e.course===course)}
// Five-question formative practice. Shares exposure with adaptive tests, never their scores or independent mastery records.
function focusSkills(model,id){
 const a=model.reports[id]?.[0],t=model.targeted.reports[id]?.[0],r=t&&(!a||t.completed>a.completed)?t:a;
 return Object.entries(r?.skills||{}).filter(([name,v])=>typeof name==='string'&&Number.isInteger(v?.total)&&Number.isInteger(v.correct)&&v.total>v.correct&&v.correct>=0).sort((a,b)=>(b[1].total-b[1].correct)-(a[1].total-a[1].correct)||a[1].correct/a[1].total-b[1].correct/b[1].total).slice(0,4).map(([name])=>name);
}
function targetMatch(q,focus){
 if(focus.includes(q.skill))return 2;const parts=String(q.skill).split(' + ');return focus.some(s=>s.split(' + ').some(x=>parts.includes(x)))?1:0
}
function startTargeted(storage,uid,id,rand=Math.random,now=Date.now()){
 if(!byId.has(id))throw Error('This topic is not available for your course.');
 const m=read(storage,uid);if(m.active[id])throw Error('Complete the in-progress adaptive assessment first.');if(m.targeted.active[id])return m.targeted.active[id];
 const focus=focusSkills(m,id),a=m.reports[id]?.[0],old=m.targeted.reports[id]?.[0];const wanted=Math.max(1,Math.min(4,a?(a.highest||1):2));
 const pool=shuffle(source.bank[id].flat(),rand),picked=[],used=new Set(),families=new Set();
 const prior=new Set(old?.items?.map(x=>x.id)||[]),overlap=q=>(q.coverage||[]).filter(x=>used.has(x)).length;
 while(picked.length<5){
  if(!pool.length)throw Error('Insufficient practice questions.');
  pool.sort((x,y)=>Number(targetMatch(y,focus)>0)-Number(targetMatch(x,focus)>0)||Number(!!m.exposure[x.id])-Number(!!m.exposure[y.id])||overlap(x)-overlap(y)||Math.abs(x.level-wanted)-Math.abs(y.level-wanted)||targetMatch(y,focus)-targetMatch(x,focus)||Number(prior.has(x.id))-Number(prior.has(y.id))||Number(families.has(x.family))-Number(families.has(y.family))||Number(m.exposure[x.id]||0)-Number(m.exposure[y.id]||0));
  const q=pool.shift();picked.push(q);families.add(q.family);for(const c of q.coverage||[])used.add(c)
 }
 const seen=picked.map(q=>!!m.exposure[q.id]),order={};for(const q of picked){m.exposure[q.id]=(m.exposure[q.id]||0)+1;if(q.type==='choice')order[q.id]=q.fixedOrder?q.options.map((_,i)=>i):shuffle(q.options.map((_,i)=>i),rand)}
 const attempt={id,started:now,ids:picked.map(q=>q.id),seen,order,focus,targetedCount:picked.filter(q=>targetMatch(q,focus)>0).length};m.targeted.active[id]=attempt;write(storage,uid,m);return attempt
}
function targetedQuestions(a){return a.ids.map(id=>{const q=all.get(id);if(!q)throw Error('Practice question unavailable.');return display(q,a.order[id])})}
function submitTargeted(storage,uid,id,started,answers,now=Date.now()){
 const m=read(storage,uid),a=m.targeted.active[id];if(!a||a.started!==started||m.active[id])throw Error('Practice has changed. Reopen it.');
 const items=a.ids.map((qid,i)=>{const q=all.get(qid),raw=answers[qid];if(!validate(q,raw))throw Error('Enter a valid answer for every question.');const value=valueFor(q,raw,a.order[qid]);return {id:qid,answer:value,correct:mark(q,value),seen:a.seen[i]}});
 const skills={};for(const item of items){const k=skills[all.get(item.id).skill]??={correct:0,total:0};k.total++;if(item.correct)k.correct++}
 const result={id,started,completed:now,items,correct:items.filter(i=>i.correct).length,total:items.length,repeatCount:items.filter(i=>i.seen).length,focus:[...a.focus],targetedCount:a.targetedCount,skills};
 delete m.targeted.active[id];m.targeted.reports[id]=[result,...(m.targeted.reports[id]||[])].slice(0,5);write(storage,uid,m);return result
}
function discardTargeted(storage,uid,id,started){const m=read(storage,uid),a=m.targeted.active[id];if(!a||a.started!==started)return false;delete m.targeted.active[id];write(storage,uid,m);return true}
function targetedReview(r){return r.items.map(i=>{const q=all.get(i.id);return feedback(q,i,q.level)})}
G.LVAdaptive2027={startTargeted,targetedQuestions,submitTargeted,discardTargeted,targetedReview,registerPractice,registerStudio,studioCount,studioEntry,labels,source,byId,key,read,start,questions,submit,review,branch,validate,mark};
})(globalThis);
