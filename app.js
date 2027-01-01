// Sketchy v3: game logic. Firebase Realtime Database + anonymous auth.
(function () {
'use strict';
const INKS = window.SK_INKS, RED = window.SK_RED, INK_NAMES = Object.keys(INKS);
const TOKENS = 5;
const DEF = { rounds: 8, draw: 75, discuss: 180, pick: 10, frame: 15, erase: 2, nobody: false, skMult: 1, deck: 'mix' };
const WARMUPS = ['Give the bandit a disguise', 'Give the bandit a hat', 'Give the bandit a pet', 'Give the bandit a getaway vehicle', 'Give the bandit a moustache', 'Draw the bandit\'s loot', 'Give the bandit a hairdo', 'Put the bandit somewhere sunny'];
const PHASES_ROUND = ['draw', 'frame', 'discuss', 'lockin', 'reveal', 'score'];

const $ = s => document.querySelector(s);
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const fmt = n => { if (n == null || isNaN(n)) return '–'; const v = Math.round(n); return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v); };
const pcol = n => n > 0 ? 'var(--good)' : n < 0 ? 'var(--bad)' : '#4A453E';
const clean = o => JSON.parse(JSON.stringify(o));
function toast(t) { const d = document.createElement('div'); d.className = 'err toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 3500); }

// ---------- Firebase ----------
firebase.initializeApp(window.SKETCHY_FIREBASE);
const db = firebase.database();
let me = null, offset = 0;
const now = () => Date.now() + offset;
db.ref('.info/serverTimeOffset').on('value', s => { if (!clockSamples.length) offset = s.val() || 0; else syncClock(); });
// Firebase's own offset is measured once, at connection, and ignores the trip time (bad on a VPN).
// So each phone also times a round trip to the server, and trusts the fastest recent one.
let clockSamples = [], clockBusy = false, clockAt = 0;
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('no reply from the server')), ms))]);
async function syncClock() {
  if (clockBusy || !me || !code) return; clockBusy = true; clockAt = Date.now();
  try {
    const ref = db.ref(`bets/${code}/clock/${me}`); // own slot only: nobody listens to it
    for (let i = 0; i < 3; i++) {
      const a = Date.now(); await withTimeout(ref.set(firebase.database.ServerValue.TIMESTAMP), 4000); const b = Date.now();
      const v = (await withTimeout(ref.get(), 4000)).val();
      if (typeof v === 'number' && b >= a) clockSamples.push({ at: b, rtt: b - a, off: v - (a + b) / 2 });
    }
    clockSamples = clockSamples.filter(x => Date.now() - x.at < 120000);
    if (clockSamples.length) offset = clockSamples.reduce((m, x) => x.rtt < m.rtt ? x : m).off;
  } catch (e) { /* keep the last good offset */ }
  clockBusy = false;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { clockSamples = []; syncClock(); } });

// ---------- state ----------
let code = store.get('sketchy3_code') || '';
let game = null, players = {}, prompt = null, drawings = {}, frame = null, warmTxt = '';
let listeners = [], roundListeners = [], roundKey = '';
let screenKey = '';
let strokes = [], tokens = {}, betRound = -1, ratingSel = {};
let skPick = null, skSel = null, frameStrokes = [], eraseLeft = 0, eraseRound = 0;
let hostBusy = false;

const isHost = () => game && game.host === me;
const S = () => Object.assign({}, DEF, (game && game.settings) || {});
const rn = () => (game.round || 0) - (game.r0 || 0);
const rlabel = () => 'Round ' + rn() + (S().rounds > 0 ? ' of ' + S().rounds : '');
const removed = () => (game && game.removed) || [];
const isOut = (u, g, pl) => { g = g || game; pl = pl || P(u); if (!g) return false; if ((g.removed || []).includes(u)) return true; const t = (g.removedAt || {})[u]; return !!t && !((pl && pl.joined || 0) > t); };
const roster = () => Object.values(players).filter(p => p && p.uid && !isOut(p.uid, game, p)).sort((a, b) => (a.joined || 0) - (b.joined || 0));
const playing = () => roster().filter(p => !p.watch);
const watchers = () => roster().filter(p => p.watch);
const P = u => players[u] || { name: u === 'none' ? 'Nobody' : '?', ink: null };
const nm = u => u === 'none' ? 'Nobody' : P(u).name || '?';
const inkOf = u => u === 'none' ? '#5E5850' : (INKS[P(u).ink] || '#5E5850');
const avatar = (u, s) => u === 'none' ? '' : window.skHead(P(u).ink || 'Charcoal', s || 22, P(u).ch);
const nameTag = (u, s) => `<span style="display:inline-flex;align-items:center;gap:3px;color:${inkOf(u)}">${avatar(u, s)}${esc(nm(u))}</span>`;
const cur = () => (game && game.cur) || {};
const ps = () => cur().ps || [];
const live = () => ps().filter(u => !P(u).bot && !isOut(u) && !P(u).watch);
const optsFor = u => ps().filter(x => x !== u).concat(cur().nob ? ['none'] : []);

// ---------- boot ----------
firebase.auth().onAuthStateChanged(u => {
  if (!u) { firebase.auth().signInAnonymously().catch(e => { $('#app').innerHTML = '<div class="card err">Could not sign in: ' + esc(e.message) + '</div>'; }); return; }
  me = u.uid;
  if (code) watch(code); else render();
});
setInterval(tick, 250);

function detach(list) { list.forEach(([ref, ev, fn]) => ref.off(ev, fn)); list.length = 0; }
function on(list, path, fn) { const ref = db.ref(path); const cb = s => fn(s.val(), s); ref.on('value', cb, () => {}); list.push([ref, 'value', cb]); }

function watch(c) {
  code = c; store.set('sketchy3_code', c);
  clockSamples = []; syncClock();
  detach(listeners); detach(roundListeners); roundKey = '';
  on(listeners, 'games/' + c, v => {
    if (!v) { game = null; code = ''; store.set('sketchy3_code', ''); render(); return; }
    if (players[me] && isOut(me, v, players[me])) { leave(); toast('The host removed you from the game. You can rejoin with the code.'); return; }
    game = v; attachRound(); render();
  });
  on(listeners, 'players/' + c, v => { players = {}; Object.entries(v || {}).forEach(([k, p]) => { if (p) players[k] = Object.assign({ uid: k }, p); }); render(); });
  const pr = db.ref('players/' + c + '/' + me + '/online');
  db.ref('.info/connected').on('value', s => { if (s.val() && code === c && players[me]) { pr.onDisconnect().set(false); pr.set(true); } });
}
function attachRound() {
  const k = code + ':' + (game.round || 0);
  if (k === roundKey) return;
  roundKey = k; detach(roundListeners);
  prompt = null; drawings = {}; frame = null; skPick = null; skSel = null; frameStrokes = [];
  const r = game.round || 0; if (!r) return;
  on(roundListeners, `prompts/${code}/${r}/${me}`, v => { prompt = v; render(); });
  on(roundListeners, `drawings/${code}/${r}`, v => { drawings = v || {}; paintAll(); });
  on(roundListeners, `frames/${code}/${r}`, v => { frame = v; paintAll(); });
}

// ---------- writes ----------
function gWrite(patch) { Object.assign(game, patch); game.v = (game.v || 0) + 1; return db.ref('games/' + code).set(clean(game)).catch(e => toast('Save failed: ' + e.message)); }
function pWrite(u, patch) { if (players[u]) Object.assign(players[u], patch); return db.ref(`players/${code}/${u}`).update(clean(patch)).catch(e => toast('Save failed: ' + e.message)); }

// ---------- scenes ----------
function buildScene(ids) {
  const which = S().deck === 'new' || (S().deck === 'mix' && Math.random() < 0.5) ? 'new' : 'classic';
  const deck = which === 'new' ? window.SKETCHY_DECK_NEW : window.SKETCHY_DECK; const key = which === 'new' ? 'sketchy4_used_new' : 'sketchy3_used'; let used = [];
  try { used = JSON.parse(store.get(key) || '[]'); } catch (e) {}
  let pool = deck.map((_, i) => i).filter(i => !used.includes(i));
  if (!pool.length) { pool = deck.map((_, i) => i); used = []; }
  const di = pool[Math.floor(Math.random() * pool.length)];
  store.set(key, JSON.stringify(used.concat(di)));
  const si = which === 'new' ? 'n' + di : di;
  const sc = deck[di]; const names = ids.map(nm);
  const useNames = Math.random() < 1 / 3 && names.length >= 2;
  const base = [], vari = [], slots = [];
  sc.forEach((p, i) => {
    if (typeof p === 'string') { base.push(p); vari.push(p); return; }
    let opts = p.filter(x => x !== '@'); if (p[0] === '@' && useNames) opts = names;
    const b = Math.floor(Math.random() * opts.length); base.push(opts[b]); vari.push(opts[b]);
    if (opts.length > 1) slots.push({ i, opts, b });
  });
  const sw = slots[Math.floor(Math.random() * slots.length)];
  let a = Math.floor(Math.random() * (sw.opts.length - 1)); if (a >= sw.b) a++;
  vari[sw.i] = sw.opts[a];
  return { si, base, vari, swap: sw.i };
}
const sceneHtml = (parts, hl) => (parts || []).map((t, i) => i === hl ? '<mark>' + esc(t) + '</mark>' : esc(t)).join('');

// ---------- host flow ----------
async function startRound() {
  const ids = playing().map(p => p.uid); const N = ids.length;
  if (N < 2) { toast('Need at least 2 players'); return; }
  const r = (game.round || 0) + 1; const sc = buildScene(ids); const s = S();
  const nob = !!s.nobody || N === 2;
  let sk = ids[Math.floor(Math.random() * N)];
  if (nob && Math.random() < 1 / (N + 1)) sk = null;
  secretMem = null; await db.ref('secrets/' + code).set(clean({ host: me, r, sk, base: sc.base, vari: sc.vari, swap: sc.swap, si: sc.si }));
  secretMem = { code, host: me, r, sk, base: sc.base, vari: sc.vari, swap: sc.swap, si: sc.si };
  const pr = {};
  ids.forEach(u => { if (!P(u).bot) pr[`prompts/${code}/${r}/${u}`] = { text: (u === sk ? sc.vari : sc.base).join(''), warm: WARMUPS[(r - 1) % WARMUPS.length] }; });
  await db.ref().update(pr);
  await gWrite({ phase: 'draw', round: r, cur: { n: rn() + 1, ps: ids, nob }, deadline: now() + s.draw * 1000 });
  ids.filter(u => P(u).bot).forEach(u => { db.ref(`drawings/${code}/${r}/${u}`).set(botDrawing()); pWrite(u, { done: r }); });
}
let secretMem = null;
async function getSecret() {
  if (secretMem && secretMem.code === code && secretMem.r === game.round) return secretMem;
  const v = (await withTimeout(db.ref('secrets/' + code).get(), 6000)).val();
  if (!v || v.r !== game.round) throw new Error('could not load this round. Try again.');
  return v;
}
async function startFrame() {
  const s = S(), r = game.round;
  const sec = await getSecret();
  await gWrite({ phase: 'frame', deadline: now() + (s.pick + s.frame) * 1000, pickEnd: now() + s.pick * 1000 });
  if (sec.sk) {
    if (P(sec.sk).bot) {
      const others = ps().filter(u => u !== sec.sk);
      const t = others[Math.floor(Math.random() * others.length)];
      db.ref(`frames/${code}/${r}`).set({ target: t, s: botDrawing(1) });
    } else {
      db.ref(`prompts/${code}/${r}/${sec.sk}/reveal`).set({ real: sec.base.join(''), mine: sec.vari.join(''), realParts: sec.base, mineParts: sec.vari, swap: sec.swap });
    }
  }
}
async function startDiscuss() {
  const s = S(), r = game.round;
  const sec = await getSecret();
  await gWrite({ phase: 'discuss', deadline: now() + s.discuss * 1000, cur: Object.assign({}, cur(), { baseText: (sec.base || []).join('') }) });
  ps().filter(u => P(u).bot).forEach(u => {
    const o = optsFor(u); const t = {}; let left = TOKENS;
    while (left > 0 && Math.random() < 0.8) { const x = o[Math.floor(Math.random() * o.length)]; t[x] = (t[x] || 0) + 1; left--; }
    db.ref(`bets/${code}/${r}/${u}`).set({ t });
  });
}
function startLockin() { gWrite({ phase: 'lockin', deadline: now() + 10000 }); }
async function doReveal() {
  await withTimeout(gWrite({ phase: 'reveal', deadline: 0, cur: Object.assign({}, cur(), { bets: null, got: false, miss: null }) }), 5000).catch(() => {});
  await collectBets();
}
// Read everyone's tokens. Failed reads are retried, then reported, never silently scored as "held".
// It always finishes (about 15 s at worst) and the host can skip the wait, so a round can't get stuck.
let skipCollect = false;
async function collectBets() {
  skipCollect = false; const r = game.round, t0 = Date.now(); const B = Object.assign({}, cur().bets || {});
  let need = (cur().miss || ps()).slice(), tries = 0, err = '';
  const readOne = async u => {
    try {
      const v = (await withTimeout(db.ref(`bets/${code}/${r}/${u}`).get(), 4000)).val();
      if (!v && !P(u).bot && P(u).lockedR === r) { err = 'locked in but nothing saved'; return u; }
      B[u] = normTokens(v && v.t, optsFor(u)); return null;
    } catch (e) { err = String(e && e.message || e).slice(0, 80); return u; }
  };
  while (need.length && tries < 3 && !skipCollect) {
    if (tries) await new Promise(f => setTimeout(f, 700));
    tries++;
    const all = Promise.all(need.map(readOne));
    const skip = new Promise(f => { const i = setInterval(() => { if (skipCollect) { clearInterval(i); f(null); } }, 100); all.then(() => clearInterval(i)); });
    need = (await Promise.race([all, skip]) || need.map(u => B[u] ? null : u)).filter(Boolean);
  }
  if (!game || game.round !== r || game.phase !== 'reveal') return;
  const fast = clockSamples.length ? Math.min(...clockSamples.map(x => x.rtt)) : null;
  await withTimeout(gWrite({ cur: Object.assign({}, cur(), { bets: B, got: true, miss: need.length ? need : null, col: { tries, ms: Date.now() - t0, rtt: fast, err: err || null } }) }), 5000).catch(() => {});
}
async function doScore() {
  const sec = await getSecret();
  const c = cur(); const res = score(c.ps, sec.sk || null, c.nob, c.bets || {});
  await gWrite({ phase: 'score', cur: Object.assign({}, c, { sk: sec.sk || null, baseParts: sec.base, variParts: sec.vari, swap: sec.swap, si: sec.si, res, frameTarget: frame && frame.target || null }) });
}
async function nextRound() {
  const c = cur(); const totals = Object.assign({}, game.totals || {});
  Object.entries(c.res.round).forEach(([u, v]) => totals[u] = (totals[u] || 0) + v);
  const rec = { n: c.n, round: game.round, ps: c.ps, nob: !!c.nob, sk: c.sk || null, bets: c.bets, res: c.res, base: c.baseParts, vari: c.variParts, swap: c.swap, si: c.si, frameTarget: c.frameTarget || null, miss: c.miss || null, col: c.col || null };
  const hist = (game.hist || []).concat([rec]);
  if (S().rounds > 0 && c.n >= S().rounds) { await gWrite({ totals, hist, phase: 'end', deadline: 0 }); archive(); }
  else { game.totals = totals; game.hist = hist; archive(); await startRound(); }
}
function endNow() { gWrite({ phase: 'end', deadline: 0, cur: null }); archive(); }
function archiveData() {
  const names = {}, inks = {}; Object.values(players).forEach(p => { names[p.uid] = p.name; inks[p.uid] = p.ink + (p.ch ? '/' + p.ch : ''); });
  return clean({ code, started: game.created || null, t: Date.now(), phase: game.phase, names, inks, settings: S(), hist: game.hist || [], totals: game.totals || {} });
}
function archive() { db.ref('archive/' + code + '_' + (game.r0 || 0)).set(archiveData()).catch(() => {}); }
async function hostStep(fn) { if (hostBusy) return; hostBusy = true; try { await fn(); } catch (e) { toast('Error: ' + e.message); } hostBusy = false; }
function nextPhase() {
  const ph = game.phase;
  if (ph === 'reveal' && hostBusy) { skipCollect = true; return; }
  if (hostBusy) { toast('Still saving. Check your connection if this lasts.'); return; }
  hostStep(async () => {
    if (ph === 'lobby' || ph === 'end') await startRound();
    else if (ph === 'draw') await startFrame();
    else if (ph === 'frame') await startDiscuss();
    else if (ph === 'discuss') { allLocked() ? await doReveal() : startLockin(); }
    else if (ph === 'lockin') await doReveal();
    else if (ph === 'reveal') await doScore();
    else if (ph === 'score') await nextRound();
  });
}
const allLocked = () => live().length > 0 && live().every(u => players[u] && players[u].lockedR === game.round);
function tick() {
  if (game && game.deadline && Date.now() - clockAt > 20000) syncClock();
  if (game && game.deadline) {
    const el = $('#timer');
    if (el) {
      const u = el.dataset.until, end = u === 'pick' ? game.pickEnd : game.deadline, ms = Math.max(0, end - now()), s = Math.ceil(ms / 1000);
      el.textContent = u ? s + 's' : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
      el.classList.toggle('low', s <= (u === 'pick' ? 3 : u ? 5 : 10));
      const f = $('#stagefill'); if (f) f.style.width = Math.min(100, ms / (u === 'pick' ? S().pick * 1000 : doodleMs) * 100) + '%';
    }
    const ex = $('#extra'); if (ex && game.pickEnd) ex.textContent = S().frame + Math.max(0, Math.ceil((game.pickEnd - now()) / 1000));
    if (game.phase === 'frame' && prompt && prompt.reveal && !skPick && game.pickEnd && now() > game.pickEnd) { const o = ps().filter(u => u !== me); confirmPick(skSel && o.includes(skSel) ? skSel : o[Math.floor(Math.random() * o.length)]); }
  }
  if (!isHost() || hostBusy || !game) return;
  const t = now(), ph = game.phase;
  if (ph === 'draw') { if (t > game.deadline || live().every(u => players[u] && players[u].done === game.round)) hostStep(startFrame); }
  else if (ph === 'frame') { if (t > game.deadline + 600) hostStep(startDiscuss); }
  else if (ph === 'discuss') {
    const n = live().filter(u => players[u] && players[u].lockedR === game.round).length;
    if (allLocked()) hostStep(doReveal);
    else if (t > game.deadline || (live().length && n > live().length / 2)) { hostBusy = true; startLockin(); setTimeout(() => hostBusy = false, 500); }
  }
  else if (ph === 'lockin') { if (t > game.deadline + 1500 || allLocked()) hostStep(doReveal); }
  else if (ph === 'reveal') { if (!cur().got && !cur().bets) hostStep(collectBets); } // e.g. the host's page reloaded mid-collection
}

// ---------- scoring ----------
const stackCost = n => n * (n + 1) / 2;
function normTokens(t, opts) { const o = {}; let left = TOKENS; opts.forEach(x => { const v = Math.max(0, Math.min(left, Math.floor(+((t || {})[x]) || 0))); if (v) { o[x] = v; left -= v; } }); return o; }
function accFor(t, target, K) { const per = {}; let total = 0; Object.entries(t || {}).forEach(([o, n]) => { const v = o === target ? (K - 1) * n : -stackCost(n); per[o] = v; total += v; }); return { per, total }; }
function score(ids, sk, nob, B) {
  const K = ids.length - 1 + (nob ? 1 : 0); const target = sk || 'none'; const m = +S().skMult || 1;
  const acc = {}, sus = {}, round = {};
  ids.forEach(b => { if (b !== sk) acc[b] = accFor(B[b], target, K); });
  const voters = ids.filter(v => v !== sk);
  ids.forEach(i => {
    let on = 0; voters.forEach(v => { if (v !== i) on += (B[v] || {})[i] || 0; });
    if (i === sk) { let wrong = 0; voters.forEach(v => Object.entries(B[v] || {}).forEach(([o, n]) => { if (o !== 'none' && o !== sk) wrong += n; })); sus[i] = { on, wrong, total: m * (wrong - on) }; }
    else sus[i] = { on, total: -on };
  });
  ids.forEach(u => round[u] = (acc[u] ? acc[u].total : 0) + sus[u].total);
  return { acc, sus, round, K };
}

// ---------- drawing helpers ----------
function decode(s) { if (!s) return []; return String(s).split('|').filter(Boolean).map(t => { const [c, p] = t.split(':'); return { c: +c, pts: (p || '').split(',').map(Number) }; }); }
const encode = a => a.map(s => s.c + ':' + s.pts.map(Math.round).join(',')).join('|');
function drawStrokes(ctx, arr, scale, color) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  arr.forEach(s => {
    ctx.globalCompositeOperation = s.c === 1 ? 'destination-out' : 'source-over';
    ctx.strokeStyle = color; ctx.lineWidth = (s.c ? 30 : 6) * scale; ctx.beginPath();
    for (let i = 0; i < s.pts.length; i += 2) { const x = s.pts[i] * scale, y = s.pts[i + 1] * scale; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    if (s.pts.length === 2) ctx.lineTo(s.pts[0] * scale + .1, s.pts[1] * scale);
    ctx.stroke();
  });
  ctx.globalCompositeOperation = 'source-over';
}
function paint(cv, layers, guide) {
  const w = cv.width, h = cv.height, sc = w / 600, ctx = cv.getContext('2d');
  ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#FBF8F0'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#E1E8EF'; ctx.lineWidth = Math.max(1, sc); ctx.beginPath();
  for (let x = 40 * sc; x < w; x += 40 * sc) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
  for (let y = 40 * sc; y < h; y += 40 * sc) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
  ctx.stroke();
  if (guide) guide(ctx, sc);
  layers.forEach(([arr, color]) => {
    const L = document.createElement('canvas'); L.width = w; L.height = h;
    drawStrokes(L.getContext('2d'), arr, sc, color); ctx.drawImage(L, 0, 0);
  });
}
function layersFor(u, redFrame) {
  const mine = decode(drawings[u]); const fr = frame;
  if (!fr || fr.target !== u) return [[mine, inkOf(u)]];
  const fs = decode(fr.s);
  if (!redFrame) return [[mine.concat(fs), inkOf(u)]];
  const er = fs.filter(x => x.c === 1);
  return [[mine.concat(er), inkOf(u)], [er.map(x => ({ c: 2, pts: x.pts })), 'rgba(198,40,40,.16)'], [fs, RED]];
}
function paintAll() {
  document.querySelectorAll('canvas[data-th]').forEach(cv => paint(cv, layersFor(cv.dataset.th, cv.dataset.red === '1')));
  const fc = $('#framepad'); if (fc && fc._redraw) fc._redraw();
}
function botDrawing(n) { const a = []; const k = n || 2 + Math.floor(Math.random() * 4); for (let i = 0; i < k; i++) { let x = 100 + Math.random() * 400, y = 150 + Math.random() * 500; const pts = [x, y]; for (let j = 0; j < 12; j++) { x += Math.random() * 60 - 30; y += Math.random() * 60 - 30; pts.push(x, y); } a.push({ c: 0, pts }); } return encode(a); }
function setupPad(cv, getLayers, onStroke, opts) {
  opts = opts || {}; let curS = null;
  const redraw = () => paint(cv, getLayers(curS), opts.guide);
  ['touchstart', 'touchmove', 'contextmenu', 'selectstart'].forEach(ev => cv.addEventListener(ev, e => e.preventDefault(), { passive: false }));
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 600, (e.clientY - r.top) / r.height * 800]; };
  let t0 = 0; const spent = () => curS && curS.c === 1 && opts.budget ? Date.now() - t0 : 0;
  cv.addEventListener('pointerdown', e => { e.preventDefault(); if (opts.locked && opts.locked()) return; cv.setPointerCapture(e.pointerId); const [x, y] = pos(e); curS = { c: opts.eraser ? opts.eraser() : 0, pts: [x, y] }; t0 = Date.now(); redraw(); });
  cv.addEventListener('pointermove', e => { if (!curS) return; const [x, y] = pos(e); const n = curS.pts.length; if (Math.hypot(x - curS.pts[n - 2], y - curS.pts[n - 1]) < 3) return; curS.pts.push(x, y); redraw(); if (opts.budget) { opts.budget(spent(), false); if (curS.c === 1 && spent() >= opts.budget(0, null)) end(); } });
  const end = () => { if (!curS) return; const used = spent(); const s = curS; curS = null; if (opts.budget && used) opts.budget(used, true); onStroke(s); redraw(); };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv._redraw = redraw; redraw();
}
const banditGuide = (ctx, sc) => { ctx.save(); ctx.setLineDash([8 * sc, 10 * sc]); ctx.strokeStyle = '#B8B0A2'; ctx.lineWidth = 4 * sc; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(300 * sc, 230 * sc, 70 * sc, 0, Math.PI * 2); ctx.moveTo(300 * sc, 300 * sc); ctx.lineTo(300 * sc, 520 * sc); ctx.moveTo(300 * sc, 340 * sc); ctx.lineTo(200 * sc, 440 * sc); ctx.moveTo(300 * sc, 340 * sc); ctx.lineTo(400 * sc, 440 * sc); ctx.moveTo(300 * sc, 520 * sc); ctx.lineTo(230 * sc, 690 * sc); ctx.moveTo(300 * sc, 520 * sc); ctx.lineTo(370 * sc, 690 * sc); ctx.stroke(); ctx.restore(); };

// ---------- render ----------
function setBody(cork) { document.body.classList.toggle('cork', !!cork); document.body.classList.remove('drawing'); }
function topBar(label) {
  const tot = ((game && game.totals) || {})[me] || 0;
  return `<div class="top"><span class="pill">${esc(label)}</span><div class="row" style="gap:5px">
  <button class="chip" data-act="note">✎ Note</button>${isHost() ? '<button class="chip" data-act="settings">Host</button>' : ''}<button class="chip" data-act="leave">Leave</button>
  <button class="pill" data-act="scores">Scores · ${Math.round(tot)} ▾</button></div></div>`;
}
function timerBox(extra, label) { return `<div class="tbar"><span class="row" style="gap:6px">${label || ''}${isHost() ? `<button class="chip" data-act="add30">+30s</button>${extra || ''}` : ''}</span><span class="timer" id="timer">–</span></div>`; }
function render() {
  if (!me) return;
  if (!game) { screenKey = 'home'; setBody(false); renderHome(); return; }
  const ph = game.phase; const inRound = ps().includes(me);
  let key = ph + ':' + (game.round || 0);
  if (ph === 'discuss' || ph === 'lockin') key = 'bet:' + game.round;
  if (ph === 'draw') key += ':' + (prompt ? 'p' : '');
  if (ph === 'frame') key += ':' + (prompt && prompt.reveal ? 'sk' + (skPick || '') : 'sq');
  if (ph === 'reveal' || ph === 'score') key += ':' + JSON.stringify(cur().bets || {}).length + (cur().got ? 'g' : '') + (cur().miss || []).length + (cur().col || {}).ms;
  if (ph === 'lobby' || ph === 'end') key += ':' + JSON.stringify(roster().map(p => [p.uid, p.name, p.ink, p.ch, p.online, !!p.watch])) + JSON.stringify(game.settings || {}) + game.host;
  if (PHASES_ROUND.includes(ph) && !inRound) {
    if (P(me).watch && ['reveal', 'score'].includes(ph)) { /* watchers see the normal reveal and score screens */ }
    else { key = 'wait:' + ph + game.round + (P(me).watch ? ':w' + (ph === 'discuss' || ph === 'lockin' ? Object.keys(drawings).length : '') : ''); if (key !== screenKey) { screenKey = key; renderWait(); } else patch(); return; }
  }
  if (key === screenKey) { patch(); return; }
  if (screenKey.split(':')[0] !== key.split(':')[0] || screenKey.split(':')[1] !== key.split(':')[1]) window.scrollTo(0, 0);
  screenKey = key;
  ({ lobby: renderLobby, draw: renderDraw, frame: renderFrame, discuss: renderBet, lockin: renderBet, reveal: renderReveal, score: renderScore, end: renderEnd }[ph] || renderLobby)();
  patch();
}
function whoHtml(kind) {
  return live().map(u => { const pd = players[u] || {}; const ok = kind === 'draw' ? pd.done === game.round : pd.lockedR === game.round; return `<span class="${ok ? 'ok' : ''}" style="border-color:${inkOf(u)}">${avatar(u, 18)}${ok ? '✓ ' : ''}${esc(nm(u))}</span>`; }).join('');
}
function patch() {
  const w = $('#who'); if (w) w.innerHTML = whoHtml(w.dataset.kind);
  const lb = $('#lockbanner'); if (lb) lb.style.display = game.phase === 'lockin' ? 'block' : 'none';
  const eb = $('#endbtn'); if (eb) eb.style.display = game.phase === 'lockin' ? 'none' : '';
  const db2 = $('#donebtn'); if (db2) { const d = players[me] && players[me].done === game.round; db2.textContent = d ? 'Done ✓ (tap to keep drawing)' : 'Done drawing'; }
  syncTokens();
}

function renderHome() {
  $('#app').innerHTML = `<div class="row" style="flex-wrap:nowrap;gap:12px">${window.skFig('Sketchy', 62)}<div><h1 class="mk" style="font-size:54px;line-height:1">Sketchy</h1><p style="margin:4px 0 0" class="mute">One of you is drawing something else. Nobody knows who.</p></div></div>
  <div class="card col"><label for="nm">Your name</label><input type="text" id="nm" maxlength="14" value="${esc(store.get('sketchy_name') || '')}" placeholder="e.g. Aidan" autocomplete="nickname">
  <button class="btn" data-act="create">Start a new game</button></div>
  <div class="card col"><label for="cd">Or join with a room code</label><div class="row" style="flex-wrap:nowrap"><input type="text" id="cd" maxlength="4" style="text-transform:uppercase;letter-spacing:4px" placeholder="K7QX" autocomplete="off"><button class="ghost" data-act="join">Join</button></div><button class="ghost" data-act="watchjoin" style="align-self:flex-start">Just watch</button><div class="small mute">Watchers see the drawings and scores but aren't dealt in.</div></div>
  ${howTo()}`;
}
let howOpen = false;
document.addEventListener('toggle', e => { if (e.target && e.target.id === 'howto') howOpen = e.target.open; }, true);
function howTo() {
  return `<details class="card" id="howto" ${howOpen ? 'open' : ''}><summary style="cursor:pointer;font-size:20px">How to play</summary><ol style="padding-left:20px;margin:8px 0 0" class="col">
<li>Everyone draws the same scene, except <b>Sketchy</b>, whose scene has one thing swapped. Sketchy doesn't know it's them.</li>
<li>After drawing, Sketchy finds out, and secretly adds a few lines to someone else's drawing. That player got <b>Doodled</b>. Everyone else does a warm-up sketch meanwhile.</li>
<li>The real scene is revealed. Discuss, then place your 5 tokens on whoever you suspect (or on Nobody, if that's on), or hold them.</li>
<li>A right token scores the number of options minus 1. Wrong tokens on one person cost 1, then 2, then 3… so stack only when you're sure. Held tokens score 0.</li>
<li>Squares lose 1 per token placed on them. Sketchy loses 1 per token on them, and gains 1 per token placed on a Square.</li></ol></details>`;
}
function renderWait() {
  if (P(me).watch) {
    const ph = game.phase, c = cur(), board = ph === 'discuss' || ph === 'lockin';
    setBody(board);
    $('#app').innerHTML = topBar(rlabel()) + `<div class="tbar"><span class="pill">Watching · ${board ? 'Discussion' : ph === 'frame' ? 'Hold your pens' : 'Drawing'}</span><span class="timer" id="timer">–</span></div>
    ${board ? `<div class="card"><div class="mute small">The real scene</div><div style="font-size:23px;line-height:1.15">${esc(c.baseText || '')}</div></div>
    <div class="gal">${ps().map(u => `<button class="pol" data-act="zoom" data-u="${esc(u)}" aria-label="Enlarge ${esc(nm(u))}'s drawing"><canvas data-th="${esc(u)}" width="240" height="320"></canvas><div style="color:${inkOf(u)};font-size:16px">${esc(nm(u))}</div></button>`).join('')}</div>
    <div class="card col" style="gap:4px"><span class="small mute">Locked in:</span><div class="who" id="who" data-kind="bet"></div></div>`
    : `<div class="card col"><p style="margin:0">Players are ${ph === 'frame' ? 'warming up while Sketchy gets ready' : 'drawing'}. You'll see the drawings when discussion starts.</p>${ph === 'draw' ? '<span class="small mute">Done drawing:</span><div class="who" id="who" data-kind="draw"></div>' : ''}</div>`}
    <div class="row"><button class="ghost" data-act="play">Deal me in next round</button></div>`;
    if (board) paintAll(); return;
  }
  setBody(false); $('#app').innerHTML = topBar(rlabel()) + `<div class="card"><h2 class="mk" style="font-size:26px">Hang tight</h2><p>A round is under way. You'll be dealt in next round.</p></div>`; }

function renderLobby() {
  setBody(false); const pl = playing(); const wa = watchers(); const s = S(); const host = isHost();
  const mine = players[me] || {};
  const takenBy = {}; pl.forEach(p => { if (p.ink) takenBy[p.ink] = p; });
  const mePick = mine.watch ? `<div class="card col"><h2 style="font-size:22px">You're watching</h2><p class="small" style="margin:0">You'll see everyone's drawings, the reveal and the scores, but you won't be dealt in.</p><button class="btn" data-act="play">Play instead</button></div>` : null;
  $('#app').innerHTML = `<div class="row" style="flex-wrap:nowrap;gap:12px">${window.skFig('Sketchy', 56)}<div><h1 class="mk" style="font-size:48px;line-height:1">Sketchy</h1><p style="margin:2px 0 0" class="mute small">One of you is drawing something else. Nobody knows who.</p></div></div>
  <div class="card row" style="justify-content:space-between"><div><div class="mute small">Room code</div><div class="num" style="font-weight:700;font-size:32px;letter-spacing:6px">${esc(code)}</div></div><button class="ghost" data-act="leave">Leave</button></div>
  ${mePick || `<div class="card row" style="flex-wrap:nowrap;gap:12px">${window.skFig(mine.ink || 'Charcoal', 56, mine.ch)}<div><div style="font-size:26px;line-height:1;color:${inkOf(me)}">${esc(mine.name || '')}</div><div class="small mute">${esc(window.skChar(mine.ch, mine.ink).name)} · ${esc(mine.ink || '')} ink</div></div></div>
  <div class="card col"><h2 style="font-size:22px">1. Your ink</h2><div class="inkgrid">${INK_NAMES.map(i => { const t = takenBy[i]; const isMe = t && t.uid === me; return `<button class="inkbtn ${isMe ? 'me' : ''}" data-ink="${i}" ${t && !isMe ? 'disabled' : ''} style="color:${INKS[i]};${isMe ? 'border-color:' + INKS[i] : ''}" aria-label="${i}${t ? ', ' + esc(t.name) : ''}" aria-pressed="${isMe ? 'true' : 'false'}"><span class="sw" style="background:${INKS[i]}"></span><span>${t ? esc(isMe ? 'You' : t.name) : i}</span></button>`; }).join('')}</div>
  <p class="small mute" style="margin:0">One ink each: it's your pen, your tokens and your name colour all game.</p></div>
  <div class="card col"><h2 style="font-size:22px">2. Your character</h2><div class="chgrid">${window.SK_CHARS.map(c => { const on = window.skChar(mine.ch, mine.ink).id === c.id; return `<button class="chbtn ${on ? 'on' : ''}" data-ch="${c.id}" aria-pressed="${on}" aria-label="${esc(c.name)}">${window.skHead(mine.ink || 'Charcoal', 46, c.id)}<span>${esc(c.name)}</span></button>`; }).join('')}</div>
  <p class="small mute" style="margin:0">Shown in your ink. Two players can be the same character.</p><button class="ghost" data-act="watch" style="align-self:flex-start">Just watch instead</button></div>`}
  <div class="card col"><h2 style="font-size:22px">At the table (${pl.length})</h2><div class="who">${pl.map(p => `<span style="border-color:${inkOf(p.uid)}">${avatar(p.uid, 18)}${esc(p.name)}${p.uid === game.host ? ' · host' : ''}${p.bot ? ' · bot' : ''}${!p.bot && p.online === false ? ' · away' : ''}${host && p.uid !== me ? `<button class="kick" data-act="kick" data-u="${esc(p.uid)}" aria-label="Remove ${esc(p.name)}">✕</button>` : ''}</span>`).join('')}</div>${wa.length ? `<div class="small"><span class="mute">Watching:</span> ${wa.map(p => esc(p.name) + (host && p.uid !== me ? ` <button class="kick" data-act="kick" data-u="${esc(p.uid)}" aria-label="Remove ${esc(p.name)}">✕</button>` : '')).join(', ')}</div>` : ''}${host && (pl.length + wa.length) > 1 ? '<div class="small mute">Tap ✕ to remove someone.</div>' : ''}</div>
  <div class="card col small"><div class="row" style="justify-content:space-between"><h2 style="font-size:22px">Settings</h2>${host ? '<button class="chip" data-act="settings">Edit</button>' : ''}</div>
  <div>Rounds ${s.rounds > 0 ? s.rounds : 'endless'} · ${s.deck === 'new' ? 'New deck (beta) · ' : s.deck === 'mix' ? 'Mixed decks · ' : ''} Drawing ${secs(s.draw)} · Discussion ${secs(s.discuss)}</div><div>Framing ${s.pick + s.frame}s${s.erase ? ' (' + s.erase + 's eraser)' : ''} · ${TOKENS} tokens · "Maybe nobody" ${s.nobody || pl.length === 2 ? 'on' : 'off'} · Sketchy ×${s.skMult}</div></div>
  ${host ? `<div class="row"><button class="ghost" data-act="bot">+ Add a bot (testing)</button></div><button class="btn" data-act="next" ${pl.length < 2 ? 'disabled' : ''}>Start game</button>` : '<div class="card">Waiting for the host to start…</div>'}
  ${howTo()}`;
}
const secs = n => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');

function renderDraw() {
  setBody(false); document.body.classList.add('drawing');
  strokes = decode(drawings[me] || '');
  let eraser = false;
  $('#app').innerHTML = topBar(rlabel()) + timerBox('<button class="chip" data-act="next">End drawing</button>', '<span class="small mute">Time left</span>') + `
  <div class="card" style="transform:rotate(-1deg)"><div class="mute small">Your scene · draw it</div><div style="font-size:25px;line-height:1.15">${esc(prompt ? prompt.text : '…')}</div></div>
  <canvas id="pad" class="pad" width="600" height="800" aria-label="Drawing area"></canvas>
  <div class="tools"><div class="row" style="gap:6px;flex-wrap:nowrap"><button class="ico on" data-tool="pen" aria-label="Pen"><span style="width:26px;height:26px;border-radius:13px;background:${inkOf(me)}"></span></button>
  <button class="ico" data-tool="eraser" aria-label="Eraser"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#24211D" stroke-width="2" aria-hidden="true"><path d="M16 4l5 5-10 10H6l-3-3z"/><path d="M11 9l5 5"/></svg></button></div>
  <span class="row" style="gap:4px;flex-wrap:nowrap"><button class="chip" data-act="clearall">Clear all</button><button class="ico" data-act="undo" aria-label="Undo"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#24211D" stroke-width="2" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 010 10h-3"/></svg></button></span></div>
  <button class="btn" id="donebtn" data-act="done">Done drawing</button>
  <div class="col" style="gap:4px"><span class="small mute">Done so far:</span><div class="who" id="who" data-kind="draw"></div></div>
  <p class="small mute" style="margin:0;text-align:center">Nobody knows who's Sketchy. Not even Sketchy.</p>`;
  const cv = $('#pad');
  setupPad(cv, cs => [[cs ? strokes.concat([cs]) : strokes, inkOf(me)]], s => { strokes.push(s); saveDrawing(); },
    { eraser: () => eraser ? 1 : 0, locked: () => game.phase !== 'draw' || (players[me] && players[me].done === game.round) });
  document.querySelectorAll('[data-tool]').forEach(b => b.addEventListener('click', () => { eraser = b.dataset.tool === 'eraser'; document.querySelectorAll('[data-tool]').forEach(x => x.classList.toggle('on', x === b)); }));
}
let saveT = null;
function saveDrawing(nowFlag) { clearTimeout(saveT); const f = () => db.ref(`drawings/${code}/${game.round}/${me}`).set(encode(strokes)); if (nowFlag) f(); else saveT = setTimeout(f, 600); }

function renderFrame() {
  setBody(false); document.body.classList.add('drawing');
  const r = game.round;
  if (prompt && prompt.reveal) {
    const rv = prompt.reveal, others = ps().filter(u => u !== me);
    const real = rv.realParts ? sceneHtml(rv.realParts, rv.swap) : esc(rv.real);
    const mine = rv.mineParts ? sceneHtml(rv.mineParts, rv.swap) : esc(rv.mine);
    if (!skPick) {
      $('#app').innerHTML = stageBar(1) + `
      <div class="skbanner">${window.skFig('Sketchy', 46)}<div class="col" style="gap:2px"><div class="mk" style="font-size:30px;line-height:1">You're Sketchy!</div><b>Don't react. Keep a straight face.</b></div></div>
      <div class="card col" style="gap:4px"><div class="small mute">The real scene was</div><div style="font-size:23px;line-height:1.15">${real}</div><div class="small mute">You drew: ${mine}</div></div>
      <div class="card col" style="gap:8px"><h2 class="mk" style="font-size:22px">Who will you Doodle on?</h2>
      <div class="small">Tap a drawing to choose it, then tap it again or press the button. Pick fast: any picking time you don't use is added to your doodling time.</div>
      <div class="gal3">${others.map(u => `<button class="pol pick" data-pick="${esc(u)}" aria-pressed="false"><canvas data-th="${esc(u)}" width="240" height="320"></canvas><div style="color:${inkOf(u)};font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(nm(u))}</div></button>`).join('')}</div></div>
      <div class="stickybtm"><button class="btn" id="pickbtn" data-act="confirmpick" disabled style="width:100%">Tap a drawing first</button></div>`;
      paintAll(); markSel();
    } else {
      const t = skPick; frameStrokes = decode(frame && frame.target === t ? frame.s : '');
      if (eraseRound !== r) { eraseRound = r; eraseLeft = (+S().erase || 0) * 1000; }
      let eraser = false;
      doodleMs = Math.max(1000, game.deadline - now());
      $('#app').innerHTML = stageBar(2) + `
      <div class="small">Real scene: ${real}</div>
      <canvas id="framepad" class="pad" width="600" height="800" aria-label="${esc(nm(t))}'s drawing"></canvas>
      <div class="tools"><div class="row" style="gap:6px;flex-wrap:nowrap"><button class="ico on" data-ftool="pen" aria-label="Pen"><span style="width:26px;height:26px;border-radius:13px;background:${inkOf(t)}"></span></button>
      ${eraseLeft > 0 || S().erase ? `<button class="ico" data-ftool="eraser" aria-label="Eraser"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#24211D" stroke-width="2" aria-hidden="true"><path d="M16 4l5 5-10 10H6l-3-3z"/><path d="M11 9l5 5"/></svg></button><span class="num small" id="eraseleft"></span>` : ''}</div>
      <span class="small mute">You draw in ${esc(nm(t))}'s ink</span></div>
      <p class="small mute" style="margin:0;text-align:center">${esc(nm(t))} won't see your changes until the reveal, when they show in red.</p>`;
      const showLeft = () => { const el = $('#eraseleft'); if (el) el.textContent = (eraseLeft / 1000).toFixed(1) + ' s'; const b = document.querySelector('[data-ftool="eraser"]'); if (b) b.disabled = eraseLeft <= 0; if (eraseLeft <= 0 && eraser) { eraser = false; document.querySelectorAll('[data-ftool]').forEach(x => x.classList.toggle('on', x.dataset.ftool === 'pen')); } };
      const cv = $('#framepad');
      setupPad(cv, cs => [[decode(drawings[t]).concat(frameStrokes, cs ? [cs] : []), inkOf(t)]],
        st => { frameStrokes.push(st); db.ref(`frames/${code}/${r}`).set({ target: t, s: encode(frameStrokes) }); showLeft(); },
        { eraser: () => eraser && eraseLeft > 0 ? 1 : 0, locked: () => game.phase !== 'frame' || now() > game.deadline,
          budget: (ms, done) => { if (done === null) return eraseLeft; const el = $('#eraseleft'); if (done) { eraseLeft = Math.max(0, eraseLeft - ms); showLeft(); } else if (el) el.textContent = (Math.max(0, eraseLeft - ms) / 1000).toFixed(1) + ' s'; return eraseLeft; } });
      document.querySelectorAll('[data-ftool]').forEach(b => b.addEventListener('click', () => { if (b.disabled) return; eraser = b.dataset.ftool === 'eraser'; document.querySelectorAll('[data-ftool]').forEach(x => x.classList.toggle('on', x === b)); }));
      showLeft();
    }
  } else {
    let warm = decode('');
    $('#app').innerHTML = `<div class="tbar"><span class="pill">Hold your pens…</span><span class="timer" id="timer">–</span></div>
    <div class="card"><div class="mk" style="font-size:24px">Warm-up sketch</div><div>${esc(prompt && prompt.warm || 'Give the bandit a disguise')}.</div><div class="small mute">Just for fun: it doesn't count, and you'll see everyone's at the end of the game.</div></div>
    <canvas id="warmpad" class="pad" width="600" height="800" aria-label="Warm-up sketch"></canvas>`;
    setupPad($('#warmpad'), cs => [[cs ? warm.concat([cs]) : warm, inkOf(me)]], s => { warm.push(s); db.ref(`warmups/${code}/${r}/${me}`).set(encode(warm)); },
      { guide: banditGuide, locked: () => game.phase !== 'frame' });
  }
}

// Sketchy's two timed stages, side by side: the live one is big and red with a draining bar.
let doodleMs = 0;
function stageBar(on) {
  const box = (n, label, body, state) => `<div class="stage ${state}"><div class="stlabel">${state === 'done' ? '✓' : n + '.'} ${label}</div>${body}${state === 'now' ? '<div class="stbar"><i id="stagefill"></i></div>' : ''}</div>`;
  return `<div class="stages">${on === 1
    ? box(1, 'Pick a victim', '<div class="sttime"><span id="timer" data-until="pick">–</span></div>', 'now') + box(2, 'Doodle', `<div class="sttime"><span id="extra">${S().frame + S().pick}</span>s</div>`, 'next')
    : box(1, 'Pick', `<div class="stname" style="color:${inkOf(skPick)}">${esc(nm(skPick))}</div>`, 'done') + box(2, 'Doodle', '<div class="sttime"><span id="timer" data-until="doodle">–</span></div>', 'now')}</div>`;
}
function markSel() {
  document.querySelectorAll('[data-pick]').forEach(b => { const on = b.dataset.pick === skSel; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  const b = $('#pickbtn'); if (b) { b.disabled = !skSel; b.textContent = skSel ? 'Doodle on ' + nm(skSel) : 'Tap a drawing first'; }
}
function confirmPick(u) { if (skPick || !u) return; skPick = u; db.ref(`frames/${code}/${game.round}`).set({ target: u, s: '' }); screenKey = ''; render(); }

// ---------- tokens ----------
function renderBet() {
  setBody(true); const c = cur(); const opts = optsFor(me);
  if (betRound !== game.round) { betRound = game.round; tokens = {}; db.ref(`bets/${code}/${game.round}/${me}`).get().then(s => { const v = s.val(); if (v && v.t) { tokens = normTokens(v.t, opts); syncTokens(); } }).catch(() => {}); }
  $('#app').innerHTML = topBar(rlabel()) + `
  <div class="tbar"><span class="row" style="gap:6px"><span class="pill">${game.phase === 'lockin' ? 'Final seconds!' : 'Discuss'}</span>${isHost() ? '<button class="chip" data-act="add30">+30s</button><button class="chip" id="endbtn" data-act="next">End discussion</button>' : ''}</span><span class="timer" id="timer">–</span></div>
  <div id="lockbanner" class="banner" style="display:none;font-size:19px;text-align:center">Discussion's over: lock in your final tokens!</div>
  <div class="card"><div class="mute small">The real scene</div><div style="font-size:23px;line-height:1.15">${esc(c.baseText || '')}</div><div class="small mute">${prompt && prompt.text === c.baseText ? 'Your scene was the same.' : 'Your scene: ' + esc(prompt ? prompt.text : '')}</div></div>
  <div class="gal">${ps().map(u => `<button class="pol" data-act="zoom" data-u="${esc(u)}" aria-label="Enlarge ${esc(nm(u))}'s drawing"><canvas data-th="${esc(u)}" width="240" height="320"></canvas><div style="color:${inkOf(u)};font-size:16px">${esc(nm(u))}${u === me ? ' (you)' : ''}</div></button>`).join('')}</div>
  <div class="card col" style="gap:6px"><div class="row" style="justify-content:space-between"><h2 class="mk" style="font-size:22px">Who's Sketchy?</h2><span class="num small" id="placed"></span></div>
  <p class="small" style="margin:0">Tap a slot to add a token. A right token scores <b style="color:var(--good)">+${opts.length - 1}</b>. Wrong tokens on one person cost 1, then 2, then 3…</p>
  ${opts.map(o => `<div class="trow"><span class="who-n" style="color:${inkOf(o)}">${avatar(o, 20)}${esc(nm(o))}</span><div class="row" style="gap:2px;flex-wrap:nowrap">${[0, 1, 2, 3, 4].map(i => `<button class="slot" data-slot="${esc(o)}" data-i="${i}" aria-label="${i + 1} token${i ? 's' : ''} on ${esc(nm(o))}"><span class="d"></span><span class="l">−${i + 1}</span></button>`).join('')}</div><span class="cost" data-cost="${esc(o)}"></span></div>`).join('')}
  <div class="small mute" id="held"></div>
  <div class="preview" id="preview"></div>
  <button class="btn" id="lockbtn" data-act="lockin">Lock in my tokens</button>
  <div class="col" style="gap:4px"><span class="small mute">Locked in (discussion ends when most of you have):</span><div class="who" id="who" data-kind="bet"></div></div></div>`;
  paintAll(); syncTokens();
}
const amLocked = () => !!(players[me] && game && players[me].lockedR === game.round);
function syncTokens() {
  if (!$('#preview') || !game) return;
  const opts = optsFor(me); const placed = Object.values(tokens).reduce((a, b) => a + b, 0); const lk = amLocked();
  document.querySelectorAll('[data-slot]').forEach(b => { const n = tokens[b.dataset.slot] || 0; const i = +b.dataset.i; const f = i < n; b.querySelector('.d').classList.toggle('f', f); b.querySelector('.d').style.background = f ? inkOf(me) : ''; b.querySelector('.l').classList.toggle('f', f); b.disabled = lk || game.phase === 'reveal'; });
  document.querySelectorAll('[data-cost]').forEach(e => { const n = tokens[e.dataset.cost] || 0; e.textContent = n ? '−' + stackCost(n) + ' if wrong' : ''; });
  $('#placed').textContent = placed + ' of ' + TOKENS + ' placed';
  $('#held').textContent = (TOKENS - placed) ? (TOKENS - placed) + ' token' + (TOKENS - placed > 1 ? 's' : '') + ' held: scores nothing either way' : '';
  const K = opts.length; const withT = opts.filter(o => tokens[o]); const without = opts.filter(o => !tokens[o]);
  const line = (label, target) => { const v = accFor(tokens, target, K).total; return `<div><span>${label}</span><b style="color:${pcol(v)}">${fmt(v)}</b></div>`; };
  $('#preview').innerHTML = withT.length ? withT.map(o => line('If it\'s ' + esc(nm(o)), o)).join('') + (without.length ? line(without.length === 1 ? 'If it\'s ' + esc(nm(without[0])) : 'If it\'s anyone else', without[0]) : '') : '<div><span>No tokens placed: you score 0 whoever it is.</span></div>';
  const lb = $('#lockbtn'); if (lb) { lb.textContent = game.phase === 'reveal' ? 'Locked' : lk ? 'Locked in ✓ (tap to unlock)' : 'Lock in my tokens'; }
}
let betT = null, resentR = -1;
const betRec = () => ({ t: tokens, n: Object.values(tokens).reduce((a, b) => a + b, 0) });
// When the reveal starts, each phone sends its tokens once more, in case an earlier save was lost.
function resendBets() { if (betRound !== game.round || resentR === game.round || !ps().includes(me)) return; resentR = game.round; clearTimeout(betT); if (betRec().n || amLocked()) db.ref(`bets/${code}/${game.round}/${me}`).set(betRec()).catch(() => {}); }
function saveTokens() { clearTimeout(betT); betT = setTimeout(() => db.ref(`bets/${code}/${game.round}/${me}`).set(betRec()).catch(e => toast('Save failed: ' + e.message)), 250); }
function tapSlot(o, i) {
  if (amLocked()) { toast('Unlock first to change your tokens'); return; }
  const n = tokens[o] || 0; const placed = Object.values(tokens).reduce((a, b) => a + b, 0);
  let want = n === i + 1 ? i : i + 1;
  if (want > n && placed - n + want > TOKENS) { toast('No tokens left: take one off someone first'); return; }
  if (want) tokens[o] = want; else delete tokens[o];
  syncTokens(); saveTokens();
}

// ---------- matrix + scoring ----------
function pips(b, n, off) { if (!n) return ''; const i = k => `<i class="${k < n ? 'f' : ''}" style="${k < n ? 'background:' + inkOf(b) : ''}"></i>`; return `<span class="pips" style="opacity:${off ? .35 : 1}"><span>${i(0)}${i(1)}</span><span>${i(2)}${i(3)}${i(4)}</span></span>`; }
function matrix(revealed) {
  const c = cur(); const B = c.bets || {}; const cols = ps().concat(c.nob ? ['none'] : []); const sk = revealed ? c.sk : undefined; const res = c.res;
  const skc = u => revealed && u === (c.sk || 'none') ? 'sk' : '';
  const head = cols.map(u => `<th scope="col" class="${skc(u)}">${u === 'none' ? '<div style="font-size:18px">∅</div>' : avatar(u, 22)}<div style="font-size:12px;color:${inkOf(u)}">${esc(nm(u))}</div></th>`).join('');
  const rows = ps().map(b => { const off = revealed && b === sk; const held = TOKENS - Object.values(B[b] || {}).reduce((a, x) => a + x, 0);
    return `<tr><th scope="row" style="color:${inkOf(b)}">${esc(nm(b))}${held ? `<div style="font-size:11px;color:#8A8377">held ${held}</div>` : ''}</th>${cols.map(u => `<td class="${skc(u)}">${u === b ? '' : pips(b, (B[b] || {})[u] || 0, off)}</td>`).join('')}<td style="text-align:right;font:700 14px Inter,sans-serif">${revealed && res ? (off ? '<span style="font:11px Patrick Hand,cursive;color:#8A8377">off the books</span>' : `<span style="color:${pcol(res.acc[b].total)}">${fmt(res.acc[b].total)}</span>`) : ''}</td></tr>`; }).join('');
  const onCount = u => ps().reduce((a, b) => a + (b === u || (revealed && b === sk) ? 0 : (B[b] || {})[u] || 0), 0);
  let foot = `<tr><th scope="row">Tokens on</th>${cols.map(u => `<td class="${skc(u)}">${onCount(u)}</td>`).join('')}<td><br></td></tr>`;
  if (revealed && res) {
    foot += `<tr><th scope="row">Suspicion</th>${cols.map(u => `<td class="${skc(u)}">${u === 'none' ? '' : `<span style="color:${pcol(res.sus[u].total)}">${fmt(res.sus[u].total)}</span>`}</td>`).join('')}<td><br></td></tr>`;
    foot += `<tr><th scope="row" style="border-top:2px solid var(--ink)"><b>Round</b></th>${cols.map(u => `<td class="${skc(u)}" style="border-top:2px solid var(--ink)">${u === 'none' ? '' : `<span style="color:${pcol(res.round[u])}">${fmt(res.round[u])}</span>`}</td>`).join('')}<td style="border-top:2px solid var(--ink)"><br></td></tr>`;
  }
  return `<div style="overflow-x:auto"><table class="mx"><thead><tr><th scope="col" style="text-align:left;font-size:11px;color:var(--mute);line-height:1.1">BY ↓<br>ON →</th>${head}<th scope="col" style="font-size:11px;color:var(--mute);text-align:right">${revealed ? 'Accuse pts' : '<br>'}</th></tr></thead><tbody>${rows}</tbody><tfoot>${foot}</tfoot></table></div>`;
}
function strip(red) { const ft = red ? cur().frameTarget : null; return `<div class="strip">${ps().map(u => `<button class="pol ${ft === u ? 'red' : ''}" data-act="zoom" data-u="${esc(u)}" data-red="${ft === u ? 1 : 0}" aria-label="Enlarge ${esc(nm(u))}'s drawing"><canvas data-th="${esc(u)}" data-red="${ft === u ? 1 : 0}" width="180" height="240"></canvas><div style="color:${inkOf(u)};font-size:14px">${esc(nm(u))}${red && u === cur().sk ? ' ★' : ''}</div></button>`).join('')}</div><div class="white small" style="margin-top:-8px">Swipe for more · tap to enlarge</div>`; }
function renderReveal() {
  setBody(true); const c = cur(); resendBets(); const ready = c.got || c.bets; const miss = (c.miss || []).map(nm).join(', ');
  $('#app').innerHTML = topBar(rlabel() + ' · Accusations') + `
  <div class="card"><div class="mute small">The real scene</div><div style="font-size:22px">${esc(c.baseText || '')}</div></div>
  ${strip(false)}
  <div class="card">${ready ? matrix(false) : '<p>Collecting tokens…</p>'}</div>
  <div class="banner">Everyone's tokens, Sketchy's included. Any protests?</div>
  ${ready && miss ? `<div class="card col" style="border:2px solid var(--red)"><div>Couldn't collect tokens from <b>${esc(miss)}</b>. ${isHost() ? 'Try again, or carry on and count them as holding.' : 'The host can try again or carry on.'}</div>${isHost() ? '<button class="ghost" data-act="recollect">Try again</button>' : ''}</div>` : ''}
  ${isHost() ? `<button class="btn" data-act="next">${!ready ? 'Skip waiting' : miss ? 'Reveal anyway' : 'Reveal Sketchy'}</button>` : '<div class="banner">Waiting for the host to reveal Sketchy…</div>'}`;
  paintAll();
}
function renderScore() {
  setBody(true); const c = cur(); const res = c.res; if (!res) { $('#app').innerHTML = '<div class="card">Scoring…</div>'; return; }
  const totals = game.totals || {}; const ft = c.frameTarget;
  const skCard = c.sk ? `<div class="card row" style="flex-wrap:nowrap">${window.skFig('Sketchy', 46)}<div class="col" style="gap:2px"><div class="mute small">Sketchy was…</div><div class="mk" style="font-size:30px;line-height:1;color:${inkOf(c.sk)}">${esc(nm(c.sk))}</div><div class="small">Everyone: ${sceneHtml(c.baseParts, c.swap)}</div><div class="small">${esc(nm(c.sk))}: ${sceneHtml(c.variParts, c.swap)}</div></div></div>`
    : `<div class="card"><div class="mute small">Sketchy was…</div><div class="mk" style="font-size:30px">Nobody!</div><div class="small">Everyone drew: ${esc((c.baseParts || []).join(''))}</div></div>`;
  const doodle = c.sk && ft ? `<div class="card row" style="flex-wrap:nowrap"><button class="pol red" data-act="zoom" data-u="${esc(ft)}" data-red="1" style="width:110px"><canvas data-th="${esc(ft)}" data-red="1" width="180" height="240"></canvas></button><div><div class="mk" style="font-size:22px;color:var(--red)">${esc(nm(ft))} got Doodled!</div><div class="small">The red lines are the ones ${esc(nm(c.sk))} added.</div></div></div>` : (c.sk ? `<div class="card small">Nobody got Doodled this round.</div>` : '');
  const order = ps().slice().sort((a, b) => ((totals[b] || 0) + res.round[b]) - ((totals[a] || 0) + res.round[a]));
  const rate = ratingSel[game.round];
  $('#app').innerHTML = topBar(rlabel() + ' · Scoring') + skCard + doodle + strip(true) + `
  <div class="card">${matrix(true)}</div>
  <div class="card"><h2 class="mk" style="font-size:22px;margin-bottom:6px">Scores after round ${c.n}</h2><table class="t"><thead><tr><th scope="col">Player</th><th scope="col">Before</th><th scope="col">Accuse</th><th scope="col">Suspicion</th><th scope="col">Now</th></tr></thead><tbody>
  ${order.map(u => `<tr><th scope="row" style="color:${inkOf(u)}">${esc(nm(u))}${u === c.sk ? ' ★' : ''}</th><td>${Math.round(totals[u] || 0)}</td><td style="color:${pcol(res.acc[u] ? res.acc[u].total : 0)}">${res.acc[u] ? fmt(res.acc[u].total) : '–'}</td><td style="color:${pcol(res.sus[u].total)}">${fmt(res.sus[u].total)}</td><td style="font-weight:700">${Math.round((totals[u] || 0) + res.round[u])}</td></tr>`).join('')}</tbody></table></div>
  <div class="card col"><span>How hard was spotting Sketchy this round? (playtest)</span><div class="row">${[['easy', 'Obvious'], ['ok', 'About right'], ['hard', 'No way to tell']].map(([v, l]) => `<button class="chip ${rate === v ? 'on' : ''}" data-rate="${v}">${l}</button>`).join('')}</div></div>
  <button class="link" data-act="howscored">How's this scored?</button>
  ${isHost() ? `<button class="btn" data-act="next">${S().rounds > 0 && c.n >= S().rounds ? 'Final results' : 'Next round'}</button>` : ''}`;
  paintAll();
}

// ---------- end of game ----------
function stats() {
  const hist = game.hist || []; const st = {};
  roster().forEach(p => st[p.uid] = { rounds: 0, sk: 0, acc: [], recv: [], skPts: [], held: 0, onInn: 0, grudge: {}, doodled: 0, framer: [] });
  hist.forEach(h => {
    const B = h.bets || {};
    h.ps.forEach(u => { const s = st[u]; if (!s) return; s.rounds++;
      if (h.frameTarget === u) s.doodled++;
      if (u === h.sk) { s.sk++; s.skPts.push(h.res.round[u]); if (h.frameTarget) { let on = 0; h.ps.forEach(v => { if (v !== h.sk) on += (B[v] || {})[h.frameTarget] || 0; }); s.framer.push(on); } return; }
      s.acc.push(h.res.acc[u].total); s.recv.push(h.res.sus[u].on);
      const b = B[u] || {}; s.held += TOKENS - Object.values(b).reduce((a, x) => a + x, 0);
      Object.entries(b).forEach(([o, n]) => { if (o !== 'none' && o !== h.sk) { s.onInn += n; s.grudge[o] = (s.grudge[o] || 0) + n; } });
    });
  });
  return st;
}
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
function awards() {
  const st = stats(); const ids = Object.keys(st);
  const pick = (f, dir, show) => { const v = ids.map(u => [u, f(st[u])]).filter(([, x]) => x != null && !isNaN(x)); if (!v.length) return null; v.sort((a, b) => dir * (a[1] - b[1])); return { u: v[0][0], val: show(v[0][1]), all: v.map(([u, x]) => [u, show(x)]) }; };
  let g = null; ids.forEach(u => Object.entries(st[u].grudge).forEach(([o, n]) => { if (!g || n > g.n) g = { u, o, n }; }));
  return { st, good: [
    ['Sharpshooter', 'Best average accusation score', pick(s => avg(s.acc), -1, x => fmt(x) + ' a round')],
    ['Squeaky Clean', 'Fewest tokens received as a Square', pick(s => avg(s.recv), 1, x => x.toFixed(1) + ' a round')],
    ['Master of Disguise', 'Best average as Sketchy', pick(s => avg(s.skPts), -1, x => fmt(x) + ' a round')],
    ['Master Framer', 'Most tokens landed on their Doodle victims', pick(s => avg(s.framer), -1, x => x.toFixed(1) + ' tokens')]],
    bad: [
    ['Witch-hunter', 'Most tokens placed on innocent people', pick(s => s.onInn, -1, x => x + ' tokens')],
    ['The Grudge', 'Most tokens on one innocent person', g && g.n > 1 ? { u: g.u, val: '→ ' + nm(g.o) + ': ' + g.n + ' tokens', all: null } : null],
    ['Shiftiest', 'Most tokens received as a Square', pick(s => avg(s.recv), -1, x => x.toFixed(1) + ' a round')],
    ['Caught Red-Handed', 'Worst single round as Sketchy', pick(s => s.skPts.length ? Math.min(...s.skPts) : null, 1, x => fmt(x))],
    ['Fence-sitter', 'Most tokens held', pick(s => s.held || null, -1, x => x + ' tokens')],
    ['Doodle Magnet', 'Got Doodled the most', pick(s => s.doodled || null, -1, x => x + ' time' + (x > 1 ? 's' : ''))]] };
}
let warmOpen = false;
document.addEventListener('toggle', e => { if (e.target && e.target.id === 'warmups') { warmOpen = e.target.open; if (warmOpen) loadWarmups(); } }, true);
function renderEnd() {
  setBody(true); const totals = game.totals || {}; const ids = roster().filter(p => !p.watch || totals[p.uid] != null).map(p => p.uid).sort((a, b) => (totals[b] || 0) - (totals[a] || 0));
  const A = awards(); window._aw = A;
  const tv = ids.map(u => totals[u] || 0), lo = Math.min(...tv, 0), hi = Math.max(...tv, 1);
  const card = (x, i, ig) => { const [t, d, r] = x; if (!r) return ''; return `<button class="award ${ig ? 'ig' : ''}" data-award="${ig ? 'b' : 'g'}${i}"><div class="mk" style="font-size:16px">${t}</div><div style="font-size:18px;color:${inkOf(r.u)}">${esc(nm(r.u))}</div><div class="small mute">${esc(d)} · ${esc(r.val)}</div></button>`; };
  $('#app').innerHTML = topBar('Game over') + `
  <div class="card" style="text-align:center"><div class="mk" style="display:inline-block;border:3px solid var(--red);color:var(--red);padding:2px 12px;transform:rotate(-4deg);font-size:22px">CASE CLOSED</div><div class="mk" style="font-size:32px;color:${inkOf(ids[0])};margin-top:8px">${esc(nm(ids[0]))} wins</div><div class="mute small">${(game.hist || []).length} rounds · ${ids.length} suspects</div></div>
  <div class="card col" style="gap:6px"><h2 style="font-size:22px">Final standings</h2>${ids.map((u, i) => `<div class="row" style="flex-wrap:nowrap"><span class="num" style="width:18px;font-weight:700;font-size:14px">${i + 1}</span><span class="fixname">${nameTag(u, 20)}</span><div style="flex:1;height:14px"><div style="height:14px;border-radius:3px;background:${inkOf(u)};width:${hi > lo ? 8 + ((totals[u] || 0) - lo) / (hi - lo) * 92 : 100}%"></div></div><span class="num" style="font-weight:700;font-size:14px">${Math.round(totals[u] || 0)}</span></div>`).join('')}</div>
  <h2 class="mk white" style="font-size:24px">Commendations</h2><div class="gal">${A.good.map((x, i) => card(x, i, false)).join('')}</div>
  <h2 class="mk white" style="font-size:24px">Ig-Nobel citations</h2><div class="gal">${A.bad.map((x, i) => card(x, i, true)).join('')}</div>
  <p class="small white" style="margin:0">Tap a card to compare everyone.</p>
  <div class="card"><div>Times dealt Sketchy</div><div class="row num small" style="font-weight:600">${ids.map(u => `<span style="color:${inkOf(u)}">${esc(nm(u))} ${A.st[u] ? A.st[u].sk : 0}</span>`).join('')}</div></div>
  <details class="card" id="warmups" ${warmOpen ? 'open' : ''}><summary class="mk" style="cursor:pointer;font-size:22px">The bandit's many disguises</summary><div class="small mute" style="margin:4px 0 8px">Everyone's warm-up sketches</div><div id="warmgal" class="gal"><p class="small mute">Loading warm-up sketches…</p></div></details>
  <div class="row" style="flex-wrap:nowrap"><button class="btn" style="flex:1" data-act="again" ${isHost() ? '' : 'disabled'}>Play again</button><button class="ghost" data-act="leave">Leave</button></div>`;
}
function loadWarmups() {
  db.ref('warmups/' + code).get().then(s => {
    const v = s.val() || {}; const items = [];
    Object.entries(v).forEach(([r, byU]) => { if (+r <= (game.r0 || 0)) return; Object.entries(byU || {}).forEach(([u, str]) => items.push([u, str])); });
    const g = $('#warmgal'); if (!g) return;
    g.innerHTML = items.length ? items.map(([u, str], i) => `<div class="pol" style="width:auto"><canvas data-warm="${i}" width="240" height="320"></canvas><div style="color:${inkOf(u)};font-size:15px">${esc(nm(u))}</div></div>`).join('') : '<p class="small mute">No warm-up sketches this game.</p>';
    items.forEach(([u, str], i) => { const cv = document.querySelector(`canvas[data-warm="${i}"]`); if (cv) paint(cv, [[decode(str), inkOf(u)]], banditGuide); });
  }).catch(() => {});
}

// ---------- modals ----------
function modal(html) { $('#modal').innerHTML = `<div class="modalbg" data-act="close"><div class="modal" role="dialog" aria-modal="true">${html}<button class="ghost" data-act="close">Close</button></div></div>`; }
function scoresModal() { const t = game.totals || {}; const ids = roster().filter(p => !p.watch || t[p.uid] != null).map(p => p.uid).sort((a, b) => (t[b] || 0) - (t[a] || 0)); modal(`<h2 class="mk" style="font-size:24px">Scores</h2><table class="t"><tbody>${ids.map((u, i) => `<tr><th scope="row">${i + 1}. ${nameTag(u, 20)}</th><td style="font-weight:700">${Math.round(t[u] || 0)}</td></tr>`).join('')}</tbody></table>`); }
function settingsModal() {
  const s = S(); const inGame = !['lobby', 'end'].includes(game.phase);
  modal(`<h2 class="mk" style="font-size:24px">Host settings</h2>
  <label class="col small">Rounds (0 = endless)<input type="number" id="s_rounds" min="0" max="50" value="${s.rounds}"></label>
  <label class="col small">Scene deck<select id="s_deck"><option value="classic" ${s.deck === 'classic' || !s.deck ? 'selected' : ''}>Classic</option><option value="new" ${s.deck === 'new' ? 'selected' : ''}>New (beta)</option><option value="mix" ${s.deck === 'mix' ? 'selected' : ''}>Mix of both</option></select></label>
  <label class="col small">Drawing time (seconds)<input type="number" id="s_draw" min="15" max="600" value="${s.draw}"></label>
  <label class="col small">Discussion time (seconds)<input type="number" id="s_discuss" min="15" max="1200" value="${s.discuss}"></label>
  <label class="col small">Framing: most seconds Sketchy gets to pick a victim<input type="number" id="s_pick" min="2" max="30" value="${s.pick}"></label>
  <label class="col small">Framing: seconds to doodle (plus any unused picking time)<input type="number" id="s_frame" min="5" max="60" value="${s.frame}"></label>
  <label class="col small">Framing: seconds of eraser Sketchy gets (0 = no eraser)<input type="number" id="s_erase" min="0" max="10" step="0.5" value="${s.erase}"></label>
  <label class="col small">Sketchy suspicion multiplier<input type="number" id="s_skMult" min="0.5" max="4" step="0.5" value="${s.skMult}"></label>
  <label class="row small"><input type="checkbox" id="s_nobody" ${s.nobody ? 'checked' : ''} style="width:22px;height:22px"> "Maybe nobody is Sketchy" (always on with 2 players)</label>
  <button class="btn" data-act="savesettings">Save</button>
  ${inGame ? '<button class="btn" data-act="endnow">End game now: go to results</button><button class="ghost" data-act="tolobby">Abandon game, back to lobby</button>' : ''}
  <h3 style="font-size:20px">Players</h3>${roster().map(p => `<div class="row" style="justify-content:space-between">${nameTag(p.uid, 20)}<span class="row" style="gap:4px">${p.watch ? '<span class="small mute">watching</span>' : `<button class="chip" data-act="watch" data-u="${esc(p.uid)}">Make watcher</button>`}${p.uid !== me ? `<button class="chip" data-act="remove" data-u="${esc(p.uid)}">Remove</button>` : ''}</span></div>`).join('')}
  ${game.phase === 'lobby' ? '<button class="ghost" data-act="bot">+ Add a bot</button>' : ''}
  <h3 style="font-size:20px">Playtest data</h3><p class="small mute" style="margin:0">Each finished round is saved under room code ${esc(code)}, so Claude can read it directly. If that doesn't work, copy it here and paste it into the chat.</p>
  <button class="ghost" data-act="copydata">Copy this game's playtest data</button>`);
}
function noteModal() { modal(`<h2 class="mk" style="font-size:24px">Playtest note</h2><label for="note" class="small mute">Balance, bugs, scenes, fun… Saved with this round and phase.</label><textarea id="note" rows="5"></textarea><button class="btn" data-act="savenote">Save note</button>`); }
function awardModal(id) { const A = window._aw; const x = (id[0] === 'g' ? A.good : A.bad)[+id.slice(1)]; if (!x || !x[2]) return; const r = x[2];
  modal(`<h2 class="mk" style="font-size:22px">${x[0]}</h2><p class="small mute" style="margin:0">${esc(x[1])}</p>${r.all ? `<table class="t"><tbody>${r.all.map(([u, v]) => `<tr><th scope="row">${nameTag(u, 18)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>` : `<p>${esc(nm(r.u))} ${esc(r.val)}</p>`}`); }
function howModal() {
  const c = cur(); const res = c.res; if (!res) return; const K = res.K; const t = (c.bets || {})[me] || {}; const target = c.sk || 'none';
  let h = `<h2 class="mk" style="font-size:24px">How's this scored?</h2><p class="small" style="margin:0">There were ${K} options to bet on, so a right token is worth ${K - 1}.</p>`;
  if (res.acc[me]) {
    h += `<h3 style="font-size:20px">Your tokens</h3><table class="t"><thead><tr><th scope="col">On</th><th scope="col">Tokens</th><th scope="col">Points</th></tr></thead><tbody>${Object.entries(t).map(([o, n]) => `<tr><th scope="row">${esc(nm(o))}</th><td>${n}</td><td>${o === target ? `${n} × ${K - 1} = ${fmt(res.acc[me].per[o])}` : `wrong: ${Array.from({ length: n }, (_, i) => i + 1).join(' + ')} = ${fmt(res.acc[me].per[o])}`}</td></tr>`).join('') || '<tr><td colspan="3">You held all your tokens: 0.</td></tr>'}</tbody></table><p class="small" style="margin:0">Accusation total ${fmt(res.acc[me].total)}.</p>`;
  } else h += `<p class="small">You were Sketchy, so your tokens didn't count.</p>`;
  const su = res.sus[me];
  if (su) h += `<h3 style="font-size:20px">Suspicion</h3><p class="small" style="margin:0">${me === c.sk ? `As Sketchy: ${su.on} token${su.on === 1 ? '' : 's'} on you (−${su.on}) and ${su.wrong} token${su.wrong === 1 ? '' : 's'} on Squares (+${su.wrong})${(+S().skMult || 1) !== 1 ? ', × ' + S().skMult : ''} = ${fmt(su.total)}.` : `As a Square: ${su.on} token${su.on === 1 ? '' : 's'} on you = ${fmt(su.total)}.`}</p>`;
  modal(h);
}
function zoomModal(u, red) { modal(`<h2 style="font-size:22px;color:${inkOf(u)}">${esc(nm(u))}</h2><canvas data-th="${esc(u)}" data-red="${red ? 1 : 0}" width="600" height="800" style="width:100%;aspect-ratio:3/4;border-radius:6px"></canvas>`); paintAll(); }

async function copyData() {
  try {
    const notes = Object.values((await db.ref('notes').get()).val() || {}).filter(n => n && n.game === code);
    const ratings = Object.values((await db.ref('ratings').get()).val() || {}).filter(n => n && n.game === code);
    const txt = JSON.stringify({ game: archiveData(), notes, ratings });
    await navigator.clipboard.writeText(txt); toast('Copied ' + Math.round(txt.length / 1024) + ' KB: paste it into the chat');
  } catch (e) { toast('Could not copy: ' + e.message); }
}
// ---------- actions ----------
function newCode() { const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 4; i++) s += a[Math.floor(Math.random() * a.length)]; return s; }
async function joinGame(c, name, create, asWatcher) {
  if (!name) { toast('Enter your name first'); return; }
  store.set('sketchy_name', name);
  c = (c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  try {
    let gv = null;
    if (create) { c = newCode(); await db.ref('games/' + c).set({ code: c, host: me, phase: 'lobby', round: 0, r0: 0, settings: DEF, created: Date.now(), v: 1 }); }
    else { const s = await db.ref('games/' + c).get(); if (!s.exists()) { toast('No game with code ' + c); return; } gv = s.val(); }
    const ps0 = (await db.ref('players/' + c).get()).val() || {};
    const mine = ps0[me]; const wasOut = !!(mine && gv && isOut(me, gv, mine));
    const taken = Object.entries(ps0).filter(([u, p]) => p && u !== me && !p.watch && !(gv && isOut(u, gv, p))).map(([u, p]) => p.ink);
    const ink = mine && mine.ink && !taken.includes(mine.ink) ? mine.ink : (INK_NAMES.find(i => !taken.includes(i)) || INK_NAMES[0]);
    const ch = mine && mine.ch ? mine.ch : (store.get('sketchy_ch') || window.skChar(null, ink).id);
    await db.ref(`players/${c}/${me}`).set(Object.assign({}, mine || {}, { name: name.slice(0, 14), ink, ch, bot: false, joined: mine && !wasOut ? mine.joined : now(), online: true, watch: !!asWatcher }));
    watch(c);
  } catch (e) { toast('Could not join: ' + e.message); }
}
function addBot() { const n = roster().length; const names = ['Bot Bea', 'Bot Cal', 'Bot Dee', 'Bot Eli', 'Bot Fin', 'Bot Gus', 'Bot Hal']; const uid = 'bot' + Date.now().toString(36); const taken = roster().map(p => p.ink); db.ref(`players/${code}/${uid}`).set({ name: names[n % names.length], ink: INK_NAMES.find(i => !taken.includes(i)) || 'Charcoal', ch: window.SK_CHARS[Math.floor(Math.random() * window.SK_CHARS.length)].id, bot: true, joined: Date.now(), online: true }); }
function leave() { players = {}; detach(listeners); detach(roundListeners); roundKey = ''; game = null; code = ''; store.set('sketchy3_code', ''); $('#modal').innerHTML = ''; screenKey = ''; render(); }

document.addEventListener('click', e => {
  const t = e.target.closest('[data-act],[data-slot],[data-rate],[data-award],[data-ink],[data-ch],[data-pick]'); if (!t) return;
  if (t.dataset.slot != null) { tapSlot(t.dataset.slot, +t.dataset.i); return; }
  if (t.dataset.ch) { store.set('sketchy_ch', t.dataset.ch); pWrite(me, { ch: t.dataset.ch }); return; }
  if (t.dataset.ink) { const taken = roster().some(p => p.ink === t.dataset.ink && p.uid !== me); if (!taken) pWrite(me, { ink: t.dataset.ink }); return; }
  if (t.dataset.pick) { if (skSel === t.dataset.pick) confirmPick(skSel); else { skSel = t.dataset.pick; markSel(); } return; }
  if (t.dataset.rate) { ratingSel[game.round] = t.dataset.rate; document.querySelectorAll('[data-rate]').forEach(b => b.classList.toggle('on', b === t)); const c = cur(); db.ref(`ratings/${code}_${game.round}_${me}`).set({ game: code, round: game.round, uid: me, scene: c.si, swap: c.variParts ? c.baseParts[c.swap] + ' → ' + c.variParts[c.swap] : '', v: t.dataset.rate, t: Date.now() }); return; }
  if (t.dataset.award) { awardModal(t.dataset.award); return; }
  const a = t.dataset.act;
  if (a === 'close') { if (e.target === t || t.tagName === 'BUTTON') $('#modal').innerHTML = ''; return; }
  if (a === 'create') joinGame('', ($('#nm').value || '').trim(), true);
  else if (a === 'join') joinGame(($('#cd').value || '').trim(), ($('#nm').value || '').trim(), false);
  else if (a === 'watchjoin') joinGame(($('#cd').value || '').trim(), ($('#nm').value || '').trim(), false, true);
  else if (a === 'watch') { pWrite(t.dataset.u || me, { watch: true }); }
  else if (a === 'play') { const taken = playing().map(p => p.ink); const mine = players[me] || {}; pWrite(me, { watch: false, ink: mine.ink && !taken.includes(mine.ink) ? mine.ink : (INK_NAMES.find(i => !taken.includes(i)) || mine.ink) }); }
  else if (a === 'leave') leave();
  else if (a === 'next' && isHost()) nextPhase();
  else if (a === 'recollect' && isHost()) { t.textContent = 'Trying…'; hostStep(collectBets); }
  else if (a === 'add30' && isHost()) gWrite({ deadline: Math.max(game.deadline, now()) + 30000 });
  else if (a === 'bot' && isHost()) { addBot(); $('#modal').innerHTML = ''; }
  else if (a === 'kick' && isHost()) { if (confirm('Remove ' + nm(t.dataset.u) + ' from the game?')) gWrite({ removedAt: Object.assign({}, game.removedAt || {}, { [t.dataset.u]: now() }) }); }
  else if (a === 'remove' && isHost()) { gWrite({ removedAt: Object.assign({}, game.removedAt || {}, { [t.dataset.u]: now() }) }); $('#modal').innerHTML = ''; }
  else if (a === 'done') { const d = players[me] && players[me].done === game.round; saveDrawing(true); pWrite(me, { done: d ? 0 : game.round }); patch(); }
  else if (a === 'confirmpick') confirmPick(skSel);
  else if (a === 'clearall') { if (!strokes.length || !confirm('Clear your whole drawing?')) return; strokes = []; const cv = $('#pad'); cv && cv._redraw(); saveDrawing(true); }
  else if (a === 'undo') { strokes.pop(); const cv = $('#pad'); cv && cv._redraw(); saveDrawing(); }
  else if (a === 'lockin') { if (game.phase === 'reveal') return;
    if (!amLocked() && !Object.values(tokens).reduce((x, y) => x + y, 0) && !confirm("You're holding all " + TOKENS + " tokens, so you can't score from guessing this round. Lock in anyway?")) return; clearTimeout(betT); db.ref(`bets/${code}/${game.round}/${me}`).set(betRec()).catch(e => toast('Save failed: ' + e.message)); pWrite(me, { lockedR: amLocked() ? 0 : game.round }); syncTokens(); patch(); }
  else if (a === 'scores') scoresModal();
  else if (a === 'settings') settingsModal();
  else if (a === 'note') noteModal();
  else if (a === 'savenote') { const txt = ($('#note').value || '').trim(); if (txt) db.ref('notes').push({ game: code, round: game ? game.round : 0, phase: game ? game.phase : '', name: nm(me), text: txt, t: Date.now() }); $('#modal').innerHTML = ''; toast('Note saved'); }
  else if (a === 'savesettings') { const g = id => +$('#s_' + id).value; gWrite({ settings: { deck: $('#s_deck').value, rounds: g('rounds'), draw: g('draw'), discuss: g('discuss'), pick: g('pick'), frame: g('frame'), erase: Math.max(0, g('erase') || 0), skMult: g('skMult') || 1, nobody: $('#s_nobody').checked } }); $('#modal').innerHTML = ''; }
  else if (a === 'endnow' && isHost()) { $('#modal').innerHTML = ''; endNow(); }
  else if ((a === 'tolobby' || a === 'again') && isHost()) { gWrite({ phase: 'lobby', r0: game.round || 0, totals: {}, hist: [], cur: null, deadline: 0 }); $('#modal').innerHTML = ''; }
  else if (a === 'howscored') howModal();
  else if (a === 'copydata') copyData();
  else if (a === 'zoom') zoomModal(t.dataset.u, t.dataset.red === '1');
});
setInterval(() => { if (game && ['discuss', 'lockin', 'reveal'].includes(game.phase)) paintAll(); }, 4000);
})();
