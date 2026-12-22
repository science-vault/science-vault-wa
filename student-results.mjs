import { ownRank } from './assessment-rank-client.mjs';
import {waitForAccess,db} from './access-client.mjs?v=2026.10.9-classes';import {myClasses} from './class-client.mjs';import {collection,query,where,getDocs,limit} from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js';
const status=document.getElementById('resultStatus'),list=document.getElementById('resultList');try{const state=await waitForAccess();if(state.member?.role!=='student'||state.member.status!=='active')throw Error('Student approval is required.');const rooms=await myClasses(state);const all=await Promise.all(rooms.map(async room=>{const snap=await getDocs(query(collection(db,'classes',room.code,'progress'),where('studentUid','==',state.user.uid),limit(100)));return snap.docs.map(d=>({...d.data(),room:room.name,code:room.code}))}));const entries=all.flat().sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0));const rankTasks=new Set(),rankReads=[];for(const r of entries){const item=document.createElement('article');item.className='result';const h=document.createElement('h3');h.textContent=r.title||'Learning activity';const p=document.createElement('p');const scored=Number.isFinite(r.earned)&&Number.isFinite(r.max)&&r.max>0&&!r.selfReported;p.textContent=[r.room,r.course,scored?Math.round(100*r.earned/r.max)+'% ('+r.earned+'/'+r.max+')':'Completed activity',r.createdAt?.toDate?.().toLocaleDateString('en-AU')].filter(Boolean).join(' · ');item.append(h,p);list.append(item);
 const rankKey = r.code + '/' + r.taskId;
 if (r.taskId && r.kind === 'quiz' && !rankTasks.has(rankKey)) {
   rankTasks.add(rankKey);
   rankReads.push(ownRank(r.code, r.taskId, state.user.uid).then(rank => {
     if (!rank) return;
     const summary = document.createElement('p');
     summary.textContent = 'Your class rank: ' + rank.rank + ' of ' + rank.total
       + ' · Ranked score: ' + rank.score + '/' + rank.max + ' · Class median: ' + rank.median + '/' + rank.max;
     item.append(summary);
   }));
 }
}
Promise.allSettled(rankReads).then(results => {
 if (results.some(result => result.status === 'rejected')) {
   const notice = document.createElement('p');
   notice.textContent = 'Some published class ranks could not be loaded.';
   list.prepend(notice);
 }
});
status.textContent=entries.length?entries.length+' recorded activities.':'No saved results yet. Complete an assigned lesson or quiz to see your recorded progress here.'}catch(e){status.textContent='Results could not load: '+(e.message||'Please try again later.');console.error(e)}