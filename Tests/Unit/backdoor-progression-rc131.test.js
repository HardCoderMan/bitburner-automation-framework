import test from 'node:test';
import assert from 'node:assert/strict';
import {candidates,TARGETS,COMPANY_TARGETS} from '../../Manager/Backdoor/backdoor-check.js';
import {backdoorWorkReady} from '../../Manager/Backdoor/backdoor-manager.js';
test('normal network backdoors discover eligible servers and exclude owned, locked and installed targets',()=>{
 const servers=new Map([['CSEC',{backdoorInstalled:false}],['avmnite-02h',{backdoorInstalled:true}],['I.I.I.I',{backdoorInstalled:false}],['fulcrumassets',{backdoorInstalled:false}],['ecorp',{backdoorInstalled:false}],['megacorp',{backdoorInstalled:false,purchasedByPlayer:true}],['w0r1d_d43m0n',{backdoorInstalled:false}]]);
 const ns={scan:h=>h==='home'?[...servers.keys()]:['home'],serverExists:h=>servers.has(h),hasRootAccess:h=>h!=='I.I.I.I',getServer:h=>({purchasedByPlayer:false,...servers.get(h)}),getHackingLevel:()=>1000,getServerRequiredHackingLevel:()=>100};
 assert.deepEqual(candidates(ns),['CSEC','fulcrumassets','ecorp']);
 assert.ok(![...TARGETS,...COMPANY_TARGETS].includes('w0r1d_d43m0n'));
});
test('managed faction work may coexist with idle Bladeburner but manual work remains protected',()=>{
 const work={type:'FACTION'},base={work,bladeAccess:true,bladeMember:true,bladeAction:null};
 assert.equal(backdoorWorkReady({...base,managedFaction:true}),true);
 assert.equal(backdoorWorkReady(base),false);
 assert.equal(backdoorWorkReady({...base,managedFaction:true,bladeAction:{type:'Contract'}}),false);
});
