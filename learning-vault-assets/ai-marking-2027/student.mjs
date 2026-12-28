import {observeAccess} from '../../access-client.mjs?v=2026.10.9-classes';
import {allowed,available,questionContent,selfReview} from './student-core.mjs';
import {plans} from './quota-core.mjs';
import {visualAssetPattern} from './core.mjs';
const host=document.getElementById('written-practice-root');
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const btn=(text,fn)=>{const b=el('button',text,'lv-am-button');b.type='button';b.onclick=fn;return b};
const field=(name,node)=>{const l=el('label',name,'lv-am-field');l.append(node);return l};
const panel=()=>el('section',undefined,'lv-am-panel');
const pre=text=>{const p=el('p',text);p.style.whiteSpace='pre-wrap';return p};
const opts=(n,rows)=>{n.replaceChildren(...rows.map(([v,t])=>new Option(t,v)))};
let epoch=0,accessSignature='';
async function mount(state,ticket){
 const hero=el('section',undefined,'lv-am-hero');hero.append(el('h1','Written response practice'),el('p','Write an exam-style response, then compare it with the original answer guide.'),el('p','Self-review only · No AI grading, scores or mastery changes. Your response stays on this page and is not saved or sent.','lv-am-muted'));
 hero.append(el('p','AI marking is not available yet. Proposed monthly allowances: Free '+plans.free+', Standard '+plans.standard+', Premium '+plans.premium+' requests. No subscription has been assigned or charged here; self-review remains available.','lv-am-muted'));
 if(state.admin)hero.append(el('p','Administrator preview · All eligible year groups','lv-am-muted'));host.replaceChildren(hero);
 const shell=panel();shell.append(el('p','Loading your written questions…'));host.append(shell);
 try{
 const res=await fetch(new URL('./rubric-bank.json',import.meta.url),{cache:'no-cache'});if(!res.ok)throw Error('Question catalogue unavailable.');const catalogue=await res.json(),outcome=new URLSearchParams(location.search).get('outcome');const ids=new Set((catalogue.masteryMappings||[]).filter(m=>m.outcomeId===outcome).map(m=>m.questionId));const all=available(catalogue,state),rows=outcome?all.filter(r=>ids.has(r.id)):all;if(outcome){hero.append(el('p',rows.length?'Showing available written questions mapped to the selected adaptive scope.':'No eligible written questions are mapped to this scope yet. Use the adaptive check or browse other written practice.'));const a=el('a','Browse all written practice →');a.href='written-practice.html';hero.append(a)}if(ticket!==epoch)return;
 const year=el('select'),subject=el('select'),search=el('input'),pick=el('select'),count=el('p'),body=panel();search.type='search';search.placeholder='Search topics or questions';
 opts(year,[['','All available years'],...[...new Set(rows.map(r=>r.year))].sort().map(y=>[y,'Year '+y])]);if(!state.admin){year.value=String(state.member.yearGroup);year.disabled=true}
 opts(subject,[['','All available subjects'],...[...new Set(rows.map(r=>r.subject))].sort().map(x=>[x,x])]);
 const filters=el('div',undefined,'lv-am-filters');filters.append(field('Year',year),field('Subject',subject),field('Topic or keyword',search));
 shell.replaceChildren(filters,count,field('Question',pick));host.append(body);
 let list=[],seq=0,response=null,reviewed=false,current=null;
 const cache=new Map();
 const discard=()=>!response?.value.trim()||reviewed||window.confirm('Leave this question and discard your unsaved response?');
 function refresh(){list=rows.filter(r=>(!year.value||String(r.year)===year.value)&&(!subject.value||r.subject===subject.value)&&[r.title,r.id,...(r.scopeTopics||[])].join(' ').toLowerCase().includes(search.value.trim().toLowerCase()));opts(pick,list.map(r=>[r.id,r.subject+' · '+r.title.slice(0,100)+' ('+r.marks+' marks)']));count.textContent=list.length+' matching questions';pick.disabled=!list.length;open()}
 async function open(){
 const r=list.find(x=>x.id===pick.value);const id=++seq;response=null;reviewed=false;current=r?.id;body.replaceChildren(el('p',r?'Checking source question…':'No questions match your subjects and filters.'));if(!r)return;
 try{
 if(!cache.has(r.bank)){const f=await fetch(new URL('../../'+r.bank,import.meta.url),{cache:'no-cache'});if(!f.ok)throw Error('Original question bank unavailable.');cache.set(r.bank,await f.json())}
 if(id!==seq||ticket!==epoch)return;
 const q=cache.get(r.bank).find(q=>q.id===r.id),data=questionContent(r,q);
 body.replaceChildren(el('h2','Question '+(list.indexOf(r)+1)+' of '+list.length),el('p','Year '+r.year+' · '+r.subject+' · '+r.marks+' source marks','lv-am-muted'));
 let pending=0,failed=false;
 function figures(target,text,answer=false){
 const segments=text.split(/\[(Original figure|Marking key figure) (\d+)\]/gi);
 for(let i=0;i<segments.length;i+=3){if(segments[i])target.append(pre(segments[i]));if(i+2>=segments.length)continue;const key=segments[i+1].toLowerCase()==='marking key figure',n=Number(segments[i+2]),im=(key?r.keyVisuals:r.visuals)?.[n-1];if(!im||!visualAssetPattern.test(im.path)||key&&!answer){failed=true;target.append(el('p','Source figure unavailable.','lv-am-error'));continue}const box=el('figure'),pic=el('img');pic.alt=(key?'Original marking-key figure ':'Original question figure ')+n;pic.style.maxWidth='100%';pic.style.height='auto';if(!answer)pending++;pic.onload=()=>{if(!answer)pending--};pic.onerror=()=>{if(!answer){pending--;failed=true}box.append(el('p','Source figure failed to load.','lv-am-error'))};pic.src=new URL('../../'+im.path,import.meta.url).href;box.append(pic,el('figcaption',pic.alt));target.append(box)}
 }
 figures(body,data.prompt);
 const area=el('textarea');area.rows=9;area.maxLength=5000;area.placeholder='Write your explanation, calculation steps or extended answer here…';response=area;
 const status=el('p');status.setAttribute('role','status');const review=panel();review.hidden=true;
 const action=btn('Review my response',()=>{try{const result=selfReview(r,q,area.value,pending===0&&!failed);review.replaceChildren(el('h2','Compare your response'),el('p','This is an unmoderated draft guide, not a marked result. Check the ideas or steps in your answer.'),el('h3','Original supplied answer guide'));figures(review,result.guide,true);review.append(el('h3','Self-review checklist'));for(const c of result.criteria){const label=el('label',undefined,'lv-am-field'),check=el('input');check.type='checkbox';label.append(check,document.createTextNode(' I compared this criterion: '+c.description+' ('+c.marks+' source marks)'));review.append(label)}review.append(btn('Try this question again',()=>{area.value='';area.disabled=false;action.disabled=false;reviewed=false;review.hidden=true;review.replaceChildren();status.textContent='';area.focus()}));review.hidden=false;reviewed=true;area.disabled=true;action.disabled=true;status.textContent='Self-review opened. No score was recorded.';review.scrollIntoView({block:'nearest'})}catch(e){status.textContent=e.message}});
 function step(n){if(!discard())return;const next=list[list.indexOf(r)+n];if(next){pick.value=next.id;open()}}
 const prev=btn('Previous question',()=>step(-1)),next=btn('Next question',()=>step(1));prev.disabled=list.indexOf(r)===0;next.disabled=list.indexOf(r)===list.length-1;
 body.append(field('Your written response',area),action,status,review,prev,next);
 }catch(e){if(id===seq&&ticket===epoch)body.replaceChildren(el('p',e.message,'lv-am-error'))}
 }
 let oldYear=year.value,oldSubject=subject.value,oldSearch=search.value;
 function filterChange(){if(!discard()){year.value=oldYear;subject.value=oldSubject;search.value=oldSearch;return}oldYear=year.value;oldSubject=subject.value;oldSearch=search.value;refresh()}
 year.onchange=subject.onchange=search.onchange=filterChange;pick.onchange=()=>{if(discard())open();else pick.value=current};refresh();
 }catch(e){if(ticket===epoch)shell.replaceChildren(el('p',e.message,'lv-am-error'))}
}
if(host)observeAccess(state=>{const signature=JSON.stringify([state?.user?.uid,state?.user?.emailVerified,state?.ready,state?.admin,state?.error, state?.member]);if(signature===accessSignature)return;accessSignature=signature;const ticket=++epoch;if(!allowed(state)){host.replaceChildren(el('h1',state?.ready?'Student access required':'Checking access…'));return}mount(state,ticket)});
