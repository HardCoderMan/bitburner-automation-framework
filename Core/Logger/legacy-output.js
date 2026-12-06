import {createLogger} from './logger.js';
export function moduleOutput(ns,name,output='terminal'){
 const log=createLogger(ns,name,{output});
 return (...values)=>{const message=values.join(' ');if(/\b(ERROR|FAILED|HATA|BLOCKED)\b/i.test(message))return log.error(message);if(/\b(WARNING|WARN|UYARI|WAIT|LOCKED|UNSUPPORTED)\b/i.test(message))return log.warn(message);if(/\b(SUCCESS|COMPLETED|RESTORED|READY|SOLD)\b/i.test(message))return log.success(message);return log.info(message);};
}
