import test from 'node:test';
import assert from 'node:assert/strict';
import {acceptanceModules,acceptanceEpoch,sameAcceptanceEpoch,startupCapacity} from '../../Core/Diagnostics/acceptance-context.js';
const epoch={currentNode:4,lastNodeReset:1,lastAugReset:2};
test('acceptance epoch rejects unknown or mismatched reset evidence',()=>{
 assert.deepEqual(acceptanceEpoch(epoch),epoch);
 assert.equal(sameAcceptanceEpoch(epoch,{...epoch}),true);
 assert.equal(sameAcceptanceEpoch(epoch,{...epoch,lastAugReset:3}),false);
 assert.equal(sameAcceptanceEpoch(null,epoch),false);
 assert.equal(acceptanceEpoch({...epoch,currentNode:null}),null);
});
test('module readiness distinguishes locked, disabled, deferred, invalid and available but untested',()=>{
 const modules=['a','b','c','d','e','f','g','h'].map(id=>({id,script:id+'.js',kind:id==='e'?'manual':'periodic',requires:id==='a'?['locked']:id==='g'?['unknown']:[]}));
 const profile={status:'active',data:{enabled:{a:true,b:false,c:true,d:true,f:true,g:true,h:true}}};
 const rows=modules.filter(m=>m.id!=='d').map(m=>({path:m.script,present:true,ram:m.id==='h'?100:2}));
 const result=acceptanceModules(modules,profile,{flags:{locked:false}},rows,[{host:'home',filename:'f.js'}],10,['c']);
 assert.deepEqual(result.map(r=>r.readiness),['LOCKED','DISABLED','WAITING_RAM','INVALID_ENTRY','ON_DEMAND','RUNNING','UNKNOWN','INSUFFICIENT_FREE_RAM']);
 assert.ok(result.every(r=>r.liveAcceptance==='NOT_TESTED_BY_SNAPSHOT'));
});
test('static startup capacity cannot certify clean startup and needs all measurements',()=>{
 const paths=['Core/Bootstrap/bootstrap.js','Core/Supervisor/supervisor.js','Manager/Hacking/scheduler.js','Manager/Root/root-manager.js','Core/Supervisor/system.js','Core/Commands/commands.js','Core/Diagnostics/health.js'];
 const rows=paths.map((path,i)=>({path,present:true,ram:[8,8,7,3,7,4,5][i]}));
 const r=startupCapacity(rows,32);
 assert.equal(r.bootstrapFits8Gb,true);assert.equal(r.controlMinimum,25);assert.equal(r.controlMinimumFitsHome,true);assert.equal(r.liveFreshStart,'NOT_TESTED');
 assert.equal(startupCapacity(rows.slice(1),8).bootstrapFits8Gb,null);
 assert.equal(startupCapacity(rows.slice(0,-1),32).controlMinimum,null);
});
