export function clock(ms, reference=ms) {
 const d=new Date(ms), r=new Date(reference);
 const pad=n=>String(n).padStart(2,'0');
 const time=[d.getHours(),d.getMinutes(),d.getSeconds()].map(pad).join(':');
 return d.toDateString()===r.toDateString()?time:`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${time}`;
}
export function duration(ms){const s=Math.max(0,Math.ceil(ms/1000));const pad=n=>String(n).padStart(2,'0');return `${Math.floor(s/3600)?Math.floor(s/3600)+'h ':''}${pad(Math.floor(s/60)%60)}m ${pad(s%60)}s`;}
export function timing(start,ms){return `Duration ${duration(ms)} | Expected completion ${clock(start+ms,start)}`;}
