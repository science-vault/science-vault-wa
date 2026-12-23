import {observeAccess} from '../../access-client.mjs?v=2026.10.9-classes';
import {canStudy} from '../../registration-options.mjs?v=2026.10.11-geography';
import {read as readPathway} from '../../learning-pathway-store.mjs?v=1';
const R=window.LessonRevision2027,M=window.LessonMastery2027,host=document.getElementById('daily-revision');
if(!R||!M||!host)throw Error('Revision panel unavailable');
const compact=host.dataset.compact==='true',el=(tag,t,cls)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;if(cls)n.className=cls;return n};
const button=(label,handler,secondary=false)=>{const b=el('button',label,secondary?'lv-revision-btn lv-revision-outline':'lv-revision-btn');b.type='button';b.addEventListener('click',handler);return b};
const link=(label,href)=>{const a=el('a',label,'lv-revision-link');a.href=href;return a};
const timeLabel=t=>new Date(t).toLocaleString('en-AU',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'});
const answer=q=>q.type==='number'?String(q.answer)+(q.unit?' '+q.unit:''):q.type==='choice'?q.options[q.answer]:q.answer;
let access=null,session=null,course='',style='flashcards',notice='',search='',manageOpen=false,busy=false;
const approved=()=>access?.ready&&!access.error&&access.user&&access.member?.role==='student'&&access.member.status==='active';
const allowed=x=>approved()&&canStudy(access.member,x.course,x.year,false)&&(!course||course===x.course);
const allAllowed=x=>approved()&&canStudy(access.member,x.course,x.year,false);
const date=(i,now)=>{const d=new Date(now);d.setDate(d.getDate()+i);return d};
function metric(title,n,detail){const box=el('div',null,'lv-revision-stat');box.append(el('span',title),el('strong',String(n)),el('small',detail));return box}
function progress(n,max,label){const p=el('progress',null,'lv-revision-progress');p.max=Math.max(1,max);p.value=Math.min(n,p.max);p.setAttribute('aria-label',label);return p}
function status(msg){const p=el('p',msg,'lv-revision-notice');p.setAttribute('role','status');return p}
function addSelect(parent,label,options,value,change){
 const wrap=el('label',label),s=el('select');for(const [v,t]of options){const o=el('option',t);o.value=String(v);s.append(o)}s.value=String(value);s.addEventListener('change',()=>change(s.value));wrap.append(s);parent.append(wrap)
}
function begin(model){
 const cards=R.plan(model,allowed);if(!cards.length)return;
 session={ids:cards.map(c=>c.id),i:0,done:0,again:0,mode:style,uid:access.user.uid,view:null};
 renderSession()
}
function exit(){session=null;notice='Your completed reviews are saved. Unfinished cards remain due.';paint()}
function advance(card,rating){
 if(!session||busy||session.uid!==M.account())return;
 busy=true;const result=R.review(card.id,rating,session.uid);
 busy=false;if(!result){notice='This review could not be saved (the card may have been reviewed in another tab).';session=null;paint();return}
 session.done++;if(rating==='again')session.again++;session.i++;
 renderSession()
}
function renderSession(){
 if(!approved()||session?.uid!==M.account()){session=null;paint();return}
 host.replaceChildren();const s=session,now=Date.now();const head=el('div',null,'lv-revision-head');
 head.append(el('h2',s.mode==='practice'?'Daily retrieval practice':'Daily flashcards'),button('End session',exit,true));host.append(head);
 if(s.i>=s.ids.length){
  const done=s.done,again=s.again;session=null;host.append(el('div','Session complete','lv-revision-result'),el('p',done+' card(s) reviewed. '+(again?again+' need another review in about 10 minutes.':'Your next review dates have been scheduled.')),button('Back to revision plan',paint));return
 }
 const model=R.load(s.uid),card=model.cards[s.ids[s.i]];
 if(!card||!allowed(card.lesson)||card.due>now){s.i++;renderSession();return}
 const q=card.question,frame=el('section',null,'lv-revision-card'),meta=el('div',null,'lv-revision-card-meta');
 meta.append(el('span',card.lesson.course+' · Year '+card.lesson.year),el('span','Card '+(s.i+1)+' of '+s.ids.length));frame.append(meta,progress(s.i,s.ids.length,'Session progress'),el('p',card.lesson.title,'lv-revision-muted'),el('h3',q.prompt,'lv-revision-prompt'),(()=>{const a=link('Open original lesson ↗',M.href(card.lesson));a.target='_blank';a.rel='noopener';return a})());
 if(q.type==='written')frame.append(el('p','Use the original lesson source if the question refers to a stimulus. This response is self-checked.','lv-revision-muted'));
 const work=el('div',null,'lv-revision-work');
 const reveal=()=>{
  work.replaceChildren();work.append(el('span','Suggested answer','lv-revision-label'),el('div',answer(q),'lv-revision-answer'));
  if(q.why)work.append(el('p',q.why,'lv-revision-explanation'));
  work.append(el('p','How well did you recall it before revealing the answer?','lv-revision-muted'));
  const ratings=el('div',null,'lv-revision-ratings');
  for(const [key,label,sub]of [['again','Again','10 min'],['hard','Hard','Tomorrow'],['good','Good','Longer interval'],['easy','Easy','Longest next interval']]){
   const b=button(label,()=>advance(card,key),key!=='good');b.dataset.rating=key;b.append(el('small',sub));ratings.append(b)
  }work.append(ratings)
 };
 if(s.mode==='practice'&&q.type!=='written'){
  let chosen=null,box=el('fieldset',null,'lv-revision-question');box.append(el('legend','Answer before checking'));
  if(q.type==='choice'){
   const options=q.options.map((v,i)=>({v,i}));for(let i=options.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[options[i],options[j]]=[options[j],options[i]]}
   options.forEach(o=>{const label=el('label',null,'lv-revision-choice'),input=el('input');input.type='radio';input.name='revision-answer';input.value=String(o.i);input.addEventListener('change',()=>{chosen=o.i});label.append(input,document.createTextNode(' '+o.v));box.append(label)});
  }else{
   const label=el('label','Numerical answer'+(q.unit?' ('+q.unit+')':'')),input=el('input');input.type='number';input.step='any';input.addEventListener('input',()=>{chosen=input.value});label.append(input);box.append(label)
  }
  const msg=status('');const check=button('Check my answer',()=>{
   if(chosen===null||String(chosen).trim()===''){msg.textContent='Enter an answer first.';return}
   const ok=M.mark(q,chosen);work.replaceChildren(el('div',ok?'Correct':'Needs another review',ok?'lv-revision-result':'lv-revision-result lv-revision-needs'),el('span','Expected answer','lv-revision-label'),el('div',answer(q),'lv-revision-answer'));
   if(q.why)work.append(el('p',q.why,'lv-revision-explanation'));
   work.append(button(ok?'Next · schedule a later review':'Next · review in 10 minutes',()=>advance(card,ok?'good':'again')))
  });box.append(check,msg);work.append(box)
 }else{work.append(el('p','Recall the answer first. Write your working in a notebook if needed.','lv-revision-muted'),button('Reveal answer',reveal))}
 frame.append(work);host.append(frame,el('p','Revision results change your review schedule, not your lesson mastery or school grades.','lv-revision-muted'))
}
function masteryFollowups(){
 const rows=Object.values(M.load().lessons).filter(r=>allAllowed(r)&&['Follow-up due','Review recommended','Diagnostic review recommended'].includes(M.status(r))).sort((a,b)=>(a.fresh?.time||a.updated)-(b.fresh?.time||b.updated)).slice(0,3);
 const skills=Object.entries(readPathway(access.user.uid).skills||{}).filter(([,s])=>canStudy(access.member,s.subject,s.year,false)&&s.due<=Date.now()).sort((a,b)=>a[1].due-b[1].due).slice(0,3);
 const panel=el('div',null,'lv-revision-followups');panel.append(el('h3','Targeted lesson and Studio checks'));
 if(!rows.length&&!skills.length){panel.append(el('p','No outstanding mastery follow-ups. Use a Studio diagnostic to find learning gaps.','lv-revision-muted'),link('Open Practice Studio diagnostic →','student-quiz.html#learning-pathway'));return panel}
 for(const r of rows){const row=el('div',null,'lv-revision-followup');row.append(el('div',r.title,'lv-revision-follow-title'),el('small',r.course+' · '+M.status(r)),link('Review lesson →',M.href(r)));panel.append(row)}
 for(const [id,s]of skills){const row=el('div',null,'lv-revision-followup');row.append(el('div',s.topic,'lv-revision-follow-title'),el('small',s.subject+' · Studio follow-up due'),link('Take fresh Studio check →','student-quiz.html?'+new URLSearchParams({subject:s.subject,year:String(s.year),pathway:'recheck',skill:id})+'#learning-pathway'));panel.append(row)}
 return panel
}
function manage(model){
 const details=el('details',null,'lv-revision-manage');details.open=manageOpen;details.append(el('summary','Manage saved cards'));details.addEventListener('toggle',()=>{manageOpen=details.open});
 const input=el('input');input.type='search';input.placeholder='Search question or lesson';input.value=search;input.setAttribute('aria-label','Search saved flashcards');
 const list=el('div',null,'lv-revision-manage-list');
 function draw(){list.replaceChildren();const cards=Object.values(model.cards).filter(c=>allowed(c.lesson)&&(!search||(c.question.prompt+' '+c.lesson.title).toLowerCase().includes(search.toLowerCase()))).sort((a,b)=>a.due-b.due);
  list.append(el('p',cards.length+' matching cards'+(cards.length>25?' · showing first 25; refine your search':''),'lv-revision-muted'));
  cards.slice(0,25).forEach(c=>{const row=el('article',null,'lv-revision-managed'),left=el('div');left.append(el('strong',c.question.prompt),el('small',c.lesson.title+' · '+(c.due<=Date.now()?'Due now':timeLabel(c.due))));
   let confirm=false;const del=button('Remove',()=>{if(!confirm){confirm=true;del.textContent='Confirm remove';return}if(R.remove(c.id)){notice='Card removed from your revision deck.';paint()}else{notice='Could not remove card.';paint()}},true);row.append(left,del);list.append(row)})
 }
 input.addEventListener('input',()=>{search=input.value;draw()});details.append(input,list);draw();return details
}
function paint(){
 if(session)return;
 host.replaceChildren();
 const head=el('div',null,'lv-revision-head'),label=el('div');label.append(el('h2','Your daily revision'),el('p','Review at the right time. Practise missed concepts and recall key knowledge.','lv-revision-muted'));head.append(label);
 if(compact)head.append(link('Open daily revision →','student-results.html#daily-revision'));host.append(head);
 if(!approved()){host.append(el('p','An approved student account is needed to build a personal revision schedule.','lv-revision-muted'));return}
 const now=Date.now(),model=R.load(),courses=[...new Set(Object.values(model.cards).filter(c=>allAllowed(c.lesson)).map(c=>c.lesson.course))].sort();
 if(course&&!courses.includes(course))course='';
 const cards=Object.values(model.cards).filter(c=>allowed(c.lesson)),due=R.due(model,allowed,now),upcoming=R.upcoming(model,allowed,now),done=R.reviewedToday(model,allowed,now),goal=model.goal;
 const stats=el('div',null,'lv-revision-stats');stats.append(metric('Due now',due.length,'Ready to review'),metric('Reviewed today',done+'/'+goal,'Daily card goal'),metric('Saved cards',cards.length,'From lesson material'));host.append(stats,progress(done,goal,'Daily revision goal'));
 if(!compact){
  const tools=el('div',null,'lv-revision-tools');addSelect(tools,'Subject',[['','All my subjects'],...courses.map(c=>[c,c])],course,v=>{course=v;paint()});
  addSelect(tools,'Daily target',[5,10,15,20].map(n=>[n,n+' cards']),goal,v=>{if(!R.setGoal(Number(v)))notice='Could not save your target. Refresh and try again.';paint()});
  addSelect(tools,'Practice style',[['flashcards','Flashcard recall'],['practice','Marked retrieval practice']],style,v=>{style=v;paint()});host.append(tools)
 }
 if(due.length){const summary=el('div',null,'lv-revision-start');summary.append(el('p',done>=goal?'Daily target reached. Extra review is optional.':R.plan(model,allowed,now).length+' priority card(s) in your next session.'));if(compact)summary.append(link('Start daily revision →','student-results.html#daily-revision'));else summary.append(button('Start revision',()=>begin(R.load())));host.append(summary)}
 else if(cards.length){host.append(el('p',upcoming.length?'You are up to date. Next review: '+timeLabel(upcoming[0].due)+'.':'You are up to date.','lv-revision-result'))}
 else{
  host.append(el('p','Your deck is empty. Submit a lesson check to create recall cards from its questions, or save written model questions in the lesson toolbar. Older checks can be restored when you reopen their lessons.','lv-revision-muted'),link('Open my lessons →','topic-hub.html'),link('Start a Studio diagnostic →','student-quiz.html#learning-pathway'))
 }
 if(!compact){
  const schedule=el('div',null,'lv-revision-schedule');schedule.append(el('h3','Next 7 days'));
  const grid=el('div',null,'lv-revision-days');
  for(let i=0;i<7;i++){const d=date(i,now),k=R.dayKey(d.getTime()),count=i===0?cards.filter(c=>c.due<=now||R.dayKey(c.due)===k).length:cards.filter(c=>R.dayKey(c.due)===k).length;
   const cell=el('div',null,'lv-revision-day');cell.append(el('small',i===0?'Today':d.toLocaleDateString('en-AU',{weekday:'short',day:'numeric'})),el('strong',String(count)),el('span',count===1?'card':'cards'));grid.append(cell)}
  schedule.append(grid);host.append(schedule,masteryFollowups());if(cards.length)host.append(manage(model));if(notice)host.append(status(notice))
 }
 host.append(el('p','Review intervals adapt to recall: 10 minutes for missed cards, then 1, 3, 7, 14, 30 or 60 days for successful recall. The schedule is stored for this account in this browser. Flashcards do not raise mastery scores.','lv-revision-muted'))
}
observeAccess(next=>{const old=access?.user?.uid;access=next;M.setAccount(next,canStudy);if(old!==next.user?.uid||!approved()){session=null;course='';notice=''}paint()});
for(const event of ['storage','pageshow','vault-mastery-updated','vault-pathway-updated','vault-revision-updated'])window.addEventListener(event,()=>{if(!busy)paint()});
// Refresh the due queue while the dashboard remains open, without disturbing an active session.
setInterval(()=>{if(!session&&!host.contains(document.activeElement))paint()},60000);
