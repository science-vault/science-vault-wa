import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initializeTestEnvironment,assertSucceeds,assertFails} from '@firebase/rules-unit-testing';
import {doc,collection,getDoc,getDocs,query,where,setDoc,deleteDoc,updateDoc,serverTimestamp,writeBatch} from 'firebase/firestore';

let env;
const p='parent-a',s='student-a',other='student-b',unlinked='parent-b',owner='owner-a',teacher='teacher-a',id=p+'~'+s;
const member=(uid,role,extra={})=>({email:uid+'@example.test',displayName:uid,role,status:'active',permissions:{},registrationVersion:2,yearGroup:role==='student'?7:0,subjects:[],classCode:role==='teacher'?'ABCDEFGH':'',createdAt:new Date(1),updatedAt:new Date(1),...extra});
const db=(uid,verified=true)=>env.authenticatedContext(uid,{email:uid+'@example.test',email_verified:verified}).firestore();
const ref=(d,link=id)=>doc(d,'parentLinks',link),report=(d,link=id)=>doc(d,'parentLinks',link,'report','current');
const payload=()=>({parentUid:p,studentUid:s,parentName:p,studentName:s,createdAt:serverTimestamp()});
const snapshot=()=>({version:1,studentUid:s,parentUid:p,yearGroup:7,rows:[{scopeId:'y7-example',state:'start',correct:-1}],publishedAt:serverTimestamp()});
before(async()=>{
 env=await initializeTestEnvironment({projectId:'demo-learning-vault',firestore:{rules:readFileSync('firestore.rules','utf8')}});
 await env.withSecurityRulesDisabled(async ctx=>{const d=ctx.firestore();await Promise.all([setDoc(doc(d,'admins',owner),{enabled:true}),setDoc(doc(d,'members',owner),member(owner,'teacher')),setDoc(doc(d,'members',p),member(p,'parent')),setDoc(doc(d,'members',unlinked),member(unlinked,'parent')),setDoc(doc(d,'members',s),member(s,'student')),setDoc(doc(d,'members',other),member(other,'student')),setDoc(doc(d,'members',teacher),member(teacher,'teacher')),setDoc(doc(d,'members',s,'adaptiveReports','sample'),{private:true}),setDoc(doc(d,'members',s,'lessonJourneys','sample'),{drafts:{answer:'private'}}),setDoc(doc(d,'websiteLeaderboard',other),{displayName:other,xp:25,level:1})])})
});
after(async()=>{await env?.cleanup()});
test('parent registration only pending; parent cannot see private student account data, private adaptive/lesson records or global standings',async()=>{
 const d=db('new-parent');
 const draft={...member('new-parent','parent',{status:'pending'}),createdAt:serverTimestamp(),updatedAt:serverTimestamp()};
 await assertFails(setDoc(doc(d,'members','new-parent'),{...draft,status:'active'}));
 await assertSucceeds(setDoc(doc(d,'members','new-parent'),draft));
 await assertFails(updateDoc(doc(d,'members','new-parent'),{status:'active',updatedAt:serverTimestamp()}));
 await assertFails(getDoc(doc(db(p),'members',s)));await assertFails(getDoc(doc(db(p),'members',s,'adaptiveReports','sample')));await assertFails(getDoc(doc(db(p),'members',s,'lessonJourneys','sample')));await assertFails(getDoc(doc(db(p),'websiteLeaderboard',other)));
});
test('only verified owner links approved accounts; queries reveal only own links; student explicitly shares and withdraws; revoked and suspended parents cannot retrieve summaries',async()=>{
 await assertFails(setDoc(ref(db(p)),payload()));await assertFails(setDoc(ref(db(s)),payload()));await assertFails(setDoc(ref(db(teacher)),payload()));await assertFails(setDoc(ref(db(owner,false)),payload()));
 await assertSucceeds(setDoc(ref(db(owner)),payload()));
 const permitted=await assertSucceeds(getDocs(query(collection(db(p),'parentLinks'),where('parentUid','==',p))));assert.equal(permitted.size,1);
 await assertFails(getDocs(collection(db(p),'parentLinks')));await assertFails(getDoc(ref(db(unlinked))));await assertFails(getDoc(ref(db(p,false))));
 await assertSucceeds(getDocs(query(collection(db(s),'parentLinks'),where('studentUid','==',s))));
 assert.equal((await assertSucceeds(getDoc(report(db(p))))).exists(),false);
 await assertFails(setDoc(report(db(p)),snapshot()));await assertFails(setDoc(report(db(other)),snapshot()));await assertFails(setDoc(report(db(s)),{...snapshot(),parentUid:unlinked}));await assertFails(setDoc(report(db(s)),{...snapshot(),rawAnswers:['private']}));
 await assertSucceeds(setDoc(report(db(s)),snapshot()));assert.ok((await assertSucceeds(getDoc(report(db(p))))).exists());
 await assertFails(getDoc(report(db(unlinked))));await assertFails(getDoc(report(db(teacher))));await assertFails(getDoc(report(db(owner))));await assertFails(getDoc(report(db(p,false))));await assertFails(getDocs(collection(db(p),'parentLinks',id,'report')));
 await env.withSecurityRulesDisabled(ctx=>updateDoc(doc(ctx.firestore(),'members',p),{status:'suspended'}));await assertFails(getDoc(report(db(p))));await env.withSecurityRulesDisabled(ctx=>updateDoc(doc(ctx.firestore(),'members',p),{status:'active'}));
 await env.withSecurityRulesDisabled(ctx=>updateDoc(doc(ctx.firestore(),'members',s),{status:'suspended'}));await assertFails(getDoc(report(db(p))));await env.withSecurityRulesDisabled(ctx=>updateDoc(doc(ctx.firestore(),'members',s),{status:'active'}));
 await assertSucceeds(deleteDoc(report(db(s))));assert.equal((await assertSucceeds(getDoc(report(db(p))))).exists(),false);
 await assertSucceeds(setDoc(report(db(s)),snapshot()));await assertSucceeds(deleteDoc(ref(db(owner))));await assertFails(getDoc(report(db(p))));
 await new Promise(r=>setTimeout(r,30));await assertSucceeds(setDoc(ref(db(owner)),payload()));await assertFails(getDoc(report(db(p))));await assertSucceeds(setDoc(report(db(s)),snapshot()));
 const ownerDb=db(owner),batch=writeBatch(ownerDb);batch.delete(report(ownerDb));batch.delete(ref(ownerDb));await assertSucceeds(batch.commit());await assertFails(getDoc(report(db(p))));
});

test('private learning assignments isolate enrolled recipients and enforce owner, year, subject, permissions and study-log-only updates',async()=>{
 const code='ABCDEFGH',senior='senior-a',teacher2='teacher-b',guest=env.unauthenticatedContext().firestore(),recipient=(d,uid=s,a='private')=>doc(d,'classes',code,'learningRecipients',uid,'assignments',a),list=(d,uid=s)=>collection(d,'classes',code,'learningRecipients',uid,'assignments');
 await env.withSecurityRulesDisabled(async ctx=>{const d=ctx.firestore();await Promise.all([
  setDoc(doc(d,'classes',code),{ownerUid:teacher,name:'Recipient test',code,createdAt:new Date(1)}),
  setDoc(doc(d,'members',teacher2),member(teacher2,'teacher',{classCode:'BCDEFGHJ'})),
  setDoc(doc(d,'members',senior),member(senior,'student',{yearGroup:11,subjects:['Physics ATAR','Chemistry ATAR','Biology ATAR','English ATAR']})),
  ...[s,other,senior].map(uid=>setDoc(doc(d,'classes',code,'students',uid),{studentUid:uid,displayName:uid,yearGroup:uid===senior?11:7,joinedAt:new Date(1)}))
 ])});
 const task=(extra={})=>({version:1,scopeId:'y7-cells',course:'Science',yearGroup:7,mode:'diagnostic',title:'Private diagnostic',instructions:'Complete the sample',dueDate:'2027-03-01',ownerUid:teacher,createdAt:serverTimestamp(),doneAt:null,...extra});
 await assertSucceeds(getDocs(collection(db(owner),'classes')));await assertFails(getDocs(collection(db(s),'classes')));
 await assertSucceeds(setDoc(recipient(db(teacher)),task()));
 await assertSucceeds(getDoc(recipient(db(s))));await assertSucceeds(getDocs(list(db(s))));
 await assertSucceeds(getDoc(recipient(db(teacher))));await assertSucceeds(getDocs(list(db(teacher))));
 for(const d of [db(other),db(p),db(teacher2),db(owner),guest]){await assertFails(getDoc(recipient(d)));await assertFails(getDocs(list(d)))}
 await assertFails(setDoc(recipient(db(s),s,'forged'),task()));
 await assertFails(setDoc(recipient(db(teacher2),s,'forged'),task({ownerUid:teacher2})));
 await assertFails(setDoc(recipient(db(teacher),s,'bad-year'),task({yearGroup:8})));
 await assertFails(setDoc(recipient(db(teacher),senior,'bad-subject'),task({yearGroup:11,course:'Psychology ATAR'})));
 await assertSucceeds(setDoc(recipient(db(teacher),senior,'approved-subject'),task({yearGroup:11,course:'Physics ATAR',scopeId:'y11-physics-motion'})));
 await assertFails(setDoc(recipient(db(teacher),s,'bad-mode'),task({mode:'unknown'})));
 await assertFails(setDoc(recipient(db(teacher),s,'bad-log'),task({doneAt:serverTimestamp()})));
 await assertSucceeds(updateDoc(recipient(db(s)),{doneAt:serverTimestamp()}));await assertSucceeds(updateDoc(recipient(db(s)),{doneAt:null}));
 await assertFails(updateDoc(recipient(db(s)),{title:'Spoofed'}));await assertFails(updateDoc(recipient(db(teacher)),{doneAt:serverTimestamp()}));
 await assertFails(deleteDoc(recipient(db(s))));await assertSucceeds(deleteDoc(recipient(db(teacher))));await assertSucceeds(setDoc(recipient(db(teacher)),task()));
 await env.withSecurityRulesDisabled(ctx=>updateDoc(doc(ctx.firestore(),'members',s),{permissions:{'student-learning-studio.html':false}}));await assertFails(getDoc(recipient(db(s))));await assertFails(setDoc(recipient(db(teacher),s,'disabled'),task()));
 await env.withSecurityRulesDisabled(ctx=>updateDoc(doc(ctx.firestore(),'members',s),{permissions:{}}));
 await env.withSecurityRulesDisabled(ctx=>updateDoc(doc(ctx.firestore(),'members',teacher),{permissions:{'teacher-learning-studio.html':false}}));await assertFails(getDoc(recipient(db(teacher))));await assertFails(setDoc(recipient(db(teacher),s,'disabled-owner'),task()));
});

test('teacher gradebook records are private, task-bound and reviewed; licensing register is admin-only planning data',async()=>{
 const code='ABCDEFGH',taskId='reviewed-task',mark=(d,uid=s,id=taskId)=>doc(d,'classes',code,'teacherGradebook',uid+'~'+id),taskRef=doc(db(teacher),'classes',code,'tasks',taskId);
 await env.withSecurityRulesDisabled(async ctx=>{const d=ctx.firestore();await setDoc(doc(d,'classes',code,'tasks',taskId),{kind:'assessment',ownerUid:teacher,yearGroup:7,course:'Science',title:'Review task',createdAt:new Date(1)})});
 const reviewed=(extra={})=>({studentUid:s,taskId,ownerUid:teacher,earned:7,max:10,note:'Reviewed',updatedAt:serverTimestamp(),...extra});
 await assertSucceeds(setDoc(mark(db(teacher)),reviewed()));await assertSucceeds(getDoc(mark(db(teacher))));await assertSucceeds(getDocs(collection(db(teacher),'classes',code,'teacherGradebook')));
 await assertFails(getDoc(mark(db(s))));await assertFails(getDoc(mark(db(other))));await assertFails(getDoc(mark(db(p))));await assertFails(getDoc(mark(db(owner))));await assertFails(setDoc(mark(db(s)),reviewed()));await assertFails(setDoc(mark(db(teacher)),reviewed({earned:11})));
 await assertFails(setDoc(mark(db(teacher),s,'unknown'),reviewed({taskId:'unknown'})));await assertFails(setDoc(mark(db(teacher),'unlisted'),reviewed({studentUid:'unlisted'})));
 await assertSucceeds(setDoc(mark(db(teacher)),reviewed({earned:8})));await assertSucceeds(deleteDoc(mark(db(teacher))));
 const lic=d=>doc(d,'licensingDrafts','draft1'),draft=(extra={})=>({version:1,name:'Proposed school',plan:'School',status:'Draft',seats:20,seatUids:[s],priceCents:1000,period:'year',starts:'2027-01-01',ends:'2027-12-31',updatedBy:owner,updatedAt:serverTimestamp(),...extra});
 await assertSucceeds(setDoc(lic(db(owner)),draft()));await assertSucceeds(getDocs(collection(db(owner),'licensingDrafts')));await assertFails(getDoc(lic(db(teacher))));await assertFails(getDoc(lic(db(s))));await assertFails(setDoc(lic(db(teacher)),draft({updatedBy:teacher})));await assertFails(setDoc(lic(db(owner)),draft({seats:0})));await assertFails(setDoc(lic(db(owner)),draft({status:'Paid'})));await assertFails(setDoc(lic(db(owner)),draft({paymentToken:'test'})));await assertSucceeds(setDoc(lic(db(owner)),draft({status:'Quote prepared'})));await assertSucceeds(deleteDoc(lic(db(owner))));
});

test('onboarding approval updates only existing pending account status through verified owner permissions',async()=>{
 const uid='cohort-pending',memberRef=d=>doc(d,'members',uid);
 await env.withSecurityRulesDisabled(ctx=>setDoc(memberRef(ctx.firestore()),member(uid,'student',{status:'pending',permissions:{'student-quiz.html':false}})));
 await assertFails(updateDoc(memberRef(db(uid)),{status:'active',updatedAt:serverTimestamp()}));
 await assertFails(updateDoc(memberRef(db(teacher)),{status:'active',updatedAt:serverTimestamp()}));
 await assertFails(updateDoc(memberRef(db(owner,false)),{status:'active',updatedAt:serverTimestamp()}));
 await assertFails(updateDoc(memberRef(db(owner)),{status:'active',role:'teacher',updatedAt:serverTimestamp()}));
 await assertSucceeds(updateDoc(memberRef(db(owner)),{status:'active',updatedAt:serverTimestamp()}));
 const v=(await assertSucceeds(getDoc(memberRef(db(owner))))).data();assert.equal(v.status,'active');assert.equal(v.role,'student');assert.equal(v.yearGroup,7);assert.equal(v.permissions['student-quiz.html'],false);
});
