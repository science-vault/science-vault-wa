// Formative practice bank regression: run with node --test tests/adaptive-all-subjects.test.cjs
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'../learning-vault-assets/adaptive-2027');
require(path.join(root,'physics-bank.js'));require(path.join(root,'catalog.js'));require(path.join(root,'engine.js'));
const E=global.LVAdaptive2027,C=global.LVAdaptiveCatalog2027;
for(const e of C.entries)E.registerPractice(JSON.parse(fs.readFileSync(path.join(root,e.file),'utf8')),e);
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),keys:()=>[...m.keys()]}};
test('all mapped subjects have 33 items in five tiers and catalogue lesson links',()=>{
 assert.equal(E.source.outcomes.length,259);assert.equal(C.entries.length,58);
 const ids=new Set();let lessons=0;
 for(const e of C.entries){
  const dossier=JSON.parse(fs.readFileSync(path.join(root,'../curriculum-planner/year'+e.year+'.json'),'utf8'));
  for(const o of e.scopes){const rows=dossier[e.course].filter(r=>r[2]===o.strand);assert.equal(rows.length,o.lessonCount);lessons+=rows.length}
 }
 assert.equal(lessons,8600);
 for(const o of E.source.outcomes){
  assert.deepEqual(E.source.bank[o.id].map(t=>t.length),[3,9,9,9,3]);
  for(const [i,t] of E.source.bank[o.id].entries())for(const q of t){
   assert.ok(!ids.has(q.id));ids.add(q.id);assert.equal(q.level,i+1);assert.ok(q.skill&&q.family&&q.prompt&&q.why);assert.ok(E.mark(q,q.answer));
   if(q.type==='choice'){assert.equal(q.options.length,new Set(q.options).size);assert.ok(q.answer>=0&&q.answer<q.options.length)}
   else {assert.ok(Number.isFinite(q.answer)&&q.tolerance>=0&&q.unit);assert.ok(!E.mark(q,q.answer+Math.max(1,q.tolerance*2)))}
  }
 }
 assert.equal(ids.size,8547);
});
test('all 2,331 paths; no repeated question IDs, correct feedback, no mastery writes',()=>{
 for(const o of E.source.outcomes)for(const a of [0,2,3])for(const b of [0,2,3]){
  const s=storage(),uid='student',byId=new Map(E.source.bank[o.id].flat().map(q=>[q.id,q])),rand=()=>.37;
  const path=[3,E.branch(3,a),E.branch(E.branch(3,a),b)];let attempt=E.start(s,uid,o.id,rand,1),r;
  for(const [i,c] of [a,b,2].entries()){
   const stage=attempt.stages.at(-1);assert.equal(stage.level,path[i]);const questions=E.questions(attempt);
   assert.equal(questions.length,3);assert.ok(questions.every(q=>!('answer' in q)&&!('why' in q)));
   const answers=Object.fromEntries(questions.map((q,j)=>{const orig=byId.get(q.id),correct=j<c;return [q.id,orig.type==='choice'?String((stage.order[q.id].indexOf(orig.answer)+(correct?0:1))%orig.options.length):String(correct?orig.answer:orig.answer+Math.max(1,orig.tolerance*2))]}));
   r=E.submit(s,uid,o.id,1,i,answers,rand,2+i);attempt=r.attempt;
  }
  assert.ok(r.done);assert.equal(r.report.correct,a+b+2);assert.equal(E.review(r.report).length,9);assert.equal(new Set(r.report.stages.flatMap(x=>x.items.map(y=>y.id))).size,9);assert.equal(r.report.repeatCount,0);assert.deepEqual(s.keys(),[E.key(uid)]);assert.equal(E.read(s,'other').reports[o.id],undefined)
 }
});
