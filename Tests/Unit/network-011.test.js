import test from 'node:test';
import assert from 'node:assert/strict';
import {backdoorStatus} from '../../Core/UI/network-status.js';
import {snapshot} from '../../Core/UI/dashboard.js';
import {ROUTES} from '../../Core/Commands/commands.js';
test('backdoor status distinguishes missing, installed, unknown and non-applicable',()=>{
 const ns={getServer:h=>({backdoorInstalled:h==='installed'?true:h==='missing'?false:undefined})};
 assert.equal(backdoorStatus(ns,'installed'),'INSTALLED');assert.equal(backdoorStatus(ns,'missing'),'MISSING');assert.equal(backdoorStatus(ns,'other'),'UNKNOWN');assert.equal(backdoorStatus(ns,'home'),'N/A');assert.equal(backdoorStatus(ns,'cloud',true),'N/A');assert.equal(backdoorStatus({},'other'),'UNKNOWN');
});
test('new analyzer routes are canonical',()=>{assert.equal(ROUTES.network,'/Analyzer/Network/network-analyzer.js');assert.equal(ROUTES.income,'/Analyzer/Income/income-analyzer.js');});
