import test from 'node:test';
import assert from 'node:assert/strict';
import {clock,duration,timing} from '../../Core/Time/time.js';
import {cloudPlan} from '../../Manager/Cloud/cloud-manager.js';
test('same day and next day',()=>{const a=new Date(2026,11,6,23,55).getTime();assert.equal(clock(a), '23:55:00');assert.equal(clock(a+600000,a),'2026-12-07 00:05:00');assert.match(timing(a,600000),/10m 00s/);});
test('duration',()=>{assert.equal(duration(3601000),'1h 00m 01s');assert.equal(duration(-1),'00m 00s');});
test('cloud utilization guard',()=>{const ns={cloud:{getServerNames:()=>['a','b'],getServerLimit:()=>2,getRamLimit:()=>2048,getServerUpgradeCost:()=>1},getServerMaxRam:()=>1024,getServerUsedRam:h=>h==='a'?100:1000};assert.deepEqual(cloudPlan(ns,100,{guard:true}).map(x=>x.host),['b']);});
