'use strict';
function safeSourceURL(value){if(typeof value!=='string'||!/^https:\/\/[^/]/i.test(value)||/[\u0000-\u0020\u007f\\]/.test(value))return null;try{const u=new URL(value);return u.protocol==='https:'&&u.hostname&&!u.username&&!u.password?value:null;}catch(e){return null;}}
function validateSourceURLs(lessons){for(const lesson of lessons)for(const source of lesson.sources||[])if(source&&typeof source==='object'&&Object.hasOwn(source,'u')&&source.u!==null&&source.u!==''&&!safeSourceURL(source.u))throw new Error('Invalid HTTPS source URL in '+lesson.id);}
module.exports={safeSourceURL,validateSourceURLs};
