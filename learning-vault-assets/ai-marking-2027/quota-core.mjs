// Integer micro-USD accounting: 1 USD = 1,000,000 micros. Pure reference logic.
// Browser simulations are never trusted entitlements, billing records or permissions.
import {planCaps} from './core.mjs';
export const defaultQuotaPolicy=Object.freeze({enabled:false,siteMonthlyMicros:0,maxRequestMicros:0,maxPendingPerLearner:1});
export const plans=planCaps;
const int=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const id=(s,min=1,max=150)=>typeof s==='string'&&s.length>=min&&s.length<=max&&/^[-A-Za-z0-9_]+$/.test(s);
export const usd=micros=>micros/1000000;
export function utcMonth(now){if(!int(now,1,8640000000000000))throw Error('Invalid accounting time.');return new Date(now).toISOString().slice(0,7)}
export function quotaPolicy(p={}){
 const v={...defaultQuotaPolicy,...p};
 if(typeof v.enabled!=='boolean'||!int(v.siteMonthlyMicros,0,1e12)||!int(v.maxRequestMicros,0,1e9)||!int(v.maxPendingPerLearner,1,10)||v.maxRequestMicros>v.siteMonthlyMicros)throw Error('Invalid quota policy.');
 return v;
}
export function validEntitlement(e,uid,at){
 return !!(e&&e.uid===uid&&id(uid)&&e.source==='server'&&e.status==='active'&&Object.hasOwn(plans,e.plan)&&id(e.version)&&int(e.validUntil,1,Number.MAX_SAFE_INTEGER)&&e.validUntil>at)
}
export function validQuote(q){return !!(q&&id(q.model,1,100)&&id(q.pricingVersion,1,100)&&int(q.maxOutputTokens,1,100000)&&int(q.maxCostMicros,1,1e9))}
export function emptyLedger(){return {version:1,halted:false,entries:[]}}
function ensureLedger(l){if(l?.version!==1||!Array.isArray(l.entries)||typeof l.halted!=='boolean')throw Error('Invalid usage ledger.');return l}
export function usageSummary(ledger,uid,now,plan,policy=defaultQuotaPolicy){
 ensureLedger(ledger);const month=utcMonth(now),p=quotaPolicy(policy),monthly=ledger.entries.filter(e=>e.month===month),mine=monthly.filter(e=>e.uid===uid),sum=(rows,fn)=>rows.reduce((n,e)=>n+fn(e),0);
 const charged=sum(monthly,e=>e.status==='settled'?e.chargedMicros:0),reserved=sum(monthly,e=>e.status==='reserved'?e.maxCostMicros:0);
 const cap=Object.hasOwn(plans,plan)?plans[plan]:0;
 return {month,plan,allowance:cap,used:mine.length,remaining:Math.max(0,cap-mine.length),pending:ledger.entries.filter(e=>e.uid===uid&&e.status==='reserved').length,successful:mine.filter(e=>e.status==='settled'&&e.outcome==='review-required').length,failed:mine.filter(e=>e.status==='settled'&&e.outcome!=='review-required').length,siteRequests:monthly.length,siteChargedMicros:charged,siteReservedMicros:reserved,siteRemainingMicros:Math.max(0,p.siteMonthlyMicros-charged-reserved),halted:ledger.halted,enabled:p.enabled};
}
export function reserveUsage(ledger,{uid,requestId,questionId,entitlement,quote,now,policy}={}){
 ensureLedger(ledger);const p=quotaPolicy(policy),deny=reason=>({ledger,value:{allowed:false,reason}});
 if(!p.enabled||!p.siteMonthlyMicros||!p.maxRequestMicros||ledger.halted)return deny('disabled-or-halted');
 if(!id(uid)||!id(requestId,16,100)||!id(questionId)||!validEntitlement(entitlement,uid,now)||!validQuote(quote))return deny('invalid-entitlement-or-request');
 if(ledger.entries.some(e=>e.uid===uid&&e.requestId===requestId))return deny('duplicate-request');
 const s=usageSummary(ledger,uid,now,entitlement.plan,p);
 if(s.remaining<1)return deny('monthly-allowance');
 if(s.pending>=p.maxPendingPerLearner)return deny('pending-request');
 if(quote.maxCostMicros>p.maxRequestMicros||quote.maxCostMicros>s.siteRemainingMicros)return deny('spending-limit');
 const reservationId=uid+':'+requestId,entry={id:reservationId,uid,requestId,questionId,month:s.month,plan:entitlement.plan,entitlementVersion:entitlement.version,model:quote.model,pricingVersion:quote.pricingVersion,maxOutputTokens:quote.maxOutputTokens,maxCostMicros:quote.maxCostMicros,createdMs:now,status:'reserved'};
 return {ledger:{...ledger,entries:[...ledger.entries,entry]},value:{allowed:true,id:reservationId,month:s.month,maxCostMicros:entry.maxCostMicros}};
}
export function settleUsage(ledger,{reservationId,outcome,actualCostMicros,now}={}){
 ensureLedger(ledger);if(!['review-required','review-required-error','provider-error'].includes(outcome)||!int(now,1,8640000000000000)||actualCostMicros!==null&&!int(actualCostMicros,0,1e12))throw Error('Invalid settlement.');
 const entry=ledger.entries.find(e=>e.id===reservationId);if(!entry)throw Error('Unknown reservation.');if(now<entry.createdMs)throw Error('Settlement precedes reservation.');
 if(entry.status==='settled'){if(entry.outcome!==outcome||entry.actualCostMicros!==actualCostMicros)throw Error('Conflicting settlement.');return {ledger,value:{status:'already-settled',halted:ledger.halted,chargedMicros:entry.chargedMicros}}}
 // On ambiguous provider failure, conservatively account for the full reservation.
 const chargedMicros=actualCostMicros===null?entry.maxCostMicros:actualCostMicros,halted=ledger.halted||chargedMicros>entry.maxCostMicros;
 const next={...entry,status:'settled',outcome,actualCostMicros,chargedMicros,settledMs:now};
 return {ledger:{...ledger,halted,entries:ledger.entries.map(e=>e.id===reservationId?next:e)},value:{status:'settled',halted,chargedMicros}};
}
