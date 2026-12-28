// Server-only transaction adapter CONTRACT. No deployed database or billing integration.
// transact must atomically read current policy, current entitlement and ledger, apply the
// callback and commit the returned ledger. Production should use indexed durable documents
// and transactional counters; the array reference ledger is only for tests/simulation.
import {reserveUsage,settleUsage,validEntitlement} from '../learning-vault-assets/ai-marking-2027/quota-core.mjs';
export function makeQuotaAdapter({transact,now=Date.now}={}){
 if(typeof transact!=='function'||typeof now!=='function')throw Error('Atomic usage transaction required.');
 return {
  reserve:async request=>transact({kind:'reserve',uid:request.uid},({ledger,policy,entitlement})=>{
   const at=now();
   if(!validEntitlement(entitlement,request.uid,at)||entitlement.version!==request.entitlementVersion||entitlement.plan!==request.plan)return {ledger,value:{allowed:false,reason:'entitlement-changed'}};
   return reserveUsage(ledger,{uid:request.uid,requestId:request.requestId,questionId:request.questionId,quote:request.quote,entitlement,policy,now:at});
  }),
  settle:async request=>transact({kind:'settle',reservationId:request.reservationId},({ledger})=>settleUsage(ledger,{reservationId:request.reservationId,outcome:request.status,actualCostMicros:request.actualCostMicros,now:now()}))
 };
}
