import test from 'node:test';
import assert from 'node:assert/strict';
import {scheduledUtilityBudget} from '../../Manager/Programs/program-manager.js';
import {establishedPortReserve,establishedProgramReserve,cloudGrowthPending} from '../../Core/Resources/program-savings.js';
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

test('established program budget moves from SQL to Formulas and releases after ownership',()=>{
 const ready={homeRam:128,cloudCount:25,cloudLimit:25,programsEnabled:true};
 assert.equal(establishedProgramReserve(sql,199469869,ready,false),199469869);
 assert.equal(establishedProgramReserve(null,225e6,ready,false),56250000);
 assert.equal(establishedProgramReserve(null,6e9,ready,false),5e9);
 assert.equal(establishedProgramReserve(null,225e6,ready,true),0);
 assert.equal(establishedProgramReserve(null,225e6,{...ready,homeRam:32},false),0);
 assert.equal(establishedProgramReserve(null,225e6,{...ready,cloudCount:24},false),0);
 assert.equal(establishedProgramReserve(null,225e6,{...ready,programsEnabled:false},false),0);
 assert.equal(establishedProgramReserve(null,225e6,ready,null),0);
});

test('scheduled utility budget cannot consume protected SQL or Formulas savings',()=>{
 assert.equal(scheduledUtilityBudget(199e6,sql,199e6),0);
 assert.equal(scheduledUtilityBudget(225e6,null,225e6),0);
 assert.equal(scheduledUtilityBudget(6e9,null,5e9),1e9);
 assert.equal(scheduledUtilityBudget(50e6,sql,0),50e6);
});

test('distant Formulas savings leave a growth budget regardless of fleet milestone',()=>{
 const ready={homeRam:128,cloudCount:25,cloudLimit:25,programsEnabled:true,cloudGrowthPending:true};
 assert.equal(establishedProgramReserve(null,184574000,ready,false),46143500);
 assert.equal(establishedProgramReserve(null,3999999999,ready,false),999999999.75);
 assert.equal(establishedProgramReserve(null,4e9,ready,false),4e9);
 assert.equal(establishedProgramReserve(null,5e9,ready,false),5e9);
 assert.equal(establishedProgramReserve(sql,199e6,ready,false),199e6);
 assert.equal(establishedProgramReserve(null,184574000,{...ready,cloudGrowthPending:false},false),46143500);
 assert.equal(establishedProgramReserve(null,184574000,ready,true),0);
 assert.equal(cloudGrowthPending([16,128],1048576),true);assert.equal(cloudGrowthPending([128,256],1048576),false);
 assert.equal(cloudGrowthPending([64],64),false);assert.equal(cloudGrowthPending([NaN,16],1048576),false);
});
