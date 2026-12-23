/* Formative evidence, not an authenticated or invigilated examination. */
(function(W,D){
'use strict';
const M=W.LessonMastery2027, map=W.PhysicsOutcomeMap2027;
if(!M||!map)return;
const DAY=86400000,PREFIX='lv-physics-outcomes-v1:',COURSE='Physics ATAR',get=id=>map.outcomes.find(o=>o.id===id), bank=id=>W.PhysicsOutcomeBank2027?.[id]||[];
const blank=()=>({version:1,checks:{},practice:{}});
function allowed(year,uid=M.account()){
 const m=M.member();return !!uid&&uid===M.account()&&m?.role==='student'&&m.status==='active'&&Number(m.yearGroup)===Number(year)&&m.subjects?.some(s=>String(s).trim().toLowerCase()===COURSE.toLowerCase()&&m.permissions?.['subject:'+s]!==false)
}
function load(uid=M.account()){
 if(!uid||uid!==M.account()||!allowed(M.member()?.yearGroup,uid))return blank();
 try{const v=JSON.parse(W.localStorage.getItem(PREFIX+uid));return v?.version===1&&v.checks&&v.practice?v:blank()}catch{return blank()}
}
function save(model,uid=M.account()){
 if(!allowed(M.member()?.yearGroup,uid))return false;
 try{W.localStorage.setItem(PREFIX+uid,JSON.stringify(model));return true}catch{return false}
}
function stage(id,model=load(),now=Date.now()){
 const o=get(id);if(!o||!allowed(o.year))return 'unavailable';
 const r=model.checks[id]||{};
 if(!r.initial)return 'initial';
 if(!r.initial.pass)return 'review';
 if(r.followup)return r.followup.pass?'secure':'review';
 return now-r.initial.time>=DAY?'followup':'waiting'
}
function questions(id,phase){return bank(id).filter(q=>q.stage===phase)}
function correct(q,value){
 if(value==null||String(value).trim()==='')return false;
 if(q.type==='choice')return String(q.answer)===String(value);
 const v=Number(value);
 return Number.isFinite(v)&&Math.abs(v-q.answer)<=q.tolerance
}
function evaluate(id,phase,answers){
 const list=questions(id,phase);
 if(list.length!==(phase==='initial'?5:phase==='followup'?2:-1)||list.some(q=>answers[q.id]==null||String(answers[q.id]).trim()===''||(q.type==='number'&&!Number.isFinite(Number(answers[q.id])))||(q.type==='choice'&&!q.options.some((_,i)=>String(i)===String(answers[q.id])))))return null;
 const items=list.map(q=>({id:q.id,level:q.level,correct:correct(q,answers[q.id])}));
 const earned=items.filter(q=>q.correct).length;
 const pass=phase==='initial'?earned>=4&&['K','A','T'].every(l=>items.some(q=>q.level===l&&q.correct)):earned===2;
 return {earned,max:items.length,pass,items}
}
function submit(id,phase,answers,uid=M.account(),now=Date.now()){
 const o=get(id);if(!o||!allowed(o.year,uid))return null;
 const model=load(uid);
 if(stage(id,model,now)!==phase||!['initial','followup'].includes(phase))return null;
 const result=evaluate(id,phase,answers);if(!result)return null;
 const record={...result,time:now};
 model.checks[id]={...(model.checks[id]||{}),[phase]:record};
 if(!save(model,uid))return {...record,saved:false};
 try{W.dispatchEvent?.(new W.CustomEvent('vault-physics-outcomes-updated'))}catch{}
 return {...record,saved:true}
}
function links(id){return Object.values(map.lessons).filter(l=>l.outcomes.includes(id)).sort((a,b)=>Number(a.mode!=='teach')-Number(b.mode!=='teach'))}
function recordLessonEvidence(x,items,results,uid,now){
 if(x?.course!==COURSE||!allowed(x.year,uid))return false;
 const l=map.lessons[x.id],source=W.PhysicsMasteryBank2027?.topics;if(!l||!source||l.year!==x.year)return false;
 const lookup={};
 for(const key of l.keys){
  for(const o of map.outcomes.filter(o=>o.year===l.year&&o.keys.includes(key))){
   if(l.year===11&&key==='refraction')continue; // existing optics items are not evidence of a mechanical-wave outcome
   for(const q of M.normalise(source[key]?.items||[]))(lookup[q.id]??=new Set()).add(o.id)
  }
 }
 const model=load(uid);let changed=false;
 for(const e of results||[]){
  if(!lookup[e.id])continue;
  for(const id of lookup[e.id]){
   const p=model.practice[id]??={};
   p[e.id]={firstCorrect:p[e.id]?.firstCorrect??!!e.correct,lastCorrect:!!e.correct,time:now};changed=true
  }
 }
 return changed&&save(model,uid)
}
function lessonControls(x){
 if(!x||x.course!==COURSE||!allowed(x.year))return null;
 const l=map.lessons[x.id];if(!l||l.year!==x.year)return null;
 const div=D.createElement('div');div.className='lv-physics-outcome-links';
 for(const id of l.outcomes){
  const a=D.createElement('a');a.className='lv-mastery-link';a.href='student-results.html?physicsOutcome='+encodeURIComponent(id)+'#physics-outcomes';a.textContent='Topic check: '+get(id).title;div.append(a); const adaptive=D.createElement('a');adaptive.className='lv-mastery-link';adaptive.href='adaptive-assessment.html?outcome='+encodeURIComponent(id);adaptive.textContent='Adaptive assessment: '+get(id).title;div.append(adaptive)
 }
 return div
}
W.PhysicsOutcome2027={map,get,allowed,load,stage,questions,correct,evaluate,submit,links,recordLessonEvidence,lessonControls,DAY,blank};
})(window,document);

