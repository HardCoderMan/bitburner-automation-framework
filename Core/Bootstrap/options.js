// Bootstrap accepts only non-destructive early progression permissions.
export function bootstrapFlags(args){
 if(!Array.isArray(args)||args.some(a=>!['--invest','--advanced'].includes(a))||new Set(args).size!==args.length)return null;
 return {invest:args.includes('--invest'),advanced:args.includes('--advanced')};
}
export function earlyStartPlan({max,free,system,supervisor,scheduler,root,commands,bootstrap,args}){
 const flags=bootstrapFlags(args);
 if(!flags||![max,free,system,supervisor,scheduler,root,commands,bootstrap].every(Number.isFinite)||max<=0||free<0||free>max+1e-6||[system,supervisor,scheduler,root,commands,bootstrap].some(x=>x<=0))return 'normal';
 // Only small Home servers use the automatic fallback. A temporarily busy
 // large server should not silently switch profiles or replace its services.
 return max<=16&&max<Math.max(system+supervisor,supervisor+scheduler+root+commands)&&free>=bootstrap?'bootstrap':'normal';
}
