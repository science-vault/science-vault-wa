/* Shared, account-scoped independent core checks. Physics retains its earlier compatible system. */
(function(W){
'use strict';
const rows=W.CourseOutcomeMap2027||[], index=new Map(rows.map(o=>[o.id,o])),bankByYear=new Map(),PREFIX='lv-course-outcomes-v1:',DAY=86400000;
let uid=null,member=null,canStudy=()=>false;
function setAccess(a,predicate){
 const valid=a?.ready&&!a.error&&a.user&&a.member?.role==='student'&&a.member.status==='active'&&typeof predicate==='function';
 uid=valid?String(a.user.uid):null;member=valid?a.member:null;canStudy=valid?predicate:()=>false;return uid
}
function allowed(o,owner=uid){return !!o&&!!owner&&owner===uid&&!!member&&Number(member.yearGroup)===o.year&&canStudy(member,o.course,o.year,false)}
const list=()=>rows.filter(o=>allowed(o)),get=id=>index.get(id),blank=()=>({version:1,checks:{}});
function load(owner=uid){if(!owner||owner!==uid)return blank();try{const v=JSON.parse(W.localStorage.getItem(PREFIX+owner));return v?.version===1&&v.checks&&typeof v.checks==='object'?v:blank()}catch{return blank()}}
function save(v,owner){if(!owner||owner!==uid)return false;try{W.localStorage.setItem(PREFIX+owner,JSON.stringify(v));return true}catch{return false}}
function registerBank(year,bank){
 const expected=rows.filter(o=>o.year===Number(year));if(!expected.length||!bank||Object.keys(bank).length!==expected.length)return false;
 const ids=new Set();
 for(const o of expected){const qs=bank[o.id];if(!Array.isArray(qs)||qs.map(q=>q.stage+':'+q.level).join(',')!=='initial:K,initial:K,initial:A,initial:A,initial:T,followup:A,followup:T')return false;
  for(const q of qs){if(typeof q.id!=='string'||ids.has(q.id)||!q.prompt||!q.why||!['number','choice'].includes(q.type))return false;ids.add(q.id);
   if(q.type==='number'){if(!Number.isFinite(q.answer)||!Number.isFinite(q.tolerance)||q.tolerance<0)return false}else if(!Array.isArray(q.options)||q.options.length<3||new Set(q.options).size!==q.options.length||!Number.isInteger(q.answer)||q.answer<0||q.answer>=q.options.length)return false
  }
 }
 bankByYear.set(Number(year),bank);return true
}
function questions(id,phase){const o=get(id);if(!allowed(o))return [];return (bankByYear.get(o.year)?.[id]||[]).filter(q=>q.stage===phase)}
function stage(id,model=load(),now=Date.now()){
 const o=get(id);if(!allowed(o))return 'unavailable';const r=model.checks[id]||{};
 if(!r.initial)return 'initial';if(!r.initial.pass)return 'review';if(r.followup)return r.followup.pass?'secure':'review';
 return now-r.initial.time>=DAY?'followup':'waiting'
}
function parseNumber(v){const s=String(v??'').trim().replace(/−/g,'-');return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)?Number(s):NaN}
function correct(q,v){if(v==null||String(v).trim()==='')return false;if(q.type==='choice')return String(q.answer)===String(v);const value=parseNumber(v);return Number.isFinite(value)&&Math.abs(value-q.answer)<=Math.max(q.tolerance,Math.abs(q.answer)*1e-12)}
function evaluate(id,phase,answers){
 const qs=questions(id,phase);if(qs.length!==(phase==='initial'?5:phase==='followup'?2:-1)||!answers||qs.some(q=>q.type==='number'?!Number.isFinite(parseNumber(answers[q.id])):!q.options.some((_,i)=>String(i)===String(answers[q.id]))))return null;
 const items=qs.map(q=>({id:q.id,level:q.level,correct:correct(q,answers[q.id])})),earned=items.filter(q=>q.correct).length;
 const pass=phase==='initial'?earned>=4&&['K','A','T'].every(l=>items.some(q=>q.level===l&&q.correct)):earned===2;return {earned,max:items.length,pass,items}
}
function submit(id,phase,answers,owner=uid,now=Date.now()){
 if(!allowed(get(id),owner))return null;const model=load(owner);if(stage(id,model,now)!==phase||!['initial','followup'].includes(phase))return null;
 const scored=evaluate(id,phase,answers);if(!scored)return null;const record={...scored,time:now};model.checks[id]={...(model.checks[id]||{}),[phase]:record};
 if(!save(model,owner))return {...record,saved:false};try{W.dispatchEvent?.(new W.CustomEvent('vault-course-outcomes-updated'))}catch{}return {...record,saved:true}
}
W.CourseOutcome2027={rows,get,list,allowed,load,stage,registerBank,questions,correct,evaluate,submit,setAccess,account:()=>uid,year:()=>Number(member?.yearGroup),DAY};
})(window);
