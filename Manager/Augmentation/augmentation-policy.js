// Pure offer planning. Never assume an unavailable prerequisite can be bought.
export function collectOffers(s, factions) {
 const rows=[];
 for(const faction of factions){const rep=s.getFactionRep(faction);for(const name of s.getAugmentationsFromFaction(faction))rows.push({faction,name,rep,required:s.getAugmentationRepReq(name),price:s.getAugmentationPrice(name),prereqs:s.getAugmentationPrereq(name)});}
 return rows;
}
export function validOffer(r){return !!r&&typeof r.name==='string'&&(r.faction===undefined||typeof r.faction==='string')&&[r.price,r.rep,r.required].every(n=>Number.isFinite(n)&&n>=0)&&Array.isArray(r.prereqs)&&r.prereqs.every(p=>typeof p==='string');}
export function eligible(rows,owned,budget,{allowNeuroFlux=true}={}){
 const have=new Set(owned),best=new Map();
 if(!Number.isFinite(budget)||budget<0)return [];
 for(const r of rows){if(!validOffer(r)||r.price>budget||r.rep<r.required||!r.prereqs.every(p=>have.has(p))||r.name==='The Red Pill'||(r.name==='NeuroFlux Governor'?!allowNeuroFlux:have.has(r.name)))continue;
 const old=best.get(r.name);if(!old||r.rep-r.required>old.rep-old.required||(r.rep===old.rep&&String(r.faction??'').localeCompare(String(old.faction??''))<0))best.set(r.name,r);}
 // A cheap prerequisite of an expensive reachable augmentation takes priority over
 // unrelated purchases, because each purchase increases future augmentation prices.
 const usable=rows.filter(r=>validOffer(r)&&r.rep>=r.required&&!have.has(r.name)&&r.name!=='NeuroFlux Governor'&&r.name!=='The Red Pill'&&r.price<=budget);
 function priority(name,seen=new Set()){if(seen.has(name))return 0;const next=new Set(seen);next.add(name);return Math.max(best.get(name)?.price??0,...usable.filter(r=>r.prereqs.includes(name)).map(r=>Math.max(r.price,priority(r.name,next))));}
 return [...best.values()].sort((a,b)=>Number(a.name==='NeuroFlux Governor')-Number(b.name==='NeuroFlux Governor')||priority(b.name)-priority(a.name)||b.price-a.price||a.name.localeCompare(b.name));
}
export function queuedAugmentations(all,installed){const count=new Map();for(const n of installed)count.set(n,(count.get(n)??0)+1);return all.filter(n=>{const k=count.get(n)??0;if(k){count.set(n,k-1);return false;}return true;});}
export function factionTargets(rows,owned,budget=Infinity){const have=new Set(owned);return rows.filter(r=>validOffer(r)&&!have.has(r.name)&&r.name!=='NeuroFlux Governor'&&r.name!=='The Red Pill'&&r.prereqs.every(p=>have.has(p))&&r.price<=budget&&r.required>r.rep).map(r=>({...r,deficit:r.required-r.rep}));}
