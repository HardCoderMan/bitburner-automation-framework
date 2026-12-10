import test from 'node:test';
import assert from 'node:assert/strict';
import {remoteOwnerPresent,CONTRACT_BROKER,REMOTE_ADVICE_BROKER} from '../../Core/Resources/module-placement.js';
import {ownerPresent,main as contractJob,contractKey} from '../../Worker/Contract/contract-job.js';
import {adviceOwner} from '../../Worker/Faction/advice-job.js';
const broker={filename:CONTRACT_BROKER,pid:9,args:['--once'],threads:1};
const advice={filename:REMOTE_ADVICE_BROKER,pid:10,args:['--once'],threads:1};
const sup={filename:'Core/Supervisor/supervisor.js',pid:1,args:['--managed'],threads:1};
test('remote workers share exact unique broker and supervisor ownership',()=>{
 assert.equal(ownerPresent([broker,sup],9),true);
 assert.equal(adviceOwner([advice,sup],10),true);
 for(const rows of [[broker,advice,sup],[broker,{...broker,pid:19},sup],[broker,sup,{...sup,pid:2}],[broker,{...sup,args:['--managed','--once']}],[{...broker,args:['--once','extra']},sup],[sup]]){
  assert.equal(ownerPresent(rows,9),false);
 }
 assert.equal(remoteOwnerPresent([advice,sup],9,REMOTE_ADVICE_BROKER),false);
 assert.equal(adviceOwner([advice,sup,broker],10),false);
});
test('both remote workers defer during destructive system operations',()=>{
 for(const op of ['stop','restart','restore']){
  const maintenance={filename:'Core/Supervisor/system.js',args:[op],pid:4};
  assert.equal(ownerPresent([broker,sup,maintenance],9),false);
  assert.equal(adviceOwner([advice,sup,maintenance],10),false);
 }
});
test('remote contract worker does not submit when supervisor identity becomes ambiguous after inspection',async()=>{
 const host='n00dles',name='test.cct',type='Compression I: RLE Compression',data='aaa',key=contractKey(host,name,type,data),token='9-1000-1';
 let rows=[broker,sup],attempts=0,writes=0;
 const ns={args:['--submit',9,token,JSON.stringify({host,name,key})],getHostname:()=> 'iron-gym',ps:()=>rows,read:()=>JSON.stringify({token,pid:9,key,expires:Date.now()+10000}),codingcontract:{getContractType:()=>type,getData:()=>data,getNumTriesRemaining:()=>{rows=[broker,sup,{...sup,pid:2}];return 3;},attempt:()=>{attempts++;return 'reward';}},write:async()=>{writes++;},scp:async()=>true,rm:()=>true};
 await contractJob(ns);
 assert.equal(attempts,0);assert.equal(writes,0);
});
