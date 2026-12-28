/* Project existing Practice Studio MCQs into the adaptive bank at publish time.
   Never use manual/partial-credit answers for branching. No authored replacements. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const norm=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[‘’]/g,"'").replace(/[–—]/g,'-').replace(/\s+/g,' ').trim();
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const rules=new Map();
function rule(subject,year,id,tags){for(const t of tags.split('|'))rules.set([subject,year,norm(t)].join(':'),id)}
for(let y=7;y<=10;y++){
 for(const [tag,suffix] of [['Biological sciences','bio'],['Chemical sciences','chem'],['Earth and space sciences','earth'],['Physical sciences','phys']])rule('Science',y,'y'+y+'-s'+y+suffix,tag);
 rule('Mathematics',y,'y'+y+'-'+(y===7?'frac':'num'+y),'Number and operations|Algebraic techniques|Linear and non-linear patterns and relationships|Linear and non-linear equations and inequalities');
 rule('Mathematics',y,'y'+y+'-mgeo'+y,'Geometry|Measurement');rule('Mathematics',y,'y'+y+'-stats'+y,'Statistics and data|Probability');
}
function senior(s,y,defs){for(const [id,tags] of Object.entries(defs))rule(s,y,'y'+y+'-'+id,tags)}
senior('Human Biology',11,{hb11function:'Cells and metabolism|Nutrition and digestion|Transport and gas exchange|Musculoskeletal system|Excretion',hb11inherit:'Reproduction|Genetics',inquiry:'Science inquiry'});
senior('Human Biology',12,{hb12homeo:'Nervous coordination|Disease and immunity|Homeostasis|Endocrine coordination',hb12evo:'Evolution|Human evolution|Biotechnology',inquiry12:'Science inquiry'});
senior('Chemistry',11,{ch11atom:'Subatomic particles isotopes and ions|Electron configuration and periodic trends|Atomic structure and periodicity|Atomic structure',ch11bond:'Mixtures separation and analysis|Allotropes nanomaterials and material properties|Ionic metallic and covalent bonding|Chemical bonding and structure|Classification and bonding',ch11hydro:'Hydrocarbons isomers and nomenclature|Organic reactions and fuels|Organic chemistry|Hydrocarbons|Hydrocarbons and their reactions',ch11stoich:'Formulae nomenclature and equations|Moles mass and composition|Enthalpy thermochemistry and energy profiles|Stoichiometry limiting reagents and yield|Chemical calculations|Chemical quantities and energy|Chemical quantities|Formulae and equations',ch11shape:'Molecular shape polarity and intermolecular forces|Water and intermolecular forces',ch11gas:'Kinetic theory and gas laws',ch11solution:'Solutions solubility and concentration|Acids bases and indicators|Solutions and acids|Aqueous reactions|Aqueous reactions and acids',ch11rates:'Experimental design data and measurement|Reaction rates and collision theory|Science inquiry'});
senior('Chemistry',12,{ch12acid:'Acids and bases',ch12eq:'Equilibrium|Chemical equilibrium',ch12organic:'Organic chemistry',ch12redox:'Redox fundamentals|Oxidation and reduction',ch12synthesis:'Organic synthesis'});
senior('Biology',11,{bio11eco:'Ecosystems and biodiversity|Ecosystem dynamics|Classification and biodiversity|Classification and ecosystems',bio11cells:'Gas exchange and transport'});
senior('Biology',12,{bio12genes:'Evolution and speciation|Inheritance and genetic variation',bio12survive:'Homeostasis and environmental adaptations|Infectious disease and immunity'});
senior('Accounting and Finance',11,{acf11double:'Unit 1 Accounting and Finance|Accounting principles and financial statements|Accounting principles and the accounting equation|Double-entry accounting and source documents|GST and perpetual inventory|Basic record keeping|Simple financial statements',acf11accrual:'Accrual accounting and balance day adjustments|Accounting principles and closing entries|Closing entries|Profitability and liquidity ratios'});
senior('Accounting and Finance',12,{acf12manage:'Budgeting|Capital investment decisions|Cost-volume-profit analysis|Job order costing|Cost classification and job order costing'});
senior('Mathematics Methods',11,{func11:'Functions and graphs',trigfunc11:'Trigonometric functions',diff11:'Differential calculus',prob11:'Counting and probability',seq11:'Sequences and series',exp11:'Exponential functions'});
senior('Mathematics Methods',12,{diff12:'Differential calculus',integral12:'Integral calculus',discrete12:'Discrete random variables',log12:'Exponential and logarithmic functions',continuous12:'Continuous and normal distributions',interval12:'Sampling and proportions'});
for(const [y,defs] of [[11,{motion:'Kinematics and motion graphs',forces:"Forces and Newton's laws",momentum:'Momentum and impulse',mechanical:'Work energy and power',thermal:'Heating and phase changes|Heat transfer|Kinetic particle model|Temperature scales|Thermal expansion',wave:'Wave properties and behaviour|Sound and intensity',interference:'Standing waves and resonance',decay:'Radioactivity and half-life|Radiation dose and safety',nuclear:'Nuclear reactions and binding energy',electric:'Electric charge and forces',circuits:'Circuits and electrical measurements|Electrical energy and power|Electrical safety',inquiry:'Units and conversions'}],[12,{equilibrium:'Forces, torque and equilibrium',projectile:'Projectile motion',relativity:'Special relativity|Time dilation|Length contraction|Relative motion',relenergy:'Relativistic energy|Relativistic momentum',magnetic:'Magnetic fields and forces',electric:'Electric fields and forces',induction:'Electromagnetic induction',transformer:'Transformers and power transmission',light:'Wave model of light and polarisation',cosmology:'Cosmology',inquiry:'Measurement uncertainty'}]])for(const [id,tags] of Object.entries(defs))rule('Physics',y,y+'-'+id,tags);
function scope(q){
 const matches=tags=>[...new Set((tags||[]).map(t=>rules.get([q.subject,q.year,norm(t)].join(':'))).filter(Boolean))];
 const fine=matches(q.subtopics),coarse=matches(q.topics);
 if(fine.length>1||coarse.length>1)return null;
 // Chemistry tags often label the whole paper. Prefer specific question-level tags,
 // but reject contradictory coarse mappings. Supplementary broad tags are not guesses.
 if(fine.length===1&&coarse.length===1&&fine[0]!==coarse[0])return null;
 return fine[0]||coarse[0]||null;
}
const entities={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',ndash:'–',mdash:'—',times:'×',divide:'÷',minus:'−',deg:'°',plusmn:'±',mu:'μ',alpha:'α',beta:'β',gamma:'γ',pi:'π',le:'≤',ge:'≥',ne:'≠',hellip:'…',middot:'·',rsquo:'’',lsquo:'‘',ldquo:'“',rdquo:'”'};
function plain(s){
 return String(s??'').replace(/<br\b[^>]*>|<\/(?:p|div|li|h[1-6]|tr)>/gi,'\n').replace(/<[^>]*>/g,'').replace(/&(#x[\da-f]+|#\d+|[a-z][a-z\d]*);/gi,(all,x)=>{if(x[0]!=='#')return entities[x.toLowerCase()]??all;const n=x[1].toLowerCase()==='x'?parseInt(x.slice(2),16):Number(x.slice(1));return Number.isInteger(n)&&n>=0&&n<=0x10ffff?String.fromCodePoint(n):all}).replace(/[^\S\n]+/g,' ').replace(/ *\n */g,'\n').replace(/\n{3,}/g,'\n\n').trim()
}
const visual=/<(?:img|svg|table|math|sup|sub|canvas|object|iframe|video|audio|figure|script|style)\b|\\(?:frac|sqrt|begin|mathrm|left|right)\b/i;
const dependent=/\b(?:diagram|figure|graph|table|image|illustration|photograph|picture|chart|map|passage|extract|stimulus|source|previous question)\s+(?:shown|above|below|opposite|provided|following|given|on the (?:next|previous) page)\b|\b(?:shown|illustrated|displayed|labelled)\s+(?:in|by)\s+(?:the|this)\s+(?:diagram|figure|graph|table|image|chart)\b|\brefer to (?:the|question|figure|table|diagram)\b|\b(?:use|study|examine|consider) (?:the following|the) (?:diagram|figure|graph|table|image|chart|extract|passage)\b/i;
// Import only explicitly full-question numeric keys and complete local raster diagrams.
// Never infer expected values from worked solutions or score method/partial-credit checks.
const assetPattern=/^assets\/(?:human-biology|physics|chemistry|practice-mathematics|labelling)\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+\.(?:png|jpe?g|webp|gif)$/i;
const numeric=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
function figuresFrom(html,count,hasAsset){
 const images=[],tags=html.match(/<img\b[^>]*>/gi)||[];
 if(tags.length!==count||count>4)return null;
 for(const tag of tags){
  const src=tag.match(/\bsrc\s*=\s*["']([^"']+)["']/i)?.[1];
  if(!src||!assetPattern.test(src)||src.includes('..')||!hasAsset(src))return null;
  images.push(src);
 }
 return {images,text:html.replace(/<img\b[^>]*>/gi,'').replace(/<\/?figure\b[^>]*>/gi,'')};
}
function fullNumeric(q){
 const spec=q.typedAnswers;
 if(spec?.version!==1||spec.fullQuestion!==true||!Array.isArray(spec.fields)||spec.fields.length<1||spec.fields.length>6)return null;
 const fields=spec.fields.map(f=>({label:String(f.label||'').trim(),answer:typeof f.expected==='string'||typeof f.expected==='number'?Number(f.expected):NaN,tolerance:f.tolerance}));
 if(!spec.fields.every((f,i)=>f.kind==='number'&&numeric.test(String(f.expected).trim())&&Number.isFinite(fields[i].answer)&&Number.isFinite(f.tolerance)&&f.tolerance>=0&&fields[i].label&&fields[i].label.length<=100)||new Set(fields.map(f=>f.label)).size!==fields.length)return null;
 return fields;
}
function convertLegacy(m,q){
 if(q.markingMode!=='automatic'||m.markingMode!=='automatic')return null;
 if((q.figures||m.figures||0)>0||q.mixed||m.mixed||q.scsa?.optional||m.scsa?.optional||q.scsa?.foundation||m.scsa?.foundation)return null;
 if(q.marks!==1&&m.marks!==1)return null;
 const html=String(q.html||''),rich=Array.isArray(q.optionsHtml)?q.optionsHtml:[],opts=q.options||m.options;
 if(!html||!Array.isArray(opts)||opts.length<2||opts.length>8||!Number.isInteger(q.correctAnswer)||q.correctAnswer<0||q.correctAnswer>=opts.length)return null;
 if(visual.test(html)||rich.some(x=>visual.test(String(x)))||opts.some(o=>typeof o!=='string'||visual.test(o)))return null;
 const prompt=plain(html),options=opts.map(plain);
 if(prompt.length<8||prompt.length>2400||dependent.test(prompt)||/\b(?:question|questions)\s+\d+\s*(?:to|and|–|-)\s*\d+\b/i.test(prompt)||options.some(x=>!x||x.length>500||/^[A-H][.)]?$/i.test(x)||dependent.test(x))||new Set(options.map(norm)).size!==options.length)return null;
 // Only accept text rendered identically enough to avoid omitting equations or rich options.
 if(rich.length&&(rich.length!==options.length||rich.some((x,i)=>norm(plain(x)).replace(/^[a-h][.)]\s*/,'')!==norm(options[i]).replace(/^[a-h][.)]\s*/,''))))return null;
 if(/&(?:#?\w+);/.test(prompt+' '+options.join(' ')))return null;
 // Some sources embed option text in the stem: avoid repeating it or exposing the answer.
 if(/(?:^|\n)\s*[A-D][.)]\s+[^\n]+\n\s*[A-D][.)]\s+/i.test(prompt)||/(?:^|\n)\s*(?:answer|correct answer|solution)\s*:/i.test(prompt))return null;
 const rawAnswer=String(q.answerHtml||''),answer=visual.test(rawAnswer)?'':plain(rawAnswer);
 const why=answer&&answer.length<=1800?'Practice Studio marking guide: '+answer:'Practice Studio marking key: '+options[q.correctAnswer]+'. Review the original question in Practice Studio for any additional working.';
 const d=norm(m.difficulty||q.difficulty),level=d==='easy'?2:d==='hard'?4:3;
 const skill=(m.subtopics||[]).filter(t=>typeof t==='string'&&t.trim())[0]||(m.topics||[])[0]||'Curriculum review';
 return {id:'studio-'+hash(m.id).slice(0,24),level,type:'choice',prompt,options,answer:q.correctAnswer,why,skill,family:'Practice Studio · '+skill,coverage:['studio-content:'+hash(norm(prompt)+'\0'+options.map(norm).sort().join('\0')).slice(0,24)],fixedOrder:true,studio:{id:m.id,difficulty:d==='easy'||d==='hard'||d==='medium'?'source '+d:'provisional curriculum level'}};
}
function convert(m,q,hasAsset=()=>false){
 const legacy=convertLegacy(m,q);if(legacy)return legacy;
 if(q.mixed||m.mixed||q.scsa?.optional||m.scsa?.optional||q.scsa?.foundation||m.scsa?.foundation)return null;
 const fields=fullNumeric(q),indexedFields=fullNumeric(m),isNumeric=!!fields&&JSON.stringify(fields)===JSON.stringify(indexedFields)&&!q.options?.length&&/^supplied-key-checked-with-/.test(q.solutionOrigin||m.solutionOrigin||'');
 if(!isNumeric&&(q.markingMode!=='automatic'||m.markingMode!=='automatic'||q.marks!==1&&m.marks!==1))return null;
 const rawHtml=String(q.html||''),count=Math.max(q.figures||0,m.figures||0),visuals=figuresFrom(rawHtml,count,hasAsset);
 if(!visuals)return null;
 const {images,text:html}=visuals;if(!isNumeric&&!images.length)return null;
 const rich=Array.isArray(q.optionsHtml)?q.optionsHtml:[],opts=q.options||m.options;
 if(!html||(!isNumeric&&(!Array.isArray(opts)||opts.length<2||opts.length>8||!Number.isInteger(q.correctAnswer)||q.correctAnswer<0||q.correctAnswer>=opts.length)))return null;
 if(visual.test(html)||rich.some(x=>visual.test(String(x)))||(!isNumeric&&opts.some(o=>typeof o!=='string'||visual.test(o))))return null;
 const prompt=plain(html),options=isNumeric?[]:opts.map(plain);
 if(prompt.length<8||prompt.length>2400||(!images.length&&dependent.test(prompt))||/\b(?:previous question|question \d+ (?:above|below)|refer to question)\b/i.test(prompt)||/\b(?:question|questions)\s+\d+\s*(?:to|and|–|-)\s*\d+\b/i.test(prompt)||options.some(x=>!x||x.length>500||/^[A-H][.)]?$/i.test(x)||dependent.test(x))||new Set(options.map(norm)).size!==options.length)return null;
 // Only accept text rendered identically enough to avoid omitting equations or rich options.
 if(isNumeric&&/\b(?:show (?:your )?working|explain|justify|prove|sketch|draw|describe|state why|as a fraction|in simplest form|in exact form)\b/i.test(prompt))return null;
 if(rich.length&&(rich.length!==options.length||rich.some((x,i)=>norm(plain(x)).replace(/^[a-h][.)]\s*/,'')!==norm(options[i]).replace(/^[a-h][.)]\s*/,''))))return null;
 if(/&(?:#?\w+);/.test(prompt+' '+options.join(' ')))return null;
 // Some sources embed option text in the stem: avoid repeating it or exposing the answer.
 if(/(?:^|\n)\s*[A-D][.)]\s+[^\n]+\n\s*[A-D][.)]\s+/i.test(prompt)||/(?:^|\n)\s*(?:answer|correct answer|solution)\s*:/i.test(prompt))return null;
 const rawAnswer=String(q.answerHtml||''),answer=visual.test(rawAnswer)?'':plain(rawAnswer);
 const why=answer&&answer.length<=1800?'Practice Studio marking guide: '+answer:'Practice Studio marking key: '+(isNumeric?fields.map(f=>f.label+': '+f.answer).join('; '):options[q.correctAnswer])+'. Review the original question in Practice Studio for additional working.';
 const d=norm(m.difficulty||q.difficulty),level=d==='easy'?2:d==='hard'?4:3;
 const skill=(m.subtopics||[]).filter(t=>typeof t==='string'&&t.trim())[0]||(m.topics||[])[0]||'Curriculum review';
 const base={id:'studio-'+hash(m.id).slice(0,24),level,prompt,why,skill,family:'Practice Studio · '+skill,coverage:['studio-content:'+hash(norm(prompt)+'\0'+(isNumeric?fields.map(f=>norm(f.label)).join('\0'):options.map(norm).sort().join('\0'))+(images.length?'\0'+images.join('\0'):'')).slice(0,24),...images.map(x=>'studio-image:'+hash(x).slice(0,24))],...(images.length?{images}:{}),studio:{id:m.id,difficulty:d==='easy'||d==='hard'||d==='medium'?'source '+d:'provisional curriculum level'}};
 if(!isNumeric)return {...base,type:'choice',options,answer:q.correctAnswer,fixedOrder:true};
 // Numeric responses use all verified fields. A multi-part item is correct only when every field matches.
 if(fields.length===1)return {...base,type:'number',unit:fields[0].label,answer:fields[0].answer,tolerance:fields[0].tolerance};
 return {...base,type:'multi-number',fields};
}
function build(root,{partial=false}={}){
 const read=p=>fs.readFileSync(path.join(root,p),'utf8'),json=p=>JSON.parse(read(p)),ctx=vm.createContext({});
 for(const p of ['practice-studio-catalog.js','learning-vault-assets/adaptive-2027/physics-bank.js','learning-vault-assets/adaptive-2027/catalog.js'])vm.runInContext(read(p),ctx);
 const all=[...ctx.LVAdaptiveBank2027.outcomes,...ctx.LVAdaptiveCatalog2027.entries.flatMap(e=>e.scopes)],byId=new Map(all.map(o=>[o.id,o]));
 const rows=ctx.PracticeStudioCatalog.indices.flatMap(p=>json(p)),ids=new Set(),hashes=new Set(),fingerprints=new Set(),cache=new Map(),missing=new Set(),courses=new Map(),stats={source:0,scored:0,companion:0,unmapped:0,duplicates:0,unavailable:0,numeric:0,multiNumeric:0,diagram:0};
 function courseFor(o){const k=o.year+'|'+o.course;if(!courses.has(k))courses.set(k,{version:1,year:o.year,course:o.course,scopes:new Map()});return courses.get(k)}
 for(const o of all)courseFor(o).scopes.set(o.id,{id:o.id,questions:[],companion:0,topics:[],subtopics:[]});
 for(const m of rows){
  if(!m?.id||typeof m.id!=='string'||ids.has(m.id)||(m.hash&&hashes.has(m.hash)))continue;ids.add(m.id);if(m.hash)hashes.add(m.hash);stats.source++;
  const o=byId.get(scope(m)),expected=Number(m.year)>=11?m.subject+' ATAR':m.subject;
  if(!o||o.year!==m.year||o.course!==expected){stats.unmapped++;continue}
  const dest=courseFor(o).scopes.get(o.id);
  let a=null;if((m.markingMode==='automatic'||fullNumeric(m))&&!m.mixed){
   const f=m.bankFile||'practice-studio-'+(m.subject==='Human Biology'?'human-biology':'physics')+'-'+m.examYear+'-u'+String(m.units).replace(/\D/g,'')+'.json';
   if(!/^[\w-]+\.json$/.test(f))throw Error('Unexpected Practice Studio bank path: '+f);
   if(!cache.has(f)){try{cache.set(f,new Map(json(f).map(x=>[x.id,x])))}catch(e){if(!partial)throw Error('Practice Studio bank '+f+' unavailable: '+e.message);missing.add(f);cache.set(f,new Map())}}
   const q=cache.get(f).get(m.id);if(q)a=convert(m,q,src=>fs.existsSync(path.join(root,src)));else{stats.unavailable++;if(!partial&&!missing.has(f))console.warn('Missing indexed question:',m.id)}
  }
  if(a){const fp=o.id+'|'+a.coverage[0];if(fingerprints.has(fp)){stats.duplicates++;continue}fingerprints.add(fp);dest.questions.push(a);stats.scored++;if(a.type==='number')stats.numeric++;if(a.type==='multi-number')stats.multiNumeric++;if(a.images?.length)stats.diagram++}else{dest.companion++;stats.companion++;if(m.topics?.length===1&&!dest.topics.includes(m.topics[0]))dest.topics.push(m.topics[0]);else if(m.topics?.length!==1&&!dest.topics.includes(''))dest.topics.push('');if(m.subtopics?.length===1&&!dest.subtopics.includes(m.subtopics[0]))dest.subtopics.push(m.subtopics[0]);else if(m.subtopics?.length!==1&&!dest.subtopics.includes(''))dest.subtopics.push('')}
 }
 const out=path.join(root,'learning-vault-assets/adaptive-2027/studio-banks');fs.mkdirSync(out,{recursive:true});const index={version:1,stats,courses:[],counts:{}};
 for(const b of courses.values()){
  const scopes=[...b.scopes.values()].filter(s=>s.questions.length||s.companion);if(!scopes.length)continue;
  const file='y'+b.year+'-'+norm(b.course).replace(/[^a-z0-9]+/g,'-').replace(/-$/,'')+'.json',count=scopes.reduce((n,s)=>n+s.questions.length,0);
  fs.writeFileSync(path.join(out,file),JSON.stringify({...b,scopes}));index.courses.push({year:b.year,course:b.course,file,count});
  for(const s of scopes)index.counts[s.id]={scored:s.questions.length,numeric:s.questions.filter(q=>q.type!=='choice').length,diagram:s.questions.filter(q=>q.images?.length).length,companion:s.companion,topic:s.topics.length===1?s.topics[0]:'',subtopic:s.topics.length===1&&s.subtopics.length===1?s.subtopics[0]:''};
 }
 if(!partial&&stats.scored===0)throw Error('No usable Practice Studio questions were imported');
 fs.writeFileSync(path.join(out,'index.js'),'globalThis.LVAdaptiveStudio2027='+JSON.stringify(index)+';\n');
 console.log('Adaptive Practice Studio import:',JSON.stringify(stats));return index;
}
module.exports={scope,convert,build};
if(require.main===module)build(path.resolve(__dirname,'..'),{partial:process.env.LV_STUDIO_PARTIAL==='1'});
