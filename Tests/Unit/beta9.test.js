import test from 'node:test';
import assert from 'node:assert/strict';
import {solve,main,contractCoverage,SUPPORTED_TYPES} from '../../Manager/Contract/contract-solver.js';
import {inspectHealth,SUP} from '../../Core/Diagnostics/health.js';
const prime='Total Number of Primes',rectangle='Largest Rectangle in a Matrix';
const isPrime=n=>n>=2&&Array.from({length:Math.max(0,Math.floor(Math.sqrt(n))-1)},(_,i)=>i+2).every(d=>n%d!==0);
test('prime range includes both ends and matches naive oracle',()=>{
 assert.equal(solve(prime,[0,20]),8);assert.equal(solve(prime,[2,2]),1);assert.equal(solve(prime,[0,1]),0);
 for(let lo=0;lo<100;lo++)for(let hi=lo;hi<lo+20;hi++)assert.equal(solve(prime,[lo,hi]),Array.from({length:hi-lo+1},(_,i)=>lo+i).filter(isPrime).length);
 assert.equal(solve(prime,[0,1_000_000]),78498);
 assert.equal(solve(prime,[5_000_000,6_000_000]),64336);
});
function brute(grid){let best=0;for(let a=0;a<grid.length;a++)for(let b=a;b<grid.length;b++)for(let c=0;c<grid[0].length;c++)for(let d=c;d<grid[0].length;d++){if(grid.slice(a,b+1).every(row=>row.slice(c,d+1).every(v=>v===0)))best=Math.max(best,(b-a+1)*(d-c+1));}return best;}
function verify(grid){const result=solve(rectangle,grid),expected=brute(grid);if(!expected)return assert.equal(result,null);assert.ok(result);const [[a,c],[b,d]]=result;assert.ok(a>=0&&c>=0&&b<grid.length&&d<grid[0].length&&a<=b&&c<=d);assert.ok(grid.slice(a,b+1).every(row=>row.slice(c,d+1).every(v=>v===0)));assert.equal((b-a+1)*(d-c+1),expected);}
test('rectangle official examples and all 4096 binary 3x4 matrices match exhaustive oracle',()=>{
 assert.deepEqual(solve(rectangle,[[1,0,0],[0,0,0]]),[[0,1],[1,2]]);
 assert.deepEqual(solve(rectangle,[[0,0,0,1],[0,0,0,0],[0,0,1,0],[0,0,0,1]]),[[0,0],[3,1]]);
 for(let mask=0;mask<4096;mask++)verify(Array.from({length:3},(_,r)=>Array.from({length:4},(_,c)=>(mask>>(r*4+c))&1)));
 verify([[0]]);verify([[0,0,0]]);verify([[0],[1],[0]]);
});
test('new solver inputs fail closed',()=>{for(const v of [null,[],[1,0],[-1,4],[0,Infinity],[0,1000001],[.5,2]])assert.equal(solve(prime,v),null);for(const v of [null,[],[[]],[[0],[1,0]],[[2]],[[1,1]]])assert.equal(solve(rectangle,v),null);});
test('contract inventory recognizes all registered names and leaves unknown future names unsupported',()=>{assert.equal(SUPPORTED_TYPES.length,30);assert.deepEqual(contractCoverage([...SUPPORTED_TYPES,'future']),{supported:[...SUPPORTED_TYPES],unsupported:['future']});});
function mock(args=[],ledger='{}'){
 const lines=[], calls=[];let data=ledger;
 return {args,lines,calls,pid:1,disableLog(){},print:s=>lines.push(s),tprint:s=>lines.push(s),getHostname:()=> 'home',getScriptName:()=> 'Manager/Contract/contract-solver.js',ps:()=>[],read:()=>data,write:async(_f,v)=>{calls.push('write');data=v;},scan:()=>[],ls:()=>['demo.cct'],sleep:async()=>{throw Error('stop loop');},codingcontract:{getContractTypes:()=>SUPPORTED_TYPES,getContractType:()=>prime,getData:()=>[2,2],getNumTriesRemaining:()=>3,attempt:()=>{calls.push('attempt');return 'reward';}}};
}
test('contract check never writes or attempts and shows previously blocked entries',async()=>{const ns=mock(['--check'],JSON.stringify({[JSON.stringify(['home','demo.cct',prime,[2,2]])]:true}));await main(ns);assert.deepEqual(ns.calls,[]);assert.ok(ns.lines.some(x=>x.includes('30/30')));assert.ok(ns.lines.some(x=>x.includes('previous attempt blocked')));});
test('contract manager rejects typos and corrupted ledgers without attempting',async()=>{for(const ns of [mock(['--typo']),mock([],'{'),mock([],'[]'),mock([],'{"x":false}')]){await main(ns);assert.deepEqual(ns.calls,[]);}});
test('contract manager does not submit when ledger write cannot be verified',async()=>{const ns=mock();ns.write=async()=>ns.calls.push('write');await assert.rejects(main(ns),/stop loop/);assert.deepEqual(ns.calls,['write']);assert.ok(ns.lines.some(x=>x.includes('no submission')));});
test('health catches duplicate managed services even while paused',()=>{const sup={host:'home',filename:SUP,args:['--managed']};const batch={host:'home',filename:'Manager/Hacking/cloud-batch-manager.js'};const profile={status:'active',data:{enabled:{batch:true}}};const caps={flags:{cloud:true}};for(const paused of [false,true]){const r=inspectHealth([sup,batch,batch],profile,caps,paused);assert.deepEqual(r.duplicates,['batch']);assert.equal(r.healthy,false);}assert.equal(inspectHealth([sup,batch],profile,caps).healthy,true);});

import {main as bootstrap} from '../../Core/Bootstrap/bootstrap.js';
test('8 GB starter discovers and roots remote hosts, launches affordable workers without advanced APIs',async()=>{
 const rooted=new Set(['home']),calls=[],processes=[],network={home:['n00dles','foodnstuff'],n00dles:['home'],foodnstuff:['home']};
 const ns={args:[],pid:1,getHostname:()=> 'home',ps:h=>processes.filter(p=>p.host===h),fileExists:p=>p==='Worker/Hacking/worker.js',hasRootAccess:h=>rooted.has(h),nuke:h=>{calls.push(['nuke',h]);rooted.add(h);},scan:h=>network[h],getServerNumPortsRequired:()=>0,getScriptRam:p=>p==='Worker/Hacking/worker.js'?2.4:8,getServerMaxRam:h=>h==='home'?8:h==='foodnstuff'?16:4,getServerUsedRam:h=>h==='home'?6:0,getResetInfo:()=>({currentNode:1,lastNodeReset:0,lastAugReset:0}),getHackingLevel:()=>1,getServerRequiredHackingLevel:()=>1,tprint:()=>{},disableLog:()=>{},scp:async()=>true,exec:(...args)=>{calls.push(args);processes.push({host:args[1],filename:args[0],args:args.slice(3),pid:100+calls.length});return 100+calls.length;},sleep:async()=>{throw Error('stop loop');}};
 await assert.rejects(bootstrap(ns),/stop loop/);
 assert.deepEqual(calls,[['nuke','n00dles'],['nuke','foodnstuff'],['Worker/Hacking/worker.js','foodnstuff',6,'n00dles','bootstrap'],['Worker/Hacking/worker.js','n00dles',1,'n00dles','bootstrap']]);
 processes.push({host:'home',pid:2,filename:'Core/Supervisor/supervisor.js'});calls.length=0;await bootstrap(ns);assert.deepEqual(calls,[]);
});
