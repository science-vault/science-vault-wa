export const permitted=s=>!!(s?.ready&&!s.error&&s.user?.uid&&(s.admin===true&&s.user.emailVerified===true||s.member?.status==='active'&&s.member.registrationVersion===2&&['student','teacher'].includes(s.member.role)&&(s.member.role!=='teacher'||s.user.emailVerified===true)&&s.member.permissions?.['study-guides.html']!==false&&s.member.permissions?.['topic-hub.html']!==false));
export const safeFile=f=>typeof f==='string'&&/^y(7|8|9|10|11|12)-[a-z0-9-]+\.json$/.test(f);
export const norm=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'');
export function selectGuides(guides,query='',strand=''){const q=norm(query).trim().split(/\s+/).filter(Boolean);return guides.filter(g=>(!strand||g.strand===strand)&&q.every(t=>norm(g.topic+' '+g.strand+' '+g.lessons.map(l=>l.title).join(' ')).includes(t)))}
export function resolveGuide(guides,id,lesson){return guides.find(g=>g.id===id)||guides.find(g=>g.lessons.some(l=>l.id===lesson))||null}
export function route({year,course,guide='',lesson=''}){const params=new URLSearchParams();if(year)params.set('year',year);if(course)params.set('course',course);if(guide)params.set('guide',guide);else if(lesson)params.set('lesson',lesson);return 'study-guides.html'+(params.size?'?'+params:'')}
export function lessonRoute(g,l){return 'topic-hub.html?'+new URLSearchParams({course:g.course,year:g.year,unit:'All strands',topic:l.id})}
export function getRequest(search){const u=new URLSearchParams(search);return {year:Number(u.get('year'))||0,course:u.get('course')||'',guide:u.get('guide')||'',lesson:u.get('lesson')||''}}
