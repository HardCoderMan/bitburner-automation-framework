import test from 'node:test';
import assert from 'node:assert/strict';
import {createRecoveryPolicy,maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
import {createSupervisor} from '../../Core/Supervisor/supervisor.js';
import {createRegistry} from '../../Core/Registry/registry.js';
import {resolveConfig} from '../../Core/Config/config.js';
test('replacement PID does not inherit healthy uptime',()=>{
 let now=1000;const p=createRecoveryPolicy({clock:()=>now});p.attempt('batch');p.observe('batch',1);
 now+=299999;p.observe('batch',2);now+=2;p.observe('batch',2);assert.ok(p.snapshot().batch);
 now+=300000;p.observe('batch',2);assert.equal(p.snapshot().batch,undefined);
});
test('maintenance paths are explicit and normalized',()=>{
 for(const filename of ['/Core/Supervisor/system.js','Tools/Rollback/rollback.js','Tools/Installer/install.js'])assert.equal(maintenanceActive([{filename}]),true);
 assert.equal(maintenanceActive([{filename:'Core/Commands/commands.js'},{filename:'Manager/Stock/stock-manager.js'}]),false);
 assert.equal(maintenanceActive([{filename:'Tools/Updater/updater.js',args:['--apply']}]),false);
 assert.equal(maintenanceActive([{filename:'Tools/Rollback/rollback.js',args:['--check']}]),false);
 for(const args of [['start'],['restart'],['status'],['stop','--check']])assert.equal(maintenanceActive([{filename:'Core/Supervisor/system.js',args}]),false);
 for(const args of [['stop'],['restore','--yes']])assert.equal(maintenanceActive([{filename:'Core/Supervisor/system.js',args}]),true);
});
const m={id:'root',script:'Manager/Root/root-manager.js',kind:'periodic',intervalMs:1000,args:[],enabled:true};
function fixture({used=0,processes=[]}={}){
 const s={used,processes,calls:[]};const ns={ps:()=>s.processes.slice(),fileExists:()=>true,getScriptRam:()=>2,getServerMaxRam:()=>64,getServerUsedRam:()=>s.used,exec:(...args)=>{s.calls.push(args);return 1;}};
 return {s,ns,sup:createSupervisor(ns,createRegistry([m]),{clock:()=>1000})};
}
test('Supervisor avoids launching modules during a maintenance operation',()=>{
 const {s,sup}=fixture({processes:[{filename:'Tools/Rollback/rollback.js',args:['--apply'],pid:9}]});
 assert.deepEqual(sup.tick(resolveConfig(),{flags:{}}),[]);assert.deepEqual(s.calls,[]);
});
test('Supervisor refuses inconsistent RAM snapshots without throwing',()=>{
 for(const used of [NaN,-1,65]){
 const {s,sup}=fixture({used});assert.equal(sup.tick(resolveConfig(),{flags:{}})[0].status,'invalid-ram');assert.deepEqual(s.calls,[]);
 }
});
test('Supervisor rechecks script inventory immediately before launch',()=>{
 const {s,ns,sup}=fixture();let calls=0;ns.ps=()=>++calls===1?[]:[{filename:m.script,args:['--check'],pid:8}];
 assert.deepEqual(sup.tick(resolveConfig(),{flags:{}}),[]);assert.deepEqual(s.calls,[]);
});

test('updater can verify newly resumed services while its own process remains active',()=>{
 const {s,sup}=fixture({processes:[{filename:'Tools/Updater/updater.js',args:['--apply'],pid:9}]});
 assert.equal(sup.tick(resolveConfig(),{flags:{}})[0].status,'started');assert.equal(s.calls.length,1);
});
