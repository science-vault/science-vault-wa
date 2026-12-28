// Server-only reads; do not display previously cached class records when offline.
import {db,getAccessState} from '../../access-client.mjs?v=2026.10.9-classes';
import {canOpenPage} from '../../access-policy.mjs?v=2027-analytics';
import {A,MAX} from '../progress-2027/data.mjs?v=1';
import {collection,doc,query,where,orderBy,limit,getDocFromServer,getDocsFromServer} from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js';
export const access=s=>canOpenPage(s,{id:'teacher-advanced-analytics.html'});
const validCode=s=>typeof s==='string'&&/^[A-HJ-NP-Z2-9]{8}$/.test(s);
function guard(uid){const s=getAccessState();if(s.user?.uid!==uid||!access(s))throw Error('Teacher access changed.');return s}
export async function ownedClasses(uid){guard(uid);const snap=await getDocsFromServer(query(collection(db,'classes'),where('ownerUid','==',uid),limit(100)));guard(uid);return {rooms:snap.docs.map(d=>({...d.data(),code:d.id})).filter(r=>r.ownerUid===uid&&validCode(r.code)),capped:snap.size===100}}
export async function classData(uid,code){
 guard(uid);if(!validCode(code))throw Error('Choose a valid class.');
 const ref=doc(db,'classes',code),check=async()=>{const d=await getDocFromServer(ref);guard(uid);if(!d.exists()||d.data().ownerUid!==uid)throw Error('Class is no longer owned by this account.')};
 await check();
 const [roster,results]=await Promise.all([getDocsFromServer(collection(db,'classes',code,'students')),getDocsFromServer(query(collection(db,'classes',code,'progress'),where('title','>=',A.prefix),where('title','<',A.prefix+'\uf8ff'),orderBy('title'),limit(MAX)))]);
 await check();guard(uid);
 const students=roster.docs.map(d=>d.data()).filter(s=>typeof s?.studentUid==='string'),uids=new Set(students.map(s=>s.studentUid));
 return {students,records:results.docs.map(d=>A.fromClass(d.data())).filter(r=>r&&uids.has(r.studentUid)),capped:results.size===MAX};
}
