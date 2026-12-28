/* Site page gate. Public GitHub files still require private storage for secrecy. */
(function(){
 const source=document.currentScript.src,root=new URL('.',source);
 const pagePath=decodeURIComponent(location.pathname).slice(root.pathname.length);
 if(['assessment-builder.html','upper-school-assessment-builder.html'].includes(pagePath))return;
 document.documentElement.dataset.accessState='checking';
 const css=document.createElement('style');css.textContent='html[data-access-state="checking"] body>*,html[data-access-state="denied"] body>*{visibility:hidden!important}html[data-access-state] body>#accessGate{visibility:visible!important;display:block!important}#accessGate{position:fixed;inset:0;z-index:2147483646;background:#f2f7f9;color:#183347;overflow:auto;padding:12vh 24px;font:16px/1.6 Arial,sans-serif}#accessGate .gate-card{max-width:560px;margin:auto;background:white;padding:32px;border:1px solid #d9e5e9;border-radius:22px;box-shadow:0 16px 50px #1833470c}#accessGate h1{font-size:30px;line-height:1.2;margin:12px 0}#accessGate a,#accessGate button{display:inline-block;padding:12px 18px;border:0;border-radius:9px;background:#087b6b;color:white;font:700 15px Arial;text-decoration:none;margin:8px 8px 0 0}#accessGate .gate-secondary{background:#edf3f5;color:#365366}';document.head.appendChild(css);
 let gate,title,detail,account,retry;
 const mount=()=>{gate=document.createElement('section');gate.id='accessGate';gate.setAttribute('aria-label','Account access');gate.innerHTML='<div class="gate-card"><strong>LEARNING VAULT WA</strong><h1>Checking your access…</h1><p role="status" aria-live="polite">Please wait while your account permissions load.</p><a>My account</a><button type="button" class="gate-secondary">Try again</button></div>';[title,detail,account,retry]=[gate.querySelector('h1'),gate.querySelector('p'),gate.querySelector('a'),gate.querySelector('button')];const target=new URL('account.html',root);if(pagePath==='topic-hub.html')target.searchParams.set('next','topic-hub.html'+location.search+location.hash);account.href=target;retry.addEventListener('click',()=>location.reload());document.body.appendChild(gate);start()};
 async function start(){try{const [{observeAccess},{canOpenPage,accessReason},{PAGES}]=await Promise.all([import(new URL('access-client.mjs?v=2026.10.9-classes',root)),import(new URL('access-policy.mjs?v=2027-rubric-moderation',root)),import(new URL('page-catalog.mjs?v=2027-rubric-moderation',root))]);const path=decodeURIComponent(location.pathname).slice(root.pathname.length)||'index.html';const page=PAGES.find(p=>p.id===path);observeAccess(state=>{
 if(!state.ready){if(!gate.isConnected)document.body.appendChild(gate);document.documentElement.dataset.accessState='checking';gate.hidden=false;title.textContent='Checking your access…';detail.textContent='Please wait while your account permissions load.';return}
 const allowed=page&&canOpenPage(state,page);document.documentElement.dataset.accessState=allowed?'allowed':'denied';gate.hidden=!!allowed;if(allowed){gate.remove();document.documentElement.removeAttribute('data-access-state');}else{if(!gate.isConnected)document.body.appendChild(gate);title.textContent=state.user?'Page access unavailable':'Log in to continue';detail.textContent=page?accessReason(state):'This page needs to be added to the access catalogue by the site owner.';account.textContent=state.user?'My account':'Log in / Sign up'}
 });}catch{document.documentElement.dataset.accessState='denied';title.textContent='Account service unavailable';detail.textContent='Check your connection and try again. You can still open the account page.'}}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();






