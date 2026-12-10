import test from 'node:test';
import assert from 'node:assert/strict';
import {runIncomeCollector} from '../../Core/Telemetry/income-collector.js';
import {TELEMETRY_SCRIPT,telemetryAcceptance} from '../../Core/Telemetry/policy.js';
import {loadIncomeHistory,INCOME_HISTORY_KEY} from '../../Core/UI/income-history.js';
import {writeState,statePath} from '../../Core/State/state.js';
const sup={filename:'Core/Supervisor/supervisor.js',pid:1,threads:1,args:['--managed']},own={filename:TELEMETRY_SCRIPT,pid:2,threads:1,args:['--managed']};
test('managed collector checkpoints without Dashboard, stops on owner loss and restores same epoch',async()=>{
 let now=100000,epoch={currentNode:4,lastNodeReset:10,lastAugReset:20},ps=[sup,own],writes=0;
 const files=new Map(),ns={pid:2,args:['--managed'],getHostname:()=> 'home',getResetInfo:()=>epoch,ps:()=>ps,fileExists:p=>files.has(p),read:p=>files.get(p),write:async(p,s)=>{files.set(p,s);if(p===statePath(INCOME_HISTORY_KEY))writes++;},disableLog(){},print(){},sleep:async ms=>{now+=ms;if(now>=135000)ps=[own];}};
 await writeState(ns,'system-profile',{enabled:{hacking:true},stockArgs:[]});
 await runIncomeCollector(ns,{clock:()=>now,observe:()=>({time:now,reset:20,cash:100000-now,source:{hacking:now},stock:null})});
 assert.equal(writes,1);
 const restored=loadIncomeHistory(ns,now);
 assert.equal(restored.status,'restored');assert.equal(restored.rows.length,7);assert.equal(restored.rows.at(-1).cashSample,-1000);
 assert.equal(telemetryAcceptance(restored,[sup,own],now,{max:256,ram:7}).status,'PASS');
 assert.equal(telemetryAcceptance(restored,[own],now).observation,'SUPERVISOR UNVERIFIED');
 epoch={...epoch,lastAugReset:21};assert.equal(loadIncomeHistory(ns,now).rows.length,0);
});
test('optional telemetry evidence distinguishes floor, stale, conflicts and corruption',()=>{
 const ready={status:'restored',rows:[{time:1000,cash:-10}]};
 assert.equal(telemetryAcceptance(ready,[sup],1000,{max:64}).reason,'below 128 GB admission floor');
 assert.equal(telemetryAcceptance(ready,[sup],1000,{max:256,waiting:['telemetry']}).status,'PENDING');
 assert.equal(telemetryAcceptance(ready,[sup,own],70000).status,'WARN');
 assert.equal(telemetryAcceptance(ready,[sup,own,{...own,pid:3}],1000).status,'FAIL');
 assert.equal(telemetryAcceptance({status:'blocked',rows:[]},[],1000).status,'FAIL');
});
