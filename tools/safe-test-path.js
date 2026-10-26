'use strict';
const fs = require('fs'), path = require('path');

function requestPath(url) {
  try {
    const p = decodeURIComponent(String(url).split('?')[0]);
    // Backslashes and colon paths have extra meanings on Windows; never serve them.
    return p.startsWith('/') && !/[\\\0:]/.test(p) ? p : null;
  } catch (_) { return null; }
}

function contained(root, candidate) {
  const relative = path.relative(root, candidate);
  return relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative);
}

function staticFile(root, pathname) {
  if (typeof pathname !== 'string' || !pathname.startsWith('/') || /[\\\0:]/.test(pathname)) return null;
  try {
    root = fs.realpathSync(root);
    const candidate = path.resolve(root, '.' + (pathname.endsWith('/') ? pathname + 'index.html' : pathname));
    if (!contained(root, candidate)) return null;
    const real = fs.realpathSync(candidate);
    return contained(root, real) && fs.statSync(real).isFile() ? real : null;
  } catch (_) { return null; }
}

module.exports = { requestPath, staticFile };
