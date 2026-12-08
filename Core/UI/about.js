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
export function About({onClose}){
 const h=React.createElement;
 return h('section',{'aria-label':'About BAF',style:{padding:24,border:'1px solid '+theme.border,borderRadius:8,background:theme.panel,overflowY:'auto',minHeight:0}},
 h('h2',{style:{color:theme.accent,marginTop:0}},ABOUT.name),
 h('p',null,'v'+VERSION+' · MIT License'),
 h('h3',null,ABOUT.author),h('p',{style:{color:theme.accent}},ABOUT.role),h('p',null,ABOUT.bio),
 h('ul',{style:{lineHeight:2}},...ABOUT.links.map(l=>h('li',{key:l.url},h('a',{href:l.url,target:'_blank',rel:'noopener noreferrer',style:{color:theme.accent}},l.label)))),
 h('p',{style:{color:theme.muted}},'Independent community project. Not affiliated with the Bitburner developers.'),
 h('button',{type:'button',onClick:onClose,style:{background:theme.background,color:theme.text,border:'1px solid '+theme.border,borderRadius:4,padding:'8px 14px',font:'inherit'}},'Back'));
}
export function Attribution(){return React.createElement('small',{style:{color:theme.muted}},'BAF by '+ABOUT.author);}
