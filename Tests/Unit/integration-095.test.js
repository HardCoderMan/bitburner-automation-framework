import test from 'node:test';
import assert from 'node:assert/strict';
import {planMaintenance,pauseForUpdate,resumeAfterUpdate} from '../../Tools/Updater/updater.js';
import {update} from '../../Tools/Updater/updater.js';
import {checksum} from '../../Tools/Installer/installer.js';
import {main as commands} from '../../Core/Commands/commands.js';
const sup={filename:'Core/Supervisor/supervisor.js',pid:1,args:['--managed'],host:'home'};
const manager={filename:'Manager/Hacking/cloud-batch-manager.js',pid:2,args:[],host:'home'};
const loop={filename:'Worker/Batch/batch-loop.js',pid:3,args:[],host:'home'};
const worker={filename:'Worker/Batch/batch-worker.js',pid:4,args:[],host:'home'};
const profile={status:'active',data:{enabled:{batch:true},stockArgs:['--mode','live']}};
test('maintenance groups supervisor, manager, loop, workers in safe order',()=>{assert.deepEqual(planMaintenance([worker,loop,manager,sup],profile).groups.map(g=>g.map(p=>p.pid)),[[1],[2],[3],[4]]);});
test('maintenance rejects active manual tools and legacy automation',()=>{for(const filename of ['Core/UI/dashboard.js','Booster/Rep/rep-booster.js','startup.js'])assert.throws(()=>planMaintenance([sup,{filename}],profile));});
test('stopped system stays stopped; unmanaged system is blocked',()=>{assert.equal(planMaintenance([],profile).resume,false);assert.throws(()=>planMaintenance([manager],profile));});
function runtime(){let processes=[worker,loop,manager,sup];const killed=[],calls=[];const epoch={currentNode:1,lastNodeReset:1,lastAugReset:1};const state=JSON.stringify({version:'1.0.0',scope:'augmentation',epoch,data:profile.data});return {killed,calls,getHostname:()=> 'home',getResetInfo:()=>epoch,fileExists:p=>p.endsWith('system-profile.txt'),read:()=>state,scan:()=>[],cloud:{getServerNames:()=>[]},hasRootAccess:()=>true,ps:()=>processes,isRunning:p=>processes.some(x=>x.pid===p),kill:p=>{killed.push(p);processes=processes.filter(x=>x.pid!==p);return true;},exec:(...a)=>{calls.push(a);processes.push({...sup,pid:10});return 10;},sleep:async()=>{}};}
test('maintenance stops producers first and resumes saved managed profile',async()=>{const ns=runtime();assert.equal(pauseForUpdate(ns),true);assert.deepEqual(ns.killed,[1,2,3,4]);assert.equal(await resumeAfterUpdate(ns),10);assert.deepEqual(ns.calls,[['Core/Supervisor/supervisor.js','home',1,'--managed']]);});
test('update preflight callback only runs for verified changed apply',async()=>{const path='/Core/Test/a.js',next='new';const files=new Map([[path,'old']]);let count=0;const ns={pid:1,ls:()=>[...files.keys()],scan:()=>[],ps:()=>[],fileExists:p=>files.has(p),read:p=>files.get(p),rm:p=>files.delete(p),write:async(p,t)=>files.set(p,t),wget:async(u,p)=>{files.set(p,u.split('?')[0].endsWith('manifest.json')?JSON.stringify({schema:1,version:'test',files:[{path:path.slice(1),checksum:checksum(next)}]}):next);return true;}};const beforeApply=()=>count++;await update(ns,{beforeApply});assert.equal(count,0);await update(ns,{apply:true,beforeApply});assert.equal(count,1);await update(ns,{apply:true,beforeApply});assert.equal(count,1);});
test('command dry-run and rollback confirmation dispatch',async()=>{const calls=[];const ns={getHostname:()=> 'home',fileExists:()=>true,getScriptRam:()=>4,getRunningScript:()=>({ramUsage:4,threads:1}),getServerMaxRam:()=>16,getServerUsedRam:()=>4,tprint(){},spawn:(...a)=>calls.push(a)};for(const args of [['update','--dry-run'],['rollback'],['rollback','--yes']]){ns.args=args;await commands(ns);}assert.deepEqual(calls.map(a=>a.slice(2)),[['--check'],['--apply'],['--apply','--yes']]);});
