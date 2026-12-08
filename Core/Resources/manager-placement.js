// Only a managed starter worker with the exact existing two-argument protocol is reclaimable.
export const starterOwned=p=>p.filename.replace(/^\//,'')==='Worker/Hacking/worker.js'&&p.args?.length===2&&typeof p.args[0]==='string'&&p.args[1]===7&&Number.isSafeInteger(p.pid)&&p.pid>0&&Number.isSafeInteger(p.threads)&&p.threads>0;
export function managerPlacement(rows,required){
 if(!Number.isFinite(required)||required<=0)return [];
 const out=[];
 for(const r of rows){
  if(!r.rooted||r.host==='home'||r.cloud||![r.max,r.used,r.reclaim].every(Number.isFinite)||r.used<0||r.max<r.used||r.reclaim<0||r.reclaim>r.used||r.max-r.used+r.reclaim<required)continue;
  out.push({...r,needsReclaim:r.max-r.used<required});
 }
 return out.sort((a,b)=>Number(a.needsReclaim)-Number(b.needsReclaim)||(a.needsReclaim?a.reclaim-b.reclaim:0)||b.max-b.used-(a.max-a.used)||a.host.localeCompare(b.host));
}
export function sameWorker(a,b){return starterOwned(a)&&starterOwned(b)&&a.pid===b.pid&&a.threads===b.threads&&JSON.stringify(a.args)===JSON.stringify(b.args);}
