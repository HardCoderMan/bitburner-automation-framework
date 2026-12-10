export function requireGangAdmission(permitted){if(!permitted())throw Error('Gang mutation safety gate closed');}
export function gangRecruitOutcome(before,after,name,accepted){
 const valid=a=>Array.isArray(a)&&Array.from(a).every(x=>typeof x==='string'&&x.length>0)&&new Set(a).size===a.length;
 if(!valid(before)||!valid(after)||before.includes(name)||typeof accepted!=='boolean')return 'unknown';
 if(accepted&&after.length===before.length+1&&after.includes(name)&&before.every(x=>after.includes(x)))return 'confirmed';
 if(!accepted&&after.length===before.length&&before.every(x=>after.includes(x)))return 'rejected';
 return 'unknown';
}

export function recruitGang(api,log,permitted){let n=0;while(api.canRecruitMember()&&n<12){requireGangAdmission(permitted);const before=api.getMemberNames();const name=Array.from({length:100},(_,i)=>`BAF-${i+1}`).find(x=>!before.includes(x));if(!name)break;const accepted=api.recruitMember(name),verified=gangRecruitOutcome(before,api.getMemberNames(),name,accepted);if(verified==='unknown')throw Error('Gang recruitment unverified; stop pass');if(verified==='rejected')break;n++;}log.success(`${n} members recruited`);return n;}
