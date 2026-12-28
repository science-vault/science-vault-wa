// Notifications and achievements are derived from validated learning evidence, never grades or XP.
import {evidenceWindow,dayKey,validDay} from '../progress-suite-2027/core.mjs';
import {buildSchedule} from '../revision-plan-2027/spaced-core.mjs';
import {daysBetween} from '../exam-planner-2027/core.mjs';
const DAY=86400000;
const allowedHref=h=>typeof h==='string'&&/^(student-classes|student-learning-studio|student-progress-suite|student-results|teacher-gradebook|teacher-classes|personal-revision|exam-planner|adaptive-assessment|teacher-learning-studio|avatar)\.html(?:[?#]|$)/.test(h);
const item=(id,type,reason,title,href,rank)=>({id,type,reason,title,href,rank});
export function studentNotices(A,scopes,e,cloud,{tasks=[],classTasks=[],exams=[],goals=[],now=Date.now(),available=()=>true}={}){
 const ids=new Set(scopes.map(o=>o.id)),today=dayKey(new Date(now)),out=[],schedule=buildSchedule(A,scopes,[...(e.adaptive||[]),...cloud],{now});
 for(const t of tasks){if(!ids.has(t.scopeId)||t.doneAt||!validDay(t.dueDate))continue;const d=daysBetween(today,t.dueDate);if(d<=7)out.push(item('assignment:'+t.code+':'+t.id+':'+t.dueDate,'Assignment',d<0?'Past due':d===0?'Due today':'Due in '+d+' days',t.title,'student-learning-studio.html',d<=0?110:90-d))}
 for(const t of classTasks){if(t.submitted||!validDay(t.dueDate))continue;const d=daysBetween(today,t.dueDate);if(d<=7)out.push(item('standard:'+t.code+':'+t.id+':'+t.dueDate,'Class task',d<0?'Past due':d===0?'Due today':'Due in '+d+' days',t.title,'student-classes.html',d<=0?105:85-d))}
 for(const ex of exams){if(!validDay(ex.date)||!Array.isArray(ex.scopeIds)||!ex.scopeIds.some(id=>ids.has(id)))continue;const d=daysBetween(today,ex.date);if(d>=0&&d<=14)out.push(item('exam:'+ex.id+':'+ex.date,'Exam',d===0?'Exam today':'Exam in '+d+' days',ex.course,'exam-planner.html',95-d))}
 for(const r of schedule.due)out.push(item('spaced:'+r.scope.id+':'+r.due,'Spaced review','Formative review due',r.scope.title,'adaptive-assessment.html?'+new URLSearchParams({outcome:r.scope.id,mode:'reassess'}),70));
 for(const [id,c] of Object.entries(e.checks||{})){if(!ids.has(id)||!c.initial?.pass||c.followup||c.initial.time+DAY>now)continue;const o=A.byId.get(id);out.push(item('retention:'+id+':'+c.initial.time,'Delayed check','Separate delayed check is eligible',o.title,'student-results.html?'+new URLSearchParams(o.course==='Physics ATAR'?{physicsOutcome:id}:{courseOutcome:id})+(o.course==='Physics ATAR'?'#physics-outcomes':'#course-outcomes'),100))}
 for(const g of goals){if(!validDay(g.deadline)||typeof g.label!=='string'||!g.id)continue;const d=daysBetween(today,g.deadline);if(d>=0&&d<=3)out.push(item('goal:'+g.id+':'+g.deadline,'Goal','Check your goal progress',g.label,'student-progress-suite.html',50))}
 return out.filter(x=>allowedHref(x.href)&&available(x.href)).sort((a,b)=>b.rank-a.rank||a.title.localeCompare(b.title)).slice(0,150)
}
export function teacherNotices(rooms,{now=Date.now(),available=()=>true}={}){
 const today=dayKey(new Date(now)),out=[];for(const c of rooms){for(const t of c.tasks||[]){if(!validDay(t.dueDate))continue;const d=daysBetween(today,t.dueDate);if(d>=-7&&d<=7)out.push(item('class:'+c.code+':'+t.id+':'+t.dueDate,'Class task',d<0?'Due date passed':d===0?'Due today':'Due in '+d+' days',(c.name||'Class')+' · '+t.title,'teacher-classes.html',d<=0?90:80-d))}
 if(Number.isInteger(c.manual)&&c.manual>0)out.push(item('manual:'+c.code+':'+c.manual+':'+c.latest,'Submitted work',c.manual+' recent submissions contain manual-marking items; check reviewed status.',c.name||'Class','teacher-gradebook.html',95))}
 return out.filter(x=>allowedHref(x.href)&&available(x.href)).sort((a,b)=>b.rank-a.rank||a.title.localeCompare(b.title)).slice(0,150)
}
export function badges(A,scopes,e,cloud,now=Date.now()){
 const w=evidenceWindow(A,scopes,e,cloud,{from:1,to:now}),days=new Set(w.records.map(r=>dayKey(new Date(r.completedMs)))),fresh=new Set(w.records.filter(r=>r.repeatCount===0).map(r=>r.outcomeId));
 const defs=[['first','First step','Complete an adaptive scope sample',w.adaptive.size,1],['explorer','Curriculum explorer','Sample five distinct curriculum scopes',w.adaptive.size,5],['practice','Practice builder','Complete targeted practice in three scopes',w.targeted.size,3],['fresh','Fresh evidence','Sample five distinct scopes without repeated question IDs',fresh.size,5],['retention','Retention milestone','Pass three separate delayed independent checks',w.retention.size,3],['regular','Regular learning','Complete adaptive evidence on five different days (not necessarily consecutive)',days.size,5]];
 return defs.map(([id,title,description,count,target])=>({id,title,description,count,target,earned:count>=target}))
}
// Strict, deliberately small CSV format: no credentials, no names or email addresses.
export function parseRoster(csv){
 const lines=String(csv||'').replace(/^\uFEFF/,'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(lines[0]?.toLowerCase()!=='uid,role,year,subjects')throw Error('Use header uid,role,year,subjects. Separate senior subjects with |.');if(lines.length<2||lines.length>101)throw Error('Import 1–100 account IDs at a time.');
 const seen=new Set();return lines.slice(1).map((line,i)=>{const a=line.split(',').map(x=>x.trim());if(a.length!==4)throw Error('Row '+(i+2)+': expected four columns; no quoted fields.');const [uid,role,rawYear,rawSubjects]=a,year=Number(rawYear),subjects=rawSubjects?rawSubjects.split('|').map(s=>s.trim()):[];
 if(!/^[A-Za-z0-9_-]{1,128}$/.test(uid)||seen.has(uid)||!['student','teacher','parent'].includes(role)||!Number.isInteger(year)||(role==='student'?![7,8,9,10,11,12].includes(year):year!==0)||(role==='student'&&year>=11?(subjects.length<4||subjects.length>5||new Set(subjects).size!==subjects.length):subjects.length!==0))throw Error('Row '+(i+2)+': invalid or duplicate UID, role, year or senior subjects.');seen.add(uid);return {uid,role,year,subjects}})
}
export function rosterStatus(row,profile){
 if(!profile)return 'Not registered';if(profile.registrationVersion!==2)return 'Registration incomplete';if(profile.role!==row.role||profile.yearGroup!==row.year||JSON.stringify([...(profile.subjects||[])].sort())!==JSON.stringify([...row.subjects].sort()))return 'Profile mismatch';if(profile.status==='pending')return 'Ready for review';if(profile.status==='active')return 'Already active';return 'Suspended or unavailable';
}
export const readinessChecks=[
 ['account','Account registration, email verification and role approval tested with real pilot accounts','manual'],
 ['firebase','Production Firestore rules published and smoke-tested in the intended project','blocker'],
 ['billing','Payment provider, tested webhooks, refunds and entitlement enforcement configured','blocker'],
 ['school','School tenancy, authorised school contacts and privacy/consent process verified','blocker'],
 ['copyright','Commercial rights to each hosted resource, licensed images and assessment material reviewed','blocker'],
 ['privacy','Privacy, terms, retention and child-data handling reviewed by appropriate school/legal stakeholders','blocker'],
 ['access','Keyboard, screen-reader and mobile journeys tested with real users','manual'],
 ['content','Curriculum accuracy and assessment marking sampled by subject specialists','manual'],
 ['backup','Backup, recovery, support contact and incident response tested','manual'],
 ['pilot','Small approved school pilot completed and feedback reviewed','manual']
];
