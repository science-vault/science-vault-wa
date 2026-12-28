// Admin inspection uses the same runtime questions as students. The preview is intentionally in-memory.
export const isOwner=s=>!!(s?.ready&&!s.error&&s.admin===true&&s.user?.uid&&s.user.emailVerified===true);
export const tiers=[3,9,9,9,3];
export function scopeIndex(E,C,physicsMap){
 const physics=E.source.outcomes.filter(o=>o.course==='Physics ATAR').map(o=>({...o,lessonCount:getLessons(o,null,physicsMap).length}));
 const other=C.entries.flatMap(e=>e.scopes.map(o=>({...o})));
 return [...physics,...other].sort((a,b)=>a.year-b.year||a.course.localeCompare(b.course)||a.title.localeCompare(b.title));
}
export function getLessons(o,manifest,physicsMap){
 if(o.course==='Physics ATAR'){
  const rows=new Map((o.lessons||[]).map(l=>[l.id,{id:l.id,title:l.title,topic:o.section||'Physics',linkType:'Bank-linked lesson'}]));
  for(const l of Object.values(physicsMap?.lessons||{}))if(l.year===o.year&&l.outcomes?.includes(o.id)&&!rows.has(l.id))rows.set(l.id,{id:l.id,title:l.title,topic:'Additional outcome support',linkType:'Outcome support'});
  return [...rows.values()]
 }
 if(!manifest||!Array.isArray(manifest[o.course]))return null;
 return manifest[o.course].filter(r=>r[2]===o.strand).map(r=>({id:r[0],title:r[1],topic:r[3]||r[2]}));
}
export function filterBank(E,id,level=0,type='',term=''){
 const pool=E.source.bank[id];if(!pool)return[];
 const needle=String(term||'').trim().toLowerCase();
 return pool.flat().filter(q=>(!level||q.level===Number(level))&&(!type||(type==='studio'?!!q.studio:type==='diagram'?!!q.images?.length:type==='table'?!!q.tables?.length:type==='paired'?q.type==='choice'&&!q.studio&&q.options.length===4:q.type===type))&&(!needle||[q.id,q.studio?.id,q.studio?.difficulty,q.skill,q.family,q.prompt,q.why,...(q.options||[])].join(' ').toLowerCase().includes(needle)))
}
export function expected(q){return q.type==='choice'?q.options[q.answer]:q.type==='structured'?q.fields.map((f,i)=>f.label+': '+globalThis.LVAdaptiveStructured2027.correctValues(q.fields)[i]).join('; '):q.type==='multi-number'?q.fields.map(f=>f.label+': '+f.answer).join('; '):String(q.answer)+(q.unit?' '+q.unit:'')}
export function routeMatrix(E){
 const out=[];for(const a of [0,2,3])for(const b of [0,2,3]){const l2=E.branch(3,a),l3=E.branch(l2,b);out.push({first:a,second:b,levels:[3,l2,l3]})}return out
}
export function answerFor(E,q,order,correct){
 if(q.type==='choice'){const j=order.indexOf(q.answer);return String(correct?j:(j+1)%order.length)}
 if(q.type==='structured')return correct?globalThis.LVAdaptiveStructured2027.correctValues(q.fields):globalThis.LVAdaptiveStructured2027.wrongValues(q.fields);
 if(q.type==='multi-number')return q.fields.map((f,i)=>answerFor(E,{type:'number',answer:f.answer,tolerance:f.tolerance},null,correct||i>0));
 if(correct)return String(q.answer);
 const delta=Math.max(1,q.tolerance*2,Math.abs(q.answer)*.1);const candidates=[q.answer+delta,q.answer-delta,0,1,-1,1e9,-1e9];
 const value=candidates.find(x=>Number.isFinite(x)&&!E.mark(q,String(x)));if(value===undefined)throw Error('Could not simulate an incorrect value.');return String(value)
}
export function makePreview(E,id,random=Math.random){
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},uid='admin-preview-memory-only',bank=new Map(E.source.bank[id].flat().map(q=>[q.id,q]));
 let attempt=E.start(storage,uid,id,random,Date.now()),report=null;
 const history=[],display=()=>report?[]:E.questions(attempt).map(q=>({...q,actual:bank.get(q.id)}));
 return {id,get current(){return attempt},get report(){return report},history,display,step(count){
  if(report)throw Error('This preview is complete. Start a new route.');if(!Number.isInteger(count)||count<0||count>3)throw Error('Choose 0–3 correct answers.');
  const stage=attempt.stages.at(-1),shown=display(),answers=Object.fromEntries(shown.map((q,i)=>[q.id,answerFor(E,q.actual,stage.order[q.id],i<count)]));
  const result=E.submit(storage,uid,id,attempt.started,attempt.stages.length-1,answers,random,Date.now());history.push({level:stage.level,correct:count,ids:[...stage.ids]});
  if(result.done){report=result.report;attempt=null}else attempt=result.attempt;return result;
 }}
}
export function csv(rows){return rows.map(row=>row.map(v=>{let z=String(v??'');if(/^[\s\u0000-\u001f]*[=+\-@]/.test(z))z="'"+z;return '"'+z.replace(/"/g,'""')+'"'}).join(',')).join('\r\n')}
export function exportBank(o,items,E){return csv([['Year','Subject','Scope ID','Scope','Level','Difficulty','Question ID','Type','Skill','Question','Options','Correct answer','Tolerance','Explanation','Family','Origin','Practice Studio ID','Tier basis','Diagram asset paths','Question tables'],...items.map(q=>[o.year,o.course,o.id,o.title,q.level,E.labels[q.level],q.id,q.type,q.skill,q.prompt,(q.options||[]).join(' | '),expected(q),q.type==='number'?q.tolerance:['multi-number','structured'].includes(q.type)?q.fields.map(f=>f.label+': '+(f.tolerance??'exact/equivalent')).join('; '):'',q.why,q.family,q.studio?'Practice Studio':'Adaptive original',q.studio?.id||'',q.studio?.difficulty||'Authored tier',(q.images||[]).join(' | '),JSON.stringify(q.tables||[])])])}
