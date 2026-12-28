/* Shared navigation and accessibility; no student-result collection. */
(function(){
 'use strict';
 function setup(){
  const studio=location.pathname.endsWith('/student-quiz.html');
  let bar=document.querySelector('.topbar');
  if(!bar){bar=document.createElement('header');bar.className='topbar';document.body.prepend(bar)}
  if(!bar)return;
  document.body.classList.add('lv-shell');if(studio)document.body.classList.add('lv-studio');
  let brand=bar.querySelector('.brand');if(!brand){brand=document.createElement('a');brand.className='brand';bar.prepend(brand)}
  brand.href='index.html';brand.setAttribute('aria-label','Learning Vault WA home');
  brand.innerHTML='<span class="brand-mark">LV</span><span><strong>Learning Vault<span class="lv-brand-dot">.</span></strong><small>YOUR LEARNING SPACE</small></span>';
  let nav=bar.querySelector('nav');if(!nav){nav=document.createElement('nav');bar.appendChild(nav)}
  let role='';try{role=sessionStorage.getItem('lv-role')||'';sessionStorage.removeItem('lv-tracking-session');for(let i=sessionStorage.length-1;i>=0;i--){const key=sessionStorage.key(i);if(key?.startsWith('lv-pending:'))sessionStorage.removeItem(key)}}catch{}
  const page=location.pathname.split('/').pop()||'index.html';
  const link=(href,label)=>`<a href="${href}"${page===href?' aria-current="page" class="active"':''}>${label}</a>`;
  const group=(name,links)=>`<details class="site-nav-menu"><summary>${name}</summary><div class="site-nav-dropdown">${links.map(([href,label])=>link(href,label)).join('')}</div></details>`;
  nav.id='siteNavigation';nav.setAttribute('aria-label','Main navigation');
  nav.innerHTML=link('index.html','Home')+link('curriculum-library.html','Curriculum')+link('topic-hub.html','Lessons')+link('study-guides.html','Study guides')+link('student-quiz.html','Practice Studio')+link('labelling.html','Labelling Studio')+link('interactive-lab.html','Interactive Lab')+group('Progress', [['leaderboard.html','Leaderboard'],['avatar.html','Champion Hall'],['learning-quest.html','Learning Quest'],['student-results.html','My results'],['exam-planner.html','Exam preparation'],['parent-dashboard.html','Parent dashboard'],['parent-sharing.html','Parent sharing']])+link('quiz-battle.html','Quiz Battle')+group('Teacher tools',[
   ['update-history.html','Update history'],['practice-studio-sources.html','Upload register'],['teacher-classes.html','Classes and progress']
  ])+link(role==='teacher'?'teacher-area.html':'student-area.html',role==='teacher'?'Teacher area':'Student area')+link('student-classes.html','My tasks')+'<a href="account.html" data-account-link>Log in / Sign up</a>';
  if(studio){
   const local=document.createElement('div');local.className='studio-views';local.setAttribute('role','group');local.setAttribute('aria-label','Practice Studio views');
   const label=document.createElement('span');label.className='lv-nav-label';label.textContent='PRACTICE STUDIO';local.append(label);
   document.querySelectorAll('aside .nav [data-view]').forEach(button=>local.append(button));
   const practiceLink=nav.querySelector('a[href="student-quiz.html"]');practiceLink?.after(local);
   document.querySelector('body>aside')?.remove();
  }
  Promise.all([import('./access-client.mjs?v=2026.10.9-classes'),import('./access-policy.mjs?v=2027-launch-suite'),import('./page-catalog.mjs?v=2027-launch-suite')]).then(([client,policy,catalog])=>client.observeAccess(state=>{
   const accountLink=nav.querySelector('[data-account-link]');if(accountLink)accountLink.textContent=state.user?'My account':'Log in / Sign up';
   if(!state.ready)return;
   // Include every permitted destination from the generated catalogue, including new pages.
   nav.querySelectorAll('[data-catalog-link]').forEach(a=>a.remove());
   nav.querySelectorAll('[data-catalog-menu]').forEach(menu=>menu.remove());
   const existing=new Set([...nav.querySelectorAll('a')].map(a=>new URL(a.href,location.href).pathname.split('/').pop()));
   const hiddenDestinations=new Set(['library.html','powerpoints.html','worksheets.html','practicals.html','notes.html','revision.html','videos.html','assessments.html','exams.html','textbooks.html','other-resources.html','my-resources.html','pdf-preview.html','assessment-year.html','physics-atar-layout-preview.html','student-tracking.html','teacher-tracking.html','OPEN-RESOURCE-MANAGER.html']);
   const buckets=new Map();
   for(const destination of catalog.PAGES){
    if(existing.has(destination.id)||hiddenDestinations.has(destination.id)||/preview|redirect/i.test(destination.id)||!policy.canOpenPage(state,destination))continue;
    existing.add(destination.id);
    const title=destination.group==='Resources and course pages'?'Courses':destination.group==='Teacher tools'?'Teacher tools':destination.group==='Administration'?'Administration':'More learning';
    if(!buckets.has(title))buckets.set(title,[]);
    buckets.get(title).push(destination);
   }
   for(const [title,pages] of buckets){
    const existingMenu=[...nav.querySelectorAll('details:not([data-catalog-menu])')].find(m=>m.querySelector('summary')?.textContent===title);
    if(existingMenu){const list=existingMenu.querySelector('.site-nav-dropdown');for(const destination of pages){const a=document.createElement('a');a.href=destination.id;a.textContent=destination.label;a.dataset.catalogLink='';list.append(a)}continue;}
    const menu=document.createElement('details');menu.className='site-nav-menu';menu.dataset.catalogMenu='';
    const summary=document.createElement('summary');summary.textContent=title;menu.append(summary);
    const list=document.createElement('div');list.className='site-nav-dropdown';
    for(const destination of pages){const a=document.createElement('a');a.href=destination.id;a.textContent=destination.label;if(page===destination.id){a.className='active';a.setAttribute('aria-current','page')}list.append(a)}
    menu.append(list);nav.insertBefore(menu,accountLink);
   }
   nav.querySelectorAll('a:not([data-account-link])').forEach(a=>{const file=new URL(a.href,location.href).pathname.split('/').pop();const page=catalog.PAGES.find(p=>p.id===file);a.hidden=!!page&&!policy.canOpenPage(state,page)});
   nav.querySelectorAll('details').forEach(menu=>menu.hidden=![...menu.querySelectorAll('a')].some(a=>!a.hidden));fitNavigation();
   let adminLink=nav.querySelector('[data-admin-link]');if(state.admin&&!adminLink){adminLink=document.createElement('a');adminLink.href='admin-access.html';adminLink.dataset.adminLink='';adminLink.textContent='Admin';nav.insertBefore(adminLink,accountLink)}if(adminLink)adminLink.hidden=!state.admin;nav.querySelector('[data-directory-link]')?.remove();
   let reportsLink=nav.querySelector('[data-reports-link]');if(state.admin&&!reportsLink){reportsLink=document.createElement('a');reportsLink.href='admin-reports.html';reportsLink.dataset.reportsLink='';reportsLink.textContent='Error reports';nav.insertBefore(reportsLink,accountLink)}if(reportsLink)reportsLink.hidden=!state.admin;
   let activityLink=nav.querySelector('[data-activity-link]');if(state.admin&&!activityLink){activityLink=document.createElement('a');activityLink.href='admin-activity.html';activityLink.dataset.activityLink='';activityLink.textContent='Activity & traffic';nav.insertBefore(activityLink,accountLink)}if(activityLink)activityLink.hidden=!state.admin;
   const teacherTools=catalog.PAGES.some(p=>p.group==='Teacher tools'&&policy.canOpenPage(state,p));document.querySelectorAll('[data-teacher-only]').forEach(el=>el.hidden=!teacherTools);
  })).catch(()=>{});
  const reveal=document.createElement('button');reveal.type='button';reveal.className='site-menu-reveal';reveal.textContent='☰';reveal.setAttribute('aria-controls',nav.id);document.body.append(reveal);
  const toggle=document.createElement('button');toggle.type='button';toggle.className='site-nav-toggle';toggle.textContent='Menu';toggle.setAttribute('aria-controls',nav.id);bar.insertBefore(toggle,nav);
  let desktopMode=window.innerWidth>1000,pinned=desktopMode;
  function setMenu(open){
   const desktop=window.innerWidth>1000;
   document.body.classList.toggle('lv-menu-open',desktop&&open);bar.classList.toggle('site-nav-open',!desktop&&open);
   bar.inert=desktop&&!open;nav.inert=!open;document.body.classList.toggle('lv-nav-collapsed',desktop&&!open);
   reveal.setAttribute('aria-expanded',String(desktop&&open));reveal.setAttribute('aria-label',open?'Hide site menu':'Show site menu');
   toggle.setAttribute('aria-expanded',String(!desktop&&open));
  }
  function close(){pinned=false;setMenu(false);nav.querySelectorAll('details').forEach(el=>el.open=false)}
  function fitNavigation(){if(!document.body.classList.contains('lv-menu-open')&&!bar.classList.contains('site-nav-open'))setMenu(false)}
  window.addEventListener('resize',()=>{const next=window.innerWidth>1000;if(next!==desktopMode){desktopMode=next;pinned=next;setMenu(pinned)}},{passive:true});
  reveal.addEventListener('click',()=>{pinned=!pinned;setMenu(pinned)});

  reveal.addEventListener('pointerleave',e=>{if(!pinned&&!bar.contains(e.relatedTarget)&&!bar.contains(document.activeElement))setMenu(false)});
  bar.addEventListener('pointerleave',e=>{if(window.innerWidth>1000&&!pinned&&e.relatedTarget!==reveal&&!bar.contains(document.activeElement))setMenu(false)});
  bar.addEventListener('focusout',e=>{if(window.innerWidth>1000&&!pinned&&!bar.contains(e.relatedTarget)&&e.relatedTarget!==reveal)setMenu(false)});
  toggle.addEventListener('click',()=>setMenu(!bar.classList.contains('site-nav-open')));
  nav.addEventListener('toggle',e=>{if(e.target.matches('details')&&e.target.open)nav.querySelectorAll('details').forEach(other=>{if(other!==e.target)other.open=false})},true);
  document.addEventListener('click',e=>{if(window.innerWidth<=1000&&!bar.contains(e.target)&&e.target!==reveal)close()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){const wasOpen=document.body.classList.contains('lv-menu-open')||bar.classList.contains('site-nav-open');close();if(wasOpen)(window.innerWidth>1000?reveal:toggle).focus()}});
  nav.addEventListener('click',e=>{if(window.innerWidth<=1000&&e.target.closest('a,[data-view]'))close()});
  setMenu(pinned);
  import('./content-reports.mjs?v=2026.10.26-community1').catch(()=>{});import('./leaderboard-progress.mjs?v=2026.10.26-global2').catch(()=>{});
  const main=document.querySelector('main')||document.querySelector('.section.content');if(main){if(!main.id)main.id='main-content';if(!main.hasAttribute('tabindex'))main.tabIndex=-1;const skip=document.createElement('a');skip.className='site-skip';skip.href='#'+main.id;skip.textContent='Skip to content';skip.addEventListener('click',()=>{main.focus({preventScroll:true});main.scrollIntoView({block:'start'})});document.body.prepend(skip)}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup);else setup();
})();










