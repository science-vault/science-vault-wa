/* Evidence-led recommendations. Read-only: never sets mastery, contributes marks or exposes reserved assessment questions. */
(function(G){
'use strict';
const A=G.LVProgress2027,DAY=86400000,validInt=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b,time=t=>Number.isSafeInteger(t)&&t>0;
const safe=(storage,key)=>{try{const v=JSON.parse(storage.getItem(key));return v?.version===1?v:{}}catch{return{}}};
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
function missed(r){return Object.entries(obj(r?.skills)).filter(([name,v])=>name.length<=240&&validInt(v?.total,1,100)&&validInt(v.correct,0,v.total)&&v.correct<v.total).sort((a,b)=>(b[1].total-b[1].correct)-(a[1].total-a[1].correct)||a[1].correct/a[1].total-b[1].correct/b[1].total).slice(0,4).map(([name])=>name)}
function readLocal(storage,uid){
 const empty={adaptive:[],details:{},targeted:{},adaptiveActive:{},targetedActive:{},lesson:{},checks:{},revision:[]};if(!uid)return empty;
 const ad=safe(storage,'lv-adaptive-2027:v1:'+encodeURIComponent(uid)),master=safe(storage,'lv-mastery-v1:'+uid),phy=safe(storage,'lv-physics-outcomes-v1:'+uid),other=safe(storage,'lv-course-outcomes-v1:'+uid),rev=safe(storage,'lv-revision-v1:'+uid),details={},adaptive=[],targeted={};
 for(const list of Object.values(obj(ad.reports)))if(Array.isArray(list))for(const raw of list){try{const r=A.fromReport(raw);if(r){adaptive.push(r);details[r.key]=missed(raw)}}catch{}}
 for(const [id,list] of Object.entries(obj(ad.targeted?.reports)))if(Array.isArray(list)){const rows=list.filter(r=>r?.id===id&&time(r.completed)&&time(r.started)&&r.completed>=r.started&&r.total===5&&validInt(r.correct,0,5)&&validInt(r.repeatCount,0,5)&&validInt(r.targetedCount,0,5)).sort((a,b)=>b.completed-a.completed);if(rows.length){const r=rows[0];targeted[id]={id,completed:r.completed,correct:r.correct,total:5,repeatCount:r.repeatCount,targetedCount:r.targetedCount,missed:missed(r)}}}
 const activeCheck=(m,kind)=>Object.fromEntries(Object.entries(obj(m)).filter(([id,x])=>x?.id===id&&time(x.started)&&(kind==='adaptive'?Array.isArray(x.stages)&&x.stages.length>=1&&x.stages.length<=3:Array.isArray(x.ids)&&x.ids.length===5)).map(([id,x])=>[id,{started:x.started}]));
 const lesson={};for(const r of Object.values(obj(master.lessons))){if(!r||typeof r.id!=='string'||typeof r.course!=='string'||![7,8,9,10,11,12].includes(Number(r.year)))continue;const latest=Array.isArray(r.attempts)?r.attempts.filter(x=>time(x?.time)&&validInt(x.earned,0,10)&&validInt(x.max,1,10)&&x.earned<=x.max).sort((a,b)=>b.time-a.time)[0]:null;
 const freshWeak=!!(r.fresh&&r.fresh.pass===false&&!r.fresh.limited&&time(r.fresh.time)&&validInt(r.fresh.max,2,10)&&validInt(r.fresh.earned,0,r.fresh.max)&&r.fresh.earned/r.fresh.max<.8),attemptWeak=!!(latest&&latest.earned/latest.max<.8),weak=freshWeak||attemptWeak;
 lesson[JSON.stringify([r.course,Number(r.year),r.id])]={finished:r.finished===true,updated:time(r.updated)?r.updated:0,weak,weakTime:Math.max(freshWeak?r.fresh.time:0,attemptWeak?latest.time:0)}
 }
 const checks={};for(const [id,r] of Object.entries({...obj(phy.checks),...obj(other.checks)})){const valid=(x,max)=>x&&time(x.time)&&typeof x.pass==='boolean'&&x.max===max&&validInt(x.earned,0,max)&&(!x.pass||x.earned>=(max===5?4:2));if(valid(r?.initial,5))checks[id]={initial:{pass:r.initial.pass,time:r.initial.time,earned:r.initial.earned},...(valid(r.followup,2)&&r.initial.pass&&r.followup.time>=r.initial.time+DAY?{followup:{pass:r.followup.pass,time:r.followup.time,earned:r.followup.earned}}:{})}}
 const revision=Object.values(obj(rev.cards)).filter(c=>typeof c?.lesson?.id==='string'&&typeof c.lesson.course==='string'&&[7,8,9,10,11,12].includes(Number(c.lesson.year))&&Number.isFinite(c.due)).map(c=>({key:JSON.stringify([c.lesson.course,Number(c.lesson.year),c.lesson.id]),due:c.due}));
 return {adaptive,details,targeted,checks,lesson,revision,adaptiveActive:activeCheck(ad.active,'adaptive'),targetedActive:activeCheck(ad.targeted?.active,'targeted')}
}
function mappedLessons(o,manifest,physics){
 if(o.course==='Physics ATAR')return Object.values(obj(physics?.lessons)).filter(l=>l.year===o.year&&Array.isArray(l.outcomes)&&l.outcomes.includes(o.id)&&typeof l.id==='string'&&typeof l.title==='string').sort((a,b)=>Number(a.mode!=='teach')-Number(b.mode!=='teach')).map(l=>({id:l.id,title:l.title,topic:(l.keys||[]).join(' '),mode:l.mode,course:o.course,year:o.year}));
 return (Array.isArray(manifest?.[o.course])?manifest[o.course]:[]).filter(r=>Array.isArray(r)&&r[2]===o.strand&&typeof r[0]==='string'&&typeof r[1]==='string').map(r=>({id:r[0],title:r[1],topic:String(r[3]||''),course:o.course,year:o.year,mode:'teach'}))
}
const key=l=>JSON.stringify([l.course,l.year,l.id]);
const stop=new Set(['and','the','with','from','for','how','why','that','this','lesson','skill','case','practice','review','concept','concepts','level','question','questions','using','use','understand','understanding','based','evidence','skills','application','model','example','examples','worked','identify','explain','describe','apply','calculate']);
const tokens=s=>new Set(String(s||'').toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>=3&&!stop.has(w)).map(w=>w.length>5&&w.endsWith('s')?w.slice(0,-1):w));
const intersect=(a,b)=>[...a].filter(w=>b.has(w)).length;
function recommendLesson(lessons,o,labels,evidence,after){
 const focus=tokens(labels.join(' ')),scope=tokens(o.title+' '+o.strand);
 const ranked=lessons.map((l,i)=>{const t=tokens(l.title+' '+l.topic),r=evidence.lesson[key(l)],fit=intersect(focus,t),weak=!!r?.weak&&r.weakTime>=after;return{...l,fit,weak,evidence:r,score:fit*20+Number(weak)*15+intersect(scope,t)*2+Number(l.mode==='teach')*3,index:i}}).sort((a,b)=>b.score-a.score||a.index-b.index);
 return ranked[0]||null
}
function checkState(c,now){if(!c?.initial)return{state:'initial',label:'Not independently checked',time:0};if(!c.initial.pass)return{state:'review',label:'Initial check needs review',time:c.initial.time};if(c.followup)return {state:c.followup.pass?'secure':'review',label:c.followup.pass?'Secure at delayed follow-up':'Retention check needs review',time:c.followup.time};const due=c.initial.time+DAY;return{state:now>=due?'due':'waiting',label:now>=due?'Retention check due':'Initial check passed · waiting for retention',time:c.initial.time,due}}
const adaptiveHref=(o,mode)=>'adaptive-assessment.html?'+new URLSearchParams({outcome:o.id,...(mode?{mode}:{})});
const masteryHref=o=>o.course==='Physics ATAR'?'student-results.html?physicsOutcome='+encodeURIComponent(o.id)+'#physics-outcomes':'student-results.html?courseOutcome='+encodeURIComponent(o.id)+'#course-outcomes';
const lessonHref=l=>'topic-hub.html?'+new URLSearchParams({course:l.course,year:String(l.year),unit:'All strands',topic:l.id});
function build(scopes,manifest,physics,evidence,cloud=[],now=Date.now()){
 const summaries=A.merge(evidence.adaptive,cloud),by=new Map();for(const r of summaries)if(!by.has(r.outcomeId))by.set(r.outcomeId,r);
 const dueBy=new Map();for(const r of evidence.revision)if(r.due<=now)dueBy.set(r.key,(dueBy.get(r.key)||0)+1);
 const result=[];
 for(const o of scopes){
  const a=by.get(o.id),p=evidence.targeted[o.id],c=checkState(evidence.checks[o.id],now),lessons=mappedLessons(o,manifest,physics),weakLesson=lessons.map(l=>evidence.lesson[key(l)]).filter(r=>r?.weak).sort((a,b)=>b.weakTime-a.weakTime)[0],completed=lessons.filter(l=>evidence.lesson[key(l)]?.finished).length,revision=lessons.reduce((n,l)=>n+(dueBy.get(key(l))||0),0);
  const latestPractice=p&&(!a||p.completed>a.completedMs)?p:null,focus=latestPractice?.missed||evidence.details[a?.key]||[],aWeak=!!a&&(A.priority(a)||a.correct<6),independentAfter=['secure','waiting','due'].includes(c.state)?c.time:0,newWeak=(aWeak&&a.completedMs>independentAfter)||(weakLesson&&weakLesson.weakTime>Math.max(independentAfter,a?.completedMs||0)),practiceAfter=latestPractice&&latestPractice.completed>=Math.max(c.time,weakLesson?.weakTime||0);
  const lesson=recommendLesson(lessons,o,focus,evidence,independentAfter),lessonDoneAfter=lesson?.evidence?.finished&&lesson.evidence.updated>=(a?.completedMs||0)&&!lesson.evidence.weak,actions=[];
  const add=(label,href,minutes)=>actions.push({label,href,minutes}),reviewLesson=()=>lesson&&add('Review: '+lesson.title,lessonHref(lesson),12),target=()=>add(focus.length?'Practise missed skills':'Practise this scope',adaptiveHref(o,'targeted'),8),diagnostic=()=>add('Start adaptive assessment',adaptiveHref(o,'reassess'),12),reassess=()=>add('Reassess this scope',adaptiveHref(o,'reassess'),12),core=()=>add('Open independent core check',masteryHref(o),10),rev=()=>add('Open daily revision','student-results.html#daily-revision',8);
  let state,priority,label,reason;
  if(evidence.adaptiveActive[o.id]){state='resume';priority=120;label='Assessment in progress';reason='Finish the adaptive assessment before beginning another practice set for this scope.';add('Resume adaptive assessment',adaptiveHref(o,'reassess'),10)}
  else if(evidence.targetedActive[o.id]){state='resume';priority=118;label='Targeted practice in progress';reason='Finish the saved practice set to receive feedback and update your learning pathway.';add('Resume targeted practice',adaptiveHref(o,'targeted'),8)}
  else if(c.state==='due'){state='retention';priority=110;label='Retention check due';reason='Your independent initial check passed more than 24 hours ago. Complete the separate delayed check with fresh reserved questions.';add('Complete retention check',masteryHref(o),5);if(revision)rev()}
  else if(c.state==='waiting'&&!newWeak&&!(practiceAfter&&latestPractice.correct<4)){state='waiting';priority=12;label='Waiting for retention';reason='You passed the separate initial check. Your retention check opens after the required 24-hour gap.';if(revision)rev();else reviewLesson()}
  else if(c.state==='secure'&&!newWeak&&!(practiceAfter&&latestPractice.correct<4)){state=revision?'revision':'secure';priority=revision?60:2;label=revision?'Spaced revision due':'Secure at follow-up';reason='You passed the independent delayed check for this sampled core scope.'+(revision?' Retrieval cards are due; keep this knowledge active.':' Continue with other topics.');if(revision)rev()}
  else if(practiceAfter&&latestPractice.correct>=4&&(!a||latestPractice.completed>a.completedMs)){state='reassess';priority=95;label='Ready to reassess';reason='Your latest targeted practice was '+latestPractice.correct+'/5. Try a new adaptive assessment to sample the scope more broadly. This is practice evidence, not mastery.';reassess();if(lesson)reviewLesson()}
  else if(c.state==='review'&&a&&!aWeak&&!newWeak&&a.completedMs>c.time&&(!practiceAfter||latestPractice.correct>=4)){state='teacher';priority=86;label='Fresh independent evidence needed';reason='Your latest formative assessment improved, but the reserved independent form was already used. Ask your teacher for a fresh independent assessment; repeated practice cannot change the original mastery record.';add('Review the existing core check',masteryHref(o),5);target()}
  else if(newWeak||c.state==='review'||(practiceAfter&&latestPractice.correct<4)){
   state=lessonDoneAfter&&aWeak&&!practiceAfter?'practice':'review';priority=c.state==='review'?100:93;label=state==='practice'?'Targeted practice recommended':'Review recommended';
   reason=c.state==='review'?'An independent check needs review. Practise and seek fresh teacher-assessed evidence before claiming mastery.':practiceAfter&&latestPractice.correct<4?'The latest targeted practice was '+latestPractice.correct+'/5. Revisit the explanations and worked examples.':aWeak?'Your latest adaptive attempt suggests more practice: '+a.correct+'/9 with '+A.labels[a.highest]+' as the highest sampled level meeting 2/3.':'A linked lesson check suggested review. Start with the associated explanation.';
   if(state==='practice'){target();reviewLesson()}else{reviewLesson();target()}if(!actions.length)diagnostic()
  }
  else if(a&&!aWeak&&c.state==='initial'){state='check';priority=82;label='Ready for independent check';reason='Your latest formative adaptive attempt suggests you may be ready. Use the separate independent check to demonstrate knowledge, application and transfer.';core();if(revision)rev()}
  else if(revision){state='revision';priority=70;label='Spaced revision due';reason=revision+' saved retrieval card'+(revision===1?' is':'s are')+' due from linked lessons. Review them to keep your learning fresh.';rev();if(!a)diagnostic()}
  else if(!a&&completed){state='baseline';priority=50;label='Check understanding';reason='You completed '+completed+' linked lesson'+(completed===1?'':'s')+'. Completion is not assessment evidence. Use an adaptive assessment to find a useful next step.';diagnostic()}
  else if(!a){state='start';priority=20;label='Not yet sampled';reason='No completed assessment is available for this scope. Start with linked teaching material or a baseline check; missing evidence does not mean low achievement.';reviewLesson();diagnostic()}
  else{state='continue';priority=30;label='Continue learning';reason='Continue practising or choose the next topic. A single formative assessment does not certify the entire strand.';reviewLesson();target()}
  result.push({o,state,priority,label,reason,actions,lesson,focus,adaptive:a,targeted:p,check:c,completed,lessonCount:lessons.length,revision,updated:Math.max(a?.completedMs||0,p?.completed||0,c.time,weakLesson?.weakTime||0)})
 }
 return result.sort((a,b)=>b.priority-a.priority||b.updated-a.updated||a.o.course.localeCompare(b.o.course)||a.o.title.localeCompare(b.o.title))
}
function today(rows,budget=25){
 const selected=[],used=new Set();let remaining=budget;
 const candidates=rows.filter(r=>r.actions.length&&!['waiting','secure'].includes(r.state));for(const row of candidates){if(selected.length>=3)break;const action=row.actions[0];if(action.minutes>remaining&&selected.length)continue;if(row.state==='start'&&used.has(row.o.course))continue;selected.push(row);used.add(row.o.course);remaining-=action.minutes;if(remaining<=0)break}return selected
}
G.LVPersonalPathway2027={readLocal,mappedLessons,recommendLesson,checkState,build,today,adaptiveHref,masteryHref,lessonHref,DAY};
})(globalThis);
