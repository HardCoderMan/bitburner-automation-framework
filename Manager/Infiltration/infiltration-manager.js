import {createLogger} from '../../Core/Logger/logger.js';
export function infiltrationRows(api,locations){
 const rows=[],errors=[],seen=new Set();
 if(!Array.isArray(locations))return {rows,errors:['Invalid location inventory']};
 for(const location of locations){try{
  if(typeof location?.name!=='string'||!location.name.trim()||typeof location.city!=='string'||!location.city.trim()||seen.has(location.name))throw Error('invalid or duplicate location');
  seen.add(location.name);
  const d=api.getInfiltration(location.name),difficulty=d.difficulty,levels=d.maxClearanceLevel;
  const cash=d.reward?.sellCash,rep=d.reward?.tradeRep;
  if(!Number.isFinite(difficulty)||difficulty<0||!Number.isSafeInteger(levels)||levels<=0||!Number.isFinite(cash)||cash<0||!Number.isFinite(rep)||rep<0)throw Error('incomplete reward or difficulty data');
  rows.push({name:location.name,city:location.city,difficulty,levels,cash,rep,eligible:difficulty<3.5});
 }catch(e){errors.push(`${location?.name??'Unknown location'}: ${String(e)}`);}}
 return {rows,errors};
}
// Reward per clearance is a heuristic, not a measured reward/time or success probability.
export function rankInfiltration(rows,goal='cash',maxDifficulty=1){
 if(!['cash','rep'].includes(goal)||!Number.isFinite(maxDifficulty)||maxDifficulty<0||maxDifficulty>=3.5)return [];
 if(!Array.isArray(rows))return [];
 return rows.filter(r=>r&&r.eligible===true&&typeof r.name==='string'&&r.name.length>0&&Number.isFinite(r.difficulty)&&r.difficulty>=0&&r.difficulty<=maxDifficulty&&Number.isSafeInteger(r.levels)&&r.levels>0&&Number.isFinite(r[goal])&&r[goal]>=0).sort((a,b)=>b[goal]/b.levels-a[goal]/a.levels||a.difficulty-b.difficulty||a.name.localeCompare(b.name));
}
// Identify alternatives not dominated on difficulty, clearance count and
// total reward. Neither clearance count nor difficulty is a time estimate.
export function infiltrationFrontier(rows,goal='cash',maxDifficulty=1){
 const ranked=rankInfiltration(rows,goal,maxDifficulty);
 return ranked.filter(r=>!ranked.some(o=>o!==r&&o.difficulty<=r.difficulty&&o.levels<=r.levels&&o[goal]>=r[goal]&&(o.difficulty<r.difficulty||o.levels<r.levels||o[goal]>r[goal])));
}
export async function main(ns){
 const log=createLogger(ns,'INFILTRATION',{output:'terminal'}),args=ns.args;
 if(args.length>2||args.length===1&&!['--check','--cash','--rep'].includes(args[0])||args.length===2&&!['--cash','--rep'].includes(args[0]))return log.warn('Usage: baf infiltration [--check|--cash|--rep] [maxDifficulty 0..3.49]');
 const goal=args[0]==='--rep'?'rep':'cash',max=args.length===2?Number(args[1]):1;
 if(!Number.isFinite(max)||max<0||max>=3.5)return log.warn('Difficulty must be in [0, 3.5)');
 try{const locations=ns.infiltration.getPossibleLocations();const {rows,errors}=infiltrationRows(ns.infiltration,locations);
  for(const e of errors)log.warn(e);
  const ranked=rankInfiltration(rows,goal,max);
  log.info(`${rows.length}/${Array.isArray(locations)?locations.length:'unknown'} locations evaluated; ${ranked.length} within difficulty ${max}; sorted by ${goal}/clearance`);
  for(const r of ranked.slice(0,10))log.info(`${r.name} · ${r.city} · difficulty ${r.difficulty.toFixed(2)} · ${r.levels} stages · $${ns.format.number(r.cash)} · ${ns.format.number(r.rep)} rep`);
  const alternatives=infiltrationFrontier(rows,goal,max);
  if(alternatives.length)log.info('Non-dominated alternatives (difficulty, stages, total reward): '+alternatives.slice(0,10).map(r=>r.name).join(', '));
  if(!ranked.length)log.info('No candidate within current threshold; try another difficulty or improve stats.');
  log.info('Estimated reward per clearance only; minigames, travel and reward claims remain manual.');
 }catch(e){log.warn(`Infiltration API unavailable: ${String(e)}`);}
}
