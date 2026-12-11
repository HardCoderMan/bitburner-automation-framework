import test from 'node:test';
import assert from 'node:assert/strict';
import {main as entry0} from '../../Manager/Corporation/corporation-manager.js';
import {main as entry1} from '../../Manager/Corporation/corporation-maintain.js';
import {main as entry2} from '../../Manager/Gang/gang-manager.js';
import {main as entry3} from '../../Manager/Gang/gang-recruit.js';
import {main as entry4} from '../../Manager/Bladeburner/bladeburner-manager.js';
import {main as entry5} from '../../Manager/Bladeburner/bladeburner-recover.js';
import {main as entry6} from '../../Manager/Sleeve/sleeve-manager.js';
import {main as entry7} from '../../Manager/Sleeve/sleeve-recover.js';
import {main as entry8} from '../../Manager/Stanek/stanek-manager.js';
const rows=[{key:'corporation',path:'Manager/Corporation/corporation-manager.js',peer:'Manager/Corporation/corporation-maintain.js',node:3,mode:'--manage',main:entry0},
{key:'corporation',path:'Manager/Corporation/corporation-maintain.js',peer:'Manager/Corporation/corporation-manager.js',node:3,mode:'--maintain',main:entry1},
{key:'gang',path:'Manager/Gang/gang-manager.js',peer:'Manager/Gang/gang-recruit.js',node:2,mode:'--manage',main:entry2},
{key:'gang',path:'Manager/Gang/gang-recruit.js',peer:'Manager/Gang/gang-manager.js',node:2,mode:'--recruit',main:entry3},
{key:'bladeburner',path:'Manager/Bladeburner/bladeburner-manager.js',peer:'Manager/Bladeburner/bladeburner-recover.js',node:7,mode:'--manage',main:entry4},
{key:'bladeburner',path:'Manager/Bladeburner/bladeburner-recover.js',peer:'Manager/Bladeburner/bladeburner-manager.js',node:7,mode:'--recover',main:entry5},
{key:'sleeve',path:'Manager/Sleeve/sleeve-manager.js',peer:'Manager/Sleeve/sleeve-recover.js',node:10,mode:'--manage',main:entry6},
{key:'sleeve',path:'Manager/Sleeve/sleeve-recover.js',peer:'Manager/Sleeve/sleeve-manager.js',node:10,mode:'--recover',main:entry7},
{key:'stanek',path:'Manager/Stanek/stanek-manager.js',peer:'Manager/Stanek/stanek-manager.js',node:13,mode:'--manage',main:entry8}];
function fixture(row,scenario){
 const logs=[],accesses=[];const epoch={currentNode:scenario==='locked'?1:row.node,lastNodeReset:1,lastAugReset:2};
 const locked=JSON.stringify({version:'1.0.0',scope:'augmentation',epoch,data:{locked:true}});
 const ns={pid:1,args:[scenario==='preview'?'--check':row.mode],getHostname:()=>'home',getScriptName:()=>row.path,
 getResetInfo:()=>{if(scenario==='unknown')throw Error('unavailable');return {...epoch,ownedSF:new Map()};},
 fileExists:p=>scenario==='lock'&&p.endsWith('/augmentation-lock.txt'),read:()=>locked,
 ps:()=>[{filename:row.path,pid:1,args:[]},...(scenario==='maintenance'||scenario==='preview'?[{filename:'Core/Supervisor/system.js',pid:2,args:['stop']}]:scenario==='duplicate'?[{filename:row.peer,pid:2,args:[]}]:[])],
 tprint:s=>logs.push(s),print:s=>logs.push(s)};
 const readOnly={corporation:{hasCorporation:()=>false},gang:{inGang:()=>false},bladeburner:{inBladeburner:()=>false},sleeve:{getNumSleeves:()=>0},stanek:{activeFragments:()=>[]}};
 Object.defineProperty(ns,row.key,{get(){accesses.push(row.key);if(scenario!=='preview')throw Error('UNEXPECTED FEATURE ACCESS');return new Proxy(readOnly[row.key],{get(t,k){if(!(k in t))throw Error('UNEXPECTED API '+String(k));return t[k];}});}});
 return {ns,logs,accesses};
}
for(const row of rows)for(const [scenario,expected] of [['locked','LOCKED'],['unknown','UNKNOWN'],['maintenance','Maintenance active'],['lock','Safety lock active'],['duplicate','Manager already running'],['preview',null]]){
 test(row.path+' '+scenario+' admission',async()=>{
  const {ns,logs,accesses}=fixture(row,scenario);await row.main(ns);
  assert.equal(accesses.length,scenario==='preview'?1:0);
  assert.ok(!logs.join(' ').includes('UNEXPECTED'));
  if(expected)assert.ok(logs.join(' ').includes(expected),logs.join(' '));
 });
}
