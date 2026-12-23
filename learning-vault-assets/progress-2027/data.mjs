import './scopes.js?v=1';
import './core.js?v=1';
import {db,getAccessState} from '../../access-client.mjs?v=2026.10.9-classes';
import {myClasses} from '../../class-client.mjs';
import {canStudy} from '../../registration-options.mjs?v=2026.10.11-geography';
import {collection,doc,getDoc,getDocs,query,where,orderBy,limit,setDoc,serverTimestamp} from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js';
export const A=globalThis.LVProgress2027;
export const MAX=1000;
export const isStudent=s=>s?.ready&&!s.error&&s.member?.status==='active'&&s.member.registrationVersion===2&&s.member.role==='student'&&!!s.user?.uid;
export const isTeacher=s=>s?.ready&&!s.error&&s.member?.status==='active'&&s.member.registrationVersion===2&&s.member.role==='teacher'&&s.user?.emailVerified===true&&s.member.permissions?.['teacher-classes.html']!==false;
function guard(uid,role='student'){const s=getAccessState();if(s.user?.uid!==uid||!(role==='student'?isStudent(s):isTeacher(s)))throw Error('Your account or permissions changed. Reopen the report.');return s}
export function allowed(s,r){return isStudent(s)&&r.yearGroup===s.member.yearGroup&&canStudy(s.member,r.course,r.yearGroup,false)}
function serverAllowed(s,r){return allowed(s,r)&&(s.member.yearGroup<=10||s.member.subjects?.includes(r.course))&&s.member.permissions?.['student-quiz.html']!==false}
export function syncEnabled(uid){try{return localStorage.getItem('lv-adaptive-private-sync:v1:'+encodeURIComponent(uid))==='yes'}catch{return false}}
export function setSync(uid,on){guard(uid);localStorage.setItem('lv-adaptive-private-sync:v1:'+encodeURIComponent(uid),on?'yes':'no')}
const settingKey=(uid,c)=>'lv-adaptive-class-sync:v1:'+encodeURIComponent(uid)+':'+encodeURIComponent(c);
export function autoClass(uid,course){try{const code=localStorage.getItem(settingKey(uid,course));return /^[A-HJ-NP-Z2-9]{8}$/.test(code||'')?code:''}catch{return ''}}
export function setAutoClass(uid,course,code){guard(uid);if(code&&!/^[A-HJ-NP-Z2-9]{8}$/.test(code))throw Error('Invalid class code.');if(code)localStorage.setItem(settingKey(uid,course),code);else localStorage.removeItem(settingKey(uid,course))}
function validate(s,r){const p=A.payload(r);if(!serverAllowed(s,p))throw Error('This subject is not approved for cloud saving under the current account rules.');return p}
function same(a,b){try{return JSON.stringify(A.payload(a))===JSON.stringify(A.payload(b))}catch{return false}}
async function immutableWrite(ref,value,parse,record){try{await setDoc(ref,{...value,createdAt:serverTimestamp()});return 'saved'}catch(error){try{const old=await getDoc(ref);if(old.exists()&&same(parse(old.data()),record))return 'already saved'}catch{}throw error}}
export async function savePrivate(uid,record){const s=guard(uid),p=validate(s,record);const ref=doc(db,'members',uid,'adaptiveReports',A.normalized(p).key);return immutableWrite(ref,p,A.normalized,p)}
export async function saveClass(uid,record,code,confirmedRooms){
 const s=guard(uid),p=validate(s,record);if(!confirmedRooms?.some(r=>r.code===code))throw Error('Select a class you have joined.');
 const id='lv-adaptive-'+encodeURIComponent(uid)+'-'+A.normalized(p).key;
 // Existing class progress schema: zero grading marks and one compact summary, no raw answers.
 return immutableWrite(doc(db,'classes',code,'progress',id),{...A.toClass(p),studentUid:uid},A.fromClass,p)
}
export async function loadPrivate(uid){guard(uid);const snap=await getDocs(query(collection(db,'members',uid,'adaptiveReports'),orderBy('createdAt','desc'),limit(MAX)));guard(uid);return {records:snap.docs.map(d=>A.normalized(d.data())).filter(Boolean).map(r=>({...r,privateSynced:true})),capped:snap.size===MAX}}
export async function listStudentClasses(uid){const s=guard(uid);const rooms=await myClasses(s);guard(uid);return rooms.filter(r=>r?.code&&/^[A-HJ-NP-Z2-9]{8}$/.test(r.code))}
export async function loadStudentClass(uid,room){guard(uid);const snap=await getDocs(query(collection(db,'classes',room.code,'progress'),where('studentUid','==',uid),limit(MAX)));guard(uid);return {records:snap.docs.map(d=>A.fromClass(d.data())).filter(r=>r?.studentUid===uid).map(({studentUid,...r})=>({...r,sharedClasses:[room.code]})),capped:snap.size===MAX}}
export async function listTeacherClasses(uid){const s=guard(uid,'teacher'),rooms=await myClasses(s);guard(uid,'teacher');return rooms.filter(r=>r?.ownerUid===uid)}
export async function loadTeacherClass(uid,room){
 guard(uid,'teacher');if(room?.ownerUid!==uid)throw Error('Choose one of your own classes.');
 const [roster,results]=await Promise.all([getDocs(collection(db,'classes',room.code,'students')),getDocs(query(collection(db,'classes',room.code,'progress'),where('title','>=',A.prefix),where('title','<',A.prefix+'\uf8ff'),orderBy('title'),limit(MAX)))]);
 guard(uid,'teacher');const students=roster.docs.map(d=>d.data()).filter(s=>typeof s.studentUid==='string'),ids=new Set(students.map(s=>s.studentUid));
 return {students,records:A.merge(results.docs.map(d=>A.fromClass(d.data())).filter(r=>r&&ids.has(r.studentUid))),capped:results.size===MAX}
}
export function syncMessage(e){if(e?.code==='permission-denied')return 'Cloud saving is not enabled for this account or class. Your browser report is still saved. Ask the site owner to check Firestore permissions.';if(e?.code==='unavailable')return 'Cloud connection unavailable. Your browser report is still saved. Try again later.';return e?.message||'Could not connect to cloud progress.'}
