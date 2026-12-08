// Standard prices and base creation levels from Bitburner 3.0.2 (5b36fe2).
// Estimates are advisory only; execution uses fresh API quotes.
export const PORT_PROGRAMS=Object.freeze([
 Object.freeze({id:'BruteSSH.exe',cost:500000,level:50}),
 Object.freeze({id:'FTPCrack.exe',cost:1500000,level:100}),
 Object.freeze({id:'relaySMTP.exe',cost:5000000,level:250}),
 Object.freeze({id:'HTTPWorm.exe',cost:30000000,level:500}),
 Object.freeze({id:'SQLInject.exe',cost:250000000,level:750})
]);
export const TOR_COST=200000;
export function nextPortStep(hasTor,owned){
 const program=PORT_PROGRAMS.find(p=>!owned.includes(p.id));
 if(!program)return null;
 return hasTor?{...program,kind:'program',program}:{id:'TOR',kind:'tor',cost:TOR_COST,program};
}
export function portStep(ns){return nextPortStep(ns.hasTorRouter(),PORT_PROGRAMS.filter(p=>ns.fileExists(p.id,'home')).map(p=>p.id));}
// Always save for initial TOR + BruteSSH (unless already created). Later
// affordable steps get priority, but expensive future programs cannot freeze growth.
export function programEarmark(step,available){
 if(!step||!Number.isFinite(available)||available<0)return 0;
 const initial=step.program.id==='BruteSSH.exe';
 const cost=step.cost+(step.kind==='tor'?step.program.cost:0);
 return initial?Math.min(available,cost):cost<=available?cost:step.cost<=available?step.cost:0;
}
export function portNotice(step,available,level){
 if(!step)return null;
 if(available>=step.cost)return {id:step.id,mode:'buy',message:step.kind==='tor'?
 'Buy TOR Router ($200,000) from City > technology vendor; then connect darkweb.':
 'On home terminal: connect darkweb; buy '+step.id+' (estimated $'+step.cost+').'};
 if(level>=step.program.level)return {id:step.program.id,mode:'create',message:'Create Program > '+step.program.id+' (free; base hacking requirement '+step.program.level+').'};
 return null;
}

// Preserve a fixed halfway milestone; distant unlocks still permit growth.
export function growthProgramReserve(step,available){
 const base=programEarmark(step,available);
 if(!step||!Number.isFinite(available)||available<0)return base;
 return Math.max(base,available>=step.cost*.5?Math.min(available,step.cost*.5):0);
}
