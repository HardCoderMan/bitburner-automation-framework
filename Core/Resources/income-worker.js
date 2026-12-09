// Exact managed worker protocol; do not classify parent loops as income.
export function cloudIncomeKind(p){
 const name=typeof p?.filename==='string'?p.filename.replace(/^\//,''):'',a=p?.args;
 if(!Array.isArray(a)||typeof a[0]!=='string'||!a[0])return null;
 if(name==='Worker/Hacking/worker.js'&&a.length===2){
  if(a[1]===7||(a[1]==='bootstrap'&&a[0]==='n00dles'))return 'starter';
  if(a[1]===14)return 'normal';
 }
 if(['batch-worker.js','Worker/Batch/batch-worker.js'].includes(name)&&a[1]==='hack')return 'batch';
 return null;
}
