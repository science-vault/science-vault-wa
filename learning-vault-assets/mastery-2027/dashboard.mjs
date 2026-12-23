import {observeAccess,getAccessState} from '../../access-client.mjs?v=2026.10.9-classes';
import {canStudy,SUBJECTS,normalCourse} from '../../registration-options.mjs?v=2026.10.11-geography';
import {saveProgress} from '../../class-client.mjs?v=2026.10.14-league1';
const M=window.LessonMastery2027,host=document.getElementById('lesson-mastery');
if(!M||!host)throw Error('Mastery dashboard mount unavailable');
const compact=host.dataset.compact==='true',el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
const button=(text,fn,cls='lv-mastery-btn')=>{const b=el('button',text,cls);b.type='button';b.addEventListener('click',fn);return b};
const link=(text,href)=>{const a=el('a',text,'lv-mastery-link');a.href=href;return a};
const manifests=new Map(),sharing=new Set();let access=null,model=M.blank(),catalogue={},course='',filter='',loadTicket=0,notice='';
async function getManifest(year){if(!manifests.has(year)){const url=new URL('../curriculum-planner/year'+year+'.json',import.meta.url);manifests.set(year,fetch(url).then(r=>{if(!r.ok)throw Error('Curriculum map unavailable');return r.json()}).catch(e=>{manifests.delete(year);throw e}))}return manifests.get(year)}
const approved=()=>access?.ready&&!access.error&&access.user&&access.member?.role==='student'&&access.member.status==='active';
function refresh(){if(!approved()){host.replaceChildren(el('h2','Lesson mastery'),el('p','Sign in with an approved student account to see your lesson evidence.','lv-mastery-muted'));return}
 model=M.load(access.user.uid);paint()
}
function stateFor(course,year,row){const x={course,year,id:row[0],title:row[1],strand:row[2],topic:row[3]};return {x,r:model.lessons[M.key(x)]}}
function grade(r){const s=M.status(r);return s==='Secure'||s==='Mastery demonstrated'?'secure':s==='Review recommended'||s==='Diagnostic review recommended'||s==='Follow-up due'?'review':'developing'}
function latest(r){return r?.attempts?.filter(a=>a.mode==='mastery').at(-1)}
function summary(rows){return {total:rows.length,complete:rows.filter(({r})=>r?.finished).length,checked:rows.filter(({r})=>r?.attempts?.some(a=>a.mode==='mastery')).length,mastered:rows.filter(({r})=>['Mastery demonstrated','Secure'].includes(M.status(r))).length,review:rows.filter(({r})=>['Review recommended','Diagnostic review recommended','Follow-up due'].includes(M.status(r))).length}}
function stat(title,n,detail){const card=el('div',null,'lv-mastery-metric');card.append(el('span',title),el('strong',String(n)),el('small',detail));return card}
function progress(n,total,label){const p=el('progress',null,'lv-mastery-progress');p.max=Math.max(1,total);p.value=n;p.setAttribute('aria-label',label);return p}
function badge(r){const b=el('span',M.status(r),'lv-mastery-badge');b.dataset.grade=grade(r);return b}
async function share(x,r,a,control){
 if(!approved()||!a||a.shared||sharing.has(a.id))return;sharing.add(a.id);control.disabled=true;const uid=access.user.uid;
 try{
  const canonical=Number(x.year)<=10?x.course:SUBJECTS.find(s=>normalCourse(s)===normalCourse(x.course));
  if(!canonical||!canStudy(access.member,canonical,x.year,false))throw Error('This subject is not approved for your account.');
  const ok=await saveProgress({kind:'quiz',title:('Lesson practice check: '+x.title).slice(0,120),course:canonical,yearGroup:x.year,earned:a.earned,max:a.max,manualCount:0,completed:true,selfReported:false,seconds:0,responses:[]});
  if(getAccessState().user?.uid!==uid)return;
  if(ok){M.markShared(x,a.id,uid);notice='Practice score shared with your enrolled class teacher(s).';}
  else notice='No approved enrolled class was available. Your practice evidence remains in this browser.';
 }catch(e){notice=e.message||'Class sharing is temporarily unavailable.'}
 finally{sharing.delete(a.id);if(getAccessState().user?.uid===uid)refresh()}
}
function paint(){
 const year=Number(access.member.yearGroup),courses=Object.keys(catalogue).filter(c=>canStudy(access.member,c,year,false));
 if(!courses.includes(course))course=courses.find(c=>Object.values(model.lessons).some(r=>r.course===c&&r.year===year))||courses[0]||'';
 const allRows=courses.flatMap(c=>(catalogue[c]||[]).map(row=>stateFor(c,year,row))),rows=compact?allRows:(catalogue[course]||[]).map(row=>stateFor(course,year,row));
 host.replaceChildren();const top=el('div',null,'lv-mastery-dash-head'),label=el('div');label.append(el('h2','My lesson mastery'),el('p','Understand what you know, what to revise and what still needs checking.','lv-mastery-muted'));top.append(label,link(compact?'Open full mastery dashboard →':'Open lessons →',compact?'student-results.html#lesson-mastery':'topic-hub.html'));host.append(top);
 if(!courses.length){host.append(el('p','Loading your available curriculum map…','lv-mastery-muted'));if(notice)host.append(el('p',notice,'lv-mastery-muted'));return}
 if(!compact){const tools=el('div',null,'lv-mastery-tools'),lab=el('label','Subject'),select=el('select');for(const c of courses){const o=el('option',c);o.value=c;select.append(o)}select.value=course;select.addEventListener('change',()=>{course=select.value;filter='';paint()});lab.append(select);
 const fl=el('label','Show'),fs=el('select');for(const [value,name]of [['','All topics'],['review','Revision recommended'],['checked','Assessed topics'],['unstarted','Not started']]){const o=el('option',name);o.value=value;fs.append(o)}fs.value=filter;fs.addEventListener('change',()=>{filter=fs.value;paint()});fl.append(fs);tools.append(lab,fl);host.append(tools)}
 const sm=summary(rows),metrics=el('div',null,'lv-mastery-metrics');metrics.append(stat('Lessons completed',sm.complete+'/'+sm.total,'Learning steps'),stat('Lessons checked',sm.checked,'Objective practice result'),stat('Mastery demonstrated',sm.mastered,'80%+ on fresh evidence'),stat('Review recommended',sm.review,'Needs review or follow-up'));host.append(metrics);
 host.append(progress(sm.complete,sm.total,'Lesson completion'),el('p',sm.total?sm.complete+' of '+sm.total+' curriculum lessons completed. Unassessed lessons are not counted as zero marks.':'No curriculum lessons available.','lv-mastery-muted'));
 const revisions=rows.filter(({r})=>['Review recommended','Diagnostic review recommended','Follow-up due','Developing'].includes(M.status(r))&&r?.attempts?.length).sort((a,b)=>{const ai=a.r.fresh?M.pct(a.r.fresh.earned,a.r.fresh.max):100,bi=b.r.fresh?M.pct(b.r.fresh.earned,b.r.fresh.max):100;return ai-bi||b.r.updated-a.r.updated}).slice(0,3);
 const next=el('div',null,'lv-mastery-revisions');next.append(el('h3','Recommended next steps'));
 if(revisions.length){for(const {x,r}of revisions){const row=el('article',null,'lv-mastery-revision');row.append(badge(r),el('strong',x.title),el('small',x.course+' · '+x.topic),link('Review lesson →',M.href(x)),link('Practise in Studio →',M.practiceLink(x)));next.append(row)}}
 else{const recent=rows.filter(({r})=>r&&!r.finished).sort((a,b)=>b.r.updated-a.r.updated)[0]||rows.find(({r})=>!r);if(recent)next.append(el('p','Continue learning and submit a check to identify your revision priorities.','lv-mastery-muted'),link('Continue: '+recent.x.title+' →',M.href(recent.x)));else next.append(el('p','Your current lesson checks are up to date. Revisit your learning after a break.','lv-mastery-muted'))}
 host.append(next);
 if(!compact){
  host.append(el('h3','Curriculum topics'));const groups=new Map();for(const item of rows){const k=item.x.strand+' — '+item.x.topic;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(item)}
  const list=el('div',null,'lv-mastery-topic-list');for(const [title,items] of groups){if(filter==='review'&&!items.some(({r})=>['Review recommended','Diagnostic review recommended','Follow-up due'].includes(M.status(r))))continue;if(filter==='checked'&&!items.some(({r})=>latest(r)))continue;if(filter==='unstarted'&&items.every(({r})=>r))continue;
   const sm=summary(items),details=el('details',null,'lv-mastery-topic'),summ=el('summary'),line=el('div',null,'lv-mastery-topic-label');line.append(el('strong',title),el('small',sm.complete+' / '+sm.total+' complete · '+sm.checked+' checked · '+sm.mastered+' mastered'));summ.append(line,progress(sm.mastered,sm.total,'Mastery demonstrated across topic lessons'));details.append(summ);
   for(const {x,r}of items){const row=el('div',null,'lv-mastery-lesson-row'),info=el('div');info.append(link(x.title,M.href(x)),badge(r));const a=latest(r),diag=r?.attempts?.filter(a=>a.mode==='diagnostic').at(-1),description=[r?.total?r.completed+'/'+r.total+' steps':'Not started',diag?'Diagnostic '+diag.earned+'/'+diag.max:null,a?'Latest practice '+a.earned+'/'+a.max+' ('+M.pct(a.earned,a.max)+'%)':null,r?.fresh?'Fresh mastery evidence '+r.fresh.earned+'/'+r.fresh.max:null].filter(Boolean);info.append(el('small',description.join(' · '),'lv-mastery-muted'));row.append(info);if(a){const shareBtn=button(a.shared?'Shared with class':'Share practice score',()=>share(x,r,a,shareBtn),'lv-mastery-btn lv-mastery-secondary');shareBtn.disabled=!!a.shared||sharing.has(a.id);row.append(shareBtn)}details.append(row)}
   list.append(details)
  }if(!list.children.length)list.append(el('p','No topics match this filter.','lv-mastery-muted'));host.append(list);
  const print=button('Print / save progress report',()=>window.print(),'lv-mastery-btn lv-mastery-secondary');host.append(print);
  if(notice){const msg=el('p',notice,'lv-mastery-notice');msg.setAttribute('role','status');host.append(msg)}
 }
 host.append(el('p',compact?'Lesson mastery reflects automatically marked practice, not school grades. Evidence is saved for your account in this browser.':'Lesson mastery is formative evidence, not a school mark. A minimum of four first-seen questions with at least 80% correct demonstrates mastery; a later fresh check can strengthen it. Repeated questions and written self-checks never raise the rating. Previously missed questions are prioritised when new questions run out. Evidence is stored for this account in this browser; only use Share practice score if you want an enrolled teacher to see that result.','lv-mastery-muted'))
}
observeAccess(async next=>{
 access=next;M.setAccount(next,canStudy);const n=++loadTicket;if(!approved()){catalogue={};refresh();return}
 catalogue={};refresh();try{const data=await getManifest(Number(next.member.yearGroup));if(n!==loadTicket)return;catalogue=data;refresh()}catch{if(n!==loadTicket)return;notice='The curriculum map could not load. Refresh to retry.';refresh()}
});
window.addEventListener('storage',refresh);window.addEventListener('pageshow',refresh);window.addEventListener('vault-mastery-updated',refresh);
