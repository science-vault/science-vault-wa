import {observeAccess} from '../../access-client.mjs?v=2026.10.9-classes';
import {canStudy} from '../../registration-options.mjs?v=2026.10.11-geography';
import {A,loadPrivate} from '../progress-2027/data.mjs?v=1';
import '../pathways-2027/core.js?v=1';
import {el,button,field,metric,link,table} from '../progress-2027/ui.mjs?v=1';
import {roleAccess,makeSnapshot,normalized,overview,stateInfo,reviewState,secureState,activityTitle,date} from './core.mjs?v=1';
import {parentSubjects} from '../analytics-2027/core.mjs';
import {watchLinks,watchReport,publish,withdraw,errorText} from './data.mjs?v=1';

const host=document.getElementById('parent-root'),role=host?.dataset.mode,P=globalThis.LVPersonalPathway2027,cache=new Map();
let uid=null,access=null,seq=0,watchSeq=0,stopLinks=null,stopReport=null,links=[],selected='',remote=null,local=null,cloudNote='',msg='',linkNote='',reportNote='',busy=false,preparing=false,manifest=null,course='',filter='',confirmShare=false,linkOnline=false,reportOnline=false;
const selectedLink=()=>links.find(l=>l.id===selected);
const timestamp=d=>d?.publishedAt?.toMillis?.()||0;
function clear(){seq++;watchSeq++;stopLinks?.();stopReport?.();stopLinks=stopReport=null;links=[];selected='';remote=null;local=null;manifest=null;linkOnline=false;reportOnline=false;confirmShare=false;busy=false;preparing=false;course='';filter='';msg='';linkNote='';reportNote='';cloudNote=''}
async function catalogue(y){if(!cache.has(y))cache.set(y,fetch(new URL('../curriculum-planner/year'+y+'.json',import.meta.url)).then(r=>{if(!r.ok)throw Error('Lesson catalogue unavailable');return r.json()}).catch(e=>{cache.delete(y);throw e}));return cache.get(y)}
async function prepare(){
 if(role!=='student'||!uid)return;const who=uid,t=seq;preparing=true;local=null;confirmShare=false;cloudNote='';render();
 try{
  const s=access,year=s.member.yearGroup,scopes=A.scopes.filter(o=>o.year===year&&canStudy(s.member,o.course,year,false));
  const [m,priv]=await Promise.all([catalogue(year),loadPrivate(who).catch(()=>null),import('../outcomes-2027/physics-map.js')]);if(t!==seq||uid!==who)return;
  manifest=m;const evidence=P.readLocal(localStorage,who),draft=makeSnapshot(A,P,s.member,scopes,m,globalThis.PhysicsOutcomeMap2027,evidence,priv?.records||[]);const view=normalized(A,draft);if(!view)throw Error('The available learning evidence could not be validated.');
  local={draft,view};cloudNote=priv?('Includes available browser evidence and private adaptive summaries'+(priv.capped?' (cloud history capped).':'.')):'Includes available browser evidence only; private cloud records could not be loaded.';
 }catch(e){if(t!==seq||uid!==who)return;cloudNote='Preview unavailable: '+errorText(e)}finally{if(t===seq&&who===uid){preparing=false;render()}}
}
function choose(id){
 selected=id;stopReport?.();stopReport=null;remote=null;reportOnline=false;reportNote='Checking for a shared snapshot…';confirmShare=false;course='';filter='';const l=selectedLink(),t=++watchSeq,who=uid;render();if(!l||!uid)return;
 try{stopReport=watchReport(uid,role,l,(d,online)=>{
  if(t!==watchSeq||who!==uid)return;remote=null;reportOnline=online;reportNote=online?'No progress snapshot has been shared yet.':'Live connection required. Cached learner reports are not displayed.';
  if(d&&online){const view=normalized(A,d);if(view){remote={view,published:timestamp(d)};reportNote='';if(role==='parent'){const y=view.yearGroup;manifest=null;catalogue(y).then(m=>{if(t===watchSeq&&who===uid){manifest=m;render()}}).catch(()=>{})}}else reportNote='The shared report could not be validated. Ask the learner to publish a new snapshot.'}
  render()
 },e=>{if(t!==watchSeq||who!==uid)return;remote=null;reportOnline=false;reportNote=errorText(e);render()})}catch(e){reportNote=errorText(e);render()}
}
function startLinks(){
 const who=uid,t=seq;linkNote='Checking approved links…';render();
 try{stopLinks=watchLinks(uid,role,(rows,online,capped)=>{
  if(t!==seq||who!==uid)return;const previousLink=selectedLink();links=rows;linkOnline=online;linkNote=!online?'Live connection required. Cached links are not displayed.':capped?'Showing first 100 approved links.':'';
  if(!online||!links.length){selected='';stopReport?.();stopReport=null;++watchSeq;remote=null;reportOnline=false;confirmShare=false;render();return}
  if(!links.some(l=>l.id===selected)||!stopReport)choose(links[0].id);else if(previousLink?.createdAt?.toMillis?.()!==selectedLink()?.createdAt?.toMillis?.())choose(selected);else render()
 },e=>{if(t!==seq||who!==uid)return;links=[];selected='';stopReport?.();stopReport=null;++watchSeq;remote=null;linkOnline=false;reportOnline=false;confirmShare=false;linkNote=errorText(e);render()})}catch(e){linkNote=errorText(e);render()}
}
async function share(remove=false){
 const l=selectedLink(),who=uid,t=seq;if(!l||!linkOnline||busy||(!remove&&(!local||!confirmShare)))return;
 if(remove&&!window.confirm('Withdraw this adult’s online access to the current snapshot? Previously downloaded or printed copies cannot be recalled.'))return;
 busy=true;msg=remove?'Withdrawing snapshot…':'Publishing snapshot…';render();
 try{if(remove)await withdraw(who,l);else await publish(who,l,local.draft);if(t===seq&&who===uid){msg=remove?'Snapshot withdrawn.':'Progress snapshot published.';confirmShare=false}}
 catch(e){if(t===seq&&who===uid)msg=errorText(e)}finally{if(t===seq&&who===uid){busy=false;render()}}
}
function report(view,printedDate,preview=false){
 const panel=el('section',null,'lv-pd-report');panel.append(el('div',preview?'Preview · not yet shared':'Snapshot published '+date(printedDate),'lv-pd-context'),el('h2','Year '+view.yearGroup+' learning overview'),el('p','Formative learning evidence available at publication, not school grades or a calibrated ability score. Independent check status comes from the learner’s browser.','lv-pa-muted'));
 const courses=[...new Set(view.rows.map(r=>r.scope.course))].sort();if(course&&!courses.includes(course))course='';
 const filtered=view.rows.filter(r=>!course||r.scope.course===course),stats=overview(filtered),metrics=el('div',null,'lv-pa-metrics');metrics.append(metric(stats.sampled+'/'+stats.scopes,'Scopes sampled'),metric(stats.secure,'Secure at delayed check'),metric(stats.review,'Review recommended'),metric(stats.due,'Review / retention due'));panel.append(metrics);
 const subjectRows=parentSubjects(filtered),subjectPanel=el('section',null,'lv-pd-report');subjectPanel.append(el('h3','Subject progress at a glance'),el('p','Scope coverage counts sampled curriculum areas, not marks or all lessons. Delayed checks come from the learner’s browser; an absent result does not mean low performance.','lv-pa-muted'));if(subjectRows.length){const bars=el('div',null,'lv-analytics-bars');for(const x of subjectRows){const bar=el('div',null,'lv-analytics-meter'),progress=el('progress');progress.max=x.scopes;progress.value=x.sampled;progress.setAttribute('aria-label',x.course+' scope coverage');bar.append(el('strong',x.course),el('span',x.sampled+'/'+x.scopes+' sampled'),progress);bars.append(bar)}subjectPanel.append(bars,table(['Subject','Delayed evidence secure','Review suggestions','Review / retention due','Scopes with earlier samples','Latest shared sample'],subjectRows.map(x=>[x.course,x.secure+'/'+x.scopes,x.review,x.due,x.earlier,x.latest?date(x.latest):'—'])))}else subjectPanel.append(el('p','No included subject evidence.'));if(!preview&&printedDate&&Date.now()-printedDate>30*86400000)subjectPanel.append(el('p','This snapshot is over 30 days old. Ask your learner to publish an updated report if they choose.','lv-pa-notice'));panel.append(subjectPanel);
 const filters=el('div',null,'lv-pa-filters lv-pd-controls');filters.append(field('Subject',[['','All included subjects'],...courses.map(c=>[c,c])],course,v=>{course=v;render()}).wrap,field('Show',[['','All curriculum scopes'],['review','Review recommended'],['due','Review or retention due'],['secure','Secure at delayed check'],['notSampled','No adaptive result']],filter,v=>{filter=v;render()}).wrap);panel.append(filters);
 const needs=filtered.filter(r=>reviewState(r)||r.state==='retention'||r.state==='revision'||r.state==='reassess').slice(0,3),plan=el('section',null,'lv-pd-home');plan.append(el('h3','Suggested home learning'));
 if(needs.length)for(const r of needs){const item=el('div',null,'lv-pd-home-item');item.append(el('strong',r.scope.title),el('p',stateInfo[r.state][1]));const title=activityTitle(r,manifest);if(title)item.append(el('p','Learner’s suggested lesson: '+title,'lv-pa-muted'));plan.append(item)}else plan.append(el('p','No immediate review or retention priority is visible. Encourage short regular retrieval and ask what your learner can explain independently.'));
 panel.append(plan);
 const rows=filtered.filter(r=>filter==='review'?reviewState(r):filter==='due'?r.state==='retention'||r.state==='revision':filter==='secure'?secureState(r):filter==='notSampled'?r.correct<0:true),list=el('div',null,'lv-pd-topics');
 for(const r of rows){const n=el('article',null,'lv-pd-topic'),head=el('div',null,'lv-pd-topic-head');head.append(el('small',r.scope.course,'lv-pd-context'),el('span',stateInfo[r.state][0],'lv-pd-status '+(reviewState(r)?'review':secureState(r)?'secure':r.state==='start'?'missing':'progress')));n.append(head,el('h3',r.scope.title));
 const evidence=r.correct<0?'No adaptive practice result shared':r.correct+'/9 correct · '+A.labels[r.highest]+' · '+date(r.latestMs)+(r.repeat?' · '+r.repeat+' previously seen':'');n.append(el('p',evidence,'lv-pa-muted'));
 if(r.previousCorrect>=0)n.append(el('p','Earlier shared sample: '+r.previousCorrect+'/9 ('+date(r.previousMs)+'). Different question sets are not directly comparable.','lv-pa-muted'));
 n.append(el('p','Linked lessons completed: '+r.completed+' of '+r.mapped+' · '+(r.check==='initial'?'Not independently checked':r.check==='secure'?'Delayed independent check passed':r.check==='review'?'Independent check needs review':r.check==='due'?'Delayed check due':'Initial check passed; waiting for delayed check'),'lv-pa-muted'),el('p',stateInfo[r.state][1]));
 const title=activityTitle(r,manifest);if(title)n.append(el('p','Suggested lesson: '+title,'lv-pa-muted'));list.append(n)}
 if(!rows.length)list.append(el('p','No topics match these filters.'));panel.append(el('h3','Topic-by-topic progress'),list,el('p','Lesson mappings can overlap between scopes; counts must not be added together. Missing evidence is not low attainment.','lv-pa-muted'));return panel
}
function render(){
 if(!uid)return;host.replaceChildren();
 if(role==='parent')host.append(el('p','Only learner-authorised snapshots from approved links are shown. This is not a live classroom surveillance feed.','lv-pa-muted'));
 if(linkNote)host.append(el('p',linkNote,'lv-pa-notice'));if(!links.length)host.append(el('p',role==='parent'?'No approved learner link is available. Ask the site owner to verify your relationship and connect the accounts.':'No approved parent / carer link is available. You can still preview and print your own report; ask the site owner to approve a link.','lv-pa-muted'));
 if(links.length){const controls=el('div',null,'lv-pa-filters lv-pd-controls');controls.append(field(role==='parent'?'Linked learner':'Choose linked adult',links.map(l=>[l.id,role==='parent'?l.studentName||'Linked learner':l.parentName||'Linked adult']),selected,choose).wrap);host.append(controls);if(reportNote)host.append(el('p',reportNote,'lv-pa-notice'))}
 if(role==='parent'){
  if(remote){const actions=el('div',null,'lv-pd-controls');actions.append(button('Print progress snapshot',()=>window.print(),true));host.append(actions,report(remote.view,remote.published))}
 }else{
  const toolbar=el('div',null,'lv-pd-controls'),b=button(preparing?'Preparing preview…':'Refresh my progress preview',prepare,true);b.disabled=preparing||busy;toolbar.append(b);host.append(toolbar);if(cloudNote)host.append(el('p',cloudNote,'lv-pa-muted'));
  if(local){const consent=el('section',null,'lv-pd-consent');consent.append(el('h3','Choose whether to share'),el('p','The selected adult will receive the snapshot below, including all included subjects, lesson completion counts and formative/independent check status. No individual questions, answers or class records are included. A later update requires a new publish action.'));
   if(selectedLink()){const label=el('label',null,'lv-pd-check'),check=el('input');check.type='checkbox';check.checked=confirmShare;check.disabled=busy||!linkOnline;check.addEventListener('change',()=>{confirmShare=check.checked;render()});label.append(check,el('span','I agree to share this snapshot with the selected approved adult.'));const send=button('Publish to selected adult',()=>share(false));send.disabled=busy||!linkOnline||!confirmShare;const remove=button('Withdraw current share',()=>share(true),true);remove.disabled=busy||!linkOnline;consent.append(label,send,remove);if(remote)consent.append(el('p','Last shared '+date(remote.published)+'.','lv-pa-muted'))}
   const printBtn=button('Print my preview',()=>window.print(),true);consent.append(printBtn);host.append(consent,report(local.view,0,true))}
  if(!local&&links.length){const remove=button('Withdraw current share',()=>share(true),true);remove.disabled=busy||!linkOnline;host.append(remove)}if(msg)host.prepend(el('p',msg,'lv-pa-notice'));
 }
 host.append(el('p','You may withdraw an online share; previously printed copies cannot be recalled. Keep learner information private.','lv-pa-muted'))
}
if(host&&['parent','student'].includes(role))observeAccess(s=>{
 if(!roleAccess(s,role)){clear();uid=null;access=null;host.replaceChildren(el('p',s?.ready?'Sign in with an approved '+(role==='parent'?'verified parent / carer':'student')+' account.':'Checking account access…'),link('My account','account.html'));return}
 if(uid===s.user.uid&&JSON.stringify(access?.member)===JSON.stringify(s.member))return;clear();uid=s.user.uid;access=s;startLinks();if(role==='student')prepare()
});
