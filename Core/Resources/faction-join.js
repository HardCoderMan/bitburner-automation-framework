export const CITY_GROUPS={west:['Sector-12','Aevum'],east:['Chongqing','New Tokyo','Ishima'],volhaven:['Volhaven']};
export const CITY_FACTIONS=new Set(Object.values(CITY_GROUPS).flat());
export function joinCandidates(invites,members,group='none'){const allowed=CITY_GROUPS[group]??[];const conflict=members.some(f=>CITY_FACTIONS.has(f)&&!allowed.includes(f));return [...new Set(invites)].filter(f=>!members.includes(f)&&(!CITY_FACTIONS.has(f)||(!conflict&&allowed.includes(f))));}
