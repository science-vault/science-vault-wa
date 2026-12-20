export const TERM_DATES=[['2027-02-01','2027-04-09'],['2027-04-27','2027-07-02'],['2027-07-19','2027-09-24'],['2027-10-11','2027-12-16']];
export const HOLIDAYS=['2027-01-01','2027-01-26','2027-03-01','2027-03-26','2027-03-28','2027-03-29','2027-04-25','2027-04-26','2027-06-07','2027-09-27','2027-12-25','2027-12-26','2027-12-27','2027-12-28'];
const parse=s=>new Date(s+'T12:00:00Z'),iso=d=>d.toISOString().slice(0,10),day=86400000;
export const validDate=s=>typeof s==='string'&&/^2027-\d{2}-\d{2}$/.test(s)&&!isNaN(parse(s))&&iso(parse(s))===s;
export function formatDate(s,options={day:'numeric',month:'short'}){return parse(s).toLocaleDateString('en-AU',{...options,timeZone:'UTC'})}
export function validate(settings){
 const {terms,days,exclusions,minutes}=settings;
 if(!days.length||days.some(d=>d<1||d>5))throw Error('Select at least one teaching day.');
 if(!Number.isInteger(minutes)||minutes<20||minutes>180)throw Error('Lesson duration must be 20–180 minutes.');
 for(let i=0;i<4;i++){const [s,e]=terms[i];if(!validDate(s)||!validDate(e)||s>e)throw Error('Check the dates for Term '+(i+1)+'.');if(i&&s<=terms[i-1][1])throw Error('Term dates must not overlap.');}
 if(exclusions.some(d=>!validDate(d)))throw Error('Enter school closure dates in YYYY-MM-DD format for 2027.');
}
export function buildPlan(source,settings,assessments,sequence=[]){
 validate(settings);
 const excluded=new Set([...HOLIDAYS,...settings.exclusions]),selected=new Set(settings.days);
 const ordered=sequence.length?sequence.flatMap(strand=>source.filter(row=>row[2]===strand)):source;
 if(ordered.length!==source.length)throw Error('The strand order does not include every lesson.');
 const byDate=new Map();for(const task of assessments){if(!byDate.has(task.date))byDate.set(task.date,[]);byDate.get(task.date).push(task)}
 let cursor=0,reserved=0,rows=[],slotDates=new Set();
 for(let t=0;t<settings.terms.length;t++){const [start,end]=settings.terms[t],first=parse(start),monday=new Date(first.valueOf()-((first.getUTCDay()+6)%7)*day);for(let d=first;iso(d)<=end;d=new Date(d.valueOf()+day)){
 const date=iso(d);if(!selected.has(d.getUTCDay())||excluded.has(date))continue;const week=Math.floor((d-monday)/(7*day))+1;slotDates.add(date);let tasks=byDate.get(date)||[],reserve=tasks.some(a=>a.reserve),lesson=null;if(reserve){reserved++}else if(cursor<ordered.length){lesson=ordered[cursor++]}rows.push({date,term:t+1,week,lesson,tasks,reserve})}}
 const offSchedule=assessments.filter(a=>!slotDates.has(a.date));
 return {rows,scheduled:cursor,reserved,unscheduled:ordered.slice(cursor),offSchedule,sourceCount:source.length,flexible:rows.length-cursor-reserved};
}
export function csvLine(values){return values.map(v=>{let s=String(v??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}).join(',')}
export const csv=rows=>'\ufeff'+rows.map(csvLine).join('\r\n');
const xml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const p=(s,bold=false,size=22)=>'<w:p><w:r><w:rPr>'+(bold?'<w:b/>':'')+'<w:sz w:val="'+size+'"/></w:rPr><w:t xml:space="preserve">'+xml(s)+'</w:t></w:r></w:p>';
const cell=(s,bold=false)=>'<w:tc><w:tcPr><w:tcW w:w="0" w:type="auto"/>'+(bold?'<w:shd w:fill="E5EFE4"/>':'')+'</w:tcPr>'+p(s,bold,19)+'</w:tc>';
const row=(a,bold=false)=>'<w:tr><w:trPr><w:cantSplit/>'+(bold?'<w:tblHeader/>':'')+'</w:trPr>'+a.map(v=>cell(v,bold)).join('')+'</w:tr>';
const table=rows=>'<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblBorders><w:top w:val="single" w:sz="4" w:color="C4D1CA"/><w:left w:val="single" w:sz="4" w:color="C4D1CA"/><w:bottom w:val="single" w:sz="4" w:color="C4D1CA"/><w:right w:val="single" w:sz="4" w:color="C4D1CA"/><w:insideH w:val="single" w:sz="4" w:color="C4D1CA"/><w:insideV w:val="single" w:sz="4" w:color="C4D1CA"/></w:tblBorders></w:tblPr>'+rows.map((a,i)=>row(a,i===0)).join('')+'</w:tbl>';
const encoder=new TextEncoder();
function crc32(a){let c=0xffffffff;for(const b of a){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^0xffffffff)>>>0}
function zip(entries){let segments=[],central=[],offset=0;const make=(len,fn)=>{let a=new Uint8Array(len),v=new DataView(a.buffer);fn(v);return a};for(const [file,content] of entries){let n=encoder.encode(file),b=encoder.encode(content),crc=crc32(b),h=make(30,v=>{v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint32(14,crc,true);v.setUint32(18,b.length,true);v.setUint32(22,b.length,true);v.setUint16(26,n.length,true)});segments.push(h,n,b);const c=make(46,v=>{v.setUint32(0,0x02014b50,true);v.setUint16(4,20,true);v.setUint16(6,20,true);v.setUint16(8,0x800,true);v.setUint32(16,crc,true);v.setUint32(20,b.length,true);v.setUint32(24,b.length,true);v.setUint16(28,n.length,true);v.setUint32(42,offset,true)});central.push(c,n);offset+=h.length+n.length+b.length}let centralSize=central.reduce((n,b)=>n+b.length,0),end=make(22,v=>{v.setUint32(0,0x06054b50,true);v.setUint16(8,entries.length,true);v.setUint16(10,entries.length,true);v.setUint32(12,centralSize,true);v.setUint32(16,offset,true)});return new Blob([...segments,...central,end],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})}
export function makeWord(title,plan,assessments,settings){
 let body=p('Learning Vault WA',true,32)+p(title,true,28)+p('2027 teaching program · '+settings.minutes+' minutes per lesson · '+settings.days.length+' scheduled teaching days per week')+p('Planning draft: verify SCSA coverage, school-specific dates and assessment requirements before use.');
 for(let t=1;t<=4;t++){const rows=plan.rows.filter(r=>r.term===t);if(!rows.length)continue;body+=p('Term '+t,true,26);let data=[['Week','Date','Lesson / activity','Strand']];for(const r of rows)data.push([r.week,formatDate(r.date),r.reserve?r.tasks.map(a=>a.title).join('; '):r.lesson?r.lesson[1]+(r.tasks.length?' · Due: '+r.tasks.map(a=>a.title).join('; '):''):'Revision / catch-up / extension',r.lesson?r.lesson[2]:'']);body+=table(data)}
 body+=p('Assessment outline',true,26);body+=table([['Date','Task','Type','Weight (%)'],...assessments.map(a=>[a.date,a.title,a.type,a.weight])]);body+=p('Total assessment weighting: '+assessments.reduce((n,a)=>n+Number(a.weight||0),0).toFixed(1)+'%.');
 if(plan.unscheduled.length){body+=p('Unscheduled lessons ('+plan.unscheduled.length+')',true,26);body+=p('These catalogue lessons could not be allocated to the selected teaching dates. Review your teaching frequency, timetable and sequence.');body+=table([['Lesson','Strand'],...plan.unscheduled.map(r=>[r[1],r[2]])])}
 const doc='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+body+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="900" w:right="900" w:bottom="900" w:left="900"/></w:sectPr></w:body></w:document>';
 return zip([['[Content_Types].xml','<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],['_rels/.rels','<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],['word/document.xml',doc]]);
}
