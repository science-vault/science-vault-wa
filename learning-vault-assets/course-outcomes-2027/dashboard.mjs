import {observeAccess} from '../../access-client.mjs?v=2026.10.9-classes';
import {canStudy} from '../../registration-options.mjs?v=2026.10.11-geography';
const O=window.CourseOutcome2027,M=window.LessonMastery2027,host=document.getElementById('course-outcomes');
if(O&&M&&host){
const compact=host.dataset.compact==='true', names={initial:'Not checked',waiting:'Mastery demonstrated · follow-up pending',followup:'Follow-up due',secure:'Secure at follow-up',review:'Review recommended',unavailable:'Unavailable'},level={K:'Knowledge',A:'Application',T:'Transfer'};
const el=(tag,t,cls)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;if(cls)n.className=cls;return n};
const button=(label,fn,cls='lv-po-button')=>{const b=el('button',label,cls);b.type='button';b.addEventListener('click',fn);return b};
const link=(label,url,cls='lv-po-link')=>{const a=el('a',label,cls);a.href=url;return a};
const params=new URLSearchParams(location.search),date=t=>new Date(t).toLocaleString('en-AU',{dateStyle:'medium',timeStyle:'short'});
let access=null,owner=null,year=null,course='',manifest=null,view='list',selected=null,ticket=0,routeUsed=false;
const dossier=new Map(),yearBank=new Map();
async function getJson(url){const r=await fetch(url);if(!r.ok)throw Error('Unable to load curriculum data');return r.json()}
async function prepare(y){
 if(!dossier.has(y))dossier.set(y,getJson(new URL('../curriculum-planner/year'+y+'.json',import.meta.url)).catch(e=>{dossier.delete(y);throw e}));
 if(!yearBank.has(y))yearBank.set(y,getJson(new URL('year'+y+'.json',import.meta.url)).then(b=>{if(!O.registerBank(y,b))throw Error('Invalid independent checks');return true}).catch(e=>{yearBank.delete(y);throw e}));
 const [m]=await Promise.all([dossier.get(y),yearBank.get(y)]);return m
}
function head(){host.replaceChildren(el('h2','Subject mastery checks'),el('p','Year '+year+' · Learning Vault 2027 curriculum catalogue','lv-po-muted'))}
function metric(n,title){const d=el('div',null,'lv-po-stat');d.append(el('strong',String(n)),el('span',title));return d}
function status(id,m){const s=O.stage(id,m);return el('span',names[s],'lv-po-status lv-po-'+s)}
function eligibleCourses(){return [...new Set(O.list().map(o=>o.course))]}
function rowsFor(o){return (manifest?.[o.course]||[]).filter(r=>r[2]===o.strand)}
function lessonLink(o,r){return M.href({course:o.course,year:o.year,id:r[0],title:r[1]})}
function lessonMetrics(o,model=M.load(owner)){
 const rows=rowsFor(o),known=rows.map(r=>model.lessons[M.key({course:o.course,year:o.year,id:r[0]})]);
 return {total:rows.length,complete:known.filter(r=>r?.finished).length,checked:known.filter(r=>r?.attempts?.some(a=>a.mode==='mastery')).length}
}
function explain(){
 const p=el('p','Checks measure the specifically named core scope, not every topic in a strand. Each initial check has five questions; at least 4/5 with correct knowledge, application and transfer evidence is required. After 24 hours, both new follow-up questions must be correct for secure status.','lv-po-info');host.append(p);
 const d=el('p','Learning Vault assessment groups and catalogue mappings are not official SCSA outcome codes or achievement standards. Evidence stays in the signed-in student’s browser. It is formative, not a school grade.','lv-po-muted');
 d.append(document.createTextNode(' '),link(year<=10?'WA Curriculum and Assessment Outline':'SCSA senior secondary syllabuses',year<=10?'https://k10outline.scsa.wa.edu.au/home/wa-curriculum':'https://senior-secondary.scsa.wa.edu.au/syllabus-and-support-materials'));host.append(d)
}
function list(){
 view='list';selected=null;head();const all=O.list(),cs=eligibleCourses();if(!cs.includes(course))course=cs[0]||'';const rows=compact?all:all.filter(o=>o.course===course),model=O.load(owner);
 const states=rows.map(o=>O.stage(o.id,model)),secure=states.filter(s=>s==='secure').length,passed=states.filter(s=>['waiting','followup','secure'].includes(s)).length,due=states.filter(s=>s==='followup').length,review=states.filter(s=>s==='review').length;
 const stats=el('div',null,'lv-po-stats');stats.append(metric(secure+'/'+rows.length,'Secure core checks'),metric(passed,'Initial passes'),metric(due,'Follow-ups due'),metric(review,'Needs review'));host.append(stats);
 if(compact){host.append(el('p',cs.length+' available subject'+(cs.length===1?'':'s')+' · independently checked core scopes','lv-po-muted'),link('Open subject mastery report →','student-results.html#course-outcomes','lv-po-button'));return}
 const label=el('label','Subject','lv-co-select'),sel=el('select');sel.setAttribute('aria-label','Select subject mastery');for(const c of cs){const o=el('option',c);o.value=c;sel.append(o)}sel.value=course;sel.addEventListener('change',()=>{course=sel.value;list()});label.append(sel);host.append(label);explain();
 const bar=el('progress',null,'lv-po-progress');bar.max=rows.length||1;bar.value=secure;bar.setAttribute('aria-label','Secure core scope checks in selected course');host.append(bar,el('p',rows.length+' sample checks across '+course+' strands. Individual topic lesson evidence is listed separately.','lv-po-muted'));
 const lessonModel=M.load(owner);
 for(const o of rows){
  const row=el('article',null,'lv-po-row'),top=el('div',null,'lv-po-row-top'),name=el('div');name.append(el('small',o.strand,'lv-po-muted'),el('strong',o.title));top.append(name,status(o.id,model));row.append(top);
  const l=lessonMetrics(o,lessonModel),r=model.checks[o.id];row.append(el('p',l.total+' strand lessons · '+l.complete+' completed · '+l.checked+' with lesson checks','lv-po-muted'));
  if(r?.initial)row.append(el('small','Independent check: '+r.initial.earned+'/'+r.initial.max+(r.followup?' · retention '+r.followup.earned+'/'+r.followup.max:''),'lv-po-muted'));
  row.append(button('View core check',()=>detail(o.id),'lv-po-button lv-po-secondary'));host.append(row)
 }
}
function topics(o){
 const group=el('details',null,'lv-po-lessons');group.append(el('summary','Browse strand topics and '+rowsFor(o).length+' lessons'));
 const model=M.load(owner),by=new Map();for(const r of rowsFor(o)){if(!by.has(r[3]))by.set(r[3],[]);by.get(r[3]).push(r)}
 group.append(el('p','These are catalogue topics in the strand. The independent check measures the named scope above only; other topics have lesson-level evidence and are not certified by this result.','lv-po-muted'));
 for(const [name,rs] of by){const sub=el('section',null,'lv-co-topic');sub.append(el('h4',name));for(const r of rs){const x={course:o.course,year:o.year,id:r[0]},v=model.lessons[M.key(x)],line=el('div',null,'lv-co-lesson');line.append(link(r[1],lessonLink(o,r)),el('small',v?.finished?'Lesson completed'+(v.attempts?.some(a=>a.mode==='mastery')?' · check attempted':''):'Lesson not marked complete','lv-po-muted'));sub.append(line)}group.append(sub)}
 host.append(group)
}
function detail(id){
 const o=O.get(id);if(!O.allowed(o)){list();return}course=o.course;view='detail';selected=id;head();const m=O.load(owner),s=O.stage(id,m),r=m.checks[id]||{},l=lessonMetrics(o);
 host.append(button('← All subject checks',list,'lv-po-button lv-po-secondary'),el('p',o.course+' · '+o.strand,'lv-po-muted'),el('h3',o.title),status(id,m),el('p','Sampled core scope · '+l.complete+'/'+l.total+' strand lessons completed. Lesson completion does not award independent mastery.','lv-po-muted'));
 if(r.initial)host.append(el('p','Initial: '+r.initial.earned+'/'+r.initial.max+' · '+date(r.initial.time)));if(r.followup)host.append(el('p','Retention: '+r.followup.earned+'/'+r.followup.max+' · '+date(r.followup.time)));
 if(s==='initial')host.append(el('p','Answer independently. Feedback appears only after you submit the entire check.','lv-po-info'),button('Start 5-question check',()=>form(id,'initial')));
 if(s==='waiting')host.append(el('p','Initial mastery demonstrated. Fresh follow-up opens '+date(r.initial.time+O.DAY)+'.','lv-po-info'));
 if(s==='followup')host.append(el('p','Both questions in the new retention check must be correct.','lv-po-info'),button('Start fresh follow-up',()=>form(id,'followup')));
 if(s==='secure')host.append(el('p','Secure at the delayed follow-up for this assessed core scope. This does not certify all topics or practical/written skills in the strand.','lv-po-info'));
 if(s==='review')host.append(el('p','Review explanations and linked lessons. This release has one independent initial check and one reserved follow-up per scope. Exposed items cannot change mastery; fresh retry forms or teacher assessment are needed for new evidence.','lv-po-info'));
 if(r.initial)host.append(button('Review initial feedback',()=>feedback(id,'initial',r.initial),'lv-po-button lv-po-secondary'));if(r.followup)host.append(button('Review retention feedback',()=>feedback(id,'followup',r.followup),'lv-po-button lv-po-secondary'));topics(o)
}
function form(id,phase){
 const o=O.get(id),items=O.questions(id,phase),who=owner;if(!O.allowed(o)||O.stage(id)!==phase||!items.length){detail(id);return}
 view='form';selected=id;head();host.append(button('← Back to core check',()=>detail(id),'lv-po-button lv-po-secondary'),el('h3',o.title+' · '+(phase==='initial'?'Initial assessment':'Retention check')),el('p','Complete every item. For calculations, enter a number in the stated units (decimals and scientific notation accepted). Exact integers are marked exactly; approximate fractional answers allow a small tolerance.','lv-po-muted'));
 const f=el('form',null,'lv-po-form'),answers={},notice=el('p',null,'lv-po-error');notice.setAttribute('role','alert');
 for(const [i,q] of items.entries()){
  const field=el('fieldset',null,'lv-po-question');field.append(el('legend',(i+1)+'. '+level[q.level]+' · '+q.prompt));
  if(q.type==='choice')for(const [j,option] of q.options.entries()){
   const label=el('label',null,'lv-po-choice'),i=el('input');i.type='radio';i.name=q.id;i.value=String(j);i.required=true;i.addEventListener('change',()=>answers[q.id]=String(j));label.append(i,document.createTextNode(option));field.append(label)
  }else{const label=el('label','Answer ('+q.unit+')','lv-po-numeric'),i=el('input');i.type='text';i.required=true;i.autocomplete='off';i.placeholder='e.g. 2.5 or 1.2e-6';i.addEventListener('input',()=>answers[q.id]=i.value);label.append(i);field.append(label)}
  if(q.level==='T'){const label=el('label','Optional reasoning (not saved or automatically marked)','lv-po-reason'),t=el('textarea');t.rows=3;t.placeholder='Use evidence, working or justification…';label.append(t);field.append(label)}
  f.append(field)
 }
 const submit=el('button','Submit independent check','lv-po-button');submit.type='submit';f.append(notice,submit);
 f.addEventListener('submit',e=>{e.preventDefault();if(owner!==who||O.account()!==who){notice.textContent='Account changed. Reopen check.';return}const r=O.submit(id,phase,answers,who);if(!r?.saved){notice.textContent='Could not save. Check every answer and enable browser storage. No mastery was recorded.';return}feedback(id,phase,r)});host.append(f)
}
function feedback(id,phase,r){
 const o=O.get(id);if(!O.allowed(o)||!O.load(owner).checks[id]?.[phase]){list();return}
 view='feedback';selected=id;head();host.append(button('← Back to core check',()=>detail(id),'lv-po-button lv-po-secondary'),el('h3',o.title+' · Feedback'));
 const card=el('div',null,'lv-po-result '+(r.pass?'lv-po-passed':'lv-po-failed'));card.append(el('strong',r.earned+' / '+r.max+' correct'),el('p',r.pass?(phase==='initial'?'Mastery demonstrated; follow-up opens in 24 hours.':'Secure at follow-up.'):'Review recommended. Exposed questions now serve as practice only.'));
 card.append(el('p',(phase==='initial'?['K','A','T']:['A','T']).map(k=>level[k]+': '+r.items.filter(i=>i.level===k&&i.correct).length+'/'+r.items.filter(i=>i.level===k).length).join(' · ')));host.append(card);
 for(const q of O.questions(id,phase)){const hit=r.items.find(i=>i.id===q.id),box=el('article',null,'lv-po-question');box.append(el('h4',level[q.level]+' · '+q.prompt),el('strong',hit?.correct?'Correct':'Review this answer',hit?.correct?'lv-po-correct':'lv-po-error'),el('p','Expected answer: '+(q.type==='number'?q.answer+' '+q.unit:q.options[q.answer])),el('p',q.why));if(q.level==='T')box.append(el('p','Self-check your reasoning: support conclusion with relevant principle, evidence or calculations. Written reasoning is not scored.','lv-po-muted'));host.append(box)}
 topics(o);host.append(button('Return to core check',()=>detail(id)))
}
function route(){
 if(compact||routeUsed){list();return}routeUsed=true;const cs=eligibleCourses(),requested=params.get('courseOutcomeCourse'),lesson=params.get('courseOutcomeLesson'),id=params.get('courseOutcome');
 if(cs.includes(requested))course=requested;
 if(id&&O.allowed(O.get(id))){detail(id);return}
 if(course&&lesson){const r=(manifest?.[course]||[]).find(r=>r[0]===lesson);const o=r&&O.list().find(x=>x.course===course&&x.strand===r[2]);if(o){detail(o.id);return}}
 list()
}
async function initialize(a){
 access=a;const old=owner,previousYear=year;owner=O.setAccess(a,canStudy);year=O.year();const n=++ticket;
 if(!owner||!O.list().length){host.hidden=true;host.replaceChildren();return}
 M.setAccount(a,canStudy);host.hidden=false;if(owner===old&&year===previousYear&&manifest&&view!=='list')return;if(compact){manifest={};list();return}head();host.append(el('p','Loading your subject checks…','lv-po-muted'));
 try{const data=await prepare(year);if(n!==ticket)return;manifest=data;route()}
 catch(error){if(n!==ticket)return;console.warn(error);head();host.append(el('p','Subject checks could not load. Your saved progress is unchanged.','lv-po-error'),button('Retry',()=>initialize(access)))}
}
observeAccess(a=>{if(a?.ready)initialize(a)});
window.addEventListener('focus',()=>{if(owner&&O.account()===owner&&manifest&&view==='list')list();else if(owner&&O.account()===owner&&manifest&&view==='detail'&&selected)detail(selected)})
}
