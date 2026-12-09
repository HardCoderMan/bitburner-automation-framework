import test from 'node:test';
import assert from 'node:assert/strict';
import {investmentEvent,persistInvestments,readInvestments,INVESTMENT_LIMIT,hacknetEvent} from '../../Core/Logger/investments.js';
import {processLogKey,logSources,logLines,selectedLogs} from '../../Core/UI/log-model.js';
function mock(){const files=new Map();let epoch=1;return {files,advance:()=>epoch++,getHostname:()=> 'home',getResetInfo:()=>({currentNode:1,lastNodeReset:0,lastAugReset:epoch}),fileExists:p=>files.has(p),read:p=>files.get(p),write:async(p,v)=>files.set(p,v)};}
test('investment journals bound per writer and reset scope; no fabricated spend',async()=>{
 const ns=mock(),row=investmentEvent('CLOUD','upgrade','cloud-worker-0',100,8,16,10);
 assert.equal(investmentEvent('CLOUD','buy','x',-1),null);
 await persistInvestments(ns,'investment-cloud-manager',Array.from({length:250},(_,i)=>({...row,at:i})));
 await persistInvestments(ns,'investment-cloud-seed',[row]);
 assert.equal(readInvestments(ns).length,INVESTMENT_LIMIT+1);
 assert.equal(readInvestments(ns)[0].at,249);ns.advance();assert.deepEqual(readInvestments(ns),[]);
});
test('telemetry failures never retry a committed purchase',async()=>{const ns=mock();ns.write=async()=>{throw Error('disk');};assert.equal(await persistInvestments(ns,'investment-cloud-manager',[investmentEvent('CLOUD','buy','x',1)]),false);});
test('selected process uses full identity, not only PID and preserves recent logs',()=>{
 const p={host:'home',pid:3,filename:'x.js',args:[1]},q={...p,args:[2]},recent=[{...p,server:'home',logs:['old']}];
 assert.notEqual(processLogKey(p),processLogKey(q));const ns={getScriptLogs:()=>['live']};
 assert.equal(selectedLogs(ns,[q],recent,processLogKey(p)).status,'recent');
 assert.deepEqual(selectedLogs(ns,[p],recent,processLogKey(p)).lines,['live']);
 assert.equal(selectedLogs(ns,[],[],processLogKey(p)).status,'expired');
 assert.equal(logSources([q],recent,'nomatch',processLogKey(p)).length,1);
});
test('log filters strip ANSI and do not classify unstructured error words as ERROR',()=>{
 const rows=logLines(['\x1b[31m23:10:41 | ✖ ERROR SYSTEM | failed\x1b[0m','ordinary error message','23:10:41 | ✔ SUCCESS CLOUD | ok'],'ERROR','failed');
 assert.equal(rows.length,1);assert.equal(rows[0].level,'ERROR');
});
test('Hacknet successful observation captures actual post-upgrade level',()=>{assert.equal(hacknetEvent({getNodeStats:()=>({level:3})},{type:'level',cost:10},1,2).after,3);});
