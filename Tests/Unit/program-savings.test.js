import test from 'node:test';
import assert from 'node:assert/strict';
import {scheduledUtilityBudget} from '../../Manager/Programs/program-manager.js';
import {establishedPortReserve} from '../../Core/Resources/program-savings.js';
import {nextPortStep} from '../../Core/Resources/program-priority.js';
const sql=nextPortStep(true,['BruteSSH.exe','FTPCrack.exe','relaySMTP.exe','HTTPWorm.exe']);
test('unaffordable SQL does not block affordable utility purchases',()=>{
 assert.equal(scheduledUtilityBudget(50e6,sql),50e6);
 assert.equal(scheduledUtilityBudget(260e6,sql),10e6);
 assert.equal(scheduledUtilityBudget(50e6,null),50e6);
});
test('established infrastructure saves for SQL and resumes once owned',()=>{
 const ready={homeRam:128,cloudCount:25,cloudLimit:25,programsEnabled:true};
 assert.equal(establishedPortReserve(sql,50e6,ready),50e6);
 assert.equal(establishedPortReserve(sql,260e6,ready),250e6);
 assert.equal(establishedPortReserve(null,50e6,ready),0);
 assert.equal(establishedPortReserve(sql,50e6,{...ready,homeRam:32}),0);
 assert.equal(establishedPortReserve(sql,50e6,{...ready,cloudCount:24}),0);
 assert.equal(establishedPortReserve(sql,50e6,{...ready,programsEnabled:false}),0);
});
