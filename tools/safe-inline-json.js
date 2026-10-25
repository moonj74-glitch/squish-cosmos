'use strict';
// JSON is embedded in an HTML script element, whose raw-text parser sees `<`.
module.exports=function safeInlineJSON(value){
  return JSON.stringify(value).replace(/[<>&\u2028\u2029]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));
};
