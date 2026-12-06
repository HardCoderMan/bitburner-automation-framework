import {createProgress} from './progress.js';
export async function main(ns){const p=createProgress(ns,'progress demonstration');try{for(let i=0;i<=10;i++){p.report('Demonstration',i,10);if(i<10)await ns.sleep(1000);}p.done('Progress demonstration complete');}catch(e){p.fail(e);}}
