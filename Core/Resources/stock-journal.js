import {readState,writeState} from '../State/state.js';
import {validPosition} from './stock-exposure.js';
// A single bounded, reset-scoped intent. Never replay a pending trade.
export const STOCK_INTENT_KEY='stock-live-intent';
const valid=d=>!!d&&typeof d.token==='string'&&/^\d+-\d+-\d+$/.test(d.token)&&typeof d.symbol==='string'&&d.symbol.length>0&&['buy','sell'].includes(d.side)&&Number.isSafeInteger(d.shares)&&d.shares>0&&validPosition(d.before)&&Number.isFinite(d.at)&&d.at>=0&&['pending','resolved','acknowledged'].includes(d.status)&&(d.side==='sell'?d.shares<=d.before[0]:Number.isSafeInteger(d.before[0]+d.shares));
export function stockIntent(ns){
 const r=readState(ns,STOCK_INTENT_KEY);
 if(r.status==='missing'||r.status==='stale')return {status:'ready'};
 if(r.status!=='active'||!valid(r.data))return {status:'unknown'};
 return {status:r.data.status==='pending'?'pending':'ready',data:r.data};
}
export async function journalStockTrade(ns,intent,permitted,action){
 if(!valid({...intent,status:'pending'})||stockIntent(ns).status!=='ready'||!permitted())throw Error('Stock journal not ready');
 await writeState(ns,STOCK_INTENT_KEY,{...intent,status:'pending'});
 const saved=stockIntent(ns);
 if(saved.status!=='pending'||saved.data.token!==intent.token)throw Error('Stock intent write unverified');
 // The callback is synchronous and must recheck live permissions, positions,
 // order book and applicable cash/quote constraints after the awaited write.
 const price=permitted()?action():null;
 if(price!==null&&(!Number.isFinite(price)||price<=0))throw Error('Stock result unverified; intent retained');
 const after=stockIntent(ns);
 if(after.status!=='pending'||after.data.token!==intent.token)throw Error('Stock intent changed during execution');
 await writeState(ns,STOCK_INTENT_KEY,{...intent,status:'resolved',price});
 if(stockIntent(ns).status!=='ready'||stockIntent(ns).data?.token!==intent.token)throw Error('Stock resolution unverified');
 return price;
}
// Explicit acknowledgement is not a replay or a claim of confirmed execution.
export async function acknowledgeStockIntent(ns,token,position,permitted){
 const pending=stockIntent(ns);
 if(pending.status!=='pending'||pending.data.token!==token||!validPosition(position)||!permitted())return false;
 await writeState(ns,STOCK_INTENT_KEY,{...pending.data,status:'acknowledged',observedPosition:position,acknowledgedAt:Date.now()});
 const after=stockIntent(ns);return after.status==='ready'&&after.data?.token===token;
}
