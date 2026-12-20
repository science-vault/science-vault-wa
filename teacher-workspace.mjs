import {waitForAccess} from './access-client.mjs?v=2026.10.9-classes';
import {myClasses,classTasks} from './class-client.mjs';
const $=id=>document.getElementById(id);
const elem=(tag,text='',className='')=>{const el=document.createElement(tag);if(text)el.textContent=text;if(className)el.className=className;return el};
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const dateFrom=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)};
const startWeek=d=>{const result=new Date(d);result.setHours(12,0,0,0);result.setDate(result.getDate()-(result.getDay()+6)%7);return result};
const plus=(d,n)=>{let x=new Date(d);x.setDate(x.getDate()+n);return x};
const dateFmt=(d,options)=>d.toLocaleDateString('en-AU',options);
const toStatus=msg=>{$('workspace-status').textContent=msg};
let subjectList=[],plans=[],tasks=[],week=startWeek(new Date()),month=new Date(),key='',editing=null,classesLoaded=false;
month.setDate(1);
const getCode=s=>s.year+'|'+s.course;
const available=(year,course)=>window.LVPlatform.courses(year).some(x=>x[0]===course);
function persist(){try{localStorage.setItem(key,JSON.stringify({subjects:subjectList,plans}));return true}catch{toStatus('Could not save changes on this device.');return false}}
function loadLocal(){try{const raw=JSON.parse(localStorage.getItem(key)||'{}');subjectList=Array.isArray(raw.subjects)?raw.subjects.filter(s=>s&&Number(s.year)>=7&&Number(s.year)<=12&&available(s.year,s.course)):[];plans=Array.isArray(raw.plans)?raw.plans.filter(s=>s&&typeof s.id==='string'&&typeof s.title==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s.date)&&available(s.year,s.course)):[]}catch{subjectList=[];plans=[]}}
function updateSubjects(){const year=$('teacher-year').value;const s=$('teacher-course');s.replaceChildren();for(const [course,label] of window.LVPlatform.courses(year)){const o=elem('option',label);o.value=course;s.append(o)}}
function drawSubjects(){
 $('subject-count').textContent=subjectList.length;const box=$('saved-subjects');box.replaceChildren();
 if(!subjectList.length){box.append(elem('div','Add your first teaching subject to create a set of quick links to your lessons.','empty-state'))}
 for(const item of subjectList){const row=elem('div','','saved-subject');const mark=elem('span','Y'+item.year,'subject-icon');const a=elem('a');a.href=window.LVPlatform.href(item.year,item.course);a.append(elem('strong',item.course),elem('small','Year '+item.year+' · Open lessons →'));const remove=elem('button','Remove','remove-subject');remove.type='button';remove.setAttribute('aria-label','Remove Year '+item.year+' '+item.course+' from teaching subjects');remove.onclick=()=>{subjectList=subjectList.filter(x=>getCode(x)!==getCode(item));const saved=persist();drawSubjects();if(saved)toStatus('Subject removed.')};row.append(mark,a,remove);box.append(row)}
}
function fillPlanCourses(current){
 const select=$('plan-course');select.replaceChildren();const all=subjectList.slice();
 if(current&&!all.some(s=>getCode(s)===getCode(current)))all.push(current);
 for(const s of all){const opt=elem('option','Year '+s.year+' · '+s.course);opt.value=getCode(s);select.append(opt)}
 if(!all.length){const empty=elem('option','Add a teaching subject first');empty.value='';select.append(empty)}
 if(current)select.value=getCode(current);
}
function openPlan(date,existing){
 if(!subjectList.length&&!existing){$('subject-form').hidden=false;$('teacher-year').focus();toStatus('Add a teaching subject before planning a lesson.');return}
 editing=existing?.id||null;$('plan-title-heading').textContent=editing?'Edit lesson':'Plan a lesson';$('plan-date').value=existing?.date||date;fillPlanCourses(existing);$('plan-title').value=existing?.title||'';$('plan-notes').value=existing?.notes||'';$('plan-form').hidden=false;$('plan-title').focus();$('plan-form').scrollIntoView({block:'nearest'});
}
function closePlan(){editing=null;$('plan-form').hidden=true;$('plan-form').reset();$('show-plan').focus()}
function drawWeek(){
 const end=plus(week,4);$('week-label').textContent=dateFmt(week,{day:'numeric',month:'short'})+' – '+dateFmt(end,{day:'numeric',month:'short',year:'numeric'});
 const root=$('week-grid');root.replaceChildren();let count=0;
 for(let i=0;i<5;i++){const day=plus(week,i),keyDate=iso(day),col=elem('div','','week-day'+(keyDate===iso(new Date())?' today-day':''));const head=elem('div','','day-head');const label=elem('div');label.append(elem('div',dateFmt(day,{weekday:'short'}),'day-name'),elem('div',String(day.getDate()),'day-date'));const add=elem('button','+','day-add');add.type='button';add.setAttribute('aria-label','Plan a lesson on '+keyDate);add.onclick=()=>openPlan(keyDate);head.append(label,add);col.append(head);
 const list=plans.filter(p=>p.date===keyDate);count+=list.length;
 for(const plan of list){const card=elem('div','','plan-item');card.append(elem('strong',plan.title),elem('small','Y'+plan.year+' · '+plan.course));if(plan.notes)card.append(elem('span',plan.notes));const link=elem('a',plan.lessonId?'Open lesson →':'Open subject →');link.href=window.LVPlatform.href(plan.year,plan.course,plan.lessonId||'');const acts=elem('div','','plan-actions');const edit=elem('button','Edit','plan-edit');edit.type='button';edit.onclick=()=>openPlan(keyDate,plan);const remove=elem('button','Remove','plan-remove');remove.type='button';remove.onclick=()=>{plans=plans.filter(p=>p.id!==plan.id);const saved=persist();drawWeek();if(saved)toStatus('Lesson removed.')};acts.append(edit,remove);card.append(link,acts);col.append(card)}root.append(col)}
 $('plan-count').textContent=count;
 if(classesLoaded)$('task-count').textContent=tasks.filter(t=>t.dueDate>=iso(week)&&t.dueDate<=iso(plus(week,6))).length;
}
function drawMonth(){const y=month.getFullYear(),m=month.getMonth(),prefix=y+'-'+pad(m+1);$('calMonth').textContent=dateFmt(month,{month:'long',year:'numeric'});const grid=$('calGrid');grid.replaceChildren();for(const label of ['M','T','W','T','F','S','S'])grid.append(elem('span',label,'weekday'));for(let i=0;i<(new Date(y,m,1).getDay()+6)%7;i++)grid.append(elem('span'));for(let d=1;d<=new Date(y,m+1,0).getDate();d++){const stamp=prefix+'-'+pad(d),cell=elem('span',String(d),tasks.some(t=>t.dueDate===stamp)?'due':'');if(cell.className)cell.title='Task due '+stamp;grid.append(cell)}
 if(!classesLoaded)return;const box=$('calTasks');box.replaceChildren();const current=tasks.filter(t=>t.dueDate.startsWith(prefix)).sort((a,b)=>a.dueDate.localeCompare(b.dueDate));if(!current.length)box.textContent='No assigned tasks due this month.';for(const t of current){const a=elem('a',t.dueDate+' · '+t.title+' · '+t.className);a.href='teacher-classes.html';box.append(a)}
}
function init(){
 $('today-label').textContent=dateFmt(new Date(),{weekday:'long',day:'numeric',month:'long',year:'numeric'}).toUpperCase();
 $('show-subject-form').onclick=()=>{$('subject-form').hidden=!$('subject-form').hidden;if(!$('subject-form').hidden)$('teacher-year').focus()};
 $('cancel-subject').onclick=()=>{$('subject-form').hidden=true;$('show-subject-form').focus()};
 $('teacher-year').onchange=updateSubjects;updateSubjects();
 $('subject-form').onsubmit=e=>{e.preventDefault();const item={year:Number($('teacher-year').value),course:$('teacher-course').value};if(!available(item.year,item.course))return;if(!subjectList.some(s=>getCode(s)===getCode(item))){subjectList.push(item);const saved=persist();drawSubjects();if(saved)toStatus('Teaching subject added.')}else toStatus('That subject is already in your workspace.');$('subject-form').hidden=true};
 $('show-plan').onclick=()=>{const today=iso(new Date()),start=iso(week),end=iso(plus(week,4));openPlan(today>=start&&today<=end?today:start)};
 $('cancel-plan').onclick=closePlan;
 $('plan-form').onsubmit=e=>{e.preventDefault();const [year,course]=$('plan-course').value.split('|'),date=$('plan-date').value,title=$('plan-title').value.trim();if(!title||!available(year,course)||!date)return;const d=dateFrom(date);if(d.getDay()===0||d.getDay()===6){$('plan-date').setCustomValidity('Choose a school day, Monday to Friday.');$('plan-date').reportValidity();return}const prior=plans.find(p=>p.id===editing);const plan={id:editing||crypto.randomUUID(),year:Number(year),course,date,title,notes:$('plan-notes').value.trim(),lessonId:prior&&prior.course===course&&prior.year===Number(year)?prior.lessonId||'':''};plans=plans.filter(p=>p.id!==plan.id);plans.push(plan);week=startWeek(d);const saved=persist();closePlan();drawWeek();if(saved)toStatus('Lesson plan saved.')};
 $('plan-date').addEventListener('input',()=> $('plan-date').setCustomValidity(''));
 $('prev-week').onclick=()=>{week=plus(week,-7);drawWeek()};$('next-week').onclick=()=>{week=plus(week,7);drawWeek()};$('today-week').onclick=()=>{week=startWeek(new Date());drawWeek()};
 $('calPrev').onclick=()=>{month.setMonth(month.getMonth()-1);drawMonth()};$('calNext').onclick=()=>{month.setMonth(month.getMonth()+1);drawMonth()};
 document.querySelectorAll('.workspace-nav a[href^="#"]').forEach(a=>a.onclick=()=>{document.querySelectorAll('.workspace-nav a').forEach(el=>el.classList.toggle('selected',el===a))});
 drawSubjects();drawWeek();drawMonth();
}
try{
 const state=await waitForAccess();
 if(!state.user||(!state.admin&&(state.member?.role!=='teacher'||state.member.status!=='active'||!state.user.emailVerified)))throw new Error('Teacher access required');
 sessionStorage.setItem('lv-role','teacher');key='lv-teacher-workspace-v1:'+state.user.uid;loadLocal();const name=state.member?.displayName||state.user.displayName||'';$('teacherWelcome').textContent=name?'Welcome, '+name.split(' ')[0]+'.':'Welcome to your workspace.';init();
 try{const rooms=await myClasses(state);$('class-count').textContent=rooms.length;const results=await Promise.allSettled(rooms.map(async room=>(await classTasks(room.code)).map(t=>({...t,className:room.name}))));if(results.some(r=>r.status==='rejected'))throw new Error('Some class task lists could not be loaded');tasks=results.flatMap(r=>r.value).filter(t=>/^\d{4}-\d{2}-\d{2}$/.test(t.dueDate||''));classesLoaded=true;drawWeek();drawMonth()}catch{ $('calTasks').textContent='Class assignments could not be loaded. Open class management to check your classes.'}
}catch(e){$('calTasks').textContent='Sign in using an approved teacher account to load assignments.'}
