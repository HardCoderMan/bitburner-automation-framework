// Disposable-save test only. Not part of the runtime manifest.
import {solve,SUPPORTED_TYPES} from '../../Manager/Contract/contract-solver.js';
export function exerciseContracts(ns){
 const api=ns.codingcontract,types=api.getContractTypes();
 if(!Array.isArray(types)||types.length!==SUPPORTED_TYPES.length||new Set(types).size!==types.length||
    types.some(t=>!SUPPORTED_TYPES.includes(t)))throw Error('Runtime contract catalog differs; no dummy contracts created');
 const reserved=new Set(ns.ls('home','.cct')),rows=[];
 for(const type of types){
  let filename=null;
  try{
   const generated=api.createDummyContract(type,'home');
   if(typeof generated!=='string'||!generated.endsWith('.cct')||reserved.has(generated))throw Error('No unique new dummy filename');
   filename=generated;reserved.add(filename);
   if(!ns.fileExists(filename,'home')||api.getContractType(filename,'home')!==type)throw Error('New dummy identity unverified');
   const answer=solve(type,api.getData(filename,'home'));
   if(answer===null||answer===undefined)throw Error('Solver returned no answer');
   const result=api.attempt(answer,filename,'home');
   const gone=!ns.fileExists(filename,'home');
   rows.push({type,filename,status:result==='No reward for this contract'&&gone?'PASS':'FAIL',detail:result==='No reward for this contract'&&gone?'Accepted by game':String(result||'Rejected answer')+(gone?'':' (file remains)')});
  }catch(e){rows.push({type,filename,status:'FAIL',detail:String(e)});}
 }
 return rows;
}
export async function main(ns){
 if(ns.getHostname()!=='home'||ns.args.length!==1||ns.args[0]!=='--confirm-test-save')return ns.tprint('Test only: export original save, use a disposable copy, stop BAF, then run with --confirm-test-save');
 if(ns.ps('home').some(p=>p.pid!==ns.pid&&(/^(Core\/Supervisor\/|Manager\/Contract\/|Booster\/)/.test(p.filename.replace(/^\//,''))||['startup.js','contract-solver.js'].includes(p.filename.replace(/^\//,'')))))return ns.tprint('BLOCKED: stop Supervisor, contract solver and boosters first');
 try{
  const rows=exerciseContracts(ns),passed=rows.filter(r=>r.status==='PASS').length;
  for(const r of rows)ns.tprint(r.status+' | '+r.type+' | '+r.detail);
  const report={time:new Date().toISOString(),passed,total:rows.length,rows};
  await ns.write('/BAF/contract-live-test.txt',JSON.stringify(report,null,2),'w');
  ns.tprint('Contract acceptance: '+passed+'/'+rows.length+' PASS; report /BAF/contract-live-test.txt');
 }catch(e){ns.tprint('Contract acceptance blocked: '+String(e));}
}
