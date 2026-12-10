// Pure offer planning. Never assume an unavailable prerequisite can be bought.
export function collectOffers(s, factions) {
 const rows=[];
 for(const faction of factions){const rep=s.getFactionRep(faction);for(const name of s.getAugmentationsFromFaction(faction))rows.push({faction,name,rep,required:s.getAugmentationRepReq(name),price:s.getAugmentationPrice(name),prereqs:s.getAugmentationPrereq(name)});}
 return rows;
}
export function validOffer(r){return !!r&&typeof r.name==='string'&&(r.faction===undefined||typeof r.faction==='string')&&[r.price,r.rep,r.required].every(n=>Number.isFinite(n)&&n>=0)&&Array.isArray(r.prereqs)&&r.prereqs.every(p=>typeof p==='string');}
// Explicit owner priority, inherited by reachable prerequisites. Unknown
// names and unavailable prerequisite chains never block normal progression.
export function augmentationRanks(rows,owned,preferred=''){
 const have=new Set(owned),ranks=new Map(),byName=new Map();
 for(const r of rows)if(validOffer(r)&&!byName.has(r.name))byName.set(r.name,r);
 const reachable=new Set(have);
 let pending=[...byName.values()];
 while(pending.length){const ready=pending.filter(r=>r.prereqs.every(n=>reachable.has(n)));if(!ready.length)break;for(const r of ready)reachable.add(r.name);const done=new Set(ready);pending=pending.filter(r=>!done.has(r));}
 const visit=(name,rank)=>{if(have.has(name)||!reachable.has(name)||!byName.has(name)||(ranks.get(name)??Infinity)<=rank)return;ranks.set(name,rank);for(const n of byName.get(name).prereqs)visit(n,rank);};
 if(typeof preferred==='string')preferred.split(';').map(n=>n.trim()).filter(Boolean).slice(0,20).forEach((n,i)=>visit(n,i));
 return ranks;
}
export function eligible(rows,owned,budget,{allowNeuroFlux=true,preferred=''}={}){
 const have=new Set(owned),best=new Map();
 if(!Number.isFinite(budget)||budget<0)return [];
 for(const r of rows){if(!validOffer(r)||r.price>budget||r.rep<r.required||!r.prereqs.every(p=>have.has(p))||r.name==='The Red Pill'||(r.name==='NeuroFlux Governor'?!allowNeuroFlux:have.has(r.name)))continue;
 const old=best.get(r.name);if(!old||r.rep-r.required>old.rep-old.required||(r.rep===old.rep&&String(r.faction??'').localeCompare(String(old.faction??''))<0))best.set(r.name,r);}
 // A cheap prerequisite of an expensive reachable augmentation takes priority over
 // unrelated purchases, because each purchase increases future augmentation prices.
 const usable=rows.filter(r=>validOffer(r)&&r.rep>=r.required&&!have.has(r.name)&&r.name!=='NeuroFlux Governor'&&r.name!=='The Red Pill'&&r.price<=budget);
 // Establish reachable prerequisites first; unavailable/cyclic dependencies
 // must not inflate priority. This is reachability, not a total-chain quote.
 const reachable=new Set(have),ordered=[];
 let pending=usable;
 while(pending.length){
  const ready=pending.filter(r=>r.prereqs.every(n=>reachable.has(n)));
  if(!ready.length)break;
  for(const r of ready){reachable.add(r.name);ordered.push(r);}
  const completed=new Set(ready);pending=pending.filter(r=>!completed.has(r));
 }
 const weights=new Map();
 for(const r of ordered)weights.set(r.name,Math.max(weights.get(r.name)??0,r.price));
 for(let i=ordered.length-1;i>=0;i--){
  const r=ordered[i],value=weights.get(r.name)??r.price;
  for(const n of r.prereqs)if(!have.has(n))weights.set(n,Math.max(weights.get(n)??0,value));
 }
 const priority=r=>Math.max(r.price,weights.get(r.name)??0);
 const ranks=augmentationRanks(rows,owned,preferred),rank=r=>ranks.get(r.name)??Infinity;
 return [...best.values()].sort((a,b)=>Number(a.name==='NeuroFlux Governor')-Number(b.name==='NeuroFlux Governor')||(rank(a)<rank(b)?-1:rank(a)>rank(b)?1:0)||priority(b)-priority(a)||b.price-a.price||a.name.localeCompare(b.name));
}
// Refresh the exact selected augmentation, not a stale quote from the planner.
export function freshAugmentationOffer(s,factions,offer,{allowNeuroFlux=true}={}){
 if(!validOffer(offer)||typeof offer.faction!=='string'||!factions.includes(offer.faction))return null;
 const owned=s.getOwnedAugmentations(true);
 if(!s.getAugmentationsFromFaction(offer.faction).includes(offer.name))return null;
 const current={faction:offer.faction,name:offer.name,price:s.getAugmentationPrice(offer.name),rep:s.getFactionRep(offer.faction),required:s.getAugmentationRepReq(offer.name),prereqs:s.getAugmentationPrereq(offer.name)};
 if(current.price!==offer.price||!(current.price>0))return null;
 return eligible([current],owned,current.price,{allowNeuroFlux})[0]??null;
}
export function queuedAugmentations(all,installed){const count=new Map();for(const n of installed)count.set(n,(count.get(n)??0)+1);return all.filter(n=>{const k=count.get(n)??0;if(k){count.set(n,k-1);return false;}return true;});}
export function factionTargets(rows,owned,budget=Infinity,{includeRedPill=false}={}){const have=new Set(owned);return rows.filter(r=>validOffer(r)&&!have.has(r.name)&&r.name!=='NeuroFlux Governor'&&(includeRedPill||r.name!=='The Red Pill')&&r.prereqs.every(p=>have.has(p))&&r.price<=budget&&r.required>r.rep).map(r=>({...r,deficit:r.required-r.rep}));}
// Red Pill reputation is a progression goal, never an automatic purchase.
// Once its reputation requirement is met, report readiness independently
// of unrelated augmentation offers or the purchase budget.
export function endgameOffer(rows,owned){
 const candidates=rows.filter(r=>validOffer(r)&&r.name==='The Red Pill'&&!owned.includes(r.name)&&r.prereqs.every(p=>owned.includes(p)));
 return candidates.sort((a,b)=>Math.max(0,a.required-a.rep)-Math.max(0,b.required-b.rep)||a.price-b.price||String(a.faction).localeCompare(String(b.faction)))[0]??null;
}
export function progressionFactionTarget(rows,owned,budget,preferred=''){
 const targets=factionTargets(rows,owned,Infinity,{includeRedPill:true});
 const pill=endgameOffer(rows,owned);
 if(pill&&pill.required>pill.rep)return {...pill,deficit:pill.required-pill.rep};
 const affordable=targets.filter(r=>r.price<=budget);
 const ranks=augmentationRanks(rows,owned,preferred),rank=r=>ranks.get(r.name)??Infinity;
 return (affordable.length?affordable:targets).sort((a,b)=>(rank(a)<rank(b)?-1:rank(a)>rank(b)?1:0)||a.deficit-b.deficit||a.faction.localeCompare(b.faction))[0]??null;
}

// The managed controller must be the only Supervisor invocation on Home.
// Invalid or ambiguous identity is not permission for irreversible actions.
export function managedSupervisorPid(processes){
 const matches=processes.filter(p=>String(p.filename).replace(/^\//,'')==='Core/Supervisor/supervisor.js');
 const p=matches[0];
 return matches.length===1&&Number.isSafeInteger(p.pid)&&p.pid>0&&p.threads===1&&Array.isArray(p.args)&&p.args.length===1&&p.args[0]==='--managed'?p.pid:null;
}
export function autoAugmentationDecision(profile,policy,id,processes){
 const key=id==='aug-purchase'?'autoPurchaseAugmentations':id==='aug-reset'?'autoInstallAugmentations':null;
 if(!key||policy?.[key]!==true)return 'CONFIG DISABLED';
 if(profile?.status!=='active'||profile.data?.enabled?.[id]!==true)return 'PROFILE DISABLED';
 if(managedSupervisorPid(processes)===null)return 'SUPERVISOR UNAVAILABLE';
 return 'AUTHORIZED';
}
export function verifiedAugmentationPurchase(before,after,name){
 if(!Array.isArray(before)||!Array.isArray(after)||!before.every(x=>typeof x==='string')||!after.every(x=>typeof x==='string')||typeof name!=='string')return false;
 const expected=[...before,name].sort();
 const observed=[...after].sort();
 return expected.length===observed.length&&expected.every((v,i)=>v===observed[i]);
}
