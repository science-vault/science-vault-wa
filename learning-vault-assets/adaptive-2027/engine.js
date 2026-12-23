/* Separate, local-only adaptive diagnostic evidence. Never writes mastery data. */
(function(G){
'use strict';
const labels=['','Foundation','Developing','Curriculum level','Advanced','Extension'];
const source=G.LVAdaptiveBank2027, byId=new Map(source.outcomes.map(o=>[o.id,o]));
const all=new Map(Object.values(source.bank).flat(2).map(q=>[q.id,q]));
const key=uid=>'lv-adaptive-2027:v1:'+encodeURIComponent(uid);
const empty=()=>({version:1,exposure:{},active:{},reports:{}});
function read(storage,uid){if(!uid)throw Error('Sign in first.');const raw=storage.getItem(key(uid));if(!raw)return empty();const s=JSON.parse(raw);if(s.version!==1||!s.exposure||!s.active||!s.reports)throw Error('Adaptive data is unavailable in this browser.');return s}
function write(storage,uid,s){storage.setItem(key(uid),JSON.stringify(s))}
function shuffle(a,rand){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.max(0,Math.min(.999999999,rand()))*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function branch(level,correct){return Math.max(1,Math.min(5,level+(correct===3?1:correct<=1?-1:0)))}
function validate(q,raw){if(typeof raw!=='string'&&typeof raw!=='number')return false;const t=String(raw).trim();if(q.type==='choice')return /^(0|1|2)$/.test(t)&&Number(t)<q.options.length;return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(t)&&Number.isFinite(Number(t))}
function mark(q,raw){if(!validate(q,raw))return false;return q.type==='choice'?Number(raw)===q.answer:Math.abs(Number(raw)-q.answer)<=q.tolerance}
function select(model,id,level,attempt,rand){
 const existing=new Set(attempt.stages.flatMap(s=>s.ids)),pool=shuffle(source.bank[id][level-1],rand).filter(q=>!existing.has(q.id)),picked=[],families=new Set();
 while(picked.length<3){
  if(!pool.length)throw Error('Not enough different questions for this testlet.');
  // Prioritize unexposed items, then diversify problem structures.
  pool.sort((a,b)=>Number(!!model.exposure[a.id])-Number(!!model.exposure[b.id])+0||Number(families.has(a.family))-Number(families.has(b.family))||Number(model.exposure[a.id]||0)-Number(model.exposure[b.id]||0));
  const q=pool.shift();picked.push(q);families.add(q.family);
 }
 const seen=picked.map(q=>!!model.exposure[q.id]);
 for(const q of picked)model.exposure[q.id]=(model.exposure[q.id]||0)+1;
 // Store shuffled display order, so reload does not change an answer's meaning.
 const order={};
 for(const q of picked)if(q.type==='choice')order[q.id]=shuffle(q.options.map((_,i)=>i),rand);
 return {level,ids:picked.map(q=>q.id),seen,order};
}
function start(storage,uid,id,rand=Math.random,now=Date.now()){
 if(!byId.has(id))throw Error('This topic is not available in the pilot.');
 const model=read(storage,uid);if(model.active[id])return model.active[id];
 const attempt={id,started:now,stages:[]};
 attempt.stages.push(select(model,id,3,attempt,rand));model.active[id]=attempt;write(storage,uid,model);return attempt
}
function questions(attempt){
 const s=attempt.stages.at(-1);if(!s||s.items)return [];
 return s.ids.map(id=>{const q=all.get(id);return {id:q.id,prompt:q.prompt,type:q.type,unit:q.unit,options:q.type==='choice'?s.order[id].map(i=>q.options[i]):undefined}})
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
  const value=q.type==='choice'?stage.order[qid][Number(raw)]:Number(raw);
  return {id:qid,answer:value,correct:mark(q,value),seen:stage.seen[i]};
 });
 if(attempt.stages.length<3){attempt.stages.push(select(model,id,branch(stage.level,stage.items.filter(i=>i.correct).length),attempt,rand));write(storage,uid,model);return {done:false,attempt}}
 const result=report(attempt,now);delete model.active[id];model.reports[id]=[result,...(model.reports[id]||[])].slice(0,5);write(storage,uid,model);return {done:true,report:result};
}
function review(result){
 return result.stages.flatMap(s=>s.items.map(i=>{const q=all.get(i.id);return {...i,level:s.level,prompt:q.prompt,skill:q.skill,answerText:q.type==='choice'?q.options[i.answer]:i.answer+' '+q.unit,expected:q.type==='choice'?q.options[q.answer]:q.answer+' '+q.unit,why:q.why}}))
}
G.LVAdaptive2027={labels,source,byId,key,read,start,questions,submit,review,branch,validate,mark};
})(globalThis);
