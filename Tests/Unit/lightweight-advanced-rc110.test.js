import test from 'node:test';
import assert from 'node:assert/strict';
import {advancedEntry,sameManagerEntry} from '../../Core/Resources/advanced-entrypoints.js';
import {maintainOffices,corporationPassBudget,officeLine} from '../../Manager/Corporation/office-care.js';
import {reconcileRecovery} from '../../Manager/Sleeve/recovery-policy.js';
import {createSupervisor} from '../../Core/Supervisor/supervisor.js';
import {createRegistry} from '../../Core/Registry/registry.js';
import {resolveConfig} from '../../Core/Config/config.js';
const full='Manager/Corporation/corporation-manager.js',light='Manager/Corporation/corporation-maintain.js',sleeve='Manager/Sleeve/sleeve-manager.js';
test('routine paths are narrow and full/invalid modes preserve canonical routing',()=>{
 assert.equal(advancedEntry('/'+full,['--maintain']),light);
 assert.equal(advancedEntry(full,[]),light);
 assert.equal(advancedEntry(full,['--manage']),full);
 assert.equal(advancedEntry(full,['--maintain','unexpected']),full);
 assert.equal(advancedEntry(sleeve,['--recover']),'Manager/Sleeve/sleeve-recover.js');
 assert.equal(advancedEntry(sleeve,['--faction','x','hacking']),sleeve);
 assert.equal(sameManagerEntry('/'+full,light),true);assert.equal(sameManagerEntry(full,sleeve),false);
});
test('Supervisor admits routine entry by its own quote and suppresses duplicate full manager',()=>{
 const rows=[],calls=[],m={id:'corporation',script:full,kind:'periodic',intervalMs:1000,args:['--maintain'],enabled:true};
 let now=1000;
 const ns={ps:()=>rows,fileExists:()=>true,getScriptRam:p=>p===full?423: p===light?12:2,getServerMaxRam:()=>64,getServerUsedRam:()=>32,exec:(filename,h,t,...args)=>{calls.push(filename);rows.push({filename,args,pid:1});return 1;}};
 const s=createSupervisor(ns,createRegistry([m]),{clock:()=>now}),cfg=resolveConfig();
 assert.equal(s.tick(cfg,{flags:{}},{managedAdmission:true})[0].status,'started');assert.deepEqual(calls,[light]);
 rows.splice(0,1,{filename:full,args:['--manage'],pid:2});now+=15000;assert.equal(s.tick(cfg,{flags:{}},{managedAdmission:true}).length,0);
});
test('routine office care uses shared budget and no growth APIs',()=>{
 const office={numEmployees:2,avgEnergy:80,avgMorale:80},company={divisions:['D'],funds:10e9,expenses:0};let tea=0,party=0;
 const c={getCorporation:()=>company,getDivision:()=>({cities:['A']}),getOffice:()=>office,buyTea:()=>{tea++;return true;},throwParty:()=>{party++;return true;}};
 const log={info:()=>{}};
 assert.equal(maintainOffices(c,company,log,null,()=>true,officeLine),0);
 assert.equal(maintainOffices(c,company,log,corporationPassBudget(c),()=>true,officeLine),2);assert.deepEqual([tea,party],[1,1]);
});
test('routine recovery has only recovery and synchronization dependencies',()=>{
 const sleeves=[{shock:10,sync:90},{shock:0,sync:80}],tasks=[null,null];
 const api={getSleeve:i=>sleeves[i],getTask:i=>tasks[i],setToShockRecovery:i=>{tasks[i]={type:'RECOVERY'};return true;},setToSynchronize:i=>{tasks[i]={type:'SYNCHRO'};return true;}};
 assert.deepEqual(reconcileRecovery(api,sleeves),{started:2,continuing:0,rejected:0});
});
