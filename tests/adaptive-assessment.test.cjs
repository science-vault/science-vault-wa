const test=require('node:test'),assert=require('node:assert/strict');
require('../learning-vault-assets/adaptive-2027/physics-bank.js');
require('../learning-vault-assets/adaptive-2027/engine.js');
const E=global.LVAdaptive2027,B=E.source.bank;
function storage(){const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),keys:()=>[...m.keys()]}}
const qMap=new Map(Object.values(B).flat(2).map(q=>[q.id,q]));
function answers(a,count){
 const current=a.stages.at(-1),q=E.questions(a);return Object.fromEntries(q.map((x,i)=>{
  const orig=qMap.get(x.id),right=i<count;
  if(orig.type==='number')return [x.id,right?String(orig.answer):String(orig.answer===0?1:orig.answer*3)];
  const order=current.order[x.id],j=order.indexOf(orig.answer);
  return [x.id,String(right?j:(j+1)%3)]
 }))
}
test('bank validity, unique IDs and prompts; 33 per outcome',()=>{
 const ids=new Set(),p=new Set();
 assert.equal(E.source.outcomes.length,31);
 for(const o of E.source.outcomes){
  assert.ok(o.lessons.length);assert.deepEqual(B[o.id].map(t=>t.length),[3,9,9,9,3]);
  for(const [i,t] of B[o.id].entries())for(const q of t){
   assert.ok(!ids.has(q.id));ids.add(q.id);assert.ok(!p.has(q.prompt));p.add(q.prompt);
   assert.equal(q.level,i+1);assert.ok(q.why&&q.skill&&q.family&&q.prompt);
   if(q.type==='number'){assert.ok(Number.isFinite(q.answer)&&q.tolerance>0&&q.unit);assert.ok(E.mark(q,String(q.answer)))}
   else {assert.equal(new Set(q.options).size,3);assert.ok(q.answer>=0&&q.answer<3)}
  }
 }
 assert.equal(ids.size,1023)
})
test('all nine possible paths for every topic; no repeats or mastery writes',()=>{
 for(const o of E.source.outcomes)for(const first of [0,2,3])for(const second of [0,2,3]){
  const s=storage(),uid='student',rand=()=>.5;
  let a=E.start(s,uid,o.id,rand,1);const path=[3,E.branch(3,first),E.branch(E.branch(3,first),second)];
  assert.equal(a.stages[0].level,path[0]);assert.equal(E.questions(a).length,3);
  for(const q of E.questions(a))assert.ok(!('answer' in q)&&!('why' in q));
  let r=E.submit(s,uid,o.id,1,0,answers(a,first),rand,2);assert.equal(r.done,false);a=r.attempt;assert.equal(a.stages[1].level,path[1]);
  r=E.submit(s,uid,o.id,1,1,answers(a,second),rand,3);assert.equal(r.done,false);a=r.attempt;assert.equal(a.stages[2].level,path[2]);
  r=E.submit(s,uid,o.id,1,2,answers(a,2),rand,4);assert.equal(r.done,true);
  assert.equal(r.report.correct,first+second+2);assert.deepEqual(r.report.stages.map(t=>t.level),path);
  assert.equal(r.report.repeatCount,0);assert.equal(r.report.maxPoints,3*path.reduce((a,b)=>a+b,0));
  assert.equal(r.report.points,3*first+path[1]*second+path[2]*2);
  assert.equal(new Set(r.report.stages.flatMap(t=>t.items.map(i=>i.id))).size,9);assert.equal(E.review(r.report).length,9);
  assert.equal(E.read(s,uid).reports[o.id].length,1);assert.equal(E.read(s,'different').reports[o.id],undefined);
  assert.deepEqual(s.keys(),[E.key(uid)])
 }
})
test('resume, invalid answers, double submission and account isolation',()=>{
 const s=storage(),id='12-projectile',uid='a',a=E.start(s,uid,id,()=>.2,100);
 assert.deepEqual(E.start(s,uid,id,()=>.8,200),a);
 assert.throws(()=>E.submit(s,uid,id,100,0,{}),/valid answer/);
 assert.deepEqual(E.read(s,uid).active[id],a);
 assert.throws(()=>E.submit(s,'b',id,100,0,answers(a,3)),/changed/);
 const r=E.submit(s,uid,id,100,0,answers(a,3));assert.ok(!r.done);
 assert.throws(()=>E.submit(s,uid,id,100,0,answers(a,3)),/changed/);
 assert.deepEqual(E.start(s,uid,id),r.attempt);
 assert.throws(()=>E.start(s,'','12-projectile'),/Sign in/);
 assert.throws(()=>E.start(s,uid,'invalid'),/not available/);
})
test('fresh items preferred across attempts; repetition disclosed after exhaustion',()=>{
 const s=storage(),id='11-motion',uid='x';
 let counts=[];
 for(let k=0;k<4;k++){let a=E.start(s,uid,id,()=>.1,100+k);
 for(let i=0;i<3;i++){const r=E.submit(s,uid,id,a.started,i,answers(a,2),()=>.1);if(r.done)counts.push(r.report.repeatCount);else a=r.attempt}}
 assert.deepEqual(counts,[0,9,9,9]);
 assert.equal(E.read(s,uid).reports[id].length,4);
});
test('numeric scientific notation and invalid values',()=>{
 const photon=qMap.get('12-photo-l2-q1');
 assert.ok(E.mark(photon,String(photon.answer)));
 assert.equal(E.mark(photon,'0'),false);
 for(const value of ['','   ','1 joule','NaN','Infinity','0x12','1e500','1,000'])assert.equal(E.validate(photon,value),false);
 assert.equal(E.validate(photon,'-1.25e-14'),true)
});
test('blocked storage fails instead of pretending to save',()=>{assert.throws(()=>E.start({getItem:()=>null,setItem(){throw Error('blocked')}},'user','11-motion'),/blocked/)});

