// Strict HTTP boundary. No client-provided entitlement, source key, rubric or score.
import {makeMarkingService} from '../ai-marking-service.mjs';
const origin='https://science-vault.github.io';
export function makeBackendHandler({backend,reviews,manual=null,provider=null,live=false,writes=false}){
 const mark=live===true&&provider?makeMarkingService({enabled:true,...backend,...provider}):null;
 return async (req,res)=>{
  res.set('Cache-Control','no-store');res.set('Vary','Origin');
  const incoming=req.get('origin');if(incoming&&incoming!==origin)return res.status(403).json({error:'Origin not allowed.'});
  if(incoming===origin){res.set('Access-Control-Allow-Origin',origin);res.set('Access-Control-Allow-Headers','Authorization, Content-Type');res.set('Access-Control-Allow-Methods','POST, OPTIONS')}
  if(req.method==='OPTIONS')return res.status(204).send('');
  if(req.method!=='POST')return res.status(405).json({error:'POST required.'});
  if(!req.get('content-type')?.toLowerCase().startsWith('application/json')||!req.body||typeof req.body!=='object'||Array.isArray(req.body)||Buffer.byteLength(JSON.stringify(req.body),'utf8')>18000)return res.status(400).json({error:'Invalid request.'});
  const token=req.get('authorization')?.match(/^Bearer ([^\s]{1,10000})$/)?.[1];if(!token)return res.status(401).json({error:'Authentication required.'});
  const action=req.body.action,keys={status:['action'],mark:['action','questionId','response','requestId'],approve:['action','questionId','criteria','note','checks','expectedVersion'],publish:['action','attemptId'],submit:['action','classCode','questionId','requestId','response'],queue:['action','classCode'],finalize:['action','classCode','attemptId','awards','feedback','reviewNote'],feedback:['action','attemptId']}[action];
  if(!Array.isArray(keys)||Object.keys(req.body).some(k=>!keys.includes(k)))return res.status(400).json({error:'Unsupported request fields.'});
  try{
   if(action==='status')return res.status(200).json({...await backend.status(token),liveConfigured:!!mark,permanentWritesConfigured:writes===true});
   if(action==='mark'){if(!mark)return res.status(503).json({error:'Live AI marking disabled.'});const {questionId,response,requestId}=req.body;return res.status(200).json(await mark({token,questionId,response,requestId}))}
   if(writes!==true)return res.status(503).json({error:'Permanent review writes disabled.'});
   if(action==='approve')return res.status(200).json(await reviews.approve({...req.body,token}));
   if(action==='publish')return res.status(200).json(await reviews.publish({token,attemptId:req.body.attemptId}));
   if(manual&&['submit','queue','finalize','feedback'].includes(action))return res.status(200).json(await manual[action==='feedback'?'feedbackFor':action]({...req.body,token}));
   return res.status(503).json({error:'Manual review unavailable.'});
  }catch{return res.status(403).json({error:'Request could not be authorized or completed. No new result is available.'})}
 };
}
