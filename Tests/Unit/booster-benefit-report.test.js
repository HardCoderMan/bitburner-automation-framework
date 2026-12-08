import test from 'node:test';
import assert from 'node:assert/strict';
import {boosterReport,repBenefit,xpBenefit,writeBoosterReport} from '../../Core/Resources/engine.js';
test('REP benefit never claims measured steady gain without samples',()=>{
 assert.deepEqual(repBenefit(1.6,[]),{baselineShare:1.6,steadySamples:0,meanGainPercent:null});
 assert.deepEqual(repBenefit(1.6,[{gain:10},{gain:20},{gain:NaN}]),{baselineShare:1.6,steadySamples:2,meanGainPercent:15});
});
test('XP benefit is total observed XP, not causal booster attribution',()=>{
 const r=xpBenefit(100,300,10,2,3);assert.equal(r.totalXpDelta,200);assert.equal(r.totalXpPerSecond,20);assert.match(r.attribution,/All hacking XP sources/);assert.equal(xpBenefit(300,100,10,3,2).totalXpDelta,null);
});
test('recovery report distinguishes pending and verified cleanup',()=>{
 assert.equal(boosterReport('rep','full',100,200,false,{}).recovery,'pending');
 assert.equal(boosterReport('xp','adaptive',100,200,true,{}).recovery,'restored');
 assert.throws(()=>boosterReport('rep','full',200,100,true,{}));
});
test('report write requires verification',async()=>{
 let raw;const ns={write:async(p,v)=>{raw=v},read:()=>raw};
 await writeBoosterReport(ns,boosterReport('rep','full',0,100,true,{}));assert.equal(JSON.parse(raw).recovery,'restored');
 await assert.rejects(writeBoosterReport({...ns,read:()=>''},{}),/verification failed/);
});
