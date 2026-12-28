// Pure criterion moderation. Neither preview nor manual grading calls an AI provider.
const text=(s,max)=>typeof s==='string'&&s.trim().length>0&&s.length<=max;
export function markCriteria(criteria,awards,feedback,reviewNote){
 if(!Array.isArray(criteria)||!criteria.length||criteria.length>20||!Array.isArray(awards)||awards.length!==criteria.length||!text(feedback,1000)||!text(reviewNote,1000))throw Error('Complete every criterion, feedback and review note.');
 const seen=new Set(),rows=criteria.map(c=>{
  if(typeof c?.id!=='string'||!c.id||seen.has(c.id)||!Number.isInteger(c.marks)||c.marks<1||c.marks>20)throw Error('Invalid rubric.');seen.add(c.id);
  const v=awards.find(a=>a?.id===c.id);if(!v||!Number.isInteger(v.awarded)||v.awarded<0||v.awarded>c.marks)throw Error('Enter valid whole marks for each criterion.');
  return {id:c.id,awarded:v.awarded,uncertain:false};
 });
 const maxMarks=criteria.reduce((n,c)=>n+c.marks,0);if(maxMarks>20)throw Error('Invalid rubric total.');
 return {criteria:rows,awarded:rows.reduce((n,c)=>n+c.awarded,0),maxMarks,feedback:feedback.trim(),reviewNote:reviewNote.trim()};
}
export function decision(attempt,awards,feedback,reviewNote,now=Date.now()){
 if(attempt?.status!=='pending-review'||!Number.isSafeInteger(now)||now<attempt.submittedMs)throw Error('Only a pending response can be reviewed.');
 const m=markCriteria(attempt.rubric,awards,feedback,reviewNote);
 return {...m,status:'sample-reviewed',completedMs:now,mode:'simulation',adaptiveEligible:false};
}
export function sampleQueue(now=Date.now()){
 const motion=[{id:'force',description:'Identifies a net force as the cause of acceleration.',marks:1},{id:'mass',description:'Explains that a larger mass has smaller acceleration for the same net force.',marks:1},{id:'relation',description:'Uses the relationship F = ma correctly.',marks:1}];
 const ecology=[{id:'biotic',description:'Identifies two living factors.',marks:1},{id:'abiotic',description:'Identifies two non-living factors.',marks:1}];
 const solution=[{id:'particles',description:'Explains greater particle kinetic energy.',marks:1},{id:'collision',description:'Explains increased frequency of effective collisions.',marks:1},{id:'activation',description:'Explains a larger proportion of collisions exceeds activation energy.',marks:1}];
 return [
 {id:'sample-01',learner:'Example learner A',course:'Physics ATAR',year:11,question:'Two trolleys experience the same net force. Explain why the trolley with more mass has a smaller acceleration.',response:'The bigger trolley has more mass so it accelerates less. F = ma.',rubric:motion,suggestion:[0,1,1],suggestionNote:'Example suggestion: the role of the net force is not explicitly stated.',status:'pending-review',submittedMs:now-3600000},
 {id:'sample-02',learner:'Example learner B',course:'Science',year:10,question:'Give two biotic and two abiotic factors in a pond.',response:'Algae, frogs, temperature and sunlight.',rubric:ecology,suggestion:[1,1],suggestionNote:'Example suggestion: both sets of examples are present.',status:'pending-review',submittedMs:now-7200000},
 {id:'sample-03',learner:'Example learner C',course:'Chemistry ATAR',year:11,question:'Explain why increasing temperature can increase the rate of a chemical reaction.',response:'Particles move faster and collide more often.',rubric:solution,suggestion:null,suggestionNote:'Manual marking only.',status:'pending-review',submittedMs:now-10800000}
 ];
}
