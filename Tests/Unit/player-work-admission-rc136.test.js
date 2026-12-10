import test from 'node:test';
import assert from 'node:assert/strict';
import {createSupervisor} from '../../Core/Supervisor/supervisor.js';
import {createRegistry} from '../../Core/Registry/registry.js';
import {resolveConfig} from '../../Core/Config/config.js';
import {queuedAdmissions} from '../../Core/Supervisor/admission-status.js';
import {moduleRows} from '../../Core/UI/console-model.js';
const entries=['backdoor','faction-join','program-create','faction'].map(id=>({id,script:id+'.js',kind:'periodic',intervalMs:60000,enabled:true}));
test('player-work peers serialize and queued faction retains due interval',()=>{
 let now=1000;const processes=[],calls=[];
 const ns={ps:()=>[...processes],fileExists:()=>true,getScriptRam:()=>2,getServerMaxRam:()=>512,getServerUsedRam:()=>processes.length*2,exec:(filename,host,threads,...args)=>{calls.push(filename);processes.push({filename,host,threads,args,pid:calls.length});return calls.length;}};
 const sup=createSupervisor(ns,createRegistry(entries),{clock:()=>now});
 const tick=()=>sup.tick(resolveConfig(),{flags:{}},{managedAdmission:true});
 tick();assert.deepEqual(calls,['backdoor.js']);
 assert.equal(sup.snapshot().faction,undefined);
 assert.equal(sup.queueSnapshot().find(x=>x.id==='faction').reason,'player-work');
 for(let i=0;i<3;i++){processes.length=0;now+=15000;tick();}
 assert.deepEqual(calls,['backdoor.js','faction-join.js','program-create.js','faction.js']);
 assert.equal(sup.snapshot().faction,46000);
});
test('player-work queue renders as deferred, not waiting RAM',()=>{
 const processes=[{host:'home',filename:'Core/Supervisor/supervisor.js',pid:7,args:['--managed']}];
 const queue=queuedAdmissions({status:'active',data:{pid:7,time:1000,interval:15000,queue:[{id:'faction',reason:'player-work',since:500}]}},processes,1000);
 assert.equal(queue.length,1);
 const r=moduleRows(processes,{status:'active',data:{enabled:{faction:true}}},{flags:{singularity:true}},[],queue).find(x=>x.id==='faction');
 assert.equal(r.status,'QUEUED');assert.match(r.reason,/player-work/);
});
