import {readState,writeState} from '../State/state.js';
import {ADVICE_KEY,factionRows,suggestedWork} from './faction-advice.js';
export async function publishAdvice(ns,input,{notify=true,manualBackdoor=true,manualJoin=true,manualWork=manualJoin}={}){
 const rows=factionRows(input),work=suggestedWork(rows);
 await writeState(ns,ADVICE_KEY,{at:Date.now(),rows,work});
 if(!notify)return rows;
 const old=readState(ns,'faction-notice'),seen=old.status==='active'?old.data?.seen:[];
 if(!['active','missing','stale'].includes(old.status)||!Array.isArray(seen)||seen.some(x=>typeof x!=='string'))return rows;
 const ready=rows.filter(r=>r.action&&(r.status==='READY'?manualBackdoor:manualJoin));
 const fresh=ready.filter(r=>!seen.includes(r.faction+':'+r.status));
 const workTag='work:'+work;
 const showWork=Boolean(work)&&manualWork&&!seen.includes(workTag);
 if(!fresh.length&&!showWork)return rows;
 await writeState(ns,'faction-notice',{seen:[...seen,...fresh.map(r=>r.faction+':'+r.status),...(showWork?[workTag]:[])]});
 const message=['BAF | Faction progression',...fresh.map(r=>r.action),...(showWork?[work]:[])].join('\n');
 ns.alert(message);ns.tprint(message);
 return rows;
}
