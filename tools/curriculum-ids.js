'use strict';
// This validator is also embedded in the standalone game; regression tests
// require the two copies to match before either pipeline is accepted.
function safeCurriculumId(id, kind) {
  const pattern = kind === 'lesson' ? /^o[1-8]-[a-z][a-z0-9-]*$/ : /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
  if (typeof id !== 'string' || id.length > 80 || !pattern.test(id) || ['__proto__','prototype','constructor'].includes(id))
    throw new Error('Invalid ' + kind + ' identifier');
  return id;
}
function validateCurriculumIds(lessons) {
  if (!Array.isArray(lessons)) throw new Error('Expected curriculum lessons');
  const seen = {lesson:new Set(),lab:new Set(),check:new Set()};
  const add = (id,kind) => {safeCurriculumId(id,kind);if(seen[kind].has(id))throw new Error('Duplicate '+kind+' identifier');seen[kind].add(id);};
  for (const lesson of lessons) {
    if (!lesson || typeof lesson !== 'object') throw new Error('Invalid lesson');
    add(lesson.id,'lesson');
    for (const [key,kind] of [['labs','lab'],['checks','check'],['ck','check']]) {
      if (lesson[key] == null) continue;
      if (!Array.isArray(lesson[key])) throw new Error('Invalid '+key+' list');
      for (const item of lesson[key]) {if(!item || typeof item!=='object')throw new Error('Invalid '+kind);add(item.id,kind);}
    }
  }
}
module.exports = {safeCurriculumId,validateCurriculumIds};
