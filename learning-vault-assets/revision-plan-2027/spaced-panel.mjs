import {buildSchedule,calendar,reviewRoute} from './spaced-core.mjs';
import {el,field,metric,link,table} from '../progress-2027/ui.mjs?v=1';
const dateTime=t=>new Date(t).toLocaleString('en-AU',{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'});
export function spacedPanel(A,scopes,records,{now=Date.now(),focus='due',range=7,limit=3,onFocus,onRange,onLimit,flashcards=true,adaptiveAccess=true}={}){
 const schedule=buildSchedule(A,scopes,records,{now}),p=el('section',null,'lv-mr-panel lv-spaced-panel');p.id='spaced-review';p.dataset.nextReview=String(schedule.upcoming[0]?.due||0);
 p.append(el('h2','Spaced topic review'),el('p','Review curriculum topics just as they become due. Your available completed adaptive assessments set the next review date; lesson flashcards have their own schedule.','lv-pa-muted'));
 const stats=el('div',null,'lv-mr-metrics');stats.append(metric(schedule.due.length,'Due now'),metric(schedule.upcoming.length,'Scheduled later'),metric(schedule.unassessed.length,'Not assessed'));p.append(stats);
 if(schedule.conflicts)p.append(el('p',schedule.conflicts+' conflicting saved assessment copies were excluded. Complete a fresh check if affected.','lv-pa-notice'));
 if(!adaptiveAccess)p.append(el('p','Adaptive assessment access is unavailable. You can view your schedule, but review links are disabled.','lv-pa-notice'));
 const controls=el('div',null,'lv-pa-filters');
 controls.append(field('Review queue',[['due','Due now'],['upcoming','Upcoming'],['unassessed','Not assessed'],['all','All topics']],focus,onFocus).wrap,field('Calendar',[7,14,30].map(n=>[n,n+' days']),range,v=>onRange(Number(v))).wrap,field('Topics per session',[1,2,3,5].map(n=>[n,n+' topics']),limit,v=>onLimit(Number(v))).wrap);p.append(controls);
 const cal=el('div',null,'lv-spaced-calendar');for(const d of calendar(schedule,range)){const box=el('div',null,'lv-spaced-day'+(d.due?' lv-spaced-day-active':''));box.append(el('span',new Date(d.date).toLocaleDateString('en-AU',{weekday:'short',day:'numeric',month:'short'})),el('strong',String(d.due)),el('small',d.overdue?d.overdue+' overdue':d.due?'scheduled':'no reviews'));cal.append(box)}p.append(el('h3','Upcoming review calendar'),cal,el('p','Today includes all overdue reviews. Dates and times use your device time zone.','lv-pa-muted'));
 const list=focus==='due'?schedule.due:focus==='upcoming'?schedule.upcoming:focus==='unassessed'?schedule.unassessed:[...schedule.due,...schedule.upcoming,...schedule.unassessed];
 p.append(el('h3',focus==='due'?'Today’s review queue':focus==='upcoming'?'Upcoming topics':focus==='unassessed'?'Topics without assessment evidence':'All topics'));
 if(!list.length)p.append(el('p',focus==='due'?'No topics are due now. Check upcoming dates or do an initial assessment of an unassessed topic.':'No topics in this category.'));
 else{
  const shown=list.slice(0,focus==='due'?limit:50);p.append(table(['Topic','Last result','Next review','Reason','Action'],shown.map(r=>{
   const actions=el('div',null,'lv-mr-links');
   if(adaptiveAccess){actions.append(link(r.latest?'Take fresh adaptive check':'Start initial check',reviewRoute(r.scope)));if(r.category==='support'||r.category==='repeated')actions.append(link('Targeted practice first',reviewRoute(r.scope,'targeted')))}
   else actions.append(el('span','Access unavailable'));
   return [r.scope.title+' · '+r.scope.course,r.latest?r.latest.correct+'/9 · '+dateTime(r.latest.completedMs)+(r.latest.repeatCount?' · '+r.latest.repeatCount+' repeated':''):'No record',r.due===null?'Not scheduled':(r.status==='due'?'Due now · ':'')+dateTime(r.due),r.reason,actions]
  })));
  if(list.length>shown.length)p.append(el('p',shown.length+' of '+list.length+' topics shown. '+(focus==='due'?'Complete a review and refresh to bring the next topic into your queue.':'Filter by subject to narrow the list.'),'lv-pa-muted'))
 }
 const explain=el('details');explain.append(el('summary','How intervals are calculated'),el('p','Starting intervals: 1 day for review needs or repeated question IDs; 3 days for consolidation or a strong first result. Strong checks (7/9 or better, at least curriculum-level evidence, and no previously exposed question IDs in that browser) extend from 3 to 7, 14, 30 and 60 days only when a check starts on or after its scheduled date. Early attempts do not extend the interval. A weaker or repeated result shortens it.'),el('p','This is a practical formative review heuristic, not a scientifically calibrated prediction of memory or mastery. Local history retains up to five recent assessments per topic; existing private/cloud summaries can supply more. Dates may be conservative if history is incomplete. Completing a targeted five-question practice or ticking a revision checklist does not move these dates; a completed adaptive assessment is needed.'));
 p.append(explain);if(flashcards)p.append(link('Open separate lesson flashcard revision →','student-results.html#daily-revision'));return p
}
