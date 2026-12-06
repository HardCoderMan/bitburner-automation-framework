import { colorize } from '../Logger/colors.js';
export function progressLine({label, completed, total, elapsedMs=0}) {
 const time=`${(Math.max(0,elapsedMs)/1000).toFixed(1)}s`;
 if (!Number.isFinite(total)||total<=0||!Number.isFinite(completed)) return `Working: ${label} (${time})`;
 const p=Math.min(1,Math.max(0,completed/total)), n=Math.floor(p*20);
 return `${label} [${'='.repeat(n)}${'.'.repeat(20-n)}] ${Math.floor(p*100)}% (${completed}/${total}, ${time})`;
}
export function coloredProgressLine({label, completed, total, elapsedMs=0}) {
 const time=`${(Math.max(0,elapsedMs)/1000).toFixed(1)}s`;
 const c=colorize;
 if (!Number.isFinite(total)||total<=0||!Number.isFinite(completed)) return `${c('↻ Working:', 'mutedYellow')} ${c(label,'white')} ${c(`(${time})`,'mutedGray')}`;
 const p=Math.min(1,Math.max(0,completed/total)), n=Math.floor(p*20);
 return `${c(label,'white')} ${c('[','mutedGray')}${c('='.repeat(n),'mutedGreen')}${c('.'.repeat(20-n),'mutedGray')}${c(']','mutedGray')} ${c(`${Math.floor(p*100)}%`,'mutedCyan')} ${c(`(${completed}/${total}, ${time})`,'mutedGray')}`;
}
export function createProgress(ns, title, {mutation=false,live=false}={}) {
 const start=Date.now(); let last=0;
 if(live){ns.disableLog('ALL');ns.ui.openTail();}
 const output=line=>{if(live){ns.clearLog();ns.print(line);}else ns.tprint(line);};
 ns.tprint(colorize(`${mutation?'⚠ ':''}Starting ${title}…`, mutation?'mutedRed':'mutedCyan'));
 return {report(label,completed,total){const now=Date.now(); if(now-last<1000&&completed!==total)return;last=now;output(coloredProgressLine({label,completed,total,elapsedMs:now-start}));},done(message){const line=colorize(`✔ ${message} (${((Date.now()-start)/1000).toFixed(1)}s)`,'mutedGreen');if(live)output(line);ns.tprint(line);},fail(error){const line=colorize(`✖ ${String(error)}`,'mutedRed');if(live)output(line);ns.tprint(line);}};
}
