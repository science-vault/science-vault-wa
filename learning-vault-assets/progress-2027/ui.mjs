export const el=(tag,t,cls)=>{const n=document.createElement(tag);if(t!==undefined&&t!==null)n.textContent=t;if(cls)n.className=cls;return n};
export function button(t,fn,secondary=false){const b=el('button',t,'lv-pa-button'+(secondary?' secondary':''));b.type='button';b.addEventListener('click',fn);return b}
export function link(t,url){const a=el('a',t,'lv-pa-link');a.href=url;return a}
export function field(label,options,value,fn){const wrap=el('label',label,'lv-pa-field'),s=el('select');for(const [v,t] of options){const o=el('option',t);o.value=String(v);s.append(o)}s.value=String(value??'');s.addEventListener('change',()=>fn(s.value));wrap.append(s);return {wrap,select:s}}
export function metric(n,t){const d=el('div',null,'lv-pa-metric');d.append(el('strong',String(n)),el('span',t));return d}
export const date=t=>new Date(t).toLocaleDateString('en-AU',{day:'numeric',month:'short',year:'numeric'});
export const dateTime=t=>new Date(t).toLocaleString('en-AU',{dateStyle:'medium',timeStyle:'short'});
export function table(headers,rows){const wrap=el('div',null,'lv-pa-scroll'),t=el('table',null,'lv-pa-table'),head=el('thead'),tr=el('tr');for(const h of headers){const th=el('th',h);th.scope='col';tr.append(th)}head.append(tr);t.append(head);const body=el('tbody');for(const row of rows){const r=el('tr');for(const value of row){const td=el('td');if(value&&typeof value==='object'&&value.nodeType)td.append(value);else td.textContent=String(value??'');r.append(td)}body.append(r)}t.append(body);wrap.append(t);return wrap}
export function href(id){return 'adaptive-assessment.html?outcome='+encodeURIComponent(id)}
export function reportPath(A,r){const path=el('div',null,'lv-pa-path');for(const [i,l] of r.levels.entries()){const item=el('span',null,'lv-pa-level level-'+l);item.append(el('strong',A.labels[l]),el('small',r.stageCorrect[i]+'/3'));path.append(item)}return path}
export function status(A,r){return el('span',A.priority(r)?'Review recommended':r.repeatCount?'Continue · repeated items':'Continue practising','lv-pa-badge '+(A.priority(r)?'review':'continue'))}
export function downloadCsv(filename,content){const blob=new Blob(['\ufeff'+content],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
export function section(t,description){const n=el('section',null,'lv-pa-section');n.append(el('h3',t));if(description)n.append(el('p',description,'lv-pa-muted'));return n}
