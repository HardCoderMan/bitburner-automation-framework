import test from 'node:test';
import assert from 'node:assert/strict';
import {staffingPlan,assignUnassigned,corporationPassBudget,officeCare,corporationBudget,profitableCorporation,developProduct} from '../../Manager/Corporation/corporation-manager.js';
const jobs={Operations:5,Engineer:0,Business:1,'Research & Development':0,Unassigned:4};
test('new staff fill deficits without reducing existing assignments',()=>{
 const office={numEmployees:10,employeeJobs:jobs};
 const plan=staffingPlan(office);
 assert.equal(plan.reduce((a,r)=>a+r.count-jobs[r.job],0),4);
 assert.ok(plan.every(r=>r.count>jobs[r.job]&&r.job!=='Operations'));
 assert.equal(staffingPlan({...office,numEmployees:9}),null);
 assert.equal(staffingPlan({...office,employeeJobs:{...jobs,Engineer:NaN}}),null);
});
test('verified assignment preserves occupied jobs and consumes only unassigned staff',()=>{
 let state={...jobs};const calls=[];
 const c={getOffice:()=>({numEmployees:10,employeeJobs:{...state}}),setJobAssignment:(n,city,job,count)=>{calls.push(job);state.Unassigned-=count-state[job];state[job]=count;return true;}};
 assert.equal(assignUnassigned(c,'A','C'),calls.length);assert.equal(state.Unassigned,0);assert.equal(state.Operations,5);
 assert.equal(assignUnassigned(c,'A','C'),0);
 const rejected={getOffice:()=>({numEmployees:10,employeeJobs:{...jobs}}),setJobAssignment:()=>true};
 assert.throws(()=>assignUnassigned(rejected,'A','C'),/unverified/);
});
test('numeric failure does not count as spend success; quoted budget is still reserved',()=>{
 const b=corporationPassBudget({getCorporation:()=>({funds:10e9,expenses:0})});
 assert.equal(b.available(),2e9);
 assert.equal(b.spend(1e9,()=>0),false);assert.equal(b.available(),1e9);
 assert.equal(b.spend(1e9,()=>undefined),true);assert.equal(b.available(),0);
});
test('empty offices and already capped energy/morale do not need care',()=>{
 assert.deepEqual(officeCare({numEmployees:0,avgEnergy:0,avgMorale:0},1e10),{tea:false,party:false});
 assert.deepEqual(officeCare({numEmployees:5,avgEnergy:80,maxEnergy:80,avgMorale:90,maxMorale:90},1e10),{tea:false,party:false});
});

test('invalid corporate accounts do not authorize discretionary growth',()=>{
 for(const patch of [{funds:-1},{expenses:-1},{expenses:NaN},{funds:Infinity}]){
  const c={funds:10e9,expenses:0,revenue:1e9,...patch};
  assert.equal(corporationBudget(c),0);assert.equal(profitableCorporation(c),false);
 }
 assert.equal(profitableCorporation({funds:1e10,revenue:1,expenses:2}),false);
});
test('product development stops when current company profitability is lost',()=>{
 let calls=0;
 const c={getCorporation:()=>({funds:1e12,revenue:++calls===1?100:0,expenses:10,divisions:['D']}),getDivision:()=>({maxProducts:3,products:[],cities:['C']}),hasWarehouse:()=>true,getOffice:()=>({numEmployees:5}),makeProduct:()=>assert.fail('unprofitable')};
 assert.equal(developProduct(c,{info(){}},{available:()=>1e11,spend:()=>assert.fail('unprofitable')}),false);
});
test('staffing changes are rejected when the fresh plan no longer matches',()=>{
 let reads=0;const c={getOffice:()=>++reads===1?{numEmployees:10,employeeJobs:jobs}:{numEmployees:10,employeeJobs:{...jobs,Business:4,Unassigned:1}},setJobAssignment:()=>assert.fail('stale assignment')};
 assert.equal(assignUnassigned(c,'D','C'),0);
});
