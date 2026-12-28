import {observeAccess} from '../../access-client.mjs?v=2026.10.9-classes';
import {isOwner} from '../adaptive-admin-2027/core.mjs?v=4-studio-structured';
const host=document.getElementById('ai-backend-root'),el=(t,x,c)=>{const n=document.createElement(t);if(x!==undefined)n.textContent=x;if(c)n.className=c;return n},panel=()=>el('section',undefined,'lv-am-panel'),link=(t,u)=>{const a=el('a',t,'lv-am-link');a.href=u;return a};
function render(){
 const hero=el('section',undefined,'lv-am-hero');hero.append(el('h1','Secure AI marking backend'),el('p','Stage 10 · Deployment package prepared, live backend not deployed.'),el('p','Existing Firebase accounts and progress are unchanged. No AI provider, paid services or new database rules have been activated.','lv-am-muted'));
 const p=panel();p.append(el('h2','Backend components'));
 const rows=[['Firebase authentication','Admin SDK token and revocation verification prepared'],['Usage accounting','Server-side transactional reservation and settlement prepared'],['Rubric approval','Verified owner approval and source revision checks prepared'],['Written evidence','Server-side publication from separately verified final review records prepared'],['AI provider','Optional text-only adapter prepared; credentials, model and pricing not configured'],['Backend deployment','Not performed'],['Production spending policy','Disabled; US$0 default'],['Live marking and permanent writes','Disabled']];
 const t=el('table');for(const [k,v] of rows){const tr=el('tr');tr.append(el('td',k),el('td',v));t.append(tr)}p.append(t);
 const next=panel();next.append(el('h2','Before activating'),el('p','The owner must confirm Firebase project and billing settings, choose a provider and approve its privacy and retention terms, set a small spending cap, and run emulator and controlled pilot tests. Do not put credentials or student responses in the website repository.'),link('Existing Firebase account setup','firebase-setup.html'),link('Simulate AI spending limits','admin-ai-quota.html'),link('Review draft marking rubrics','rubric-moderation.html'));
 host.replaceChildren(hero,p,next);
}
if(host)observeAccess(s=>{if(!isOwner(s)){host.replaceChildren(el('h1',s?.ready?'Administrator access required':'Checking access…'));return}render()});
