import {db,getAccessState} from '../../access-client.mjs?v=2026.10.9-classes';
import {doc,collection,query,where,limit,onSnapshot,getDocFromServer,getDocsFromServer,runTransaction,setDoc,deleteDoc,writeBatch,serverTimestamp} from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js';
import {ownerAccess,roleAccess,linkId} from './core.mjs?v=1';
const assertAccess=(uid,role)=>{const s=getAccessState();if(s.user?.uid!==uid||!(role==='admin'?ownerAccess(s):roleAccess(s,role)))throw Error('Account access changed. Sign in again.');return s};
const linkRef=id=>doc(db,'parentLinks',id),reportRef=id=>doc(db,'parentLinks',id,'report','current');
const linkData=(d)=>({id:d.id,...d.data()});
export function watchLinks(uid,role,onData,onError){
 assertAccess(uid,role);const q=role==='admin'?query(collection(db,'parentLinks'),limit(200)):query(collection(db,'parentLinks'),where(role==='student'?'studentUid':'parentUid','==',uid),limit(100));
 return onSnapshot(q,{includeMetadataChanges:true},snap=>{try{assertAccess(uid,role);if(snap.metadata.fromCache){onData([],false);return}onData(snap.docs.map(linkData),true,snap.size===(role==='admin'?200:100))}catch(e){onError(e)}},onError)
}
function guardLink(uid,role,l){assertAccess(uid,role);if(!l||linkId(l.parentUid,l.studentUid)!==l.id||l[role==='student'?'studentUid':'parentUid']!==uid)throw Error('Choose an approved linked account.')}
export function watchReport(uid,role,l,onData,onError){
 guardLink(uid,role,l);return onSnapshot(reportRef(l.id),{includeMetadataChanges:true},snap=>{try{guardLink(uid,role,l);if(snap.metadata.fromCache){onData(null,false);return}const d=snap.exists()?snap.data():null;if(d&&(d.studentUid!==l.studentUid||d.parentUid!==l.parentUid||!d.publishedAt||d.publishedAt.toMillis()<l.createdAt.toMillis()))throw Error('Report is out of date.');onData(d,true)}catch(e){onError(e)}},onError)
}
export async function publish(uid,l,snapshot){guardLink(uid,'student',l);await setDoc(reportRef(l.id),{...snapshot,studentUid:uid,parentUid:l.parentUid,publishedAt:serverTimestamp()});assertAccess(uid,'student')}
export async function withdraw(uid,l){guardLink(uid,'student',l);await deleteDoc(reportRef(l.id));assertAccess(uid,'student')}
export async function lookup(uid,parent,student){
 assertAccess(uid,'admin');const id=linkId(parent,student),[p,s]=await Promise.all([getDocFromServer(doc(db,'members',parent)),getDocFromServer(doc(db,'members',student))]);assertAccess(uid,'admin');
 if(!p.exists()||!s.exists())throw Error('One or both accounts were not found.');const pd=p.data(),sd=s.data();
 if(pd.role!=='parent'||sd.role!=='student'||[pd,sd].some(v=>v.status!=='active'||v.registrationVersion!==2))throw Error('Choose an approved parent and an approved student account.');
 return {id,parentUid:parent,studentUid:student,parentName:pd.displayName,studentName:sd.displayName,parentEmail:pd.email,studentYear:sd.yearGroup}
}
export async function createLink(uid,pair){assertAccess(uid,'admin');await runTransaction(db,async tx=>{const ref=linkRef(pair.id),existing=await tx.get(ref);if(existing.exists())throw Error('This link already exists.');tx.set(ref,{parentUid:pair.parentUid,studentUid:pair.studentUid,parentName:pair.parentName,studentName:pair.studentName,createdAt:serverTimestamp()});tx.delete(reportRef(pair.id))});assertAccess(uid,'admin')}
export async function revokeLink(uid,l){assertAccess(uid,'admin');const batch=writeBatch(db);batch.delete(reportRef(l.id));batch.delete(linkRef(l.id));await batch.commit();assertAccess(uid,'admin')}
export function errorText(e){return e?.code==='permission-denied'?'Access denied. If Stage 10 has not been activated, ask the site owner to publish the updated Firestore security rules.':e?.code==='unavailable'?'Connection unavailable. No cached learner report is shown.':e?.message||'The account service could not complete this action.'}
