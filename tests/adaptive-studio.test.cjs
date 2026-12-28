const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),ad=path.join(root,'learning-vault-assets/adaptive-2027');
const {scope,convert,convertRich}=require('../scripts/build-adaptive-studio.cjs');
require(path.join(ad,'physics-bank.js'));require(path.join(ad,'catalog.js'));require(path.join(ad,'engine.js'));require(path.join(ad,'studio-banks/index.js'));
const E=globalThis.LVAdaptive2027,C=globalThis.LVAdaptiveCatalog2027,S=globalThis.LVAdaptiveStudio2027;
const storage=()=>{const m=new Map;return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}};
test('exact course and year mapping; ambiguous and unknown curriculum tags stay outside the adaptive pool',()=>{
 assert.equal(scope({subject:'Science',year:7,topics:['Biological sciences']}),'y7-s7bio');
 assert.equal(scope({subject:'Science',year:8,topics:['Physical sciences','Chemical sciences']}),null);
 assert.equal(scope({subject:'Science',year:10,topics:['Unknown']}),null);
 assert.equal(scope({subject:'Chemistry',year:11,topics:['Chemical calculations'],subtopics:['Moles mass and composition']}),'y11-ch11stoich');
 assert.equal(scope({subject:'Chemistry',year:11,topics:['Organic chemistry'],subtopics:['Moles mass and composition']}),null);
 assert.equal(scope({subject:'Physics',year:12,topics:['Gravity and motion'],subtopics:['Projectile motion']}),'12-projectile');
});
test('auto-marked single-choice source keys preserved; diagram, ambiguous rich, manual and multi-mark items rejected',()=>{
 const m={id:'test',markingMode:'automatic',marks:1,topics:['Physics'],figures:0},q={...m,html:'<p>Choose the correct value.</p>',options:['2','4','8','16'],correctAnswer:2,answerHtml:'<p>Answer is 8.</p>'};
 const x=convert(m,q);assert.equal(x.answer,2);assert.equal(x.options[2],'8');assert.equal(x.fixedOrder,true);assert.equal(x.level,3);
 assert.equal(convert({...m,difficulty:'Hard'},q).level,4);
 for(const other of [{markingMode:'manual'},{html:'<p>See the diagram above.</p>'},{html:'<img src="x">caption'},{optionsHtml:['<img src="x">','4','8','16']},{correctAnswer:4},{options:['2','4','4','16']},{figures:1},{mixed:true}])assert.equal(convert(m,{...q,...other}),null,JSON.stringify(other));
 assert.equal(convert({...m,marks:3},{...q,marks:3}),null);
});
test('only verified full numeric fields and complete local visual questions are added',()=>{
 const base={id:'numeric',markingMode:'manual',marks:2,figures:0,solutionOrigin:'supplied-key-checked-with-worked-explanation',typedAnswers:{version:1,fullQuestion:true,fields:[{label:'First value',kind:'number',expected:'12',tolerance:0.01},{label:'Second value',kind:'number',expected:'-3',tolerance:0}]}};
 const q={...base,html:'<p>Calculate both values.</p>',answerHtml:'<p>12 and -3.</p>'},x=convert(base,q);
 assert.equal(x.type,'multi-number');assert.deepEqual(x.fields.map(f=>f.answer),[12,-3]);assert.ok(E.mark(x,['12.005','-3']));assert.equal(E.mark(x,['12','-4']),false);assert.equal(E.validate(x,['12']),false);assert.equal(E.validate(x,['12','']),false);
 assert.equal(convert(base,{...q,typedAnswers:{...base.typedAnswers,fullQuestion:false}}),null);assert.equal(convert(base,{...q,html:'<p>Calculate and explain your answer.</p>'}),null);
 const one={...base,typedAnswers:{...base.typedAnswers,fields:[base.typedAnswers.fields[0]]}};assert.equal(convert(one,{...q,typedAnswers:one.typedAnswers}).type,'number');
 const m={id:'diagram',markingMode:'automatic',marks:1,figures:1},visual={...m,html:'<p>Identify the part in the diagram above.</p><figure><img src="assets/human-biology/example.png"></figure>',options:['Nucleus','Cytoplasm','Membrane'],correctAnswer:0};
 assert.equal(convert(m,visual),null);
 const pic=convert(m,visual,()=>true);assert.deepEqual(pic.images,['assets/human-biology/example.png']);assert.equal(pic.answer,0);
 assert.equal(convert(m,{...visual,html:visual.html.replace('assets/human-biology/example.png','https://example.com/x.png')},()=>true),null);
 assert.equal(convert(m,{...visual,html:visual.html.replace('assets/human-biology/example.png','assets/human-biology/../example.png')},()=>true),null);
});
test('manual curriculum fallback uses reviewed source IDs only and preserves subject/year',()=>{
 assert.equal(scope({id:'chemistry-2020-u1-q3',subject:'Chemistry',year:11,topics:['Science inquiry'],subtopics:['Mixtures separation and analysis']}),'y11-ch11bond');
 assert.equal(scope({id:'physics-2021-u3-q7',subject:'Physics',year:12,topics:['Gravity and motion'],subtopics:['Circular motion']}),'12-vertical');
 assert.equal(scope({id:'physics-2021-u3-q7',subject:'Physics',year:11,topics:['Unknown']}),null);
 assert.equal(scope({id:'unreviewed',subject:'Physics',year:12,topics:['Gravity and motion'],subtopics:['Circular motion']}),null);
});
const Structured=globalThis.LVAdaptiveStructured2027;
test('structured keys preserve order/equivalence and reject invalid equations, missing data and partial keys',()=>{
 const fields=[{label:'Coordinates',kind:'tuple',expected:['2','-3'],tolerance:0},{label:'Roots',kind:'set',expected:['3/2','-8'],tolerance:1e-9},{label:'Equation (enter y = …)',kind:'expression',expected:'2*x+1',variable:'x'},{label:'Classification',kind:'text',expected:['odd']}];
 const m={id:'structured-fixture',marks:4,figures:0,markingMode:'manual',solutionOrigin:'supplied-worked-key-with-checked-results',typedAnswers:{version:1,fullQuestion:true,fields}};
 const html='<p>Complete the values in the table and enter all results.</p><table><thead><tr><th>x</th><th>f</th></tr></thead><tbody><tr><td>2</td><td>4</td></tr></tbody></table><p>Use <math xmlns="http://www.w3.org/1998/Math/MathML"><mrow><msup><mi>x</mi><mn>2</mn></msup><mo>+</mo><mn>1</mn></mrow></math> where appropriate.</p>';
 const q=convert(m,{...m,html});assert.equal(q.type,'structured');assert.equal(q.tables[0].rows[1][1],'4');assert.ok(q.prompt.includes('(x)^(2)+1'));
 const yes=['(2,-3)','-8,1.5','y=1+x+x','ODD'];assert.ok(E.mark(q,yes));assert.equal(E.mark(q,['-3,2',...yes.slice(1)]),false);assert.equal(E.mark(q,[yes[0],'1.5,1.5',...yes.slice(2)]),false);assert.equal(E.mark(q,[...yes.slice(0,2),'z=2*x+1','odd']),false);assert.equal(E.mark(q,[...yes.slice(0,2),'y=(2*x^2+x)/x','odd']),false);assert.equal(E.mark(q,[...yes.slice(0,3),'not odd']),false);
 assert.equal(convert(m,{...m,html,typedAnswers:{...m.typedAnswers,fullQuestion:false}}),null);assert.equal(convert(m,{...m,html:html.replace('<td>4</td>','<td colspan="2">4</td>')}),null);assert.equal(convert(m,{...m,html:html.replace('<msup>','<unknown>').replace('</msup>','</unknown>')}),null);
 assert.ok(E.mark(q,Structured.correctValues(q.fields)));assert.equal(E.mark(q,Structured.wrongValues(q.fields)),false);assert.ok(Structured.publicFields(q.fields).every(f=>f.expected===undefined));
});

test('reviewed mixed-topic single-choice keys preserve chemical notation without admitting unreviewed or incomplete items',()=>{
 const m={id:'chemistry-2020-u1-q4',subject:'Chemistry',year:11,markingMode:'automatic',marks:1,mixed:true,figures:0,topics:['Chemical reactions','Solutions and acids'],subtopics:['Formulae nomenclature and equations','Acids bases and indicators']};
 const q={...m,html:'<p>Which equation contains H<sub>2</sub>O?</p>',options:['H 2 O','Na +'],optionsHtml:['<p>H<sub>2</sub>O</p>','<p>Na<sup>+</sup></p>'],correctAnswer:0};
 const r=convert(m,q);assert.equal(scope(m),'y11-ch11solution');assert.equal(r.type,'choice');assert.ok(r.prompt.includes('H₂O'));assert.deepEqual(r.options,['H₂O','Na⁺']);assert.equal(r.answer,0);
 assert.equal(convert({...m,id:'not-reviewed'},{...q,id:'not-reviewed'}),null);
 assert.equal(convert({...m,marks:2},{...q,marks:2}),null);
 assert.equal(convert(m,{...q,optionsHtml:['<p>H<sub>3</sub>O</p>',q.optionsHtml[1]]}),null);
 assert.equal(convert(m,{...q,html:'<p>Refer to question 2 for the answer.</p>'}),null);
 assert.equal(convert(m,{...q,subject:'Physics'}),null);
});

test('remaining curriculum gaps are mapped without inventing diagnostic tiers',()=>{
 assert.equal(scope({id:"physics-2021-u34-q19",subject:'Physics',year:12,topics:['Unknown']}),'review-y12-physics-particles');
 assert.equal(scope({id:"ancient-history11-2023-u1-q1",subject:'Ancient History',year:11,topics:['Unknown']}),'review-y11-ancient-history-aegean');
 assert.equal(scope({id:"ancient-history11-2023-u2-q1",subject:'Ancient History',year:11,topics:['Unknown']}),'review-y11-ancient-history-caesar');
 assert.equal(scope({id:"physics-2021-u34-q19",subject:'Physics',year:11,topics:['Unknown']}),null);
});
test('published review collections have exact unique source IDs and cannot enter adaptive branching',()=>{
 const ids=new Set;let count=0;
 for(const g of S.reviewGroups||[]){assert.match(g.id,/^review-/);assert.ok(!E.byId.has(g.id));assert.equal(g.companion,g.questionIds.length);assert.ok(g.companion>0);for(const id of g.questionIds){assert.ok(!ids.has(id));ids.add(id)}count+=g.companion;}
 if(process.env.LV_STUDIO_PARTIAL!=='1'){assert.equal(count,S.stats.reviewCompanion);assert.equal(count,105);assert.equal(S.reviewGroups.length,12);if(S.stats.source===5336)assert.equal(S.stats.unmapped,0);assert.equal(S.stats.scored+S.stats.companion+S.stats.unmapped+S.stats.duplicates,S.stats.source);}
});
const correctRaw=(q,order)=>q.type==='choice'?String(order?order.indexOf(q.answer):q.answer):q.type==='structured'?Structured.correctValues(q.fields):q.type==='multi-number'?q.fields.map(f=>String(f.answer)):String(q.answer);
const wrongRaw=q=>q.type==='choice'?String((q.answer+1)%q.options.length):q.type==='structured'?Structured.wrongValues(q.fields):q.type==='multi-number'?q.fields.map((f,i)=>String(f.answer+(i===0?Math.max(1,Math.abs(f.answer)*.1,2*f.tolerance):0))):String(q.answer+Math.max(1,Math.abs(q.answer)*.1,2*q.tolerance));
test('published Studio banks register without changing original tiers or question IDs; selected source keys, review, restart and targeted practice work',()=>{
 let imported=0,exercised=0;const allIDs=new Set;
 for(const e of S.courses){
  const entry=C.entries.find(x=>x.course===e.course&&x.year===e.year),b=JSON.parse(fs.readFileSync(path.join(ad,'studio-banks',e.file),'utf8'));
  if(entry){const file=path.join(ad,entry.file);if(!fs.existsSync(file)&&process.env.LV_STUDIO_PARTIAL==='1')continue;E.registerPractice(JSON.parse(fs.readFileSync(file,'utf8')),entry)}
  const before=new Map(b.scopes.map(s=>[s.id,E.source.bank[s.id].flat().map(q=>q.id)]));
  assert.throws(()=>E.registerStudio({...b,course:'Different course'},e),/incomplete/);
  E.registerStudio(b,e);E.registerStudio(b,e);
  for(const s of b.scopes){
   const pool=E.source.bank[s.id],byID=new Map(pool.flat().map(q=>[q.id,q]));
   assert.equal(pool.flat().length,before.get(s.id).length+s.questions.length);assert.equal(pool.length,5);assert.equal(S.counts[s.id].scored,s.questions.length);assert.equal(S.counts[s.id].companion,s.companion);
   for(const id of before.get(s.id))assert.ok(byID.has(id));
   for(const q of s.questions){assert.ok(!allIDs.has(q.id));allIDs.add(q.id);assert.ok(E.mark(q,correctRaw(q)));assert.equal(E.mark(q,wrongRaw(q)),false);for(const src of q.images||[])assert.ok(fs.existsSync(path.join(root,src)),src)}
   imported+=s.questions.length;
   if(!s.questions.length)continue;
   // Simulate enough attempts to encounter imported items, using all three paths.
   const mem=storage(),uid='studio-test';let seen=0;
   for(let k=0;k<5;k++){
    let a=E.start(mem,uid,s.id,()=>.31,100+k);
    for(let stage=0;stage<3;stage++){
     const qs=E.questions(a),current=a.stages.at(-1);
     const answers=Object.fromEntries(qs.map(x=>{const q=byID.get(x.id);if(q.studio){seen++;assert.deepEqual(x.options,q.options);assert.equal(x.answer,undefined);assert.deepEqual(x.images,q.images);assert.deepEqual(x.tables,q.tables);if(q.type==='structured')assert.deepEqual(x.fields,Structured.publicFields(q.fields));if(q.type==='multi-number')assert.deepEqual(x.fields,q.fields.map(f=>({label:f.label})))}return [q.id,correctRaw(q,current.order[q.id])]}));
     const r=E.submit(mem,uid,s.id,a.started,stage,answers,()=>.31,200+k);
     if(r.done){assert.equal(r.report.correct,9);assert.equal(E.review(r.report).length,9)}else a=r.attempt;
    }
   }
   const a=E.startTargeted(mem,uid,s.id,()=>.2,999),qs=E.targetedQuestions(a);
   assert.equal(qs.length,5);const answers=Object.fromEntries(qs.map(x=>{const q=byID.get(x.id);return [q.id,correctRaw(q,a.order[q.id])]}));
   const r=E.submitTargeted(mem,uid,s.id,a.started,answers);assert.equal(r.correct,5);assert.equal(E.targetedReview(r).length,5);
   if(seen)exercised++;
  }
 }
 assert.ok(imported>0);assert.ok(exercised>0);if(process.env.LV_STUDIO_PARTIAL!=='1'){assert.equal(imported,S.stats.scored);assert.ok(S.stats.numeric>0);assert.ok(S.stats.multiNumeric>0);assert.ok(S.stats.diagram>0);assert.ok(S.stats.structured>0);assert.ok(S.stats.table>0);assert.ok(S.stats.reviewedMappings>0);assert.ok(imported>=1759);}
});

test('embedded source raster, complete shared stimulus and verified two-mark choices preserve source key',()=>{
 const bytes=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jfZkAAAAASUVORK5CYII=','base64');
 const m={id:'rich-fixture',subject:'Science',year:7,topics:['Biological sciences'],markingMode:'automatic',marks:1,figures:1,section:'Multiple choice',sourceKeyFile:'original-key.docx',number:2};
 const q={...m,html:'<p>Use this graph to answer questions 2 and 3.</p><figure><img src="data:image/png;base64,'+bytes.toString('base64')+'"></figure><p>Select the organism shown in the graph.</p>',options:['Plant','Animal','Fungus'],correctAnswer:1};
 const saved=new Map(),save=(p,b)=>saved.set(p,b),x=convertRich(m,q,()=>false,save);
 assert.ok(x);assert.equal(x.answer,1);assert.equal(x.studio.shared,true);assert.equal(x.images.length,1);assert.deepEqual(saved.get(x.images[0]),bytes);
 assert.equal(convertRich(m,{...q,html:q.html.replace('questions 2 and 3','questions 4 and 5')},()=>false,save),null);
 assert.equal(convertRich(m,{...q,html:q.html.replace('data:image/png','data:image/svg+xml')},()=>false,save),null);
 const mm={...m,marks:2,figures:0},qq={...mm,html:'<p>Select the correct description of a cell.</p>',options:q.options,correctAnswer:0};
 assert.equal(convertRich(mm,qq,()=>false,save).studio.sourceMarks,2);
 assert.equal(convertRich(mm,{...qq,sourceKeyFile:'other.docx'},()=>false,save),null);
});
