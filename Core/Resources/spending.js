import {admitSpend} from './shared-spend.js';
import {cashCapacity} from './resources.js';
import {isLocked} from '../State/state.js';
/** Fresh balance immediately before synchronous purchases. No await between check and mutation.
 * All callers must quote the actual current cost and use synchronous Netscript purchase APIs. */
export function spendingLimit(cash,config,{remaining=Infinity,extraReserve=0,fraction=1}={}) {
 if(!Number.isFinite(cash)||cash<0||!(remaining>=0)||!Number.isFinite(extraReserve)||extraReserve<0||!Number.isFinite(fraction)||fraction<0||fraction>1)return 0;
 return Math.max(0,Math.min(remaining,(cash-Math.max(extraReserve,cashCapacity(cash,config).reserve))*fraction));
}
export function purchaseWithinPolicy(ns,config,cost,action,options={}) {
 if(ns.getHostname()!=='home'||!Number.isFinite(cost)||cost<=0)return {ok:false,reason:'invalid purchase'};
 if(isLocked(ns,'augmentation-lock')||isLocked(ns,'rep-booster-lock')||isLocked(ns,'xp-booster-lock'))return {ok:false,reason:'safety lock'};
 const cash=ns.getServerMoneyAvailable('home');
 const available=spendingLimit(cash,config,options);
 if(cost>available)return {ok:false,reason:'budget',available};
 const admission=admitSpend(ns,config,cost,Math.max(0,cash-Math.max(options.extraReserve??0,cashCapacity(cash,config).reserve)));
 if(!admission.ok)return admission;
 // Charge attempted purchases conservatively, even if the API rejects them.
 const result=action();
 if(result&&typeof result.then==='function')throw Error('Asynchronous purchases not supported');
 return {ok:true,result,available};
}
