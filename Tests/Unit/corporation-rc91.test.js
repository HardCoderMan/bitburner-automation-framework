import test from 'node:test';
import assert from 'node:assert/strict';
import {corporationPassBudget,hireVerified,assignUnassigned} from '../../Manager/Corporation/corporation-manager.js';
test('corporation budget rechecks permission before spending',()=>{
 let permitted=true,calls=0;const c={getCorporation:()=>({funds:1e12,expenses:1e6})},b=corporationPassBudget(c,()=>permitted);
 assert.equal(b.spend(1e9,()=>{calls++;return true;}),true);permitted=false;
 assert.throws(()=>b.spend(1e9,()=>{calls++;return true;}),/safety gate/);assert.equal(calls,1);
});
test('hire confirms exact employee count and stops on ambiguity',()=>{
 let n=1;const c={getOffice:()=>({numEmployees:n,size:3}),hireEmployee:()=>{n++;return true;}};
 assert.equal(hireVerified(c,'D','C'),true);c.hireEmployee=()=>true;
 assert.throws(()=>hireVerified(c,'D','C'),/unverified/);
 c.hireEmployee=()=>false;assert.equal(hireVerified(c,'D','C'),false);
 assert.throws(()=>hireVerified(c,'D','C',()=>false),/safety gate/);
});
test('job assignment cannot silently consume unrelated occupied jobs',()=>{
 let jobs={Operations:0,Engineer:1,Business:0,'Research & Development':0,Unassigned:3};
 const c={getOffice:()=>({numEmployees:4,employeeJobs:{...jobs}}),setJobAssignment:(_d,_c,k,n)=>{jobs[k]=n;jobs.Engineer=0;jobs.Unassigned=4-n;return true;}};
 assert.throws(()=>assignUnassigned(c,'D','C'),/unverified/);
});
