import test from 'node:test';
import assert from 'node:assert/strict';
import {main as paperMain} from '../../Manager/Stock/stock-manager.js';
import {main as resumeMain} from '../../Manager/Augmentation/reset-resume.js';
import {main as progressionMain} from '../../Manager/Progression/progression.js';
const paperFile='/BAF/stock-manager-paper.txt';
function paperFixture(conflict){
 const files=new Map([[paperFile,JSON.stringify({cash:5000000000,positions:{},realized:0,trades:0,ticks:4})]]);
 const logs=[];let updates=0,reads=0,writes=0;
 const ns={pid:1,args:[],flags:defs=>Object.fromEntries(defs),getHostname:()=>'home',getScriptName:()=>'Manager/Stock/stock-manager.js',disableLog(){},ps:()=>[],read:p=>files.get(p)??'',write:async(p,v)=>{writes++;files.set(p,v);},tprint:s=>logs.push(s),print:s=>logs.push(s),format:{number:String},stock:{hasTixApiAccess:()=>true,has4SDataTixApi:()=>true,getSymbols:()=>['AAA'],getForecast:()=>{reads++;return .55;},getVolatility:()=>.01,getAskPrice:()=>101,getBidPrice:()=>100,nextUpdate:async()=>{updates++;if(conflict)files.set(paperFile,'external edit');else throw Error('test end');}}};
 return {ns,files,logs,counts:()=>({updates,reads,writes})};
}
test('actual paper entrypoint resumes persisted tick without live trade',async()=>{
 const f=paperFixture(false);await assert.rejects(paperMain(f.ns),/test end/);
 assert.equal(JSON.parse(f.files.get(paperFile)).ticks,5);assert.equal(f.counts().writes,1);
});
test('paper external edit stops before market read in next tick',async()=>{
 const f=paperFixture(true);await paperMain(f.ns);
 assert.equal(f.files.get(paperFile),'external edit');assert.deepEqual(f.counts(),{updates:1,reads:1,writes:1});
 assert.ok(f.logs.join(' ').includes('checkpoint changed'));
});
const epoch={currentNode:4,lastNodeReset:1,lastAugReset:20},profile={enabled:{hacking:true},stockArgs:[]};
const snapshot=(data,scope='augmentation')=>JSON.stringify({version:'1.0.0',scope,epoch,data});
function resumeFixture(scenario){
 const files=new Map([['/BAF/State/augmentation-resume.txt',snapshot({profile,from:10,pending:true},'bitnode')]]);
 if(scenario==='profile')files.set('/BAF/State/system-profile.txt',snapshot({enabled:{hacking:false,share:true},stockArgs:[]}));
 const logs=[],spawns=[];let maintenance=false;
 const ns={pid:1,getHostname:()=>'home',getResetInfo:()=>epoch,fileExists:p=>files.has(p),read:p=>files.get(p)??'',write:async(p,v)=>{files.set(p,v);if(scenario==='maintenance'&&p.endsWith('/system-profile.txt'))maintenance=true;},ps:()=>maintenance?[{filename:'Tools/Updater/updater.js',pid:2}]:[],tprint:s=>logs.push(s),getScriptRam:()=>32,getRunningScript:()=>({ramUsage:8,threads:1}),getServerMaxRam:()=>64,getServerUsedRam:()=>8,spawn:(...a)=>spawns.push(a)};
 return {ns,files,logs,spawns};
}
test('callback exact authorized profile restores once',async()=>{
 const f=resumeFixture('normal');await resumeMain(f.ns);await resumeMain(f.ns);
 assert.equal(f.spawns.length,1);assert.equal(JSON.parse(f.files.get('/BAF/State/augmentation-resume.txt')).data.pending,false);
});
test('callback preserves conflicting active profile',async()=>{
 const f=resumeFixture('profile'),before=f.files.get('/BAF/State/system-profile.txt');await resumeMain(f.ns);
 assert.equal(f.files.get('/BAF/State/system-profile.txt'),before);assert.equal(f.spawns.length,0);
});
test('maintenance after profile checkpoint blocks callback launch and keeps intent pending',async()=>{
 const f=resumeFixture('maintenance');await resumeMain(f.ns);
 assert.equal(f.spawns.length,0);assert.equal(JSON.parse(f.files.get('/BAF/State/augmentation-resume.txt')).data.pending,true);
});
test('progression read-only entry defers changing epoch without transition',async()=>{
 const logs=[];let reads=0;
 const ns={args:[],getResetInfo:()=>({...epoch,lastAugReset:20+reads++,ownedSF:new Map()}),serverExists:()=>false,getHackingLevel:()=>1,fileExists:()=>false,tprint:s=>logs.push(s),print:s=>logs.push(s)};
 await progressionMain(ns);assert.ok(logs.join(' ').includes('report deferred'));
});
