import {db,getAccessState} from '../../access-client.mjs?v=2026.10.9-classes';
import {canStudy} from '../../registration-options.mjs?v=2026.10.11-geography';
import {canOpenPage} from '../../access-policy.mjs?v=2027-launch-suite';
import {collection,doc,query,where,orderBy,limit,getDocsFromServer,getDocFromServer,runTransaction,serverTimestamp} from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js';
import {rosterStatus} from './core.mjs';
export const notificationPage='learning-notifications.html',onboardingPage='admin-school-onboarding.html',launchPage='admin-launch-readiness.html';
export const access=(s,p)=>canOpenPage(s,{id:p});
const uidOk=u=>typeof u==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(u);
function guard(uid,page,role){const s=getAccessState();if(s.user?.uid!==uid||!access(s,page)||role&&s.member?.role!==role)throw Error('Account access changed.');return s}
export async function teacherNoticeData(uid){
 guard(uid,notificationPage,'teacher');const snap=await getDocsFromServer(query(collection(db,'classes'),where('ownerUid','==',uid),limit(20)));guard(uid,notificationPage,'teacher');const classes=snap.docs.map(d=>({...d.data(),code:d.id})).filter(c=>c.ownerUid===uid&&/^[A-HJ-NP-Z2-9]{8}$/.test(c.code));
 const all=await Promise.allSettled(classes.map(async c=>{const ref=doc(db,'classes',c.code),owner=await getDocFromServer(ref);if(!owner.exists()||owner.data().ownerUid!==uid)throw Error();
 const [tasks,progress]=await Promise.all([getDocsFromServer(query(collection(db,'classes',c.code,'tasks'),orderBy('createdAt','desc'),limit(100))),getDocsFromServer(query(collection(db,'classes',c.code,'progress'),orderBy('createdAt','desc'),limit(100)))]);
 const after=await getDocFromServer(ref);guard(uid,notificationPage,'teacher');if(!after.exists()||after.data().ownerUid!==uid)throw Error();
 const recent=progress.docs.map(d=>d.data()).filter(r=>r.completed===true&&Number.isInteger(r.manualCount)&&r.manualCount>0&&r.createdAt?.toMillis?.()>=Date.now()-7*86400000);return {code:c.code,name:c.name,tasks:tasks.docs.map(d=>({id:d.id,title:d.data().title,dueDate:d.data().dueDate})),manual:recent.length,latest:Math.max(0,...recent.map(r=>r.createdAt.toMillis())),capped:tasks.size===100||progress.size===100};
 }));guard(uid,notificationPage,'teacher');return {rooms:all.filter(r=>r.status==='fulfilled').map(r=>r.value),unavailable:all.filter(r=>r.status==='rejected').length,capped:snap.size===20}
}
export async function previewRoster(uid,rows){
 guard(uid,onboardingPage);if(!Array.isArray(rows)||!rows.length||rows.length>100||!rows.every(r=>uidOk(r.uid)))throw Error('Invalid roster.');
 const results=[];for(let i=0;i<rows.length;i+=5){guard(uid,onboardingPage);const batch=await Promise.all(rows.slice(i,i+5).map(async row=>{try{const snap=await getDocFromServer(doc(db,'members',row.uid));return {...row,status:rosterStatus(row,snap.exists()?snap.data():null)}}catch{return {...row,status:'Could not verify'}}}));results.push(...batch)}guard(uid,onboardingPage);return results
}
export async function approveRoster(uid,rows){
 guard(uid,onboardingPage);if(!rows.length||rows.length>100||new Set(rows.map(r=>r.uid)).size!==rows.length||!rows.every(r=>uidOk(r.uid)))throw Error('Invalid selected roster.');
 const out=[];for(let i=0;i<rows.length;i+=5){guard(uid,onboardingPage);const batch=await Promise.all(rows.slice(i,i+5).map(async row=>{try{
 await runTransaction(db,async tx=>{guard(uid,onboardingPage);const ref=doc(db,'members',row.uid),snap=await tx.get(ref);if(!snap.exists()||rosterStatus(row,snap.data())!=='Ready for review')throw Error('Registration changed since review.');tx.update(ref,{status:'active',updatedAt:serverTimestamp()})});return {...row,status:'Approved'}
 }catch{return {...row,status:'Not approved — recheck'}}}));out.push(...batch)}guard(uid,onboardingPage);return out
}

export async function studentClassNotices(uid){
 let state=guard(uid,notificationPage,'student');if(state.member.permissions?.['student-classes.html']===false)return {tasks:[],unavailable:0,capped:false};const en=await getDocsFromServer(query(collection(db,'members',uid,'enrollments'),limit(20)));guard(uid,notificationPage,'student');const r=await Promise.allSettled(en.docs.map(async d=>{const code=d.id;if(!/^[A-HJ-NP-Z2-9]{8}$/.test(code))return {tasks:[],capped:false};const [tasks,progress]=await Promise.all([getDocsFromServer(query(collection(db,'classes',code,'tasks'),orderBy('createdAt','desc'),limit(100))),getDocsFromServer(query(collection(db,'classes',code,'progress'),where('studentUid','==',uid),limit(100)))]);const submitted=new Set(progress.docs.map(z=>z.data()).filter(z=>z.completed===true&&z.taskId).map(z=>z.taskId));return {tasks:tasks.docs.map(t=>({...t.data(),id:t.id,code,submitted:submitted.has(t.id)})),capped:tasks.size===100||progress.size===100}}));state=guard(uid,notificationPage,'student');return {tasks:r.flatMap(x=>x.status==='fulfilled'?x.value.tasks:[]).filter(t=>canStudy(state.member,t.course,t.yearGroup,false)),unavailable:r.filter(x=>x.status==='rejected').length,capped:en.size===20||r.some(x=>x.status==='fulfilled'&&x.value.capped)}
}
