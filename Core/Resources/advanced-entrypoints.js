// Narrow entry points share a logical manager identity with the full manager.
// No dynamic API access or bypass of Netscript RAM accounting.
const variants=Object.freeze({
 'Manager/Corporation/corporation-manager.js':{light:'Manager/Corporation/corporation-maintain.js',mode:'--maintain'},
 'Manager/Sleeve/sleeve-manager.js':{light:'Manager/Sleeve/sleeve-recover.js',mode:'--recover'},
 'Manager/Gang/gang-manager.js':{light:'Manager/Gang/gang-recruit.js',mode:'--recruit'},
 'Manager/Bladeburner/bladeburner-manager.js':{light:'Manager/Bladeburner/bladeburner-recover.js',mode:'--recover'}
});
const norm=p=>String(p).replace(/^\//,'');
export const ADVANCED_LIGHT_PATHS=Object.freeze(Object.values(variants).map(v=>v.light));
export function advancedEntry(path,args=[]){
 const p=norm(path),v=variants[p];
 return v&&Array.isArray(args)&&args.length<=1&&(args.length===0||args[0]==='--check'||args[0]===v.mode)?v.light:p;
}
export function sameManagerEntry(a,b){
 const x=norm(a),y=norm(b);
 return x===y||variants[x]?.light===y||variants[y]?.light===x;
}
