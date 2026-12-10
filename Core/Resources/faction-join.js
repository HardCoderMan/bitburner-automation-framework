export const CITY_GROUPS={west:['Sector-12','Aevum'],east:['Chongqing','New Tokyo','Ishima'],volhaven:['Volhaven']};
export const CITY_FACTIONS=new Set(Object.values(CITY_GROUPS).flat());
export function joinCandidates(invites,members,group='none'){const allowed=CITY_GROUPS[group]??[];const conflict=members.some(f=>CITY_FACTIONS.has(f)&&!allowed.includes(f));return [...new Set(invites)].filter(f=>!members.includes(f)&&(!CITY_FACTIONS.has(f)||(!conflict&&allowed.includes(f))));}

// Acknowledgement alone does not establish membership. Stop a pass on a
// conflicting or unknown observation rather than repeating the mutation.
export function factionJoinOutcome(accepted,members,faction){
 if(!Array.isArray(members)||!Array.from(members).every(x=>typeof x==='string'&&x.length>0)||new Set(members).size!==members.length||typeof accepted!=='boolean')return 'unknown';
 return accepted===members.includes(faction)?(accepted?'confirmed':'rejected'):'unknown';
}
