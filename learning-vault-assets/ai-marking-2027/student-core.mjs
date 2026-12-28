import {canOpenPage} from '../../access-policy.mjs';
import {canStudy} from '../../registration-options.mjs';
import {validateSource,validateRubric,sourceText,sourcePrompt,visualSource,visualAnswer,requiresDrawing} from './core.mjs';
export const allowed=state=>canOpenPage(state,{id:'written-practice.html'});
export function eligible(r){return ['curated','extracted'].includes(r?.kind)&&r.approval==='draft-review-required'&&validateRubric(r)}
export function available(catalogue,state){return allowed(state)&&Array.isArray(catalogue?.records)?catalogue.records.filter(r=>eligible(r)&&canStudy(state.member,r.subject,r.year,state.admin===true)):[]}
export function questionContent(r,q){
 if(!eligible(r)||!validateSource(r,q))throw Error('Source question or draft marking guide changed.');
 const prompt=r.visuals?visualSource(q).prompt:r.format?sourcePrompt(q):q.text;
 if(!prompt||requiresDrawing.test(prompt))throw Error('This question requires a drawing or unsupported response.');
 const raw=r.visuals?visualAnswer(q,visualSource(q).refs,r.keyVisuals||[]):q.answerHtml;
 const guide=sourceText(raw,{tables:true});if(!guide)throw Error('The original answer guide cannot be displayed safely.');
 return {prompt,guide}
}
export function selfReview(r,q,response,assetsReady){
 if(typeof response!=='string'||!response.trim()||response.length>5000)throw Error('Enter a response between 1 and 5,000 characters.');
 if(assetsReady!==true)throw Error('Wait for all question figures to load.');
 const {guide}=questionContent(r,q);return {guide,criteria:r.criteria,adaptiveEligible:false,score:null,status:'self-review-only'};
}
