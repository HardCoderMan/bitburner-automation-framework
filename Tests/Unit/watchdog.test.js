import test from 'node:test';
import assert from 'node:assert/strict';
import {createWatchdogPolicy,watchdogMaintenance,watchdogProfile} from '../../Core/Supervisor/watchdog.js';
const sup=(pid=10,args=['--managed'])=>({filename:'Core/Supervisor/supervisor.js',pid,threads:1,args});
const profile={status:'active',data:{enabled:{hacking:true},stockArgs:[]}};
const tick=(p,now,processes=[],extra={})=>p.observe({now,processes,profile,ramReady:true,...extra});
test('never recovers without observing the exact managed Supervisor',()=>{
 const p=createWatchdogPolicy();assert.equal(tick(p,0),'unarmed');assert.equal(tick(p,30000,[sup(1,[])]),'blocked');assert.equal(tick(p,60000),'unarmed');
 assert.equal(tick(p,70000,[sup(),sup(11)]),'blocked');assert.equal(tick(p,80000),'unarmed');
});
test('confirmed absence, RAM guard, bounded attempts and cooldown',()=>{
 const p=createWatchdogPolicy();assert.equal(tick(p,0,[sup()]),'armed');
 assert.equal(tick(p,5000),'waiting');assert.equal(tick(p,15000,[],{ramReady:false}),'waiting-ram');
 assert.equal(tick(p,15000),'recover');p.attempted(15000);
 assert.equal(tick(p,20000),'waiting');assert.equal(tick(p,30000),'recover');p.attempted(30000);
 assert.equal(tick(p,60000),'recover');p.attempted(60000);assert.equal(tick(p,120000),'exhausted');
 assert.equal(tick(p,130000,[sup(22)]),'armed');tick(p,430000,[sup(22)]);assert.equal(p.snapshot().attempts,0);
});
test('stop, restart, update, rollback, reset and booster block recovery',()=>{
 const operations=[['Core/Supervisor/system.js',['stop']],['Core/Supervisor/system.js',['restart']],['Core/Supervisor/system.js',['restore']],['Tools/Updater/updater.js',['--apply']],['Tools/Rollback/rollback.js',['--apply']],['Manager/Augmentation/reset-manager.js',['--install']],['Manager/Augmentation/reset-resume.js',[]],['Booster/Rep/rep-booster.js',[]]];
 for(const [filename,args] of operations){const p=createWatchdogPolicy();tick(p,0,[sup()]);assert.equal(tick(p,20000,[{filename,args}]),'paused',filename);assert.equal(tick(p,40000),'unarmed',filename);}
 const p=createWatchdogPolicy();tick(p,0,[sup()]);assert.equal(tick(p,10000,[],{blocked:true}),'paused');assert.equal(tick(p,30000),'unarmed');
});
test('read-only previews do not pause; corrupt profile fails closed',()=>{
 assert.equal(watchdogMaintenance([{filename:'Tools/Updater/updater.js',args:['--check']},{filename:'Core/Supervisor/system.js',args:['status']}]),false);
 assert.equal(watchdogMaintenance([{filename:'Tools/Updater/updater.js',args:['--check','--apply']}]),true);
 assert.ok(!watchdogProfile({status:'active',data:{enabled:{hacking:'yes'},stockArgs:[]}}));
 const p=createWatchdogPolicy();tick(p,0,[sup()]);assert.equal(tick(p,5000,[],{profile:{status:'stale'}}),'blocked');assert.equal(tick(p,30000),'unarmed');
});
