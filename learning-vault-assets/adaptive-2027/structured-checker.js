/* Full-question structured answer checks; no eval, fuzzy prose or method marks. */
(function(G){
'use strict';
if(typeof module==='object'&&module.exports&&typeof require==='function')require('../../maths-answer-checker.js');
const M=()=>G.MathsAnswerChecker;
const kinds=['number','tuple','set','text','expression'];
const n=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[‘’]/g,"'").replace(/\s+/g,' ').trim();
const str=v=>typeof v==='string'&&v.trim().length>0&&v.length<=300;
const constant=a=>a?.op==='n'||a?.op!=='v'&&!!a?.a&&constant(a.a)&&(!a.b||constant(a.b));
function polynomial(a){if(!a)return false;if(a.op==='n'||a.op==='v')return true;if(a.op==='neg')return polynomial(a.a);if(['+','-','*'].includes(a.op))return polynomial(a.a)&&polynomial(a.b);if(a.op==='/')return polynomial(a.a)&&constant(a.b);if(a.op==='^')return polynomial(a.a)&&a.b?.op==='n'&&Number.isInteger(a.b.v)&&a.b.v>=0&&a.b.v<=12;return false}
function expression(f,input){
 let s=String(input).trim();const lhs=f.label.match(/enter\s+([a-z])\s*=/i)?.[1];
 if(!lhs)return null; // Only explicit function/line equations; no scalar-multiple equation ambiguity.
 if(s.includes('=')){const a=s.split('=');if(a.length!==2)return null;if(n(a[0])!==n(lhs))return false;s=a[1]}
 const a=M().parse(s,f.variable),b=M().parse(f.expected,f.variable);if(!polynomial(a)||!polynomial(b))return false;
 return M().equivalent(a,b);
}
function example(f){return f.kind==='text'?f.expected[0]:f.kind==='tuple'||f.kind==='set'?f.expected.join(', '):String(f.expected)}
function check(f,input){
 try{if(!str(input))return {valid:false,correct:false};if(f.kind==='text')return {valid:true,correct:f.expected.some(x=>n(x)===n(input))};
  if(f.kind==='expression'){const r=expression(f,input);return {valid:r!==null,correct:r===true}}
  const r=M().check(f,input);return {valid:!r.error&&!r.empty,correct:r.correct===true}
 }catch{return {valid:false,correct:false}}
}
function validField(f){
 if(!f||!kinds.includes(f.kind)||!str(f.label)||f.label.length>120)return false;
 if(f.kind==='text'){if(!Array.isArray(f.expected)||!f.expected.length||f.expected.length>8||!f.expected.every(x=>str(x)&&x.length<=80))return false;}
 else if(f.kind==='expression'){if(!/^[a-z]$/i.test(f.variable)||!str(f.expected)||!f.label.match(/enter\s+[a-z]\s*=/i))return false;}
 else{
  if(!Number.isFinite(f.tolerance)||f.tolerance<0)return false;
  if(f.kind==='number'){if(!str(f.expected))return false;}
  else if(!Array.isArray(f.expected)||!f.expected.length||f.expected.length>12||!f.expected.every(str))return false;
 }
 return check(f,example(f)).correct
}
function validFields(fields){return Array.isArray(fields)&&fields.length>=1&&fields.length<=10&&fields.every(validField)&&new Set(fields.map(f=>f.label)).size===fields.length}
function correctValues(fields){return fields.map(example)}
function wrongValues(fields){const raw=correctValues(fields);const f=fields[0];for(const v of f.kind==='text'?['incorrect response','none','other']:['0','1','2','-1','100000','-100000','0, 0','1, 2']){const r=check(f,v);if(r.valid&&!r.correct){raw[0]=v;return raw}}throw Error('Cannot simulate incorrect structured response.')}
function validResponse(fields,raw){return Array.isArray(raw)&&raw.length===fields.length&&fields.every((f,i)=>check(f,raw[i]).valid)}
function mark(fields,raw){return validResponse(fields,raw)&&fields.every((f,i)=>check(f,raw[i]).correct)}
function publicFields(fields){return fields.map(f=>({label:f.label,kind:f.kind,...(f.kind==='expression'?{variable:f.variable}:{})}))}
const API={validField,validFields,validResponse,mark,correctValues,wrongValues,publicFields};
G.LVAdaptiveStructured2027=API;if(typeof module==='object'&&module.exports)module.exports=API;
})(globalThis);
