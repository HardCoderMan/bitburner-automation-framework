import {createLogger} from '../../Core/Logger/logger.js';
import {advancedReady} from '../../Core/Resources/advanced-guard.js';
export function bestAction(rows){return rows.filter(r=>r.count>0&&r.low>=.9&&Number.isFinite(r.rep)&&r.rep>0&&r.time>0&&Number.isFinite(r.time)).sort((a,b)=>b.low*b.rep/b.time-a.low*a.rep/a.time)[0]??null;}
export async function main(ns){const log=createLogger(ns,'BLADEBURNER',{output:'terminal'}),mode=ns.args[0]??'--check';if(ns.args.length>1||!['--check','--recover','--manage'].includes(mode))return log.warn('Usage: baf bladeburner [--check|--recover|--manage]');try{if(!advancedReady(ns,'bladeburner',log,mode!=='--check'))return;const b=ns.bladeburner;if(!b.inBladeburner())return log.warn('Bladeburner membership required');const [stamina,max]=b.getStamina();log.info(`Rank ${b.getRank()} · stamina ${stamina.toFixed(1)}/${max.toFixed(1)}`);if(mode==='--check'||!(max>0))return;
 const current=b.getCurrentAction();if(/black/i.test(current?.type??''))return log.info('BlackOp preserved');if(stamina/max<.5){if(current?.name!=='Hyperbolic Regeneration Chamber'){if(b.startAction('General','Hyperbolic Regeneration Chamber'))log.success('Recovery started');}return;}
 if(mode==='--recover')return log.info('Recovery not required');
 // Do not interrupt an operation or a BlackOp; resume only from idle or recovered state.
 if(current&&current.type!=='Idle'&&current.name!=='Hyperbolic Regeneration Chamber')return log.info('Existing action preserved');
 if(current?.name==='Hyperbolic Regeneration Chamber'&&stamina/max<.9)return;
 const rows=[];for(const [type,names] of [['Contract',b.getContractNames()],['Operation',b.getOperationNames()]])for(const name of names){const [low]=b.getActionEstimatedSuccessChance(type,name);rows.push({type,name,low,count:b.getActionCountRemaining(type,name),time:b.getActionTime(type,name),rep:b.getActionRepGain(type,name)});}
 const action=bestAction(rows);if(action&&b.startAction(action.type,action.name))log.success(`Started ${action.name}`);else log.info('No safe productive action selected');
 const skills=b.getSkillNames().filter(n=>['Blade’s Intuition',"Blade's Intuition",'Cloak','Short-Circuit','Digital Observer','Overclock'].includes(n)).map(name=>({name,cost:b.getSkillUpgradeCost(name)})).filter(x=>Number.isFinite(x.cost)&&x.cost>0&&x.cost<=b.getSkillPoints()).sort((a,b)=>a.cost-b.cost);if(skills.length&&b.upgradeSkill(skills[0].name))log.success(`Upgraded ${skills[0].name}`);
 }catch(e){log.warn(String(e));}}
