// Evidence-based recommendations only, not automatically assigned marks or claims of mastery.
import {buildSchedule,reviewRoute} from '../revision-plan-2027/spaced-core.mjs?v=1';
import {dayKey,daysBetween,load as loadExams} from '../exam-planner-2027/core.mjs?v=1';
import {el,link,metric} from '../progress-2027/ui.mjs?v=1';
const permittedHref=h=>typeof h==='string'&&/^(topic-hub|adaptive-assessment|student-results|personal-revision|exam-planner)\.html(?:[?#]|$)/.test(h);
export function automatedPlan(A,rows,records,{exams=[],budget=25,now=Date.now(),available=()=>true}={}){
 const scopes=rows.map(r=>r.o),valid=new Set(scopes.map(o=>o.id)),schedule=buildSchedule(A,scopes,records,{now}),due=new Map(schedule.due.map(r=>[r.scope.id,r])),today=dayKey(new Date(now)),deadlines=new Map();
 for(const e of exams){const d=daysBetween(today,e.date);if(!Number.isFinite(d)||d<0||d>366)continue;for(const id of e.scopeIds||[]){if(!valid.has(id)||A.byId.get(id)?.course!==e.course)continue;if(!deadlines.has(id)||d<deadlines.get(id))deadlines.set(id,d)}}
 const candidates=[];
 for(const r of rows){const o=r.o,d=deadlines.get(o.id),s=due.get(o.id),urgent=d!==undefined&&d<=14,waiting=r.state==='waiting',secure=r.state==='secure';if(secure&&!s)continue;
 let actions=(r.actions||[]).filter(a=>permittedHref(a.href)&&available(a.href)&&Number.isInteger(a.minutes)&&a.minutes>0);
 if(waiting)actions=actions.filter(a=>a.href.startsWith('adaptive-assessment.html')||a.href.startsWith('topic-hub.html'));
 if(s&&!['resume','retention','review','practice','teacher','reassess'].includes(r.state)){const href=reviewRoute(o,'reassess');if(available(href))actions.unshift({href,label:'Complete spaced adaptive review',minutes:10})}
 if(!actions.length)continue;
 let priority=r.state==='resume'?200:r.state==='retention'?190:r.state==='review'||r.state==='practice'||r.state==='teacher'?140:s?125:urgent?110:r.priority||20;
 if(d!==undefined)priority+=Math.max(0,30-d);
 const reason=[d!==undefined?'Exam '+(d===0?'today':d+' day'+(d===1?'':'s')+' away'):'',s?'Spaced topic review due':'',waiting?'Reserved delayed check is not open yet':'',r.reason].filter(Boolean).join(' · ');
 candidates.push({scope:o,action:actions[0],priority,reason,stage:r.label,examDays:d,spacedDue:!!s});
 }
 candidates.sort((a,b)=>b.priority-a.priority||(a.examDays??999)-(b.examDays??999)||a.scope.title.localeCompare(b.scope.title));
 const tasks=[],used=new Set(),hrefs=new Set();let minutes=0;
 for(const t of candidates){if(tasks.length>=6||minutes+t.action.minutes>budget||used.has(t.scope.id)||hrefs.has(t.action.href))continue;tasks.push(t);used.add(t.scope.id);hrefs.add(t.action.href);minutes+=t.action.minutes}
 return {tasks,minutes,budget,due:schedule.due.length,examLinked:tasks.filter(t=>t.examDays!==undefined).length,remaining:Math.max(0,candidates.length-tasks.length),masteryAwarded:false};
}
export function automatedPanel(A,rows,records,{storage,uid,budget=25,now=Date.now(),available=()=>true}={}){
 const examAccess=available('exam-planner.html'),exams=examAccess?loadExams(storage,uid,rows.map(r=>r.o)).state.exams:[],plan=automatedPlan(A,rows,records,{exams,budget,now,available}),p=el('section',null,'lv-pw-auto');p.append(el('h3','Today’s suggested plan'),el('p','Automatically updated from your current learning evidence, due reviews and upcoming exams. Time estimates are flexible; do not rush independent checks.','lv-pw-muted'));
 const m=el('div',null,'lv-pw-metrics');m.append(metric(plan.minutes+'/'+budget+' min','Estimated study time'),metric(plan.due,'Spaced scopes due'),metric(plan.examLinked,'Exam-linked activities'));p.append(m);
 for(const t of plan.tasks){const n=el('article',null,'lv-pw-card');n.append(el('small',t.scope.course+' · '+t.action.minutes+' min'),el('h4',t.scope.title),el('strong',t.stage),el('p',t.reason,'lv-pw-muted'),link(t.action.label+' →',t.action.href));p.append(n)}
 if(!plan.tasks.length)p.append(el('p','No eligible activity fits the selected time. Increase your study budget or browse lessons.','lv-pw-muted'));
 if(plan.remaining)p.append(el('p',plan.remaining+' other recommendations are available in the full scope list.','lv-pw-muted'));
 if(examAccess)p.append(link('Manage upcoming exams →','exam-planner.html'));return p;
}
