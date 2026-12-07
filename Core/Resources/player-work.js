// Cooperating home managers only; never stops manual work.
// A current action check and synchronous action start must not be separated by await.
export function playerWorkAvailable({work,bladeAction,simulacrum=false,forBladeburner=false}={}){
 if(simulacrum===true)return true;
 if(forBladeburner)return work===null;
 return bladeAction===null||bladeAction?.type==='Idle';
}
