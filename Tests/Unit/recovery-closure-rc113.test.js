import test from 'node:test';
import assert from 'node:assert/strict';
import {darknetPassReadiness,DARKNET_PASS_MS} from '../../Manager/Darknet/darknet-manager.js';
import {createWatchdogPolicy} from '../../Core/Supervisor/watchdog.js';
const started=1000,deadline=started+DARKNET_PASS_MS,args=[1,'["home"]',deadline,4,9];
const pass={status:'pending',started,deadline,owner:9,child:{host:'dark-host',args}};
const record=data=>({status:'active',data});
test('interrupted Darknet pass cannot replay before deadline or with surviving exact child',()=>{
 assert.equal(darknetPassReadiness(record(pass),deadline-1,()=>[]).status,'waiting');
 assert.equal(darknetPassReadiness(record(pass),deadline,()=>[{filename:'Worker/Darknet/explorer.js',args}]).status,'waiting-child');
 assert.equal(darknetPassReadiness(record(pass),deadline,()=>{throw Error('unknown');}).status,'unknown');
 assert.equal(darknetPassReadiness(record(pass),deadline,()=>[]).status,'ready');
 assert.equal(darknetPassReadiness(record({...pass,child:null,status:'complete'}),started+1,()=>[]).status,'ready');
 assert.equal(darknetPassReadiness(record({...pass,child:{...pass.child,args:[...args.slice(0,4),99]}}),deadline,()=>[]).status,'unknown');
});
test('maintenance seen before supervisor exits disarms watchdog until fresh observation',()=>{
 const p=createWatchdogPolicy(),profile={status:'active',data:{enabled:{hacking:true},stockArgs:[]}},sup={filename:'Core/Supervisor/supervisor.js',pid:8,threads:1,args:['--managed']},stop={filename:'Core/Supervisor/system.js',args:['stop']};
 const tick=(now,processes,blocked=false)=>p.observe({now,processes,profile,blocked,ramReady:true});
 assert.equal(tick(0,[sup]),'armed');assert.equal(tick(5000,[sup,stop]),'paused');
 assert.equal(tick(20000,[]),'unarmed');assert.equal(tick(40000,[]),'unarmed');
 assert.equal(tick(45000,[sup]),'armed');assert.equal(tick(50000,[sup],true),'paused');assert.equal(tick(70000,[]),'unarmed');
 assert.equal(tick(75000,[sup]),'armed');assert.equal(tick(80000,[]),'waiting');assert.equal(tick(90000,[]),'recover');
});
