import test from 'node:test';
import assert from 'node:assert/strict';
import {encodeIncomeHistory,decodeIncomeHistory,loadIncomeHistory,saveIncomeHistory,resumeIncomeHistory,INCOME_HISTORY_KEY} from '../../Core/UI/income-history.js';
import {INCOME_HISTORY_MS,chartSeries} from '../../Core/UI/presentation.js';
import {statePath} from '../../Core/State/state.js';
function fixture(){const files=new Map();let epoch={currentNode:4,lastNodeReset:1,lastAugReset:2};return {files,setEpoch:e=>epoch=e,ns:{getHostname:()=> 'home',getResetInfo:()=>epoch,fileExists:p=>files.has(p),read:p=>files.get(p),write:async(p,s)=>{files.set(p,s);}}};}
test('compact checkpoint preserves signed data, nulls and six-hour bound',()=>{
 const now=INCOME_HISTORY_MS+100;
 const rows=[{time:1,cash:5},{time:100,cash:-4,cashSample:-9},{time:now,cash:7}];
 const decoded=decodeIncomeHistory(encodeIncomeHistory(rows,now),now);
 assert.deepEqual(decoded.map(r=>[r.time,r.cash,r.cashSample]),[[100,-4,-9],[now,7,null]]);
});
test('saved history restores only in same epoch; stale data not mixed',async()=>{
 const {ns,setEpoch}=fixture();const now=1000;
 const state=loadIncomeHistory(ns,now);assert.equal(state.status,'ready');
 assert.equal(await saveIncomeHistory(ns,[{time:900,cash:-8}],state.epoch,now),true);
 const loaded=loadIncomeHistory(ns,now+100);assert.equal(loaded.status,'restored');assert.equal(loaded.rows[0].cash,-8);
 setEpoch({currentNode:4,lastNodeReset:1,lastAugReset:3});assert.equal(loadIncomeHistory(ns,now+100).rows.length,0);
 assert.equal(await saveIncomeHistory(ns,loaded.rows,state.epoch,now+100),false);
});
test('malformed payload is blocked and never overwritten',async()=>{
 const {ns,files}=fixture();const old=loadIncomeHistory(ns,1000);
 const path=statePath(INCOME_HISTORY_KEY);files.set(path,'invalid');
 assert.equal(loadIncomeHistory(ns,1000).status,'blocked');
 assert.equal(await saveIncomeHistory(ns,[{time:900,cash:1}],old.epoch,1000),false);assert.equal(files.get(path),'invalid');
 assert.throws(()=>decodeIncomeHistory({schema:1,rows:[[1,2]]},1000),/row/);
});
test('reopen inserts a missing sample even when sessions are close together',()=>{
 const rows=resumeIncomeHistory([{time:1000,cash:-5}],2000);
 const m=chartSeries([...rows,{time:3000,cash:8}],'cash');
 assert.equal(m.segments.length,2);assert.equal(m.low,-5);
});
