import {VERSION} from '../Version/version.js';
import {theme} from './theme.js';
export const ABOUT=Object.freeze({
 name:'Bitburner Automation Framework',author:'Soner Taşcı',
 role:'Creator & Lead Developer',bio:'Senior software engineer focused on software architecture, automation and distributed systems.',
 links:Object.freeze([
  Object.freeze({label:'Personal website',url:'https://sonertasci.com'}),
  Object.freeze({label:'Professional portfolio / CV',url:'https://cv.sonertasci.com'}),
  Object.freeze({label:'GitHub profile',url:'https://github.com/sonertasci'}),
  Object.freeze({label:'Star BAF on GitHub',url:'https://github.com/sonertasci/bitburner-automation-framework'})
 ])
});
// Text portrait derived from the creator-provided photo. No original image or network request.
export const AUTHOR_PORTRAIT = "                              .:,.\n                          .s3HS9#Ghs.\n                        ;5#&@@&BBBB9Gs\n                      .2#SM35hS9BB99#SX\n                     .M9h532ii39G5XXhH#:\n                     s9SM5AAAh9Bhis22A#2\n                   iAG#9BB99#hGMM5XXAAHH\n                 :5H3S999B9SArA;59#H33GM\n         . ,i5hA29BGG##9&GXsssrih#99#S95\n       .,::39@&B&&BS322SM5hMGH3ArH#SGSGA.\n      iHGGB@&BBS5AAhHhXXiMH2X5M5i2SMh2Xh,\n     .iH@@@B99G#B#52i::,i22r::5SAA5ri;M5\n    ::.#&&BS3X;s5M##s ..,irAAA2X;;i::sA,\n   :;.r&&@99M22A23sh#;  ..,:::,..,.,rr,\n  .i..h@&&B9S3MMMr,M@GX.    .    .:5;;irrs;ii;;:.\n .;;:;&@9#S#GGS#X.;M&#ShX;,,,,:;iAMGrsAAX5i3Mh355Xrii,.\n.;sXA39&B#GGSGHX.:;S&#GSHh522553MMG2...  ;;X33Xr5M5HGSGG2;\n;rsA35A5hHMM5r:,.:i99#SGGM33hhMHHHh, .. ,,,,:,..:;irXhM3#h;..\ni2hM3AXXsXXX, :,,,,3B##GHHMMMHHGH5: ....,..,..,:::::,ir;r. ::\n#BB&@BMXss:i.,, ,.,,XG#9GGG##GM2i   .. ...,,.:::,,,::,:iirA333h2,\n##B&&B#HA:i,., .,.....;rssXXr;,  . ... ,.,:,:::,,::,,::,::sM99##MX,\n#B&B9SGHi...,  ., . ..        .,,......,,,,:::,,:,,:::::,..:r5MMMGM:\nBB9#SHHs .... .,,.....,,,,..,,,,,.,.:,..,,,:,,,,.,,,:::,,,,..:shMhh3:\nB9#GHMA . .....,,,.... .,,,:,.,,,,.,::,.,..,......,,,,..,,,,...:XhhMX\n9#GHM5    .......,...,. ..,. ,:,,,,::::,.,.........,,.,:,,,,,,::;X5h5.\n#GHh3i::,,.  ....,.,..,. ...,::::,,::::,.,..  ......,,,,;sX2HMh2hHh53,\n3Asriirrrrri;. ...,,..,,. .,,,,,,:,,,,,,.....  ....,.:XM9S5GMh53MHMSh:\niiii;;;;;:::;i:...,,...,,........,,,,,,,....    .,,:2#&@GM3M33GGhAA5G5\nri;;;;;::;;:,:ii,.......,,..,,.....,...,,,...   ..;G@&BB9BMhS#GHM2522H";
export function About({onClose}){
 const h=React.createElement;
 return h('section',{'aria-label':'About BAF',style:{padding:24,border:'1px solid '+theme.border,borderRadius:8,background:theme.panel,overflowY:'auto',minHeight:0}},
 h('h2',{style:{color:theme.accent,marginTop:0}},ABOUT.name),
 h('p',null,'v'+VERSION+' · MIT License'),
 h('div',{style:{display:'flex',flexWrap:'wrap',gap:24,alignItems:'flex-start'}},h('pre',{role:'img','aria-label':'ASCII portrait of the BAF creator',style:{fontFamily:'monospace',fontSize:'clamp(8px, 1.1vw, 13px)',lineHeight:1.15,whiteSpace:'pre',color:theme.accent,background:theme.background,border:'1px solid '+theme.border,borderRadius:6,padding:12,margin:0,maxWidth:'100%',overflowX:'auto',boxSizing:'border-box'}},AUTHOR_PORTRAIT),h('div',{style:{flex:'1 1 260px',minWidth:0}},h('h3',null,ABOUT.author),h('p',{style:{color:theme.accent}},ABOUT.role),h('p',null,ABOUT.bio),
 h('ul',{style:{lineHeight:2}},...ABOUT.links.map(l=>h('li',{key:l.url},h('a',{href:l.url,target:'_blank',rel:'noopener noreferrer',style:{color:theme.accent}},l.label)))),
 h('p',{style:{color:theme.muted}},'Independent community project. Not affiliated with the Bitburner developers.'))),
 h('button',{type:'button',onClick:onClose,style:{background:theme.background,color:theme.text,border:'1px solid '+theme.border,borderRadius:4,padding:'8px 14px',font:'inherit'}},'Back'));
}
export function Attribution(){return React.createElement('small',{style:{color:theme.muted}},'BAF by '+ABOUT.author);}
