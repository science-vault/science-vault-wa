/* Learning Vault lesson explainer videos: only show a published, curriculum-matched clip. */
(function(){
'use strict';
const VIDEO_ROOT='learning-vault-assets/lesson-videos/';
const panel='#physics-2027:not([hidden]) .p27-page:not([hidden])';
const chemPanel='#science-2027:not([hidden]) .s27-page:not([hidden])';
const catalogues=[
 {name:'physics-y12',year:12,course:'Physics ATAR',panel,pattern:/^y12-t[1-4]-w\d{2}-l[1-4]$/},
 {name:'physics-y11',year:11,course:'Physics ATAR',panel,pattern:/^y11-t[1-4]-w\d{2}-l[1-4]$/},
 {name:'chemistry-y12',year:12,course:'Chemistry ATAR',panel:chemPanel,pattern:/^chem-y12-t[1-4]-w\d{2}-l[1-4]$/}
];
const videos={
 'y12-t1-w03-l1':{title:"Ladders and Frictionless Walls — visual explainer",file:'y12-t1-w03-l1-studio.mp4',captions:'y12-t1-w03-l1-studio.vtt',duration:'1 min',mode:'teach',quality:'studio',panel},
 'y12-t1-w03-l2':{title:"Pendulum Data Analysis Preparation — visual explainer",file:'y12-t1-w03-l2-studio.mp4',captions:'y12-t1-w03-l2-studio.vtt',duration:'58 sec',mode:'teach',quality:'studio',panel},
 'y12-t1-w03-l3':{title:"Portfolio Task 1.1 – Pendulum Data Analysis — preparation and reflection",file:'y12-t1-w03-l3-studio.mp4',captions:'y12-t1-w03-l3-studio.vtt',duration:'58 sec',mode:'prep',quality:'studio',panel},
 'y12-t1-w03-l4':{title:"Static Equilibrium Problem Solving — visual explainer",file:'y12-t1-w03-l4-studio.mp4',captions:'y12-t1-w03-l4-studio.vtt',duration:'56 sec',mode:'teach',quality:'studio',panel},
 'y12-t1-w02-l1':{title:'Conditions for Static Equilibrium — visual explainer',file:'y12-t1-w02-l1-studio.mp4',captions:'y12-t1-w02-l1-studio.vtt',duration:'56 sec',mode:'teach',quality:'studio',panel},
 'y12-t1-w02-l2':{title:'Seesaws and Pivot Problems — visual explainer',file:'y12-t1-w02-l2-studio.mp4',captions:'y12-t1-w02-l2-studio.vtt',duration:'56 sec',mode:'teach',quality:'studio',panel},
 'y12-t1-w02-l3':{title:'Bridges and Cantilevers — visual explainer',file:'y12-t1-w02-l3-studio.mp4',captions:'y12-t1-w02-l3-studio.vtt',duration:'56 sec',mode:'teach',quality:'studio',panel},
 'y12-t1-w02-l4':{title:'Objects Suspended by Cables — visual explainer',file:'y12-t1-w02-l4-studio.mp4',captions:'y12-t1-w02-l4-studio.vtt',duration:'56 sec',mode:'teach',quality:'studio',panel},
 'y12-t1-w01-l1':{title:'Forces and Free-Body Diagrams — visual explainer',file:'y12-t1-w01-l1-studio.mp4',captions:'y12-t1-w01-l1-studio.vtt',duration:'54 sec',mode:'teach',quality:'studio',panel},
 'y12-t1-w01-l2':{title:'Torque and Turning Effects — visual explainer',file:'y12-t1-w01-l2-studio.mp4',captions:'y12-t1-w01-l2-studio.vtt',duration:'54 sec',mode:'teach',quality:'studio',panel},
 'y12-t1-w01-l4':{title:'Centre of Mass and Stability — visual explainer',file:'y12-t1-w01-l4-studio.mp4',captions:'y12-t1-w01-l4-studio.vtt',duration:'58 sec',mode:'teach',quality:'studio',panel},
 'y12-t1-w01-l3':{title:'Torque Calculations — visual explainer',file:'torque-premium.mp4',captions:'torque-premium.vtt',duration:'1 min 13 sec',mode:'teach',quality:'studio',panel},
 'y12-t1-w09-l1':{title:'Projectile Motion — visual explainer',file:'projectile-motion.mp4',captions:'projectile-motion.vtt',duration:'1 min 8 sec',mode:'teach',quality:'studio',panel}
};
const attempted=new Set();
function loadManifest(id){
 const cfg=catalogues.find(c=>c.pattern.test(id||''));
 if(!cfg||attempted.has(cfg.name))return;attempted.add(cfg.name);
 fetch(VIDEO_ROOT+cfg.name+'.json?v=1').then(r=>{if(!r.ok)throw Error('Video catalogue unavailable');return r.json()}).then(m=>{
 if(m.version!==1||m.year!==cfg.year||m.course!==cfg.course||!m.videos)throw Error('Invalid video catalogue');
 for(const [id,v] of Object.entries(m.videos)){
  if(!cfg.pattern.test(id)||videos[id]||v.file!==id+'.mp4'||v.captions!==id+'.vtt'||typeof v.title!=='string'||!Number.isFinite(v.duration)||v.duration<10)continue;
  const duration=Math.floor(v.duration/60)+' min '+String(v.duration%60).padStart(2,'0')+' sec';
  videos[id]={...v,panel:cfg.panel,duration,title:v.title+(v.mode==='teach'?' — visual explainer':v.mode==='review'?' — revision explainer':' — preparation and reflection')};
 }
 refresh();
 }).catch(e=>{console.warn('Learning Vault video catalogue:',e.message);});
}
function make(tag,txt,cls){const n=document.createElement(tag);if(txt)n.textContent=txt;if(cls)n.className=cls;return n}
function cleanup(){for(const el of document.querySelectorAll('[data-lv-lesson-video]')){el.querySelector('video')?.pause();el.remove()}}
function refresh(){
 const id=window.vaultCurrentTopic?.id,meta=videos[id];
 const current=document.querySelector('[data-lv-lesson-video]');
 if(current&&current.dataset.lvLessonVideo===id && current.isConnected && !current.closest('[hidden]'))return;
 cleanup();
 if(!meta){loadManifest(id);return;}
 const page=document.querySelector(meta.panel);if(!page)return;
 const section=make('section','','lv-lesson-video');section.dataset.lvLessonVideo=id;
 const heading=make('h3','Watch: '+meta.title);section.append(heading,make('p',meta.duration+(meta.mode==='teach'?(meta.quality==='studio'?' · Studio narration, visual explanations and a worked example.':' · Visual explanations, voice narration and retrieval practice.'):meta.mode==='review'?' · Review key ideas with narrated models and a retrieval check.':(meta.quality==='studio'?' · Studio narration for preparation or reflection; no confidential assessment questions or answers.':' · Narrated preparation or reflection; no confidential assessment questions or answers.')),'lv-lesson-video-meta'));
 const video=make('video');video.controls=true;video.preload='none';video.playsInline=true;video.setAttribute('aria-label',meta.title);
 const source=make('source');source.src=VIDEO_ROOT+meta.file;source.type='video/mp4';video.append(source);
 const track=make('track');track.kind='captions';track.label='English';track.srclang='en';track.src=VIDEO_ROOT+meta.captions;video.append(track);
 const download=make('a','Open the MP4 video');download.href=VIDEO_ROOT+meta.file;video.append('Your browser does not support embedded video. ',download);
 section.append(video);
 const metaNode=page.querySelector('.p27-lesson-meta, .s27-lesson-meta');if(metaNode)metaNode.after(section);else page.prepend(section);
}
const style=make('style');style.textContent='.lv-lesson-video{background:#f1f8f7;border:1px solid #c6dedb;border-radius:14px;margin:18px 0;padding:18px;color:#17384b}.lv-lesson-video h3{color:#136b6d;font-size:1.15rem;margin:0 0 6px}.lv-lesson-video-meta{font-size:.9rem;color:#4d6575;margin:0 0 12px}.lv-lesson-video video{display:block;width:100%;max-width:960px;aspect-ratio:16/9;background:#17384b;border-radius:10px;margin:auto}.lv-lesson-video a{color:#136b6d}@media print{.lv-lesson-video{display:none}}';document.head.append(style);
window.addEventListener('vault-lesson-opened',refresh);window.addEventListener('vault-hub-ready',refresh);
refresh();
})();
