import test from 'node:test';
import assert from 'node:assert/strict';
import {MODULES} from '../../Core/Registry/modules.js';
import {placementPolicy,placementAudit,REMOTE_ADVICE_BROKER,REMOTE_ADVICE_JOB} from '../../Core/Resources/module-placement.js';
import {acceptanceModules} from '../../Core/Diagnostics/acceptance-context.js';
const m=MODULES.find(x=>x.id==='faction-advice');
const quotes={[m.script]:8,[REMOTE_ADVICE_BROKER]:4,[REMOTE_ADVICE_JOB]:6};
const network=[{host:'home',max:16,used:10,processes:[]},{host:'iron-gym',max:8,used:2,processes:[]},{host:'cloud',max:64,used:0,processes:[]},{host:'foodnstuff',max:32,used:0,processes:[{filename:REMOTE_ADVICE_JOB}]}];
const report=(q=quotes,n=network,c=5,o={})=>placementAudit([m],q,n,['cloud'],c,o)[0];
test('every registered module has a deliberate policy; unknown future entries are explicit',()=>{
 assert.equal(MODULES.filter(m=>placementPolicy(m).mode==='UNCLASSIFIED').length,0);
 assert.equal(placementPolicy({id:'new',kind:'periodic'}).mode,'UNCLASSIFIED');
});
test('actual quotes distinguish viable placement and lack of savings or capacity',()=>{
 const r=report();assert.equal(r.homeSavingGb,4);assert.equal(r.freeRemoteHosts,1);assert.equal(r.readiness,'FREE_REMOTE_CANDIDATE');
 assert.equal(report({...quotes,[REMOTE_ADVICE_BROKER]:9}).readiness,'NO_HOME_RAM_SAVING');
 assert.equal(report(quotes,network,8).readiness,'HOME_FITS');
 assert.equal(report(quotes,network,3).readiness,'BROKER_DOES_NOT_FIT');
 assert.equal(report(quotes,network,5,{brokerBusy:true}).readiness,'BROKER_BUSY');
 assert.equal(report(quotes,network.filter(x=>x.host!=='iron-gym')).readiness,'NO_FREE_REMOTE_HOST');
 assert.equal(report({...quotes,[REMOTE_ADVICE_JOB]:0}).readiness,'UNKNOWN_RAM');
});
test('acceptance reports exact running advice fallback without certifying live execution',()=>{
 const r=acceptanceModules([m],{status:'active',data:{enabled:{[m.id]:true}}},{flags:{}},[{path:m.script,present:true,ram:8}],[{host:'home',filename:REMOTE_ADVICE_BROKER,args:['--once']}],4)[0];
 assert.equal(r.readiness,'RUNNING');assert.equal(r.running,1);assert.equal(r.placement,'REMOTE_BROKER');assert.equal(r.liveAcceptance,'NOT_TESTED_BY_SNAPSHOT');
});
