import {db,getAccessState} from '../../access-client.mjs?v=2026.10.9-classes';
import {canOpenPage} from '../../access-policy.mjs?v=2027-learning-studio';
import {canStudy} from '../../registration-options.mjs?v=2026.10.11-geography';
import {A,MAX} from '../progress-2027/data.mjs?v=1';
import {isCode,isUid,normalizeTask} from './core.mjs';
import {collection,doc,query,where,orderBy,limit,getDocsFromServer,getDocFromServer,setDoc,updateDoc,deleteDoc,serverTimestamp} from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js';
export const teacherPage='teacher-learning-studio.html',studentPage='student-learning-studio.html',adminPage='admin-leadership-analytics.html';
export const allowed=(s,page)=>canOpenPage(s,{id:page});
function guard(uid,page){const s=getAccessState();if(s.user?.uid!==uid||!allowed(s,page))throw Error('Your account access changed.');return s}
const roomRef=code=>doc(db,'classes',code);
async function owner(uid,code){guard(uid,teacherPage);if(!isCode(code))throw Error('Invalid class');const r=await getDocFromServer(roomRef(code));guard(uid,teacherPage);if(!r.exists()||r.data().ownerUid!==uid)throw Error('Class ownership could not be verified.');return r.data()}
export async function rooms(uid,admin=false){const page=admin?adminPage:teacherPage;guard(uid,page);const c=collection(db,'classes'),q=admin?query(c,limit(100)):query(c,where('ownerUid','==',uid),limit(100));const s=await getDocsFromServer(q);guard(uid,page);return {rooms:s.docs.map(d=>({...d.data(),code:d.id})).filter(r=>isCode(r.code)&&(admin||r.ownerUid===uid)),capped:s.size===100}}
export async function evidence(uid,code,admin=false){const page=admin?adminPage:teacherPage;guard(uid,page);if(!isCode(code))throw Error('Invalid class');if(!admin)await owner(uid,code);
 const [students,results]=await Promise.all([getDocsFromServer(collection(db,'classes',code,'students')),getDocsFromServer(query(collection(db,'classes',code,'progress'),where('title','>=',A.prefix),where('title','<',A.prefix+'\uf8ff'),orderBy('title'),limit(MAX)))]);guard(uid,page);if(!admin)await owner(uid,code);
 const roster=students.docs.map(d=>d.data()).filter(s=>isUid(s.studentUid)),uids=new Set(roster.map(s=>s.studentUid));return {students:roster,records:results.docs.map(d=>A.fromClass(d.data())).filter(r=>r&&uids.has(r.studentUid)),capped:results.size===MAX};
}
const taskRef=(code,student,id)=>doc(db,'classes',code,'learningRecipients',student,'assignments',id);
const taskCollection=(code,student)=>collection(db,'classes',code,'learningRecipients',student,'assignments');
export async function publish(uid,code,recipients,value){await owner(uid,code);if(!normalizeTask(A,value)||!recipients.length||recipients.length>100||new Set(recipients).size!==recipients.length||!recipients.every(isUid))throw Error('Invalid recipients or activity.');
 const id=crypto.randomUUID(),result={sent:[],failed:[]};
 // Independent writes report partial success accurately; no implicit retries or fabricated delivery.
 for(let i=0;i<recipients.length;i+=5){guard(uid,teacherPage);await Promise.all(recipients.slice(i,i+5).map(async student=>{try{await setDoc(taskRef(code,student,id),{...value,ownerUid:uid,createdAt:serverTimestamp(),doneAt:null});result.sent.push(student)}catch{result.failed.push(student)}}))}guard(uid,teacherPage);return result}
export async function teacherTasks(uid,code,student){await owner(uid,code);if(!isUid(student))throw Error('Invalid learner');const s=await getDocsFromServer(query(taskCollection(code,student),orderBy('createdAt','desc'),limit(100)));await owner(uid,code);return s.docs.map(d=>normalizeTask(A,{...d.data(),id:d.id,code})).filter(Boolean)}
export async function revoke(uid,code,student,id){await owner(uid,code);if(!isUid(student)||!isUid(id))throw Error('Invalid assignment');await deleteDoc(taskRef(code,student,id));guard(uid,teacherPage)}
export async function studentTasks(uid){let state=guard(uid,studentPage);const en=await getDocsFromServer(collection(db,'members',uid,'enrollments'));guard(uid,studentPage);const codes=en.docs.map(d=>d.id).filter(isCode),results=await Promise.allSettled(codes.map(async code=>{const s=await getDocsFromServer(query(taskCollection(code,uid),orderBy('createdAt','desc'),limit(100)));return s.docs.map(d=>normalizeTask(A,{...d.data(),id:d.id,code})).filter(Boolean)}));state=guard(uid,studentPage);return {tasks:results.flatMap(r=>r.status==='fulfilled'?r.value:[]).filter(t=>canStudy(state.member,t.course,t.yearGroup,false)),unavailable:results.filter(r=>r.status==='rejected').length}}
export async function markDone(uid,t,done){const s=guard(uid,studentPage);if(!isCode(t.code)||!isUid(t.id)||!normalizeTask(A,t)||!canStudy(s.member,t.course,t.yearGroup,false))throw Error('Assignment unavailable.');await updateDoc(taskRef(t.code,uid,t.id),{doneAt:done?serverTimestamp():null});guard(uid,studentPage)}
