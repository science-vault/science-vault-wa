const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
let panel=null,opened=null,events={},paused=0,requests=[];
class Element{constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.isConnected=true}append(...kids){this.children.push(...kids)}setAttribute(k,v){this[k]=v}querySelector(t){return this.children.find(x=>x.tagName===t)}closest(){return null}pause(){paused++}remove(){if(this===opened)opened=null;this.isConnected=false}}
const page={querySelector:()=>null,prepend(el){opened=el}};
const document={head:new Element('head'),createElement:t=>new Element(t),querySelector:s=>s==='[data-lv-lesson-video]'?opened:s.includes(panel)?page:null,querySelectorAll:()=>opened?[opened]:[]};
const window={vaultCurrentTopic:null,addEventListener:(name,fn)=>events[name]=fn};
let entries=[['physics-y12',12,'Physics ATAR','y12-t1-w09-l2'],['physics-y11',11,'Physics ATAR','y11-t1-w01-l1'],['chemistry-y12',12,'Chemistry ATAR','chem-y12-t1-w01-l1']];
const fetch=async url=>{requests.push(url);const [name,year,course,id]=entries.find(e=>url.includes(e[0]));return {ok:true,json:async()=>({version:1,year,course,videos:{[id]:{file:id+'.mp4',captions:id+'.vtt',title:id,duration:65,mode:'teach'}}})}};
vm.runInNewContext(fs.readFileSync(process.argv[2]||'learning-vault-assets/lesson-videos/player.js','utf8'),{document,window,fetch,console});
function open(id,p){panel=p;window.vaultCurrentTopic={id};events['vault-lesson-opened']()}
async function main(){open('y12-t1-w09-l1','#physics-2027');assert.match(opened.querySelector('video').querySelector('source').src,/projectile-motion.mp4$/);for(const [name,y,c,id] of entries){open(id,c==='Physics ATAR'?'#physics-2027':'#science-2027');await new Promise(r=>setImmediate(r));assert.equal(opened.dataset.lvLessonVideo,id);assert.ok(opened.querySelector('video').querySelector('source').src.endsWith(id+'.mp4'));assert.ok(opened.querySelector('video').querySelector('track').src.endsWith(id+'.vtt'));let first=opened;open(id,panel);assert.equal(opened,first)}open('chem-y11-t1-w01-l1','#science-2027');assert.equal(opened,null);assert.equal(requests.length,3);assert.equal(paused,4);console.log('All three exact catalogue mappings, captions, navigation cleanup and unsupported course isolation passed.')}
main().catch(e=>{console.error(e);process.exitCode=1});
