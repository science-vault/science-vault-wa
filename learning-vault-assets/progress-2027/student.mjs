import {observeAccess} from '../../access-client.mjs?v=2026.10.9-classes';
import {canStudy} from '../../registration-options.mjs?v=2026.10.11-geography';
import {A,isStudent,allowed,syncEnabled,setSync,savePrivate,saveClass,autoClass,setAutoClass,loadPrivate,listStudentClasses,loadStudentClass,syncMessage} from './data.mjs?v=1';
import {el,button,link,field,metric,date,dateTime,table,href,reportPath,status,section} from './ui.mjs?v=1';
const host=document.getElementById('adaptive-analytics');
let uid=null,access=null,token=0,course='',days=0,localRows=[],cloudRows=[],classRows=[],rooms=[],privateError='',classError='',capped=false,busy=false,notice='',includeName=false,shareRoom='',shareKey='',rememberClass=false;
const all=()=>A.merge(localRows,cloudRows,classRows).filter(r=>allowed(access,r));
const catalogue=()=>A.scopes.filter(o=>o.year===access.member.yearGroup&&canStudy(access.member,o.course,o.year,false));
function visible(){const cutoff=days?Date.now()-days*86400000:0;return all().filter(r=>(!course||r.course===course)&&r.completedMs>=cutoff)}
function latestPrivateCount(){return all().filter(r=>r.privateSynced).length}
async function refresh(){
 const owner=uid,t=++token;busy=true;notice='Loading your saved evidence…';privateError='';classError='';capped=false;cloudRows=[];classRows=[];rooms=[];try{localRows=A.local(localStorage,owner)}catch(e){localRows=[];notice=e.message}render();
 const [p,c]=await Promise.allSettled([loadPrivate(owner),listStudentClasses(owner)]);
 if(t!==token||uid!==owner)return;
 if(p.status==='fulfilled'){cloudRows=p.value.records;capped||=p.value.capped}else privateError=syncMessage(p.reason);
 if(c.status==='fulfilled'){rooms=c.value;const results=await Promise.allSettled(rooms.map(r=>loadStudentClass(owner,r)));if(t!==token||uid!==owner)return;for(const x of results){if(x.status==='fulfilled'){classRows.push(...x.value.records);capped||=x.value.capped}else classError='Some class records could not load.'}}
 else classError='Linked classes could not load. Try refreshing.';
 busy=false;notice='';render()
}
async function privateSync(){
 if(busy)return;const owner=uid,t=token;busy=true;notice='Checking private account storage…';render();
 try{
  const p=await loadPrivate(owner);if(t!==token||owner!==uid)return;cloudRows=p.records;privateError='';capped||=p.capped;setSync(owner,true);
  const exists=new Set(cloudRows.map(r=>r.key)),pending=localRows.filter(r=>allowed(access,r)&&(!course||r.course===course)&&!exists.has(r.key)),batch=pending.slice(0,100);
  let saved=0,failed=0,error='';for(let i=0;i<batch.length;i+=4){
   if(t!==token||owner!==uid)return;
   const group=batch.slice(i,i+4),results=await Promise.allSettled(group.map(r=>savePrivate(owner,r)));if(t!==token||owner!==uid)return;
   for(const [j,x] of results.entries()){if(x.status==='fulfilled'){cloudRows.push({...group[j],privateSynced:true});saved++}else{failed++;error=syncMessage(x.reason)}}
   notice='Saved '+saved+' of '+batch.length+' selected browser reports to your account.';render()
  }
  notice=batch.length?saved+' report'+(saved===1?'':'s')+' saved privately. '+(failed?failed+' could not save. '+error+' ':'')+(pending.length>100?'Choose Sync again for more reports.':''):'Private sync enabled. No new browser reports to upload for this subject.';
 }catch(e){if(t!==token||owner!==uid)return;privateError=syncMessage(e);notice='Private account sync could not be enabled. Your local history and class sharing remain available.'}
 if(t===token&&owner===uid){busy=false;render()}
}
async function share(){
 if(busy)return;const owner=uid,t=token,r=visible().find(x=>x.key===shareKey),room=rooms.find(x=>x.code===shareRoom);if(!r||!room)return;
 const future=rememberClass;
 if(!window.confirm('Share this adaptive summary for '+r.title+' with '+(room.name||'the selected class')+'? The class teacher and site administrator can see this summary. Raw responses are not included.'+(future?' Future completed '+r.course+' reports will also be shared from this browser until you turn this off.':'')))return;
 busy=true;notice='Sharing this result…';render();
 try{const result=await saveClass(owner,r,room.code,rooms);if(t!==token||owner!==uid)return;classRows.push({...r,sharedClasses:[room.code]});if(future){setAutoClass(owner,r.course,room.code);rememberClass=false;}notice=(result==='already saved'?'This result was already shared with the selected class.':'Result shared with '+(room.name||'your class')+'.')+(future?' Future sharing in this subject is enabled.':'')}catch(e){if(t!==token||owner!==uid)return;notice=syncMessage(e)}
 if(t===token&&owner===uid){busy=false;render()}
}
function parentReport(rows,summary,total){
 const panel=section('Parent / carer report','A report you can show a parent or carer or save as a PDF. No public link, class code, account ID or individual answers are included.');panel.classList.add('lv-pa-parent-section');
 const print=el('div',null,'lv-pa-parent-report');print.id='lv-pa-parent';
 print.append(el('h2','Learning Vault WA · Learning progress'),el('p',(includeName&&access.member.displayName?access.member.displayName+' · ':'')+'Year '+access.member.yearGroup+' · '+(course||'All enrolled subjects')+' · '+(days?'Last '+days+' days':'All available history')+' · '+date(Date.now()),'lv-pa-muted'),el('p',summary.scopes+' of '+total+' mapped scopes practised · '+summary.attempts+' completed assessments · '+summary.review+' suggested for review.'));
 if(summary.latest.length)print.append(table(['Topic','Latest result','Highest sampled level','Next step'],summary.latest.map(({latest:r})=>[r.course+' · '+r.title,r.correct+'/9 · '+date(r.completedMs),A.labels[r.highest],A.guidance(r)])));
 else print.append(el('p','No completed adaptive assessments are recorded for this selection.'));
 print.append(el('h3','How to support learning'),el('p','Choose a topic suggested for review, revisit its explanations together, and encourage the student to explain a worked example before retrying. Use the separate independent mastery and retention checks for stronger evidence.'),el('p','This report uses browser-calculated, formative practice evidence. Question sets and difficulty paths differ. No school grade, scaled ability score or mastery certification is inferred; missing results do not mean the student is struggling.','lv-pa-muted'));
 const opts=el('label',null,'lv-pa-inline'),check=el('input');check.type='checkbox';check.checked=includeName;check.addEventListener('change',()=>{includeName=check.checked;render()});opts.append(check,el('span','Include my display name'));
 const controls=el('div',null,'lv-pa-actions');controls.append(opts,button('Print / save PDF',()=>{document.body.classList.add('lv-pa-print');window.addEventListener('afterprint',()=>document.body.classList.remove('lv-pa-print'),{once:true});window.print()},true));panel.append(controls,print);return panel
}
function render(){
 if(!uid||!isStudent(access))return;
 host.replaceChildren(el('h2','Adaptive learning analytics'),el('p','See what you have practised, how you responded to challenge and what to revise next. These results are separate from mastery and school grades.','lv-pa-muted'));
 const permitted=catalogue(),courses=[...new Set(permitted.map(o=>o.course))].sort();if(course&&!courses.includes(course))course='';
 const filters=el('div',null,'lv-pa-filters'),c=field('Subject',[['','All enrolled subjects'],...courses.map(x=>[x,x])],course,v=>{course=v;shareKey='';render()}),period=field('Period',[[0,'All available history'],[30,'Last 30 days'],[90,'Last 90 days']],days,v=>{days=Number(v);shareKey='';render()});filters.append(c.wrap,period.wrap);host.append(filters);
 const rows=visible(),summary=A.summarize(rows),total=permitted.filter(o=>!course||o.course===course).length,metrics=el('div',null,'lv-pa-metrics');metrics.append(metric(summary.scopes+'/'+total,'Scopes practised'),metric(summary.attempts,'Completed attempts'),metric(summary.review,'Review priorities'),metric(rows.filter(r=>r.privateSynced||r.sharedClasses.length).length,'Cloud-saved reports'));host.append(metrics);
 const info=el('p',notice||[privateError?'Private account sync unavailable.':latestPrivateCount()+' privately synced.',classError||rooms.length+' joined class'+(rooms.length===1?'':'es')+' available for sharing.',capped?'Cloud history is capped; older records may not appear.':''].filter(Boolean).join(' '),'lv-pa-notice');info.setAttribute('role','status');host.append(info);
 const actions=el('div',null,'lv-pa-actions'),refreshButton=button('Refresh records',refresh,true),syncButton=button(syncEnabled(uid)?'Sync saved browser reports':'Enable private sync and upload saved reports',privateSync,true);refreshButton.disabled=busy;syncButton.disabled=busy;actions.append(refreshButton,syncButton);
 if(syncEnabled(uid))actions.append(button('Stop future private sync',()=>{setSync(uid,false);notice='Automatic private sync stopped. Previously saved records remain.';render()},true));
 host.append(actions,el('p','Private sync, when available, saves future completed summaries to your own account. Only the selected subject’s saved browser reports are uploaded by this button. It does not share with teachers.','lv-pa-muted'));
 const progress=section('Your next learning steps','Latest attempt in each sampled scope. Compare the opening curriculum-level testlet only as a rough practice signal, not a measured growth score.');
 if(!summary.latest.length)progress.append(el('p','No completed adaptive assessment matches these filters yet.'),link('Start an adaptive assessment →','adaptive-assessment.html'));
 for(const {latest:r,previous:p,attempts} of summary.latest){
  const item=el('article',null,'lv-pa-topic'),top=el('div',null,'lv-pa-topic-head');top.append(el('div',r.course+' · '+r.title,'lv-pa-topic-title'),status(A,r));item.append(top,el('p',r.correct+'/9 correct · '+dateTime(r.completedMs)+' · '+attempts+' recorded attempt'+(attempts===1?'':'s')+(r.repeatCount?' · '+r.repeatCount+' repeated question IDs':''),'lv-pa-muted'),reportPath(A,r),el('p','Highest level with at least 2/3 correct: '+A.labels[r.highest]+'. '+A.guidance(r)));
  if(p)item.append(el('p','Opening curriculum testlet: '+p.stageCorrect[0]+'/3 → '+r.stageCorrect[0]+'/3 (different questions; not calibrated).','lv-pa-muted'));
  item.append(link('Review lessons or retry →',href(r.outcomeId)));progress.append(item)
 }host.append(progress);
 const shared=section('Share a result with your teacher','Choose a completed assessment and one of the classes you joined. No questions, answers or grading marks are shared; the class teacher and site administrator can see the summary. Sharing is optional. You can also choose to share future results in the selected subject with one class from this browser.');
 if(rows.length&&rooms.length){
  if(!rows.some(r=>r.key===shareKey))shareKey=rows[0].key;if(!rooms.some(r=>r.code===shareRoom))shareRoom=rooms[0].code;
  const rsel=field('Assessment',rows.map(r=>[r.key,r.course+' · '+r.title+' · '+dateTime(r.completedMs)]),shareKey,v=>{shareKey=v;rememberClass=false;render()}),roomsel=field('Share with',rooms.map(r=>[r.code,(r.name||'Class')+' ('+r.code+')']),shareRoom,v=>{shareRoom=v;rememberClass=false;render()}),block=el('div',null,'lv-pa-filters');block.append(rsel.wrap,roomsel.wrap);shared.append(block);
  const r=rows.find(x=>x.key===shareKey),already=r.sharedClasses.includes(shareRoom),current=autoClass(uid,r.course);
  const toggle=el('label',null,'lv-pa-inline'),check=el('input');check.type='checkbox';check.checked=rememberClass;check.addEventListener('change',()=>{rememberClass=check.checked;render()});toggle.append(check,el('span','Also share future '+r.course+' results with this class from this browser.'));
  const b=button(already?(rememberClass?'Enable future sharing':'Already shared'):'Share selected result',share);b.disabled=busy||(already&&!rememberClass);const shareActions=el('div',null,'lv-pa-actions');shareActions.append(b);shared.append(toggle,shareActions);
  if(current){shared.append(el('p','Automatic sharing for '+r.course+' is enabled for '+(rooms.find(x=>x.code===current)?.name||'a previously selected class')+'.','lv-pa-muted'),button('Stop future sharing in this subject',()=>{setAutoClass(uid,r.course,'');notice='Automatic class sharing stopped. Previously shared reports remain.';rememberClass=false;render()},true))}

 }else shared.append(el('p',!rooms.length?'No joined class is available. You can still use your local and parent reports.':'Complete an adaptive assessment first.'),link('Manage my classes →','student-classes.html'));
 host.append(shared,parentReport(rows,summary,total))
}
if(host)observeAccess(s=>{
 if(!s?.ready||!isStudent(s)){++token;uid=null;access=null;cloudRows=[];classRows=[];localRows=[];rooms=[];busy=false;includeName=false;shareKey='';shareRoom='';rememberClass=false;host.replaceChildren(el('p','Sign in with an approved student account to view your own progress.'));return}
 const next=s.user.uid;if(uid===next&&JSON.stringify(access?.member)===JSON.stringify(s.member))return;
 uid=next;access=s;course='';days=0;shareRoom='';shareKey='';includeName=false;rememberClass=false;refresh()
});
