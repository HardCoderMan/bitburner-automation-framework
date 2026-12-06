import test from 'node:test';import assert from 'node:assert/strict';import {filterProcesses,canStop,stopProcess} from '../../Core/UI/control.js';
const p={host:'home',filename:'Analyzer/Income/income-analyzer.js',pid:5,threads:1,args:[60]};
test('filters and sorts without mutation',()=>{const rows=[p,{...p,pid:2,host:'remote'}];assert.equal(filterProcesses(rows,'remote')[0].pid,2);assert.equal(filterProcesses(rows,'','pid')[0].pid,2);assert.equal(rows[0].pid,5);});
test('protected managers and workers cannot be killed',()=>{assert.equal(canStop({...p,filename:'Manager/Root/root-manager.js'},1),false);assert.equal(canStop(p,5),false);assert.equal(canStop(p,1),true);});
test('stop revalidates process identity',()=>{let calls=0;const ns={pid:1,ps:()=>[{...p,args:[600]}],kill:()=>{calls++;return true;}};assert.equal(stopProcess(ns,p),'Process already ended');assert.equal(calls,0);ns.ps=()=>[p];assert.equal(stopProcess(ns,p),'Process stopped');assert.equal(calls,1);});
