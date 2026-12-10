import test from 'node:test';
import assert from 'node:assert/strict';
import {candidates,backdoorEligible} from '../../Manager/Backdoor/backdoor-check.js';
import {SCHEDULED_BACKDOOR_LIMIT,SCHEDULED_BACKDOOR_WINDOW_MS} from '../../Manager/Backdoor/backdoor-manager.js';
test('normal game network discovers every eligible non-player server, not just faction targets',()=>{
 const names=['home','n00dles','foodnstuff','CSEC','cloud-worker-0','w0r1d_d43m0n','darkweb','no-root','high-level','already','unknown'];
 const ns={scan:h=>h==='home'?names.slice(1):['home','n00dles'],serverExists:()=>true,hasRootAccess:h=>h!=='no-root',getHackingLevel:()=>100,getServerRequiredHackingLevel:h=>h==='high-level'?101:10,getServer:h=>({purchasedByPlayer:h==='cloud-worker-0'?true:h==='unknown'?undefined:false,backdoorInstalled:h==='already'})};
 assert.deepEqual(candidates(ns),['n00dles','foodnstuff','CSEC']);
 assert.equal(backdoorEligible(ns,'w0r1d_d43m0n'),false);
});
test('eligibility is freshly checked after a manual install or loss of access',()=>{
 let installed=false,root=true;const ns={serverExists:()=>true,hasRootAccess:()=>root,getServer:()=>({purchasedByPlayer:false,backdoorInstalled:installed}),getHackingLevel:()=>100,getServerRequiredHackingLevel:()=>10};
 assert.equal(backdoorEligible(ns,'n00dles'),true);
 installed=true;assert.equal(backdoorEligible(ns,'n00dles'),false);
 installed=false;root=false;assert.equal(backdoorEligible(ns,'n00dles'),false);
 assert.equal(SCHEDULED_BACKDOOR_LIMIT,4);assert.equal(SCHEDULED_BACKDOOR_WINDOW_MS,60000);
});
