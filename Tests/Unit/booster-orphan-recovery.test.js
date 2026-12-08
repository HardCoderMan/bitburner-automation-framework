import test from 'node:test';
import assert from 'node:assert/strict';
import {orphanBoosterPlan,createOrphanRecovery} from '../../Core/Resources/engine.js';
const epoch={currentNode:1,lastNodeReset:100,lastAugReset:200};
const file='/BAF/xp-booster-state.txt',script='Booster/Hacker/hacker-booster.js';
const session={mode:'full',goal:999999,target:'foodnstuff',processes:[],automaticRecovery:{version:1,pid:42,epoch}};
function mock(state=session,processes=[],extra=[]){
 const calls=[];
 return {calls,ps:()=>processes,fileExists:p=>[file,script,...extra].includes(p),read:()=>JSON.stringify(state),getResetInfo:()=>epoch,exec:(...args)=>{calls.push(args);return 7;}};
}
test('orphan recovery only admits a single managed same-epoch record',()=>{
 assert.equal(orphanBoosterPlan(mock()).script,script);
 for(const state of [{...session,automaticRecovery:null},{...session,automaticRecovery:{...session.automaticRecovery,epoch:{...epoch,lastAugReset:199}}},{...session,processes:[{host:'home',filename:'startup.js',threads:1,args:[]}]},{...session,target:null}])assert.equal(orphanBoosterPlan(mock(state)),null);
 assert.equal(orphanBoosterPlan(mock(session,[],['/BAF/rep-booster-state.txt'])),null);
 assert.equal(orphanBoosterPlan(mock(session,[],['xp-booster-state.txt'])),null);
});
test('active controller, owner identity and maintenance prevent orphan launch',()=>{
 for(const p of [{filename:script,pid:43},{filename:'Tools/Updater/updater.js',pid:43},{filename:'Core/Supervisor/system.js',pid:43},{filename:'unrelated.js',pid:42}])assert.equal(orphanBoosterPlan(mock(session,[p])),null);
});
test('orphan retries are bounded and gated; restore only',()=>{
 let now=0;const recover=createOrphanRecovery({clock:()=>now}),ns=mock();
 assert.equal(recover(ns,false),null);assert.equal(recover(ns,true).pid,7);
 assert.deepEqual(ns.calls,[[script,'home',1,'--restore']]);
 assert.equal(recover(ns,true),null);now=30000;assert.equal(recover(ns,true).attempts,2);
 now=60000;assert.equal(recover(ns,true).attempts,3);now=90000;assert.equal(recover(ns,true),null);
});
