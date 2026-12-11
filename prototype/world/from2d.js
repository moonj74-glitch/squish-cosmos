/* Squish Cosmos 3D world: bring a player's progress over from the 2D game (Dec 11, 2026; Jason chose the 3D world as the main game).
   Safety rules (INTEGRATION.md section 6):
   - The 2D game's saves (sqc2.*) are only READ, and only when the player asks. Nothing here ever writes or removes a sqc2.* key.
   - The result is a plain world save object. The page cleans it with its own cleanSave() and restores it with restoreSave(), which
     keeps the current world save as a backup (Undo the last restore).
   - Left behind on purpose: the player's name, the family crew names, the PIN, pet names, station modules, the squad and the map spot.
     The world has no place for them yet, and family names never enter the world (privacy hold).
   Works in the browser (window.SQC_FROM2D) and in Node for tests (module.exports). */
(function (root) {
  'use strict';
  const own = (o, k) => o && Object.prototype.hasOwnProperty.call(o, k);
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const int = (v) => Number.isSafeInteger(v) && v >= 0;

  /* The 2D game's PIN check (squish-cosmos-site/play/index.html, pinHash): the same text gives the same short hash. */
  function pinHash(v) { let h = 5381; const t = 'sqc:' + v; for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return 'h' + (h >>> 0).toString(36); }

  /* The players saved in this browser by the 2D game: [{id, name, hasPin, state}], newest list order. Read only. */
  function listPlayers(store) {
    let reg = null; try { reg = JSON.parse(store.getItem('sqc2.reg') || 'null'); } catch (e) { reg = null; }
    const out = []; if (!reg || !Array.isArray(reg.players)) return out;
    const dead = isObj(reg.dead) ? reg.dead : {};
    for (const p of reg.players.slice(0, 50)) {
      const id = typeof p === 'string' ? p : p && p.id; if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,40}$/.test(id) || own(dead, id)) continue;
      let st = null; try { st = JSON.parse(store.getItem('sqc2.p.' + id) || 'null'); } catch (e) { st = null; }
      if (!isObj(st)) continue;
      out.push({ id, name: typeof st.name === 'string' && st.name.trim() ? st.name.trim().slice(0, 40) : 'Player', hasPin: typeof st.pin === 'string' && st.pin !== '', state: st });
    }
    return out;
  }
  const pinOk = (player, pin) => !player.hasPin || (/^\d{4}$/.test(String(pin || '')) && pinHash(String(pin)) === player.state.pin);

  /* A 2D Save Code or backup file: base64 of the 2D state's JSON, no prefix (encodeSaveFile in the 2D game). Returns the state or null. */
  function decodeCode(text, atobFn) {
    const t = String(text || '').replace(/\s+/g, ''); if (!t || t.length > 3e6 || /^SQW1:/.test(t)) return null;
    try { const dec = atobFn ? atobFn(t) : Buffer.from(t, 'base64').toString('binary'); const o = JSON.parse(decodeURIComponent(escape(dec)));
      return isObj(o) && o.v === 1 && own(o, 'dust') && Array.isArray(o.pets) ? o : null; } catch (e) { return null; }
  }

  /* Map one 2D player state onto the world save's fields. The page's cleanSave() then drops anything the world can't use. */
  function toWorld(s, now) {
    if (!isObj(s)) return null;
    const w = {};
    w.dust = int(s.dust) ? s.dust : 0;
    // pets: same fields; shiny becomes 1/0; pet names (nm) stay behind
    w.pets = Array.isArray(s.pets) ? s.pets.filter(isObj).map((p) => ({ u: p.u, id: p.id, sh: p.sh ? 1 : 0, at: int(p.at) ? p.at : 0, age: p.age, xp: p.xp, nova: p.nova, needs: Array.isArray(p.needs) ? p.needs : [], fit: isObj(p.fit) ? p.fit : {} })) : [];
    w.nu = s.nu; w.active = s.active == null ? null : s.active;
    w.cr = {}; if (isObj(s.cr)) for (const [id, v] of Object.entries(s.cr)) if (isObj(v)) w.cr[id] = { n: v.n, s: int(v.s) ? v.s : 0 };
    if (isObj(s.free)) w.free = Object.assign({}, s.free);
    w.beaten = Array.isArray(s.beaten) ? s.beaten.slice() : [];
    w.lum = isObj(s.lum) ? Object.keys(s.lum) : [];
    if (int(s.grad) && s.grad > 0) w.grad = s.grad;
    w.q = isObj(s.q) ? JSON.parse(JSON.stringify(s.q)) : {};
    w.el = isObj(s.el) ? Object.assign({}, s.el) : {};
    w.elSeen = isObj(s.elSeen) ? Object.assign({}, s.elSeen) : {};
    w.fits = isObj(s.fits) ? Object.assign({}, s.fits) : {};
    w.stats = isObj(s.stats) ? Object.assign({}, s.stats) : {};
    // lessons: 2D 'new' means not started, which the world shows by having no state
    w.learn = {}; if (isObj(s.learn)) for (const [id, v] of Object.entries(s.learn)) { if (!isObj(v)) continue; const o = {};
      if (['tested', 'learned', 'needs'].includes(v.s)) o.s = v.s; if (v.first === 'n' || v.first === 't') o.first = v.first; if (v.last === 'pass' || v.last === 'fail') o.last = v.last; if (v.lab) o.lab = 1; if (int(v.at) && v.at > 0) o.at = v.at; if (o.s) o.read = 1;
      if (Object.keys(o).length) w.learn[id] = o; }
    // transfer checks: 2D keeps right/wrong counts; the world keeps whether the check is answered right
    w.xq = {}; if (isObj(s.xq)) for (const [id, v] of Object.entries(s.xq)) if (isObj(v) && int(v.r) && int(v.w) && v.r + v.w > 0) w.xq[id] = { ok: v.r > 0 && v.r >= v.w, at: 0 };
    w.att = Array.isArray(s.att) ? s.att.filter((x) => typeof x === 'string').slice(-30) : [];
    if (isObj(s.pendEgg)) w.pendEgg = { egg: s.pendEgg.egg, free: !!s.pendEgg.free };
    if (typeof s.lastDaily === 'string') w.lastDaily = s.lastDaily;
    if (int(s.bk) && s.bk > 0) w.bk = s.bk;
    const set = isObj(s.set) ? s.set : {};
    if (set.sound === false) w.sound = false;
    if (set.haptic === false) w.hapOff = 1;
    if (isObj(set.ar)) w.arSet = Object.assign({}, set.ar);
    if (typeof set.track === 'string' && set.track !== 'mix' && set.music !== false) w.music = set.track;
    w.from2d = int(now) && now > 0 ? now : Date.now();
    return w;
  }

  /* What stays behind, in plain words for the player (only the parts this save actually has). */
  function leftBehind(s) {
    const out = []; if (!isObj(s)) return out;
    if (Array.isArray(s.mods) && s.mods.some(Boolean)) out.push('station modules');
    if (Array.isArray(s.pets) && s.pets.some((p) => p && p.nm)) out.push('pet names');
    out.push('your player name and PIN');
    return out;
  }

  const api = { pinHash, listPlayers, pinOk, decodeCode, toWorld, leftBehind };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.SQC_FROM2D = api;
})(typeof window !== 'undefined' ? window : this);
