import test from 'node:test';
import assert from 'node:assert/strict';
import '../learning-vault-assets/progress-2027/scopes.js';
import '../learning-vault-assets/progress-2027/core.js';
import {scheduleOutcome,buildSchedule,calendar,reviewRoute,DAY,intervals} from '../learning-vault-assets/revision-plan-2027/spaced-core.mjs';
import {spacedPanel} from '../learning-vault-assets/revision-plan-2027/spaced-panel.mjs';
const A=globalThis.LVProgress2027,[one,two,three]=A.scopes.filter(o=>o.year===7),base=Date.UTC(2027,0,1,12),end=base+365*DAY;
function record(o,time,counts=[3,3,3],repeatCount=0,started=time-1000){
 const branch=(l,c)=>Math.max(1,Math.min(5,l+(c===3?1:c<=1?-1:0))),l2=branch(3,counts[0]),l3=branch(l2,counts[1]);
 return {version:1,outcomeId:o.id,yearGroup:o.year,course:o.course,startedMs:started,completedMs:time,levels:[3,l2,l3],stageCorrect:counts,repeatCount,correct:counts.reduce((n,c)=>n+c,0),total:9}
}
test('strong scheduled checks extend 3, 7, 14, 30, 60 days and cap at 60',()=>{
 const records=[record(one,base)];let s=scheduleOutcome(A,one,records,end);assert.equal(s.due,base+3*DAY);
 for(const days of [...intervals.slice(1),60]){const t=s.due+1000;records.push(record(one,t));s=scheduleOutcome(A,one,records,end);assert.equal(s.intervalDays,days);assert.equal(s.due,t+days*DAY)}
 assert.equal(s.masteryAwarded,false)
});
test('early and overlapping strong attempts never postpone a scheduled check',()=>{
 const first=record(one,base),due=base+3*DAY;
 const early=record(one,base+DAY),overlap=record(one,due+1000,[3,3,3],0,due-1000);
 const s=scheduleOutcome(A,one,[overlap,early,first],end);assert.equal(s.due,due);assert.equal(s.intervalDays,3);assert.match(s.reason,/early/);
 const fresh=record(one,due+3000);assert.equal(scheduleOutcome(A,one,[fresh,overlap,first,early],end).intervalDays,7);
});
test('weaker and repeated attempts reset progression; moderate evidence cannot extend',()=>{
 const first=record(one,base),second=record(one,base+3*DAY+1000),r=record(one,second.completedMs+DAY,[3,3,3],2);
 const s=scheduleOutcome(A,one,[first,second,r],end);assert.equal(s.intervalDays,1);assert.equal(s.stage,-1);assert.equal(s.due,r.completedMs+DAY);assert.equal(s.category,'repeated');
 const weak=record(one,s.due+1000,[0,0,1]);const w=scheduleOutcome(A,one,[first,second,r,weak],end);assert.equal(w.category,'support');assert.equal(w.due,weak.completedMs+DAY);
 const moderate=record(one,w.due+1000,[2,2,2]);const m=scheduleOutcome(A,one,[first,second,r,weak,moderate],end);assert.equal(m.category,'consolidate');assert.equal(m.stage,-1);assert.equal(m.intervalDays,3);
 const recovery=record(one,m.due+1000);assert.equal(scheduleOutcome(A,one,[first,second,r,weak,moderate,recovery],end).intervalDays,3)
});
test('invalid, future, wrong-scope and conflicting duplicates are excluded; missing is not weakness',()=>{
 const r=record(one,base),conflict={...r,repeatCount:1},future=record(one,end+1000),invalid={...r,correct:1},other=record(two,base);
 const no=scheduleOutcome(A,one,[r,conflict,r,future,invalid,other],end);assert.equal(no.attempts,0);assert.equal(no.conflicts,1);assert.equal(no.due,null);assert.equal(no.status,'unassessed');
 const earlier=record(one,base-DAY*10);const safe=scheduleOutcome(A,one,[earlier,r,conflict],end);assert.equal(safe.attempts,1);assert.equal(safe.intervalDays,1);assert.ok(safe.due<=earlier.completedMs+DAY);
 const dedup=scheduleOutcome(A,one,[r,{...r,privateSynced:true},r],end);assert.equal(dedup.attempts,1);assert.equal(dedup.intervalDays,3);
});
test('queue and calendar use only eligible canonical scopes, actual dates and overdue counts',()=>{
 const now=base+3*DAY+2000,rows=[record(one,base),record(two,base+2*DAY)];
 const s=buildSchedule(A,[one,two,three,{...A.scopes.find(o=>o.year===8),year:7}],rows,{now});
 assert.equal(s.due.length,1);assert.equal(s.due[0].scope.id,one.id);assert.equal(s.upcoming.length,1);assert.equal(s.unassessed.length,1);assert.equal(s.rows.length,3);
 const days=calendar(s,7);assert.equal(days.length,7);assert.equal(days[0].due>=1,true);assert.equal(days.reduce((n,d)=>n+d.due,0),2);assert.throws(()=>calendar(s,9));
 const u=new URL(reviewRoute(one),'https://example.test/');assert.equal(u.searchParams.get('outcome'),one.id);assert.equal(u.searchParams.get('mode'),'reassess');assert.equal(new URL(reviewRoute(one,'targeted'),'https://example.test/').searchParams.get('mode'),'targeted');
});
class NodeMock{
 constructor(tag){this.tagName=tag.toUpperCase();this.nodeType=1;this.children=[];this.events={};this.attrs={};this._text='';this.value='';this.className='';this.dataset={};}
 get textContent(){return this._text+this.children.map(n=>n.textContent).join('')}set textContent(t){this._text=String(t);this.children=[]}
 append(...a){this.children.push(...a)}replaceChildren(...a){this._text='';this.children=a}setAttribute(k,v){this.attrs[k]=v}addEventListener(k,v){this.events[k]=v}descendants(){return this.children.flatMap(n=>[n,...n.descendants()])}
}
test('student panel shows due and upcoming queue, real links and no unauthorized practice links',()=>{
 globalThis.document={createElement:t=>new NodeMock(t)};const now=base+4*DAY,rows=[record(one,base,[0,0,1]),record(two,base+3*DAY)];
 const options={now,focus:'due',onFocus:()=>{},onRange:()=>{},onLimit:()=>{}};
 let panel=spacedPanel(A,[one,two,three],rows,options);assert.equal(panel.id,'spaced-review');assert.match(panel.textContent,/Today’s review queue/);assert.ok(panel.textContent.includes(one.title));assert.ok(panel.descendants().some(n=>n.tagName==='A'&&n.href.includes('mode=reassess')));assert.ok(panel.descendants().some(n=>n.tagName==='A'&&n.href.includes('mode=targeted')));
 panel=spacedPanel(A,[one,two,three],rows,{...options,adaptiveAccess:false,flashcards:false});assert.match(panel.textContent,/Adaptive assessment access is unavailable/);assert.equal(panel.descendants().filter(n=>n.tagName==='A').length,0);
 panel=spacedPanel(A,[one,two,three],rows,{...options,focus:'upcoming'});assert.ok(panel.textContent.includes(two.title));delete globalThis.document;
});
