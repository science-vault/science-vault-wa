// Provider-neutral rubric contract. No network, credentials or live marking in this module.
export const limits=Object.freeze({responseChars:5000,criteria:20,feedbackChars:1000,maxMarks:20});
const string=(s,n)=>typeof s==='string'&&s.trim().length>0&&s.length<=n;
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const id=s=>string(s,150)&&/^[a-zA-Z0-9_-]+$/.test(s);
// Non-cryptographic source revision guard, not an authorization mechanism.
export function sourceRevision(q){let h=2166136261;for(const s of [q.text,q.html,q.answerHtml]){if(typeof s!=='string')return '';for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619)}return (h>>>0).toString(16).padStart(8,'0')}

// Faithful plain-text display of supported original notation. Never evaluate TeX or HTML.
const entityMap={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',ndash:'–',mdash:'—',rsquo:'’',lsquo:'‘',rdquo:'”',ldquo:'“',times:'×',minus:'−',deg:'°',plusmn:'±',micro:'µ',alpha:'α',beta:'β',gamma:'γ',Delta:'Δ',le:'≤',ge:'≥',radic:'√',infin:'∞',rarr:'→'};
function decode(s){return s.replace(/&(#x[\da-f]+|#\d+|[a-z][a-z\d]*);/gi,(all,x)=>{if(x[0]!=='#')return entityMap[x]??entityMap[x.toLowerCase()]??all;const n=x[1].toLowerCase()==='x'?parseInt(x.slice(2),16):Number(x.slice(1));return Number.isInteger(n)&&n>=0&&n<=0x10ffff?String.fromCodePoint(n):all})}
// Limited MathML presentation conversion, with explicit grouping for fractions and powers.
function linearPresentation(raw){
 const stack=[],tokens=raw.match(/<[^>]+>|[^<]+/g)||[];let result=null;
 const leaf=new Set(['mi','mn','mo','mtext']),group=new Set(['math','semantics','mrow','msup','msub','msubsup','mfrac','msqrt']);
 for(const t of tokens){
  if(t.startsWith('</')){const tag=t.match(/^<\/([a-z]+)\s*>$/i)?.[1]?.toLowerCase(),node=stack.pop();if(!node||node.tag!==tag)return null;let value=node.parts.join('');
   const p=node.parts;
   if(tag==='msup'||tag==='msub'||tag==='mfrac'){if(p.length!==2)return null;value=tag==='msup'?'('+p[0]+')^('+p[1]+')':tag==='msub'?p[0]+'_('+p[1]+')':'('+p[0]+')/('+p[1]+')'}
   if(tag==='msubsup'){if(p.length!==3)return null;value=p[0]+'_('+p[1]+')^('+p[2]+')'}
   if(tag==='msqrt')value='sqrt('+value+')';if(tag==='semantics'&&p.length!==1)return null;
   if(stack.length)stack.at(-1).parts.push(value);else{if(result!==null||tag!=='math')return null;result=value}
  }else if(t.startsWith('<')){const m=t.match(/^<([a-z]+)([^>]*)>$/i);if(!m)return null;const tag=m[1].toLowerCase(),attrs=m[2];
   if(!leaf.has(tag)&&!group.has(tag)||leaf.has(stack.at(-1)?.tag))return null;
   // Presentation-only attributes. Reject unknown tags/semantics instead of dropping content.
   if(attrs.replace(/\s+(?:display|xmlns|stretchy|form|mathvariant|fence|separator|accent|lspace|rspace)=["'][^"']*["']/gi,'').trim())return null;
   stack.push({tag,parts:[]});
  }else if(t.trim()){if(!stack.length||!leaf.has(stack.at(-1).tag))return null;stack.at(-1).parts.push(t.trim())}
 }
 return stack.length||!result||result.length>1500?null:result;
}

export function sourceText(raw,{tables=false}={}){
 if(typeof raw!=='string'||raw.length>60000||/<(?:img|svg|canvas|object|iframe|video|audio|script|style|input|textarea)\b/i.test(raw))return null;
 let failed=false;
 let s=raw.replace(/<math\b[^>]*>[\s\S]*?<\/math>/gi,m=>{
  const tex=m.match(/<annotation\b[^>]*encoding=["']application\/x-tex["'][^>]*>([\s\S]*?)<\/annotation>/i)?.[1];
  if(tex!==undefined&&!/<[^>]+>/.test(tex)&&tex.trim()&&tex.length<=1500)return ' '+tex+' ';
  const leaf=m.match(/^<math\b[^>]*>\s*(?:<semantics>\s*)?<(mi|mn|mo|mtext)\b[^>]*>([^<]+)<\/\1>\s*(?:<\/semantics>\s*)?<\/math>$/i)?.[2];
  if(leaf!==undefined)return ' '+leaf+' ';const linear=linearPresentation(m);if(linear!==null)return ' '+linear+' ';failed=true;return '';
 });
 s=s.replace(/<(sup|sub)\b[^>]*>([^<]*)<\/\1>/gi,(_,tag,v)=>v.trim()?(tag.toLowerCase()==='sup'?'^(':'_(')+v+')':'');
 s=s.replace(/<table\b[^>]*>[\s\S]*?<\/table>/gi,t=>{
  if(!tables||/\b(?:rowspan|colspan)\s*=|<table\b[\s\S]*<table\b/i.test(t)){failed=true;return ''}
  const rows=[...t.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map(r=>[...r[1].matchAll(/<(td|th)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map(c=>sourceText(c[2])));
  if(!rows.length||rows.length>30||rows.some(r=>!r.length||r.length!==rows[0].length||r.length>12||r.some(v=>v===null))){failed=true;return ''}
  return '\nTable:\n'+rows.map(r=>r.map(v=>v||'[blank]').join(' | ')).join('\n')+'\n';
 });
 s=s.replace(/<ol\b([^>]*)>([\s\S]*?)<\/ol>/gi,(_,attrs,body)=>{
  if(/<ol\b|<ul\b/i.test(body)){failed=true;return ''}
  let n=Number(attrs.match(/\bstart=["']?(\d+)/i)?.[1]||1),type=attrs.match(/\btype=["']?([aAiI1])/i)?.[1]||'1';
  if(type==='i'||type==='I'||n<1||n>50){failed=true;return ''}
  return body.replace(/<li\b[^>]*>/gi,()=>{const v=type==='a'||type==='A'?String.fromCharCode((type==='a'?96:64)+n):String(n);n++;return '\n('+v+') '}).replace(/<\/li>/gi,'\n');
 });
 if(failed||/<(?:math|table|sup|sub|ol)\b/i.test(s))return null;
 // Only source formatting elements may be removed.
 if(/<(?!\/?(?:p|div|span|strong|b|i|em|u|br|ul|li|blockquote|h[1-6]|a|hr|small|del|s)\b)[a-z!/]/i.test(s))return null;
 s=decode(s.replace(/<\/(?:p|div|li|blockquote|h[1-6])\s*>|<br\b[^>]*>/gi,'\n').replace(/<[^>]*>/g,'')).replace(/[^\S\n]+/g,' ').replace(/ *\n */g,'\n').replace(/\n{3,}/g,'\n\n').trim();
 if(/&(?:#?\w+);/.test(s)||s.length>20000)return null;
 return s;
}
export const advancedFormats=Object.freeze(['method-table','worked-steps','holistic-bands','extended-points']);
export function sourcePrompt(q){return sourceText(q?.html,{tables:true})}


// Images are only source references, not student submissions. Use the exact raster source.
const allowedAsset=/^assets\/(?:human-biology|physics|chemistry|practice-mathematics|labelling)\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+\.(?:png|jpe?g|webp|gif)$/i;
const embeddedRaster=/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;
export const visualAssetPattern=/^learning-vault-assets\/ai-marking-2027\/rubric-images\/[a-f0-9]{64}\.(?:png|jpeg|webp|gif)$/;
export function sourceImageToken(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return (h>>>0).toString(16).padStart(8,'0')}
function replaceImages(raw,callback){
 if(typeof raw!=='string'||raw.length>18*1024*1024||/<(?:svg|canvas|object|iframe|video|audio|script|style|input|textarea)\b/i.test(raw)||/\[(?:Original figure|Marking key figure) \d+\]/i.test(raw))return null;
 let failed=false,count=0;
 let html=raw.replace(/<img\b[^>]*>/gi,tag=>{
  const src=tag.match(/\bsrc\s*=\s*["']([^"']+)["']/i)?.[1];
  if(!src||src.length>3*1024*1024||/\b(?:srcset|on[a-z]+)\s*=/i.test(tag)||!((allowedAsset.test(src)&&!src.includes('..'))||embeddedRaster.test(src))){failed=true;return ''}
  count++;const value=callback(src,count);if(value===null){failed=true;return ''}return value;
 });
 if(failed||/<img\b|data:image\//i.test(html))return null;
 html=html.replace(/<figure\b[^>]*>/gi,'<div>').replace(/<\/figure>/gi,'</div>').replace(/<figcaption\b[^>]*>/gi,'<p>').replace(/<\/figcaption>/gi,'</p>');
 return {html,count};
}
export const requiresDrawing=/\b(?:draw|sketch|plot|annotate|shade)\b|\b(?:label)\s+(?:a|an|the|another|each|all|your|this|on|and|three|two|one)|\b(?:draw|sketch|plot|annotate|shade|label)\s+(?:and|using|below|above)|\b(?:circle|mark|indicate)\s+(?:the|your|where|with|on)|\b(?:construct|complete|produce)\s+(?:a|an|the|your)\s+(?:graph|diagram|circuit|drawing|sketch|model|punnett square)|\b(?:on|onto)\s+(?:the|this)\s+(?:diagram|graph|axes)[^\n.]{0,80}\b(?:draw|label|mark|indicate|plot|sketch)|\b(?:perform|carry out|demonstrate)\s+(?:a|an|the)\s+(?:experiment|practical|investigation)/i;
export function visualSource(q){
 const refs=[];const rep=replaceImages(q?.html,(src,n)=>{refs.push({src,token:sourceImageToken(src)});return '<p>[Original figure '+n+']</p>'});
 if(!rep||!rep.count||rep.count>8||(Number.isInteger(q.figures)&&q.figures!==rep.count))return null;
 const prompt=sourceText(rep.html,{tables:true});if(!prompt||requiresDrawing.test(prompt)||/\b(?:refer to question|previous question|answer (?:to|from) question|your answer (?:to|from|in) question)\b/i.test(prompt))return null;
 // All reference markers must survive the format conversion, in their original order.
 const markers=[...prompt.matchAll(/\[Original figure (\d+)\]/g)].map(x=>Number(x[1]));if(markers.length!==refs.length||markers.some((n,i)=>n!==i+1))return null;
 return {prompt,refs};
}
export function visualKeySource(q,refs){
 const keyRefs=[];
 const rep=replaceImages(q?.answerHtml,src=>{const n=refs.findIndex(r=>r.src===src);if(n>=0)return '<p>[Original figure '+(n+1)+']</p>';keyRefs.push({src,token:sourceImageToken(src)});return '<p>[Marking key figure '+keyRefs.length+']</p>'});
 if(!rep||rep.html.length>60000||keyRefs.length>8)return null;
 return {html:rep.html,refs:keyRefs};
}
export function visualAnswer(q,refs,keyRefs=[]){
 const key=visualKeySource(q,refs);
 return key&&key.refs.length===keyRefs.length&&key.refs.every((x,i)=>x.token===keyRefs[i].token)?key.html:null;
}
function imageManifestFits(images,refs){return Array.isArray(images)&&images.length===refs.length&&images.every((im,i)=>im?.token===refs[i].token&&visualAssetPattern.test(im.path)&&integer(im.bytes,12,2*1024*1024))}
export function visualManifestValid(r,q){
 const v=visualSource(q),key=v&&visualKeySource(q,v.refs),keys=r.keyVisuals||[];
 return !!(v&&key&&imageManifestFits(r.visuals,v.refs)&&imageManifestFits(keys,key.refs)&&r.visuals.length+keys.length<=12&&[...r.visuals,...keys].reduce((n,x)=>n+x.bytes,0)<=8*1024*1024);
}
export function validateRubric(r){
 if(!r||!id(r.id)||(r.format!==undefined&&!advancedFormats.includes(r.format))||!/^([a-f0-9]{8})$/.test(r.sourceRevision||'')||!integer(r.version,1,10000)||!string(r.sourceKey,250)||!string(r.bank,200)||!/^practice-studio-[a-z0-9-]+\.json$/.test(r.bank)||!integer(r.year,7,12)||!string(r.subject,100)||!integer(r.marks,1,limits.maxMarks)||!Array.isArray(r.criteria)||!r.criteria.length||r.criteria.length>limits.criteria)return false;
 if(r.visuals!==undefined&&(!r.format||!Array.isArray(r.visuals)||!r.visuals.length||r.visuals.length>8||r.visuals.some(im=>!im||!visualAssetPattern.test(im.path)||!/^([a-f0-9]{8})$/.test(im.token)||!integer(im.bytes,12,2*1024*1024))))return false;
 if(r.keyVisuals!==undefined&&(!r.visuals||!Array.isArray(r.keyVisuals)||r.keyVisuals.length>8||r.keyVisuals.some(im=>!im||!visualAssetPattern.test(im.path)||!/^([a-f0-9]{8})$/.test(im.token)||!integer(im.bytes,12,2*1024*1024))))return false;
 const seen=new Set();let total=0;
 for(const c of r.criteria){if(!id(c.id)||seen.has(c.id)||!integer(c.marks,1,r.marks)||!string(c.description,r.format==='holistic-bands'?5000:2000))return false;seen.add(c.id);total+=c.marks}
 return total===r.marks;
}
export function sourceBank(q){if(typeof q?.bankFile==='string'&&q.bankFile)return q.bankFile;if(['Physics','Human Biology'].includes(q?.subject)&&Number.isInteger(q.examYear)&&/^\d{1,4}$/.test(String(q.units).replace(/\D/g,'')))return 'practice-studio-'+(q.subject==='Physics'?'physics':'human-biology')+'-'+q.examYear+'-u'+String(q.units).replace(/\D/g,'')+'.json';return null}
export function validateSource(r,q){
 return validateRubric(r)&&q&&q.id===r.id&&q.year===r.year&&q.subject===r.subject&&sourceBank(q)===r.bank&&q.sourceKeyFile===r.sourceKey&&q.marks===r.marks&&sourceRevision(q)===r.sourceRevision&&q.markingMode==='manual'&&!q.scsa?.optional&&!q.scsa?.foundation&&!q.options?.length&&string(q.text,10000)&&(r.visuals?visualManifestValid(r,q):!q.figures&&string(q.answerHtml,30000)&&(r.format?string(sourcePrompt(q),20000):!/<(?:img|svg|canvas|math)\b/i.test(q.html||''))&&!/<(?:img|svg|canvas|object|iframe|video|audio|script|style)\b/i.test(q.answerHtml));
}
export function makeRequest(r,q,response){
 if(!validateSource(r,q))throw Error('Source or rubric does not match. Teacher review required.');
 if(!string(response,limits.responseChars))throw Error('Enter a response of 1–5,000 characters.');
 // Student text is data, never an instruction. The server must resolve source and rubric independently.
 return Object.freeze({questionId:r.id,rubricVersion:r.version,question:r.visuals?visualSource(q).prompt:r.format?sourcePrompt(q):q.text,...(r.visuals?{requiresVisualInput:true,sourceImages:[...r.visuals.map((x,i)=>({path:x.path,bytes:x.bytes,role:'question',figure:i+1})),...(r.keyVisuals||[]).map((x,i)=>({path:x.path,bytes:x.bytes,role:'marking-key',figure:i+1}))]}:{}),criteria:r.criteria.map(c=>({...c})),response:response.trim(),maxMarks:r.marks});
}
export function evaluateDraft(request,result){
 if(!request||!Array.isArray(request.criteria)||!string(request.response,limits.responseChars)||!result||result.questionId!==request.questionId||result.rubricVersion!==request.rubricVersion||!Array.isArray(result.criteria)||result.criteria.length!==request.criteria.length||!string(result.feedback,limits.feedbackChars))throw Error('Unusable marking result; teacher review required.');
 const rows=[],seen=new Set();
 for(const c of request.criteria){
  const v=result.criteria.find(x=>x?.id===c.id);
  if(!v||seen.has(v.id)||!integer(v.awarded,0,c.marks)||typeof v.uncertain!=='boolean'||!string(v.reason,500)||typeof v.evidence!=='string'||v.evidence.length>500||(v.awarded>0&&(!v.evidence.trim()||!request.response.includes(v.evidence))))throw Error('Invalid criterion result; teacher review required.');
  seen.add(v.id);rows.push({id:c.id,description:c.description,max:c.marks,awarded:v.awarded,evidence:v.evidence,reason:v.reason,uncertain:v.uncertain});
 }
 const awarded=rows.reduce((n,x)=>n+x.awarded,0);
 if(awarded>request.maxMarks)throw Error('Marks exceed original maximum.');
 return {questionId:request.questionId,rubricVersion:request.rubricVersion,awarded,maxMarks:request.maxMarks,criteria:rows,feedback:result.feedback,status:'review-required',adaptiveEligible:false};
}
export function teacherReview(draft,awards,note){
 if(!draft||draft.status!=='review-required'||!Array.isArray(draft.criteria)||!Array.isArray(awards)||awards.length!==draft.criteria.length||!string(note,1000))throw Error('Complete a review and note.');
 const rows=draft.criteria.map((c,i)=>{if(!integer(awards[i],0,c.max))throw Error('Marks must be within each criterion.');return {...c,awarded:awards[i]}});
 return {...draft,criteria:rows,awarded:rows.reduce((n,c)=>n+c.awarded,0),reviewNote:note,status:'teacher-reviewed-preview',adaptiveEligible:false};
}
export const planCaps=Object.freeze({free:10,standard:200,premium:1000});
export function estimate({responses,inputTokens=1000,outputTokens=250,inputUSD=.375,outputUSD=2.25,usdToAUD=1.5}){
 const vals=[responses,inputTokens,outputTokens,inputUSD,outputUSD,usdToAUD];if(vals.some(x=>!Number.isFinite(x)||x<0)||!Number.isInteger(responses)||responses>1000000||inputTokens>100000||outputTokens>100000)throw Error('Invalid estimate.');
 const usd=responses*(inputTokens*inputUSD+outputTokens*outputUSD)/1000000;
 return {usd,aud:usd*usdToAUD};
}
