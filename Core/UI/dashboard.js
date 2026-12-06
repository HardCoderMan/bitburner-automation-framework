import {theme} from './theme.js';
import {VERSION} from '../Version/version.js';
import {money,ram} from '../Logger/formatter.js';
export async function main(ns) {
 const h=React.createElement;
 const card=(label,value)=>h('div',{key:label,style:{padding:16,background:theme.panel,border:`1px solid ${theme.border}`,borderRadius:8}},h('div',{style:{color:theme.muted}},label),h('h2',{style:{color:theme.success,margin:'8px 0'}},value));
 const processes=ns.ps('home');
 const page=h('div',{style:{padding:24,color:theme.text,background:theme.background,fontFamily:'monospace'}},h('h1',{style:{color:theme.accent}},'BAF Dashboard'),h('p',null,`v${VERSION} · Snapshot ${new Date().toLocaleTimeString()}`),h('div',{style:{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:12}},card('Cash',money(ns.getServerMoneyAvailable('home'))),card('Hacking',String(ns.getHackingLevel())),card('Home RAM',ram(ns.getServerUsedRam('home'))+' / '+ram(ns.getServerMaxRam('home'))),card('Home processes',String(processes.length))),h('h2',null,'Home processes'),...processes.map(p=>h('div',{key:p.pid,style:{padding:6,borderBottom:`1px solid ${theme.border}`}},`${p.filename} — PID ${p.pid}`)),h('p',{style:{color:theme.muted}},'Read-only snapshot. Return to Terminal and run baf dashboard to refresh.'));
 ns.ui.renderPage(page);
}
