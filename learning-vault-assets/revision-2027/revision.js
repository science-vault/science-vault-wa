/* Learning Vault: formative daily revision. Stores authored question material, never student answers. */
(function(W,D){
'use strict';
const M=()=>W.LessonMastery2027,DAY=86400000,MIN=60000,INTERVALS=[1,3,7,14,30,60],PREFIX='lv-revision-v1:',LIMIT=1000;
const blank=()=>({version:1,cards:{},daily:{},dismissed:{},goal:10});
const text=s=>String(s??'').replace(/\s+/g,' ').trim();
function hash(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return(h>>>0).toString(36)}
function dayKey(t=Date.now()){const d=new Date(t);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
const scope=(x,q)=>JSON.stringify([x.course,x.year,q.id]);
const inputUid=()=>M()?.account()||null;
function valid(x,uid){
 const m=M()?.member(),y=Number(x?.year);if(!uid||uid!==inputUid()||!x?.id||!x.course||!m||Number(m.yearGroup)!==y||![7,8,9,10,11,12].includes(y))return false;
 if(y<=10)return true;const canonical=v=>String(v).replace(/\s+(ATAR|General)$/i,'').trim().toLowerCase();return !!m.subjects?.some(c=>canonical(c)===canonical(x.course)&&m.permissions?.['subject:'+c]!==false)
}
function load(uid=inputUid()){if(!uid||uid!==inputUid())return blank();try{let x=JSON.parse(W.localStorage.getItem(PREFIX+uid));if(x?.version!==1||!x.cards||!x.daily)return blank();if(!x.dismissed)x.dismissed={};if(![5,10,15,20].includes(x.goal))x.goal=10;return x}catch{return blank()}}
function save(uid,model){if(!uid||uid!==inputUid())return false;try{W.localStorage.setItem(PREFIX+uid,JSON.stringify(model));if(W.dispatchEvent&&W.CustomEvent)W.dispatchEvent(new W.CustomEvent('vault-revision-updated'));return true}catch{return false}}
function add(model,x,q,now,correct=null){
 let id=scope(x,q),existing=model.cards[id];if(existing)return {card:existing,added:false};
 if(Object.keys(model.cards).length>=LIMIT)return {card:null,added:false};
 let card={id,lesson:{id:x.id,title:x.title,course:x.course,year:Number(x.year)},question:{...q},due:correct===true?now+DAY:now,stage:correct===true?0:-1,reviews:0,lapses:0,created:now,lastReview:0,lastRating:null};
 model.cards[id]=card;return{card,added:true}
}
function recordAttempt(x,items,evaluated,uid=inputUid(),now=Date.now()){
 if(!valid(x,uid))return false;const model=load(uid),pool=M().normalise(items),marks=new Map(evaluated.map(e=>[e.id,e.correct]));
 let changed=false;
 for(const q of pool){if(!marks.has(q.id))continue;const id=scope(x,q);if(model.dismissed[id]){delete model.dismissed[id];changed=true;}const ok=marks.get(q.id),r=add(model,x,q,now,ok);if(!r.card)continue;changed=changed||r.added;if(ok===false&&!r.added&&r.card.due>now){r.card.due=now;r.card.stage=-1;changed=true}}
 return !changed||save(uid,model)
}
function hydrate(x,items,uid=inputUid(),now=Date.now()){
 if(!valid(x,uid))return 0;const model=load(uid),history=M().load(uid),group=JSON.stringify([x.course,Number(x.year)]),seen=history.seen[group]||{};
 let added=0;for(const q of M().normalise(items)){const old=seen[q.id];if(!old||model.dismissed[scope(x,q)])continue;const time=Number.isFinite(old.time)?Math.min(now,old.time):now;
  if(add(model,x,q,time,old.correct===true?true:null).added)added++}
 return added&&save(uid,model)?added:0
}
function writtenPair(prompt,answer){
 const p=text(prompt),a=String(answer??'').trim().split(/\n+/).map(text).filter(Boolean).join('\n');if(p.length<18||p.length>1200||a.length<10||a.length>2600||p===a)return null;
 return{id:'written-'+hash(p.toLowerCase()+'|'+a.toLowerCase()),type:'written',prompt:p,answer:a,why:'Compare your response with the lesson model. Other well-supported responses may be valid.'}
}
function extractWritten(page,bank=[]){
 if(!page?.querySelectorAll)return [];
 const known=new Set(M().normalise(bank).map(q=>text(q.prompt).toLowerCase())),out=[],seen=new Set();
 for(const container of Array.from(page.querySelectorAll('.s27-question,.e27-question'))){
  const kids=Array.from(container.children||[]),solutions=kids.filter(n=>n.tagName==='DETAILS'&&n.classList.contains('lv-solution'));
  if(solutions.length!==1)continue;const solution=solutions[0],before=kids.slice(0,kids.indexOf(solution));
  if(!before.length||before.some(n=>n.matches?.('figure,table,svg,canvas,ol[type="A"],ol[type="a"]')||n.querySelector?.('figure,img,table,svg,canvas,ol[type="A"],ol[type="a"]'))||solution.querySelector?.('figure,img,table,svg,canvas'))continue;
  const parts=before.map(n=>text(n.textContent)).filter(Boolean);
  if(!parts.length||parts.some(p=>known.has(p.toLowerCase())))continue;
  // Strip short generic question labels, but keep substantive headings.
  const prompt=parts.filter(p=>!/^(?:question|worked example|guided practice|independent practice|exam.style question)(?:\s*\d+)?(?:\s*[·(-]?\s*\d+\s*marks?\)?)?$/i.test(p)).join(' ');
  if(known.has(prompt.toLowerCase()))continue;
  const format=n=>['OL','UL'].includes(n.tagName)?Array.from(n.children||[]).map((li,i)=>(n.tagName==='OL'?i+1+'. ':'• ')+text(li.textContent)).join('\n'):text(n.textContent);
  const model=Array.from(solution.children||[]).filter(n=>n.tagName!=='SUMMARY').map(format).filter(Boolean).join('\n');
  const q=writtenPair(prompt,model);
  if(q&&!seen.has(q.id)){seen.add(q.id);out.push(q)}
 }
 return out
}
function addWritten(x,pairs,uid=inputUid(),now=Date.now(),limit=6){
 if(!valid(x,uid))return{added:0,remaining:0,saved:false};const model=load(uid);let count=0,remaining=0;
 for(const raw of pairs){const q=writtenPair(raw.prompt,raw.answer);if(!q||model.cards[scope(x,q)])continue;if(count>=limit||Object.keys(model.cards).length>=LIMIT){remaining++;continue}if(add(model,x,q,now).added){delete model.dismissed[scope(x,q)];count++}}
 return{added:count,remaining,saved:count?save(uid,model):true}
}
function due(model,allowed=()=>true,now=Date.now()){
 return Object.values(model.cards).filter(c=>c&&c.question&&c.lesson&&Number.isFinite(c.due)&&allowed(c.lesson)&&c.due<=now).sort((a,b)=>a.due-b.due||b.lapses-a.lapses||a.created-b.created)
}
function upcoming(model,allowed=()=>true,now=Date.now()){
 return Object.values(model.cards).filter(c=>c&&c.question&&c.lesson&&Number.isFinite(c.due)&&allowed(c.lesson)&&c.due>now).sort((a,b)=>a.due-b.due)
}
function reviewedToday(model,allowed=()=>true,now=Date.now()){return Object.keys(model.daily[dayKey(now)]||{}).filter(id=>model.cards[id]&&allowed(model.cards[id].lesson)).length}
function plan(model,allowed=()=>true,now=Date.now(),goal=model.goal){
 const done=reviewedToday(model,allowed,now);const queue=due(model,allowed,now);
 // Always allow a student to do more review, but never present more than one daily goal per session.
 return queue.slice(0,Math.min(goal,Math.max(0,goal-done)||goal))
}
function schedule(card,rating,now){
 if(!['again','hard','good','easy'].includes(rating))return null;
 let stage=Math.max(-1,Math.min(INTERVALS.length-1,Number.isInteger(card.stage)?card.stage:-1)),dueAt;
 if(rating==='again'){stage=-1;dueAt=now+10*MIN}
 else if(rating==='hard'){stage=Math.max(0,stage-1);dueAt=now+DAY}
 else{stage=Math.min(INTERVALS.length-1,stage+(rating==='easy'?2:1));dueAt=now+INTERVALS[stage]*DAY}
 return{stage,due:dueAt,reviews:(card.reviews||0)+1,lapses:(card.lapses||0)+(rating==='again'?1:0),lastReview:now,lastRating:rating}
}
function review(id,rating,uid=inputUid(),now=Date.now()){
 if(!uid||uid!==inputUid())return null;const model=load(uid),card=model.cards[id];if(!card||card.due>now)return null;const result=schedule(card,rating,now);if(!result)return null;
 Object.assign(card,result);const today=dayKey(now);(model.daily[today]??={})[id]=true;
 for(const d of Object.keys(model.daily).sort().slice(0,-60))delete model.daily[d];
 return save(uid,model)?{...card}:null
}
function setGoal(goal,uid=inputUid()){if(![5,10,15,20].includes(goal)||!uid||uid!==inputUid())return false;const model=load(uid);model.goal=goal;return save(uid,model)}
function remove(id,uid=inputUid()){if(!uid||uid!==inputUid())return false;const model=load(uid);if(!model.cards[id])return false;delete model.cards[id];model.dismissed[id]=true;for(const d of Object.values(model.daily))delete d[id];return save(uid,model)}
function lessonControls(page,x,bank,uid=inputUid(),canWrite=true){
 if(!valid(x,uid)||!D?.createElement)return null;hydrate(x,bank,uid);
 const root=D.createElement('div');root.className='lv-revision-lesson';
 const link=D.createElement('a');link.className='lv-revision-link';link.href='student-results.html#daily-revision';link.textContent='Daily revision →';root.append(link);
 const pairs=canWrite?extractWritten(page,bank):[];
 if(pairs.length){
  const b=D.createElement('button'),notice=D.createElement('span');b.type='button';b.className='lv-revision-small';b.textContent='Save written review cards';notice.setAttribute('role','status');
  b.addEventListener('click',()=>{const r=addWritten(x,pairs,uid);notice.textContent=!r.saved?'Could not save cards in this browser.':r.added?r.added+' card(s) saved.'+(r.remaining?' Tap again for more.':''):r.remaining?'Your revision deck is full.':'All available cards already saved.';if(!r.remaining&&r.saved)b.disabled=true});
  root.append(b,notice)
 }
 return root
}
W.LessonRevision2027={blank,load,save,recordAttempt,hydrate,writtenPair,extractWritten,addWritten,due,upcoming,reviewedToday,dayKey,plan,schedule,review,setGoal,remove,lessonControls,intervals:INTERVALS.slice(),DAY,MIN};
})(window,document);
