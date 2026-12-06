// A small stand-in for Playwright's page, built on jsdom, for computers where no test browser can be installed (for example
// the cloud container on Dec 6, 2026, where browser downloads were blocked). It runs the 3D world's menus, panels, keys and
// saves with a do-nothing stand-in for three.js (tools/fixtures/three-stub.js): no drawing, no WebGL, no real layout.
// It is NOT a substitute for the Chromium suites or a real iPhone. Needs jsdom (npm install jsdom, or JSDOM_PATH=...).
const fs = require('fs'), path = require('path');
const JSDOM_LIB = (() => { const tries = [process.env.JSDOM_PATH, 'jsdom', '/tmp/sctools/node_modules/jsdom'].filter(Boolean); for (const t of tries) { try { return require(t); } catch (e) {} } throw new Error('jsdom is not installed (npm install jsdom)'); })();
const { JSDOM, VirtualConsole, ResourceLoader } = JSDOM_LIB;
const STUB = path.join(__dirname, 'fixtures', 'three-stub.js');
// Pages are loaded at http://sqc.test/<path on disk> so they get a real origin (file:// pages get no localStorage in jsdom);
// the loader serves those addresses straight from disk.
const HOST = 'http://sqc.test';
class Loader extends ResourceLoader { fetch(url, opts) { if (/three\.min\.js$/.test(url)) return Promise.resolve(fs.readFileSync(STUB));
  if (url.startsWith(HOST)) { const f = decodeURIComponent(url.slice(HOST.length).replace(/[?#].*$/, '')); return fs.existsSync(f) ? Promise.resolve(fs.readFileSync(f)) : Promise.reject(new Error('missing ' + f)); }
  if (/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(url)) return super.fetch(url, opts);  /* a suite's own local test server */
  return Promise.reject(new Error('blocked ' + url)); } }
const KEYNAMES = { Space: ' ', Enter: 'Enter', Escape: 'Escape', Tab: 'Tab', ArrowUp: 'ArrowUp', ArrowDown: 'ArrowDown', ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight' };
function stubWindow(w) {
  w.matchMedia = (q) => ({ matches: false, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
  w.HTMLCanvasElement.prototype.getContext = function () { const self = this; return new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern') ? () => ({ addColorStop() {} }) : (k === 'getImageData' || k === 'createImageData') ? (a, b, c, d) => { const W = Math.max(1, (k === 'createImageData' ? a : c) | 0), H = Math.max(1, (k === 'createImageData' ? b : d) | 0); return { width: W, height: H, data: new Uint8ClampedArray(W * H * 4) }; } : k === 'canvas' ? self : (typeof k === 'string' ? (t[k] !== undefined ? t[k] : () => {}) : undefined), set: (t, k, v) => { t[k] = v; return true; } }); };
  w.HTMLCanvasElement.prototype.toDataURL = () => 'data:,';
  w.speechSynthesis = { speak() {}, cancel() {}, getVoices: () => [], pause() {}, resume() {}, addEventListener() {} };
  w.SpeechSynthesisUtterance = function (t) { this.text = t; };
  if (!('innerText' in w.HTMLElement.prototype)) Object.defineProperty(w.HTMLElement.prototype, 'innerText', { configurable: true, get() { return this.textContent; }, set(v) { this.textContent = v; } });
  w.scrollTo = () => {}; w.Element.prototype.scrollIntoView = function () {}; w.Element.prototype.setPointerCapture = function () {};
  w.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} }; w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
}
function newPage() {
  let dom = null, w = null, url = null; const errHandlers = [], inits = []; let store = {};
  const page = {
    on(ev, fn) { if (ev === 'pageerror') errHandlers.push(fn); },
    addInitScript(fn, arg) { inits.push([fn, arg]); },
    async goto(u, keepStore) {
      if (dom) { store = page._snapshot(); try { dom.window.close(); } catch (e) {} dom = null; }  /* like a browser tab: storage stays with the page */
      if (u === 'about:blank') return;
      url = u; const local = /^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(u);
      const html = local ? await (await fetch(u.replace(/#.*$/, ''))).text() : fs.readFileSync(u.replace(/^file:\/\//, '').replace(/#.*$/, ''), 'utf8');
      const vc = new VirtualConsole(); vc.on('jsdomError', (e) => { const m = String(e && e.message || e); if (/Not implemented: navigation/.test(m)) { const here = dom && dom.window.location.href; if (here) setTimeout(() => page.goto(local ? here : 'file://' + here.slice(HOST.length)), 0); return; }  /* a reload (e.g. after a restore) reopens the page with its storage */ errHandlers.forEach((f) => f({ message: m })); });
      const preset = store;
      dom = new JSDOM(html, { url: local ? u : HOST + u.replace(/^file:\/\//, ''), runScripts: 'dangerously', resources: new Loader(), pretendToBeVisual: true, virtualConsole: vc,
        beforeParse(win) { stubWindow(win); for (const [k, v] of Object.entries(preset)) win.localStorage.setItem(k, v); for (const [fn, arg] of inits) win.eval('(' + fn.toString() + ')')(arg); } });
      w = dom.window; store = {};
      const t0 = Date.now(); while (!w.__w && Date.now() - t0 < 15000) await new Promise((r) => setTimeout(r, 50));
    },
    _snapshot() { const o = {}; try { const ls = dom.window.localStorage; for (let i = 0; i < ls.length; i++) { const k = ls.key(i); o[k] = ls.getItem(k); } } catch (e) {} return o; },
    async reload() { return page.goto(url, true); },
    async evaluate(fn, arg) { const f = w.eval('(' + fn.toString() + ')'); return f(arg); },
    async click(sel) { const el = w.document.querySelector(sel); if (!el) throw new Error('no element ' + sel); el.click(); },
    async focus(sel) { const el = w.document.querySelector(sel); if (!el) throw new Error('no element ' + sel); el.focus(); },
    async fill(sel, val) { const el = w.document.querySelector(sel); if (!el) throw new Error('no element ' + sel); el.focus(); el.value = val; el.dispatchEvent(new w.Event('input', { bubbles: true })); },
    keyboard: { async press(combo) { const parts = combo.split('+'), code = parts.pop(), mods = new Set(parts.map((p) => p.toLowerCase()));
      const key = KEYNAMES[code] || (code.startsWith('Key') ? (mods.has('shift') ? code.slice(3) : code.slice(3).toLowerCase()) : code.startsWith('Digit') ? code.slice(5) : code);
      const t = w.document.activeElement || w.document.body; const init = { key, code, bubbles: true, cancelable: true, ctrlKey: mods.has('control'), metaKey: mods.has('meta'), altKey: mods.has('alt'), shiftKey: mods.has('shift') };
      t.dispatchEvent(new w.KeyboardEvent('keydown', init)); (w.document.activeElement || w.document.body).dispatchEvent(new w.KeyboardEvent('keyup', init)); } },
    async close() { try { dom.window.close(); } catch (e) {} },
    get window() { return w; },
  };
  return page;
}
module.exports = { newPage };
