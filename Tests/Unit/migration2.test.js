import test from 'node:test';import assert from 'node:assert/strict';
import {solve} from '../../Manager/Contract/contract-solver.js';
import {cloudPlan} from '../../Manager/Cloud/cloud-manager.js';
import {shareThreads} from '../../Manager/Share/home-share-manager.js';
import {pilotAllowed} from '../../Manager/pilot-guard.js';
test('contract algorithms retained',()=>{assert.equal(solve('Compression I: RLE Compression','aaaaaaaaaaa'),'9a2a');assert.equal(solve('Find Largest Prime Factor',13195),29);assert.equal(solve('unknown',[]),null);});
test('cloud dynamic capacity',()=>{const ns={cloud:{getServerNames:()=>['x'],getServerLimit:()=>1,getRamLimit:()=>4096,getServerUpgradeCost:()=>100},getServerMaxRam:()=>2048};assert.equal(cloudPlan(ns,100)[0].ram,4096);assert.equal(cloudPlan(ns,99).length,0);});
test('share respects the supplied reserve without clipping it again',()=>{assert.equal(shareThreads(1000,800,100,4,128),118);assert.equal(shareThreads(32,18.75,0,2,10.45),0);});
test('legacy guard',()=>{const ns={getHostname:()=> 'home',getScriptName:()=> 'Manager/test.js',pid:1,ps:()=>[{pid:2,filename:'startup.js'}]};assert.equal(pilotAllowed(ns,[]),false);});
