import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolveConfig,loadConfig,saveConfig,CONFIG_PATH} from '../../Core/Config/config.js';
import {createLogger} from '../../Core/Logger/logger.js';
test('safe defaults and immutability',()=>{const c=resolveConfig();assert.equal(c.stock.live,false);assert.equal(c.automation.autoChangeBitNode,false);assert.ok(Object.isFrozen(c.logger));});
test('partial merge',()=>{const c=resolveConfig({logger:{level:'DEBUG'}});assert.equal(c.logger.level,'DEBUG');assert.equal(c.logger.icons,true);});
test('invalid configuration rejected',()=>{for(const p of [{version:2},{stock:{capitalFraction:2}},{logger:{level:'BAD'}},{resources:{cashReserveFraction:-1}},{supervisor:{intervalMs:0}},{unknown:true},JSON.parse('{"__proto__":{}}'),{logger:null}]) assert.throws(()=>resolveConfig(p));});
test('read and write on home',async()=>{const files=new Map();const ns={getHostname:()=> 'home',fileExists:p=>files.has(p),read:p=>files.get(p),write:async(p,s)=>files.set(p,s)};assert.equal(loadConfig(ns).stock.live,false);await saveConfig(ns,{stock:{live:true}});assert.equal(loadConfig(ns).stock.live,true);files.set(CONFIG_PATH,'broken');assert.throws(()=>loadConfig(ns));assert.throws(()=>loadConfig({...ns,getHostname:()=> 'remote'}));});
test('logger contract',()=>{const lines=[];const logger=createLogger({print:s=>lines.push(s)},'CONFIG',resolveConfig().logger);logger.info('ready');assert.equal(lines.length,1);});
