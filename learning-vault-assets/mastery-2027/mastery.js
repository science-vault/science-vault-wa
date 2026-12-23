/* Learning Vault WA: account-scoped formative lesson evidence. No answers or drafts are stored. */
(function(W,D){
'use strict';
const VERSION=1,DAY=86400000,PREFIX='lv-mastery-v1:', get=()=>account;
let account=null,allowedCourse=()=>false,member=null;
const trim=x=>String(x??'').trim(), pct=(a,b)=>b>0?Math.round(100*a/b):null;
const blank=()=>({version:VERSION,lessons:{},seen:{}});
const key=x=>JSON.stringify([x.course,Number(x.year),x.id]);
const group=x=>JSON.stringify([x.course,Number(x.year)]);
function hash(s){let a=2166136261;for(const x of s){a^=x.charCodeAt(0);a=Math.imul(a,16777619)}return (a>>>0).toString(36)}
function setAccount(access,canStudy){
 const uid=access?.ready&&!access.error&&access.user&&access.member?.role==='student'&&access.member.status==='active'?String(access.user.uid):null;
 account=uid;member=uid?access.member:null;allowedCourse=uid&&typeof canStudy==='function'?(c,y)=>canStudy(access.member,c,y,false):()=>false;
 return account
}
function load(uid=account){if(!uid)return blank();try{const x=JSON.parse(W.localStorage.getItem(PREFIX+uid));return x?.version===VERSION&&x.lessons&&x.seen?x:blank()}catch{return blank()}}
function save(uid,model){if(!uid||uid!==account)return false;try{W.localStorage.setItem(PREFIX+uid,JSON.stringify(model));if(W.dispatchEvent&&W.CustomEvent)W.dispatchEvent(new W.CustomEvent('vault-mastery-updated'));return true}catch{return false}}
function context(meta={},opts={}){
 const course=trim(opts.course||meta.course||meta.c),year=Number(opts.year||meta.year||meta.y),id=trim(meta.id),title=trim(meta.title||meta.m?.title);
 return course&&[7,8,9,10,11,12].includes(year)&&id&&title?{course,year,id,title}:null
}
function can(x,uid){return !!x&&!!uid&&uid===account&&allowedCourse(x.course,x.year)}
function entry(model,x,now){const k=key(x);if(!model.lessons[k])model.lessons[k]={...x,completed:0,total:0,finished:false,updated:now,attempts:[],fresh:null,secure:false};return model.lessons[k]}
function recordProgress(x,done,total,uid=account,now=Date.now()){
 if(!can(x,uid)||!Number.isInteger(total)||total<1||!Number.isInteger(done)||done<0||done>total)return false;
 const model=load(uid),r=entry(model,x,now);
 if(r.completed===done&&r.total===total)return true;
 r.completed=done;r.total=total;r.finished=done===total;r.updated=now;return save(uid,model)
}
function normalise(list){
 const out=[],seen=new Set();
 for(const q of list||[]){
  if(!q||typeof q!=='object')continue;
  const prompt=trim(q.prompt??q.q),why=trim(q.explanation??q.why),type=q.type==='number'?'number':'choice';
  if(!prompt)continue;let item;
  if(type==='number'){
   if(typeof q.answer!=='number'||!Number.isFinite(q.answer))continue;
   item={prompt,type,answer:q.answer,unit:trim(q.unit),tolerance:Number.isFinite(q.tolerance)&&q.tolerance>=0?q.tolerance:0,why}
  }else{
   const options=q.options,answer=q.correct??q.answer;
   if(!Array.isArray(options)||options.length<2||options.length>6||!options.every(x=>typeof x==='string'&&trim(x))||!Number.isInteger(answer)||answer<0||answer>=options.length||new Set(options.map(trim)).size!==options.length)continue;
   item={prompt,type,options:options.map(trim),answer,why};
  }
  item.id=hash(prompt.toLowerCase().replace(/\s+/g,' ')+'|'+(type==='choice'?item.options[item.answer].toLowerCase():item.answer)+'|'+(item.unit||''));
  if(seen.has(item.id))continue;seen.add(item.id);out.push(item)
 }
 return out
}
function mark(q,v){
 if(v===null||v===undefined||trim(v)==='')return false;
 if(q.type==='choice')return String(v)===String(q.answer);
 const n=Number(v);return Number.isFinite(n)&&Math.abs(n-q.answer)<=Math.max(q.tolerance||0,Math.abs(q.answer)*1e-10,1e-10)
}
function exposed(model,x){return model.seen[group(x)]||{}}
function select(model,x,bank,mode){
 const pool=normalise(bank),seen=exposed(model,x),fresh=pool.filter(q=>!seen[q.id]),repeat=pool.filter(q=>seen[q.id]).sort((a,b)=>Number(seen[a.id]?.correct!==false)-Number(seen[b.id]?.correct!==false));
 if(mode==='diagnostic')return fresh.length>=6?fresh.slice(0,fresh.length>=9?3:2):[];
 if(fresh.length>=4)return fresh.slice(0,6);
 return [...fresh,...repeat].slice(0,6)
}
function recordAttempt(x,mode,items,answers,uid=account,now=Date.now()){
 if(!can(x,uid)||!['diagnostic','mastery'].includes(mode)||!items.length||items.length>10||items.some(q=>answers[q.id]===undefined||trim(answers[q.id])===''))return null;
 const model=load(uid),r=entry(model,x,now),g=group(x),seen=model.seen[g]||{},known=new Set(),evaluated=[];
 for(const q of items){if(known.has(q.id))return null;known.add(q.id);evaluated.push({id:q.id,correct:mark(q,answers[q.id]),fresh:!seen[q.id]});seen[q.id]={correct:mark(q,answers[q.id]),time:now}}
 model.seen[g]=seen;
 const fresh=evaluated.filter(e=>e.fresh),correct=evaluated.filter(e=>e.correct).length,freshCorrect=fresh.filter(e=>e.correct).length;
 const attempt={id:now.toString(36)+'-'+hash(x.id+mode+items.map(q=>q.id).join()+String(Math.random())),mode,time:now,earned:correct,max:items.length,fresh:fresh.length,freshCorrect};
 r.attempts=[...(r.attempts||[]),attempt].slice(-15);r.updated=now;
 if(mode==='mastery'&&fresh.length>=2){
  const fp=pct(freshCorrect,fresh.length),previous=r.fresh;
  if(fp<80){r.secure=false;r.fresh={earned:freshCorrect,max:fresh.length,time:now,pass:false};}
  else if(fresh.length>=4){r.secure=!!(r.secure||previous?.pass&&now-previous.time>=DAY);r.fresh={earned:freshCorrect,max:fresh.length,time:now,pass:true};}
  else if(previous?.pass&&now-previous.time>=DAY){r.secure=true;r.fresh={earned:freshCorrect,max:fresh.length,time:now,pass:true};}
  else if(!previous?.pass){r.fresh={earned:freshCorrect,max:fresh.length,time:now,pass:false,limited:true};}
 }
 const saved=save(uid,model);if(saved){try{W.LessonRevision2027?.recordAttempt(x,items,evaluated,uid,now)}catch(error){console.warn('Revision cards could not be saved.',error)}try{W.PhysicsOutcome2027?.recordLessonEvidence(x,items,evaluated,uid,now)}catch(error){console.warn('Physics lesson evidence could not be saved.',error)}}return {...attempt,saved,status:status(r,now),correctness:evaluated}
}
function status(r,now=Date.now()){
 if(!r)return 'Not started';
 const e=r.fresh;
 if(e){if(e.pass&&now-e.time>=7*DAY)return 'Follow-up due';if(e.pass)return r.secure?'Secure':'Mastery demonstrated';if(!e.limited&&pct(e.earned,e.max)<80)return 'Review recommended';return 'Developing'}
 if(r.attempts?.some(a=>a.mode==='mastery'))return 'Developing';
 const diagnostic=r.attempts?.filter(a=>a.mode==='diagnostic').at(-1);if(diagnostic)return pct(diagnostic.earned,diagnostic.max)<80?'Diagnostic review recommended':'Diagnostic completed';
 return r.finished?'Completed · not assessed':'In progress'
}
function markShared(x,attemptId,uid=account){
 if(!can(x,uid))return false;const model=load(uid),r=model.lessons[key(x)],a=r?.attempts?.find(a=>a.id===attemptId);if(!a)return false;a.shared=true;return save(uid,model)
}
function href(x){return 'topic-hub.html?'+new URLSearchParams({course:x.course,year:String(x.year),unit:'All strands',topic:x.id})}
function practiceLink(x){return 'student-quiz.html?'+new URLSearchParams({subject:x.course.replace(/ ATAR$/,''),year:String(x.year)})+'#learning-pathway'}
const make=(tag,cls,text)=>{const z=D.createElement(tag);if(cls)z.className=cls;if(text!=null)z.textContent=text;return z};
const button=(label,fn,cls='lv-mastery-btn')=>{const b=make('button',cls,label);b.type='button';b.addEventListener('click',fn);return b};
function createCheck(x,bank,mode,options={}){
 if(!x)return null;const uid=account,pool=normalise(bank),root=make('section','lv-mastery-check'),box=make('div','lv-mastery-body');let items=[],answers={},result=null,hasStarted=false;
 root.append(make('h3','lv-mastery-heading',mode==='diagnostic'?'Before you learn · optional diagnostic':'Check your understanding'),box);
 function current(){return !!uid&&can(x,uid)}
 function pick(){return select(load(uid),x,pool,mode)}
 function shuffled(q){if(q.type!=='choice')return q;let ordered=q.options.map((v,i)=>({v,i}));for(let i=ordered.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[ordered[i],ordered[j]]=[ordered[j],ordered[i]]}return {...q,options:ordered.map(o=>o.v),answer:ordered.findIndex(o=>o.i===q.answer)}}
 function begin(){items=pick().map(shuffled);answers={};result=null;hasStarted=true;render()}
 function render(){
  box.replaceChildren();
  if(!hasStarted){
   const available=pick();
   if(!available.length){box.append(make('p','lv-mastery-muted',mode==='diagnostic'?'No separate diagnostic is available for this lesson. Continue learning.':'This lesson uses written practice. Complete the original worked questions and use Practice Studio for available automatically marked questions.'));if(mode==='mastery'){const a=make('a','lv-mastery-link','Open Practice Studio →');a.href=practiceLink(x);box.append(a)}return}
   box.append(make('p','lv-mastery-muted',mode==='diagnostic'?'Answer '+available.length+' questions before studying. This is not a mastery score. The main check uses different questions when available.':'Answer '+available.length+' questions independently, then submit to get explanations. Previously attempted questions count as revision, not new mastery evidence.'),button(mode==='diagnostic'?'Start diagnostic':'Start mastery check',begin));
   if(!current())box.append(make('p','lv-mastery-muted','Preview: results are not recorded to a student account.'));
   return
  }
  if(!items.length){box.append(make('p','lv-mastery-muted','No additional automatically marked questions are available.'));return}
  const notice=make('p','lv-mastery-muted');notice.setAttribute('role','status');
  items.forEach((q,i)=>{
   const item=make('fieldset','lv-mastery-question');item.append(make('legend','',(i+1)+'. '+q.prompt));
   if(q.type==='choice'){q.options.forEach((option,j)=>{const label=make('label','lv-mastery-option'),input=make('input');input.type='radio';input.name='lv-mastery-'+mode+'-'+q.id;input.value=String(j);input.checked=String(answers[q.id])===String(j);input.disabled=!!result;input.addEventListener('change',()=>{answers[q.id]=j});label.append(input,D.createTextNode(' '+option));item.append(label)})}
   else{const label=make('label','lv-mastery-numeric','Your answer'+(q.unit?' ('+q.unit+')':'')+': '),input=make('input');input.type='number';input.step='any';input.value=answers[q.id]??'';input.disabled=!!result;input.addEventListener('input',()=>{answers[q.id]=input.value});label.append(input);item.append(label)}
   if(result){const ok=mark(q,answers[q.id]),f=make('div','lv-mastery-feedback '+(ok?'lv-mastery-ok':'lv-mastery-review'));f.append(make('strong','',ok?'Correct':'Review this answer'));if(!ok)f.append(make('p','','Expected: '+(q.type==='choice'?q.options[q.answer]:q.answer+(q.unit?' '+q.unit:''))));if(q.why)f.append(make('p','',q.why));item.append(f)}
   box.append(item)
  });
  if(result){
   const msg=result.saved?' · '+result.status:' · not saved to an account';
   const title=mode==='diagnostic'?'Diagnostic: ':'Practice check: ';
   box.prepend(make('div','lv-mastery-result',title+result.earned+' / '+result.max+' correct'+(mode==='mastery'?msg:'')+'. '+(result.saved&&mode==='mastery'?result.fresh+' first-seen question(s).':'')));
   if(mode==='mastery'){if(result.earned/result.max<.8)box.append(make('p','lv-mastery-muted','Revisit the explanation and worked examples before trying again.'));box.append(button('Try another check',()=>{options.onRetry?.();begin()},'lv-mastery-btn lv-mastery-secondary'));const a=make('a','lv-mastery-link','View my mastery dashboard →');a.href='student-results.html#lesson-mastery';box.append(a)}
  }else box.append(button('Submit answers',()=>{
   if(items.some(q=>answers[q.id]===undefined||trim(answers[q.id])==='')){notice.textContent='Answer every question before submitting.';return}
   const fallback={earned:items.filter(q=>mark(q,answers[q.id])).length,max:items.length,saved:false,fresh:0,status:'Preview'};
   result=recordAttempt(x,mode,items,answers,uid)||fallback;render();options.onResult?.(result)
  }));
  box.append(notice)
 }
 render();return root
}
W.LessonMastery2027={setAccount,account:get,member:()=>member,load,key,context,recordProgress,normalise,mark,select,recordAttempt,status,pct,markShared,href,practiceLink,createCheck,blank};
})(window,document);
