import test from 'node:test';
import assert from 'node:assert/strict';
import {cacheRewardSummary,collectLocal} from '../../Worker/Darknet/explorer.js';
test('Darknet rewards report independent access flags and explicit amounts',()=>{
 assert.deepEqual(cacheRewardSummary({success:true,wseAccount:true,tixApiAccess:true,fourSigmaData:true,money:250,programName:'Formulas.exe',stockSymbol:'ECP',stockShares:3,augmentationName:'Example',contractFilePaths:['a.cct'],karmaLoss:1}),['cash $250','WSE account','TIX API','4S market data','program Formulas.exe','stock ECP x3','augmentation Example','contracts 1','karma loss 1']);
 assert.deepEqual(cacheRewardSummary({success:false,money:250,tixApiAccess:true}),[]);
 assert.deepEqual(cacheRewardSummary({success:true,fourSigmaData:true,money:NaN}),['4S market data']);
});
test('empty scans are observable and successful collection reports actual rewards',async()=>{
 const logs=[];let calls=0;const ns={ls:()=>[],dnet:{openCache:()=>{calls++;return {success:true,tixApiAccess:true};}}};
 assert.equal(await collectLocal(ns,'darkweb',x=>logs.push(x)),0);
 assert.match(logs[0],/none found/);assert.equal(calls,0);
 ns.ls=()=>['a.cache'];assert.equal(await collectLocal(ns,'darkweb',x=>logs.push(x)),1);
 assert.match(logs[1],/TIX API/);assert.equal(calls,1);
});
