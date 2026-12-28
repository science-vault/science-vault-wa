import {observeAccess} from '../../access-client.mjs?v=2026.10.9-classes';
import {moderationRole,moderationRows,reviewMaterial,makeDecision,exportPacket,parsePacket,importCriteria,moderationChecks} from './moderation-core.mjs';
import {visualAssetPattern} from './core.mjs';
const host=document.getElementById('rubric-moderation-root');
const el=(t,txt,cls)=>{const n=document.createElement(t);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n};
const panel=()=>el('section',undefined,'lv-am-panel'),btn=(t,fn)=>{const b=el('button',t,'lv-am-button');b.type='button';b.onclick=fn;return b},field=(t,n)=>{const l=el('label',t,'lv-am-field');l.append(n);return l},opts=(n,rows)=>n.replaceChildren(...rows.map(([v,t])=>new Option(t,v))),pre=t=>{const n=el('p',t);n.style.whiteSpace='pre-wrap';return n};
const labels={'recommended':'Teacher recommended','changes-requested':'Changes requested','rejected':'Rejected','approved-for-pilot':'Owner approved for pilot'};
const checkLabels={source:'I checked the exact original question and supplied marking key.',allocation:'I checked every mark allocation and the full question total.',fairness:'I checked acceptable alternative answers, method marks and clarity.',visuals:'I checked every original figure, or confirmed no figures are required.'};
let epoch=0,signature='';
async function mount(state,role,ticket){
 const header=el('section',undefined,'lv-am-hero');header.append(el('h1','Rubric moderation'),el('p',role==='owner'?'Owner review · Approve for the future marking pilot':'Teacher review · Recommend or request changes'),el('p','No student work or scores are stored here. Decisions stay in this browser session until you export a review packet. Imported packets are unverified proposals. Approval does not enable AI marking.','lv-am-muted'));host.replaceChildren(header);
 const shell=panel();shell.append(el('p','Loading source-linked candidates…'));host.append(shell);
 try{
 const res=await fetch(new URL('./rubric-bank.json',import.meta.url),{cache:'no-cache'});if(!res.ok)throw Error('Source catalogue unavailable.');const rows=moderationRows(await res.json());if(ticket!==epoch)return;
 const local=new Map(),imports=new Map(),banks=new Map();
 const year=el('select'),subject=el('select'),type=el('select'),status=el('select'),search=el('input'),select=el('select'),count=el('p'),metrics=el('p'),feedback=el('p'),work=panel();
 feedback.setAttribute('role','status');search.type='search';search.placeholder='Search question, topic or ID';
 opts(year,[['','All years'],...[...new Set(rows.map(r=>r.year))].sort().map(x=>[x,'Year '+x])]);opts(subject,[['','All subjects'],...[...new Set(rows.map(r=>r.subject))].sort().map(x=>[x,x])]);opts(type,[['','All candidates'],['allocated','Complete draft rubric'],['unallocated','Needs mark allocation']]);opts(status,[['','All review states'],['pending','Not reviewed in this session'],['imported','Imported proposal'],...Object.entries(labels)]);
 const filters=el('div',undefined,'lv-am-filters');filters.append(field('Year',year),field('Subject',subject),field('Candidate type',type),field('Review status',status),field('Search',search));
 const file=el('input');file.type='file';file.accept='.json,application/json';
 const exportBtn=btn('Export session decisions',()=>{try{const payload=JSON.stringify(exportPacket([...local.values()]),null,2),url=URL.createObjectURL(new Blob([payload],{type:'application/json'})),a=el('a');a.href=url;a.download='learning-vault-moderation-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);feedback.textContent='Review packet prepared for download. Share it with the owner for independent review.'}catch(e){feedback.textContent=e.message}});
 const importBtn=btn('Import review packet',async()=>{try{const f=file.files?.[0];if(!f)throw Error('Choose a review packet first.');if(f.size>12*1024*1024)throw Error('Packet is too large.');const entries=parsePacket(await f.text());if(ticket!==epoch||!warning())return;let accepted=0,skipped=0;for(const item of entries){const r=rows.find(r=>r.id===item.questionId&&r.sourceRevision===item.sourceRevision&&r.bank===item.bank);if(!r){skipped++;continue}imports.set(item.questionId,item);accepted++}feedback.textContent=accepted+' unverified proposals imported; '+skipped+' stale or unknown entries skipped. Nothing has been approved.';refresh()}catch(e){feedback.textContent=e.message}});
 shell.replaceChildren(el('h2','Moderation queue'),metrics,filters,count,field('Source question',select),el('h3','Review packet handoff'),el('p','Export your decisions before leaving. Import a colleague’s packet to check their suggestions, not to transfer approval. Do not add student names or answers.','lv-am-muted'),exportBtn,field('Review packet (.json)',file),importBtn,feedback);host.append(work);
 let list=[],seq=0,current=null,dirty=false;
 const warning=()=>!dirty||window.confirm('Discard unrecorded moderation edits?');
 function refresh(preserve=false){const last=select.value;list=rows.filter(r=>(!year.value||String(r.year)===year.value)&&(!subject.value||subject.value===r.subject)&&(!type.value||(r.approval==='allocation-required'?'unallocated':'allocated')===type.value)&&(!status.value||(status.value==='pending'?!local.has(r.id):status.value==='imported'?imports.has(r.id):local.get(r.id)?.status===status.value))&&[r.id,r.title,...(r.scopeTopics||[])].join(' ').toLowerCase().includes(search.value.toLowerCase().trim()));opts(select,list.map(r=>[r.id,(local.has(r.id)?labels[local.get(r.id).status]+' · ':'')+'Y'+r.year+' '+r.subject+' · '+String(r.title||r.id).slice(0,110)]));if(preserve&&list.some(r=>r.id===last))select.value=last;select.disabled=!list.length;count.textContent=list.length+' matching candidates';metrics.textContent=rows.length+' source candidates · '+local.size+' decisions recorded in this session · '+imports.size+' imported proposals';exportBtn.disabled=!local.size;open()}
 let filterValues=[year.value,subject.value,type.value,status.value,search.value];
 function changed(){if(!warning()){[year.value,subject.value,type.value,status.value,search.value]=filterValues;return}filterValues=[year.value,subject.value,type.value,status.value,search.value];refresh()}
 year.onchange=subject.onchange=type.onchange=status.onchange=search.onchange=changed;select.onchange=()=>{if(warning())open();else select.value=current};
 async function open(){
 const r=list.find(x=>x.id===select.value),id=++seq;current=r?.id;dirty=false;work.replaceChildren(el('p',r?'Checking exact source question and guide…':'No matching moderation candidates.'));if(!r)return;
 try{
 if(!banks.has(r.bank)){const f=await fetch(new URL('../../'+r.bank,import.meta.url),{cache:'no-cache'});if(!f.ok)throw Error('Original question bank unavailable.');banks.set(r.bank,await f.json())}
 if(ticket!==epoch||seq!==id)return;
 const q=banks.get(r.bank).find(x=>x.id===r.id),source=reviewMaterial(r,q),prior=local.get(r.id),proposal=imports.get(r.id);
 work.replaceChildren(el('h2','Review source question'),el('p','Year '+r.year+' · '+r.subject+' · '+r.marks+' source marks · '+r.sourceKey,'lv-am-muted'),el('p','Source revision: '+r.sourceRevision));
 if(prior)work.append(el('p','Session decision: '+labels[prior.status]+' · revision '+prior.revision+' · '+prior.note));
 let pending=0,failed=false;
 function renderSource(target,txt){const segments=txt.split(/\[(Original figure|Marking key figure) (\d+)\]/gi);for(let i=0;i<segments.length;i+=3){if(segments[i])target.append(pre(segments[i]));if(i+2>=segments.length)continue;const key=segments[i+1].toLowerCase()==='marking key figure',n=Number(segments[i+2]),im=(key?r.keyVisuals:r.visuals)?.[n-1];if(!im||!visualAssetPattern.test(im.path)){failed=true;target.append(el('p','Original figure unavailable.','lv-am-error'));continue}const pic=el('img'),box=el('figure');pic.alt=(key?'Original marking-key figure ':'Original question figure ')+n;pic.style.maxWidth='100%';pic.style.height='auto';pending++;pic.onload=()=>pending--;pic.onerror=()=>{pending--;failed=true;box.append(el('p','Could not load original figure.','lv-am-error'))};pic.src=new URL('../../'+im.path,import.meta.url).href;box.append(pic,el('figcaption',pic.alt));target.append(box)}}
 renderSource(work,source.prompt);work.append(el('h3','Supplied marking guide'));renderSource(work,source.guide);
 if(proposal){const p=panel();p.append(el('h3','Imported proposal — unverified'),el('p','Reported decision: '+(labels[proposal.reportedStatus]||proposal.reportedStatus)),pre(proposal.note));work.append(p)}
 work.append(el('h3','Edit mark criteria'),el('p','Use source-aligned wording. Whole positive marks must add to '+r.marks+'. A recommendation or approval requires a complete rubric.'));
 const fields=el('div'),total=el('p'),note=el('textarea'),receipt=el('p');note.rows=4;note.maxLength=1500;note.placeholder='Explain the moderation decision, corrections or accepted alternatives.';receipt.setAttribute('role','status');
 const edits=[];const sum=()=>{total.textContent='Allocated: '+edits.reduce((a,e)=>a+(Number(e.m.value)||0),0)+' / '+r.marks+' marks'};
 function add(c={description:'',marks:1}){if(edits.length>=Math.min(r.marks,20))return;const box=panel(),d=el('textarea'),m=el('input');d.rows=3;d.maxLength=r.format==='holistic-bands'?5000:2000;d.value=c.description||'';m.type='number';m.min='1';m.max=String(r.marks);m.step='1';m.value=c.marks;const entry={d,m,box};edits.push(entry);box.append(field('Criterion description',d),field('Mark allocation',m),btn('Remove criterion',()=>{edits.splice(edits.indexOf(entry),1);box.remove();dirty=true;sum()}));fields.append(box);box.oninput=()=>{dirty=true;sum()};sum()}
 function replaceCriteria(criteria){edits.length=0;fields.replaceChildren();for(const c of criteria?.length?criteria:[{description:'',marks:1}])add(c)}
 replaceCriteria(prior?.rubric?.criteria||r.criteria);
 work.append(fields,btn('Add criterion',()=>{add();dirty=true}),btn('Reset to source draft',()=>{replaceCriteria(r.criteria);dirty=true}),total);
 if(proposal?.criteria)work.append(btn('Load imported criteria for independent review',()=>{try{replaceCriteria(importCriteria(proposal,r,q));dirty=true;receipt.textContent='Imported wording loaded. Review it against the source before deciding.'}catch(e){receipt.textContent=e.message}}));
 const checks={};work.append(el('h3','Moderation checklist'));for(const k of moderationChecks){const n=el('input');n.type='checkbox';const l=el('label',undefined,'lv-am-field');l.append(n,document.createTextNode(checkLabels[k]));n.onchange=()=>dirty=true;checks[k]=n;work.append(l)}
 note.oninput=()=>dirty=true;work.append(field('Required moderation note',note));
 const decision=el('select');opts(decision,[['changes-requested','Request changes'],['rejected','Reject candidate'],...(role==='owner'?[['approved-for-pilot','Approve for pilot (not live)']]:[['recommended','Recommend to owner']])]);
 work.append(field('Decision',decision),btn('Record decision in this session',()=>{try{
 const record=makeDecision({state,base:r,q,criteria:edits.map(e=>({description:e.d.value,marks:Number(e.m.value)})),revision:Math.max(prior?.revision||0,proposal?.revision||0)+1,status:decision.value,note:note.value,checks:Object.fromEntries(Object.entries(checks).map(([k,n])=>[k,n.checked])),figuresReady:pending===0&&!failed});
 local.set(r.id,record);dirty=false;feedback.textContent=labels[record.status]+' recorded for '+r.id+'. Export before leaving. No live marking activated.';refresh(true);
 }catch(e){receipt.textContent=e.message}}),receipt);
 }catch(e){if(ticket===epoch&&seq===id)work.replaceChildren(el('p',e.message,'lv-am-error'))}
 }
 refresh();
 }catch(e){if(ticket===epoch)shell.replaceChildren(el('p',e.message,'lv-am-error'))}
}
if(host)observeAccess(state=>{const key=JSON.stringify([state?.user?.uid,state?.user?.emailVerified,state?.ready,state?.admin,state?.error,state?.member]);if(key===signature)return;signature=key;const ticket=++epoch,role=moderationRole(state);if(!role){host.replaceChildren(el('h1',state?.ready?'Moderation permission required':'Checking moderator access…'),el('p','The owner may enable rubric moderation for verified active teacher accounts.'));return}mount(state,role,ticket)});
