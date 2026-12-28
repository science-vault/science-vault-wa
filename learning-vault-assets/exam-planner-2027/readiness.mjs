// Evidence indicators, never an exam grade prediction. No completion checkbox counts as attainment.
import {el,link,table} from '../progress-2027/ui.mjs?v=1';
const DAY=86400000;
const reviewStates=new Set(['review','practice','teacher']);
export const readinessLabels={secure:'Recent delayed evidence',review:'Review needed',retention:'Delayed check pending',sampled:'Formative evidence only',refresh:'Refresh older evidence',missing:'Evidence not yet available'};
export function readiness(A,exam,rows,{now=Date.now(),freshDays=60}={}){
 if(!Number.isSafeInteger(now)||now<1||![30,60,90].includes(freshDays))throw Error('Invalid readiness window.');
 const by=new Map(rows.filter(r=>r?.o?.course===exam.course&&A.byId.get(r.o.id)?.course===exam.course&&A.byId.get(r.o.id)?.year===r.o.year).map(r=>[r.o.id,r]));
 const selected=[...new Set(exam.scopeIds||[])].filter(id=>A.byId.get(id)?.course===exam.course).map(id=>{
  const scope=A.byId.get(id),r=by.get(id),a=A.normalized(r?.adaptive),adaptive=a&&a.outcomeId===id&&a.completedMs<=now?a:null;
  const c=r?.check,checkValid=c&&Number.isSafeInteger(c.time)&&c.time>0&&c.time<=now&&['secure','review','due','waiting'].includes(c.state);
  let kind='missing',reason='No completed assessment or independent check available.';
  if(checkValid&&c.state==='review'||reviewStates.has(r?.state)||adaptive&&(!checkValid||adaptive.completedMs>c.time)&&(A.priority(adaptive)||adaptive.correct<6)){kind='review';reason='Available evidence suggests revisiting this scope and collecting fresh independent evidence.'}
  else if(checkValid&&c.state==='secure'&&['secure','revision'].includes(r.state)){
   if(now-c.time>freshDays*DAY){kind='refresh';reason='Delayed independent evidence is older than '+freshDays+' days; check retention again.'}
   else{kind='secure';reason='A recent separate delayed check passed for this sampled scope.'}
  }else if(checkValid&&['due','waiting'].includes(c.state)){kind='retention';reason=c.state==='due'?'Separate delayed check is available.':'Wait for the reserved delayed check to open.'}
  else if(adaptive){kind=now-adaptive.completedMs>freshDays*DAY?'refresh':'sampled';reason=kind==='refresh'?'Adaptive evidence is old; collect a new check.':'Adaptive practice is available, but no current delayed independent result verifies this scope.'}
  return {scope,kind,reason,adaptive,check:checkValid?c:null,row:r}
 });
 const counts=Object.fromEntries(Object.keys(readinessLabels).map(k=>[k,selected.filter(r=>r.kind===k).length])),total=selected.length;
 const headline=!total?'No selected scopes':counts.review?'Prioritise review before the exam':counts.missing?'Gather evidence for unassessed scopes':counts.retention?'Complete the eligible delayed checks':counts.refresh?'Refresh older evidence':counts.sampled?'Strengthen independent evidence':counts.secure===total?'Recent delayed evidence across selected scopes':'Continue preparing selected topics';
 return {selected,counts,total,headline,gradePrediction:null};
}
export function readinessPanel(A,exam,rows,{now=Date.now(),available=()=>true}={}){
 const r=readiness(A,exam,rows,{now}),p=el('section',null,'lv-ready-panel');p.append(el('h4','Exam readiness evidence'),el('strong',r.headline),el('p','Evidence coverage, not a predicted percentage, school grade or ATAR result. The selected scopes are not a calibrated exam blueprint.','lv-pa-muted'));
 const grid=el('div',null,'lv-ready-breakdown');for(const [k,v] of Object.entries(r.counts)){const n=el('div',null,'lv-ready-chip');n.append(el('strong',v+'/'+r.total),el('small',readinessLabels[k]));grid.append(n)}p.append(grid);
 const d=el('details');d.append(el('summary','Topic-by-topic readiness and next actions'));const cells=r.selected.map(x=>{const actions=el('div',null,'lv-mr-links'),valid=(x.row?.actions||[]).filter(a=>typeof a.href==='string'&&/^(topic-hub|adaptive-assessment|student-results)\.html(?:[?#]|$)/.test(a.href)&&available(a.href));for(const a of valid.slice(0,2))actions.append(link(a.label,a.href));if(!valid.length&&x.kind!=='secure'){const h='adaptive-assessment.html?'+new URLSearchParams({outcome:x.scope.id,mode:'reassess'});if(available(h))actions.append(link('Collect fresh adaptive evidence',h))}return [x.scope.title,readinessLabels[x.kind],x.adaptive?x.adaptive.correct+'/9 formative sample':'—',x.reason,actions]});d.append(table(['Curriculum scope','Evidence status','Adaptive sample','Reason','Next steps'],cells));p.append(d);return p;
}
