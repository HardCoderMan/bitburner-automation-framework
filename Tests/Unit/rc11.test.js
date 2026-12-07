import test from 'node:test';
import assert from 'node:assert/strict';
import {main} from '../../Manager/Programs/program-manager.js';
function fixture(cash,args=['--apply'],tor=false){
 const calls=[];const ns={args,pid:1,getHostname:()=> 'home',getScriptName:()=> 'Manager/Programs/program-manager.js',getResetInfo:()=>({currentNode:4,lastNodeReset:0,lastAugReset:0,ownedSF:new Map()}),fileExists:()=>false,ps:()=>[],getServerMoneyAvailable:()=>cash,hasTorRouter:()=>tor,format:{number:String},tprint(){},print(){},singularity:{purchaseTor(){calls.push('tor');return true;},getDarkwebPrograms:()=>['BruteSSH.exe'],getDarkwebProgramCost:()=>500000,purchaseProgram(p){calls.push(p);return true;}}};return {ns,calls};
}
test('program preview never purchases TOR or programs',async()=>{const {ns,calls}=fixture(1e8,['--check']);await main(ns);assert.deepEqual(calls,[]);});
test('program purchases obey authorization and cash budget',async()=>{const {ns,calls}=fixture(1e8);await main(ns);assert.deepEqual(calls,['tor','BruteSSH.exe']);const poor=fixture(1e6);await main(poor.ns);assert.deepEqual(poor.calls,[]);});
