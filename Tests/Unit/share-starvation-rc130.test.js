import test from 'node:test';
import assert from 'node:assert/strict';
import {admissionOrder,agedShareOrder,SHARE_WAIT_MS} from '../../Core/Resources/admission-order.js';
import {createSupervisor} from '../../Core/Supervisor/supervisor.js';
import {createRegistry} from '../../Core/Registry/registry.js';
const item=(id,kind='periodic',autoStart=true)=>({module:{id,kind},autoStart});
test('aged share gets admission opportunity after root and before periodic bursts',()=>{
 const plan=[item('hacking','service',false),item('root'),item('cloud'),item('contracts'),item('batch','service',false),item('telemetry','service',false),item('share','service')];
 const waiting=new Map([['share',1000]]);
 const sorted=admissionOrder(plan,waiting);
 assert.deepEqual(agedShareOrder(sorted,waiting,1000+SHARE_WAIT_MS).map(x=>x.module.id),['hacking','root','share','cloud','contracts','batch','telemetry']);
 assert.equal(agedShareOrder(sorted,waiting,1000+SHARE_WAIT_MS-1),sorted);
 assert.equal(agedShareOrder(sorted,new Map(),1000+SHARE_WAIT_MS),sorted);
});
test('aged share never precedes another pending service or bypasses disabled status',()=>{
 const plan=[item('root'),item('cloud'),item('batch','service'),item('share','service')];
 const waiting=new Map([['share',0]]);
 assert.equal(agedShareOrder(plan,waiting,SHARE_WAIT_MS),plan);
 const disabled=[item('root'),item('cloud'),item('share','service',false)];
 assert.equal(agedShareOrder(disabled,waiting,SHARE_WAIT_MS),disabled);
});
test('aged share still must fit actual reserve and preserves periodic admission',()=>{
 const share='Manager/Share/home-share-manager.js',periodic='Manager/Notes/note-scanner.js';
 const registry=createRegistry([{id:'notes',script:periodic,kind:'periodic',intervalMs:15000,enabled:true},{id:'share',script:share,kind:'service',enabled:true}]);
 let now=1000,used=46,launches=[],pid=10;
 const ns={ps:()=>[],fileExists:()=>true,getServerMaxRam:()=>128,getServerUsedRam:()=>used,getScriptRam:p=>p===share?4.95:p===periodic?20:p==='Worker/Share/share-ram.js'?4:1,exec:(p)=>{launches.push(p);used+=p===share?4.95:20;return ++pid;},getResetInfo:()=>({currentNode:1,lastNodeReset:0,lastAugReset:0})};
 const supervisor=createSupervisor(ns,registry,{clock:()=>now}),cfg={resources:{homeReserveGb:8,coordinatedRam:false,coordinatedRoi:false}};
 for(let i=0;i<4;i++){used=46;supervisor.tick(cfg,{}, {managedAdmission:true});now+=15000;}
 used=46;launches=[];supervisor.tick(cfg,{}, {managedAdmission:true});
 assert.deepEqual(launches,[share,periodic]);
});
