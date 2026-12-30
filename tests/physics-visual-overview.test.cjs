const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const prefix=process.env.LV_PHYSICS_ROOT||'learning-vault-assets/physics-2027';
const read=f=>fs.readFileSync(path.join(prefix,f),'utf8');
let count=0,drawCount=0,flowCount=0,warnings=[];
const canvasContext=new Proxy({measureText:s=>({width:String(s).length*9})},{get:(o,k)=>k in o?o[k]:(()=>{})});
let graphics=null;
if(process.env.TEST_REAL_CANVAS)graphics=require('@napi-rs/canvas');
class Node {
 constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.attributes={};this.parentNode=null;this.canvas=graphics&&tag==='canvas'?graphics.createCanvas(100,100):null;}
 set width(w){this._width=w;if(this.canvas)this.canvas.width=w}
 get width(){return this._width}
 set height(h){this._height=h;if(this.canvas)this.canvas.height=h}
 get height(){return this._height}
 getContext(type){assert.equal(type,'2d');return this.canvas?this.canvas.getContext(type):canvasContext}
 setAttribute(k,v){this.attributes[k]=v}
 append(...nodes){for(const n of nodes){n.parentNode=this;this.children.push(n)}}
 prepend(n){n.parentNode=this;this.children.unshift(n)}
 after(n){const p=this.parentNode;assert.ok(p);n.parentNode=p;p.children.splice(p.children.indexOf(this)+1,0,n)}
 remove(){const p=this.parentNode;if(p)p.children.splice(p.children.indexOf(this),1);this.parentNode=null}
 querySelector(selector){return this.querySelectorAll(selector)[0]||null}
 querySelectorAll(selector){let out=[];for(const n of this.children){if(selector.startsWith('.')?(n.className||'').split(' ').includes(selector.slice(1)):n.tagName===selector)out.push(n);out.push(...n.querySelectorAll(selector))}return out}
}
const ctx=vm.createContext({window:{},document:{createElement:t=>new Node(t)},console:{warn:(...a)=>warnings.push(a.map(String).join(' '))}});
for(const f of ['interactive-index.js','lesson-visuals.js','comic-artwork.js','visual-overview.js'])vm.runInContext(read(f),ctx,{filename:f});
const A=ctx.window.PhysicsVisualOverview2027,V=ctx.window.PhysicsLessonVisuals2027,cat=JSON.parse(read('catalogue.json'));
const crypto=require('node:crypto');
for(const [id,a] of Object.entries(A.artwork)){assert.ok(cat.some(m=>m.id===id),'Unknown comic lesson '+id);assert.equal(a.file,id+'.webp');assert.ok(a.alt.length>30);const bytes=fs.readFileSync(path.join(prefix,'comics',a.file));assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),a.sha256);}
const y12=cat.filter(m=>m.year===12);assert.equal(y12.length,136);assert.equal(Object.keys(A.authored).length,y12.length);
const page=new Node('div'),sub=new Node('p');sub.className='p27-lesson-meta';page.append(sub);
for(const m of cat){
 assert.ok(A.plansFor(m),m.id);
 if(m.year===12)assert.ok(A.authored[m.id].cue.length>20,m.id);
 const plan=A.plansFor(m);
 for(const k of plan.keys)assert.ok(V.specs[k]||A.special[k],m.id+' unknown visual '+k);
 assert.equal(A.mount(page,m),true,m.id);count++;
 const sections=page.querySelectorAll('.lv-comic-summary');assert.equal(sections.length,1,m.id);
 const section=sections[0];assert.equal(section.dataset.lessonId,m.id);assert.equal(section.open,true);
 const art=section.querySelector('.lv-comic-artwork');if(A.artwork[m.id]){assert.ok(art,m.id+' missing comic');assert.ok(art.querySelector('img').src.endsWith('/comics/'+m.id+'.webp'));assert.ok(section.querySelector('.lv-comic-detailed-models'));}else assert.ok(!art,m.id+' unexpected comic');
 const cards=section.querySelectorAll('.lv-comic-panel');assert.equal(cards.length,plan.keys.length,m.id);
 for(const [i,card] of cards.entries()){
  const diagram=card.querySelector('canvas');
  assert.ok(diagram||card.querySelector('.lv-comic-flow'),m.id+' '+plan.keys[i]+' missing visual');
  assert.ok(card.querySelector('.lv-comic-formula').textContent,m.id);
  if(diagram){assert.ok(diagram.attributes['aria-label']);drawCount++;
   if(graphics){const px=diagram.canvas.getContext('2d').getImageData(0,0,diagram.width,diagram.height).data;let different=0;for(let j=4;j<px.length;j+=32){if(px[j]!==px[0]||px[j+1]!==px[1]||px[j+2]!==px[2])if(++different>25)break}assert.ok(different>25,m.id+' blank diagram');
    if(['y12-t1-w01-l3','y12-t1-w03-l1','y12-t1-w09-l1','y12-t2-w02-l1','y12-t3-w02-l4','y12-t3-w05-l1'].includes(m.id))fs.writeFileSync(path.join(prefix,m.id+'-'+i+'.png'),diagram.canvas.toBuffer('image/png'));
   }
  }else flowCount++;
 }
 if(['test','exam'].includes(ctx.window.PhysicsInteractiveIndex2027[m.id].mode))assert.deepEqual(Array.from(plan.keys),['prep'],m.id);
}
assert.equal(count,cat.length);assert.deepEqual(warnings,[]);console.log('Visual summaries verified:',count,'Physics lesson slots;',y12.length,'Year 12 authored cues;',drawCount,'diagrams;',flowCount,'process panels;',Object.keys(A.artwork).length,'illustrated comics.');
