import {observeAccess} from '../../access-client.mjs?v=2026.10.9-classes';
import {canStudy} from '../../registration-options.mjs?v=2026.10.11-geography';
import {A,isStudent,loadPrivate,listStudentClasses,loadStudentClass} from '../progress-2027/data.mjs?v=1';
import './core.js?v=1';
import {el,button,link,field,metric,dateTime} from '../progress-2027/ui.mjs?v=1';
const P=globalThis.LVPersonalPathway2027,host=document.getElementById('personalised-pathway');
if(host&&P){
const compact=host.dataset.compact==='true',manifests=new Map();
let uid=null,access=null,ticket=0,manifest=null,cloud=[],course='',budget=25,filter='',expanded=false,loading=false,cloudNote='',catalogNote='',search='';
const scopes=()=>A.scopes.filter(o=>o.year===access.member.yearGroup&&canStudy(access.member,o.course,o.year,false));
const statusColor=r=>['review','practice','teacher'].includes(r.state)?'review':r.state==='retention'?'due':r.state==='secure'?'secure':r.state==='waiting'?'waiting':'active';
async function getManifest(year){if(!manifests.has(year))manifests.set(year,fetch(new URL('../curriculum-planner/year'+year+'.json',import.meta.url)).then(r=>{if(!r.ok)throw Error('Lesson catalogue unavailable');return r.json()}).catch(e=>{manifests.delete(year);throw e}));return manifests.get(year)}
async function refresh(){
 const owner=uid,year=access.member.yearGroup,t=++ticket;loading=true;cloudNote='Checking available cloud summaries…';catalogNote='Loading linked lessons…';manifest=null;cloud=[];render();
 const manifestTask=getManifest(year).then(m=>{if(t!==ticket||owner!==uid)return;manifest=m;catalogNote='';render()},()=>{if(t!==ticket||owner!==uid)return;catalogNote='Lesson catalogue could not load. Assessment and mastery links remain available.';render()});
 const cloudTask=(async()=>{const [priv,rooms]=await Promise.allSettled([loadPrivate(owner),listStudentClasses(owner)]);if(t!==ticket||owner!==uid)return;
  const lists=[],limited=[];if(priv.status==='fulfilled'){lists.push(priv.value.records);if(priv.value.capped)limited.push('private record limit')}else limited.push('private sync unavailable');
  if(rooms.status==='fulfilled'){const results=await Promise.allSettled(rooms.value.map(room=>loadStudentClass(owner,room)));if(t!==ticket||owner!==uid)return;for(const x of results){if(x.status==='fulfilled'){lists.push(x.value.records);if(x.value.capped)limited.push('class record limit')}else limited.push('some class records unavailable')}}else limited.push('class records unavailable');
  cloud=A.merge(...lists);cloudNote=cloud.length?cloud.length+' cloud-saved adaptive summaries available'+(limited.length?' ('+[...new Set(limited)].join('; ')+')':'')+'.':(limited.length?'Using browser evidence only ('+[...new Set(limited)].join('; ')+').':'No cloud-saved adaptive summaries yet.');render()
 })().catch(()=>{if(t===ticket&&owner===uid){cloudNote='Cloud summaries could not load. Browser evidence is still available.';render()}});
 await Promise.allSettled([manifestTask,cloudTask]);if(t===ticket&&owner===uid){loading=false;render()}
}
function topicCard(r,planned=false){
 const card=el('article',null,'lv-pw-topic'),head=el('div',null,'lv-pw-topic-head'),name=el('div');name.append(el('small',r.o.course+' · Year '+r.o.year,'lv-pw-muted'),el('h3',r.o.title));head.append(name,el('span',r.label,'lv-pw-badge '+statusColor(r)));card.append(head,el('p',r.reason,'lv-pw-reason'));
 if(r.adaptive){const a=r.adaptive;card.append(el('p','Adaptive: '+a.correct+'/9 · '+A.labels[a.highest]+' · '+(a.repeatCount?a.repeatCount+' previously exposed IDs':'no previously exposed IDs recorded')+(a.privateSynced||a.sharedClasses?.length?' · cloud summary available':''),'lv-pw-muted'))}
 if(r.targeted)card.append(el('p','Targeted practice: '+r.targeted.correct+'/5 · '+r.targeted.repeatCount+' previously exposed IDs','lv-pw-muted'));
 card.append(el('p','Independent evidence: '+r.check.label+(r.check.state==='waiting'?' · opens '+dateTime(r.check.due):'')+(r.lessonCount?' · '+r.completed+'/'+r.lessonCount+' mapped lessons completed':''),'lv-pw-muted'));
 if(r.focus.length)card.append(el('p','Missed skill labels in this browser: '+r.focus.join(' · '),'lv-pw-focus'));
 if(r.lesson&&r.actions.some(a=>a.href.startsWith('topic-hub.html')))card.append(el('p',r.lesson.fit?'Lesson selected by matching available missed skill labels to lesson titles/topics.':r.lesson.weak?'Lesson selected from recent lesson-check evidence.':'Lesson selected from the linked scope; the exact missed concept may need further checking.','lv-pw-muted'));
 const actions=el('div',null,'lv-pw-actions');for(const [i,a] of r.actions.entries()){const x=el('a',a.label,'lv-pw-button'+(i?' secondary':''));x.href=a.href;actions.append(x);if(planned&&i===0)actions.append(el('small','Approx. '+a.minutes+' min','lv-pw-muted'))}if(actions.children.length)card.append(actions);return card
}
function render(){
 if(!uid||!isStudent(access))return;
 host.replaceChildren(el('h2','Your personalised learning pathway'),el('p','A suggested plan using your assessment, lesson, revision and retention evidence. Finish a lesson or check, then return here for updated recommendations.','lv-pw-muted'));
 const evidence=P.readLocal(localStorage,uid),permitted=scopes(),rows=P.build(permitted,manifest,globalThis.PhysicsOutcomeMap2027,evidence,cloud);
 const courses=[...new Set(permitted.map(o=>o.course))].sort();if(course&&!courses.includes(course))course='';const chosen=rows.filter(r=>!course||r.o.course===course);
 const metrics=el('div',null,'lv-pw-metrics');metrics.append(metric(chosen.filter(r=>r.adaptive).length+'/'+chosen.length,'Scopes sampled'),metric(chosen.filter(r=>['review','practice','teacher'].includes(r.state)).length,'Review priorities'),metric(chosen.filter(r=>r.check.state==='due').length,'Retention checks due'),metric(chosen.filter(r=>r.check.state==='secure').length,'Secure at follow-up'));host.append(metrics);
 const filters=el('div',null,'lv-pw-filters');filters.append(field('Subject',[['','All enrolled subjects'],...courses.map(c=>[c,c])],course,v=>{course=v;expanded=false;render()}).wrap,field('Time available',[[15,'15 minutes'],[25,'25 minutes'],[40,'40 minutes']],budget,v=>{budget=Number(v);render()}).wrap);host.append(filters);
 const note=el('p',[catalogNote,cloudNote].filter(Boolean).join(' '),'lv-pw-muted');note.setAttribute('role','status');host.append(note);
 const plan=P.today(chosen,budget);host.append(el('h3','Today’s suggested plan'),el('p',plan.length?'Start with the most important recommendation. Estimates are flexible; do not rush independent checks.':'No urgent action is suggested. Browse your available topics or revisit daily revision.','lv-pw-muted'));
 if(plan.length){const list=el('div',null,'lv-pw-list');for(const r of plan)list.append(topicCard(r,true));host.append(list)}
 else host.append(link('Open daily revision →','student-results.html#daily-revision'),link('Browse lessons →','topic-hub.html'));
 if(compact){host.append(link('View the full learning pathway →','student-results.html#personalised-pathway'));return}
 const details=el('section',null,'lv-pw-all');details.append(el('h3','All mapped learning scopes'),el('p','Select a subject or stage to see the next action for each scope. Unassessed topics are not marked as weak.','lv-pw-muted'));
 const moreFilters=el('div',null,'lv-pw-filters');moreFilters.append(field('Stage',[['','All stages'],['review','Review or targeted practice'],['retention','Retention due'],['check','Ready for independent check'],['reassess','Ready to reassess'],['teacher','Fresh teacher evidence needed'],['start','Not yet sampled'],['secure','Secure at follow-up']],filter,v=>{filter=v;expanded=false;render()}).wrap);
 const searchLabel=el('label','Search scopes','lv-pa-field'),input=el('input');input.type='search';input.placeholder='e.g. cells, calculus';input.value=search;input.addEventListener('change',()=>{search=input.value;expanded=false;render()});searchLabel.append(input);moreFilters.append(searchLabel);details.append(moreFilters);
 const visible=chosen.filter(r=>(!filter||(filter==='review'?['review','practice'].includes(r.state):filter==='secure'?r.check.state==='secure':r.state===filter))&&(!search||[r.o.title,r.o.course,r.o.strand].join(' ').toLowerCase().includes(search.toLowerCase().trim())));details.append(el('p',visible.length+' scope'+(visible.length===1?'':'s')+' in this selection','lv-pw-muted'));
 const n=expanded?visible.length:Math.min(12,visible.length);for(const r of visible.slice(0,n))details.append(topicCard(r));if(n<visible.length)details.append(button('Show all '+visible.length+' scopes',()=>{expanded=true;render()},true));if(!visible.length)details.append(el('p','No scopes match these filters.'));
 const refreshBtn=button(loading?'Refreshing…':'Refresh evidence',refresh,true);refreshBtn.disabled=loading;details.append(refreshBtn,el('p','Recommendations are rule-based and formative, not official grades or calibrated learning levels. Detailed skill evidence and targeted practice stay in this browser. Only the independent check and its delayed follow-up can establish the sampled core-scope status. A different device may have only cloud adaptive summaries.','lv-pw-muted'));host.append(details)
}
observeAccess(s=>{
 if(!isStudent(s)){++ticket;uid=null;access=null;manifest=null;cloud=[];host.replaceChildren(el('p','Sign in with an approved student account to see your personal pathway.'));return}
 const next=s.user.uid;if(uid===next&&JSON.stringify(access?.member)===JSON.stringify(s.member))return;uid=next;access=s;course='';filter='';search='';expanded=false;refresh()
});
for(const event of ['vault-mastery-updated','vault-revision-updated','vault-physics-outcomes-updated','vault-course-outcomes-updated','storage','pageshow','focus'])window.addEventListener(event,()=>{if(uid&&access)render()});
}
