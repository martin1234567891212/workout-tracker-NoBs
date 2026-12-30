'use strict';
/* Spotter gym tracker: data, records, account and sync. The screens are in app.js.
   Everything is saved on the phone first, then synced to Supabase when there is a connection.
   Weights are stored in kg and distances in km; units are only a display choice.
   One database row = one exercise in one workout. Rows of the same workout share data.wid. */

/* ---------- settings ---------- */
const SUPA_URL = 'https://mtxkeyubucuibssszhoa.supabase.co';
const SUPA_KEY = 'sb_publishable_UNY-9orFv5r4EQ5GVPzrjw_-LAjTioh'; // publishable key: safe in public code
const SUPA_JS = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.js';
const EMBED = document.documentElement.hasAttribute('data-demo'); // preview copy: sample data, no accounts
const KEY = 'nobs2:';
const MAX = { kg: 2000, reps: 1000, secs: 86400, km: 500, min: 1440 };
const DEF = {
  goal: 3, days: {}, sched: {}, time: '18:00', kg: true, km: true, custom: [], tpl: [], routines: null,
  restSec: 90, autoRest: true, sound: true, vibrate: true, awake: true, theme: 'dark', barKg: 20, barLb: 45
};

/* ---------- helpers ---------- */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const uid = () => crypto.randomUUID ? crypto.randomUUID() : 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
const copyOf = o => JSON.parse(JSON.stringify(o));
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const today = () => iso(new Date());
const dt = s => new Date(s + 'T12:00');
const addDays = (s, n) => { const d = dt(s); d.setDate(d.getDate() + n); return iso(d); };
const WEEK1 = LANG === 'he' ? 0 : 1; // the week starts on Sunday in Israel, Monday elsewhere
const WEEK = [0, 1, 2, 3, 4, 5, 6].map(i => (i + WEEK1) % 7), lead = s => (dt(s).getDay() - WEEK1 + 7) % 7;
const weekOf = s => addDays(s, -lead(s));
const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const nice = s => {
  const t = today();
  if (s === t) return 'Today';
  if (s === addDays(t, -1)) return 'Yesterday';
  if (s === addDays(t, 1)) return 'Tomorrow';
  return dt(s).toLocaleDateString(LOC, { weekday: 'short', day: 'numeric', month: 'short', ...(s.slice(0, 4) !== t.slice(0, 4) && { year: 'numeric' }) });
};
const niceLow = s => nice(s).replace(/^(Today|Yesterday|Tomorrow)$/, m => m.toLowerCase());
const short = s => dt(s).toLocaleDateString(LOC, { day: 'numeric', month: 'short' });
const num = v => { const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').trim().replace(',', '.')); return Number.isFinite(n) ? n : null; };
const rnd = (n, p = 100) => Math.round(n * p) / p;
const plural = (n, w) => n + ' ' + (NB && NOUN[w] ? NOUN[w][n === 1 ? 0 : 1] : w + (n === 1 ? '' : 's'));
const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const hm = ms => { const m = Math.max(1, Math.round(ms / 60000)); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : ''); };
const LB = 2.2046226, MI = .6213712;
const wu = () => P().kg ? 'kg' : 'lb', du = () => P().km ? 'km' : 'mi';
const showW = kg => P().kg ? rnd(Math.round(kg * 20) / 20) : Math.round(kg * LB * 2) / 2;
const readW = v => P().kg ? v : v / LB;
const showD = km => rnd(P().km ? km : km * MI);
const readD = v => P().km ? v : v / MI;
const fmt = n => n.toLocaleString('en-GB', { maximumFractionDigits: 2 });
const showVol = kg => fmt(Math.round(P().kg ? kg : kg * LB)) + ' ' + wu();
const timed = ex => / \(time\)$/.test(ex);
const nm = ex => { const n = String(ex).replace(/ \(time\)$/, ''); return (NB && EXN.get(n)) || n; };
const pace = m => mmss(Math.round(m * 60));

/* ---------- storage ---------- */
const memory = {};
let storageOk = true;
const store = {
  get(k) { try { const v = localStorage.getItem(KEY + k); return v ? JSON.parse(v) : memory[k] ?? null; } catch { return memory[k] ?? null; } },
  set(k, v) {
    memory[k] = v;
    try { localStorage.setItem(KEY + k, JSON.stringify(v)); storageOk = true; }
    catch { if (storageOk && !EMBED) toast('This phone can’t save any more data. Download a backup in Settings.'); storageOk = false; }
  },
  del(k) { delete memory[k]; try { localStorage.removeItem(KEY + k); } catch { } }
};
const blank = (id, name = '') => ({ uid: id, name, rows: [], prefs: {}, prefsDirty: false, session: null, edit: null, rest: null, ready: false, sample: false });
let db = null; // the open account, or 'guest', or 'demo'
const acct = () => !!db && db.uid !== 'guest' && db.uid !== 'demo';
const P = () => { if (!db) return DEF; if (P.src !== db.prefs) { P.src = db.prefs; P.val = { ...DEF, ...db.prefs }; } return P.val; };
const save = () => { if (db) store.set('db:' + db.uid, db); };
const planStart = wd => db.prefs.since?.[wd] || db.rows.filter(r => !r.deleted).reduce((a, r) => r.day < a ? r.day : a, today());
function setPref(o) {
  if (o.sched) { // remember when each weekday was first planned, so earlier days aren't marked as missed
    const old = db.prefs.sched || {}, since = { ...db.prefs.since };
    for (const d in o.sched) if (o.sched[d] && !old[d]) since[d] = today();
    o = { ...o, since };
  }
  db.prefs = { ...db.prefs, ...o }; db.prefsDirty = true; save(); later(); }
function touch() { cache = null; save(); }

/* ---------- history: rows into workouts, records and stats ---------- */
let cache = null;
const goodRow = r => r && /^\d{4}-\d\d-\d\d$/.test(r.day) && r.data && typeof r.data.ex === 'string' && ['lift', 'body', 'cardio', 'class'].includes(r.data.type);
const keyOf = r => r.data?.wid || 'd' + r.day;
const work = d => (Array.isArray(d.sets) ? d.sets : []).filter(s => s && !s.warm && +s.r > 0);
const e1rm = s => s.r > 0 && s.r <= 12 ? (s.r === 1 ? +s.w : s.w * (1 + s.r / 30)) : 0; // Epley; unreliable above 12 reps
const vol = d => d.type === 'lift' ? work(d).reduce((a, s) => a + s.r * (s.w || 0), 0) : 0;
function idx() {
  if (cache) return cache;
  const by = {}, ex = {}, days = new Set();
  for (const r of db.rows) {
    if (r.deleted || !goodRow(r)) continue;
    const k = keyOf(r), w = by[k] ||= { key: k, day: r.day, name: '', st: 0, dur: 0, rows: [] };
    w.rows.push(r); w.name ||= r.data.wn || ''; w.st ||= r.data.st || 0; w.dur ||= r.data.dur || 0;
    (ex[r.data.ex] ||= []).push(r); days.add(r.day);
  }
  const list = Object.values(by).sort((a, b) => b.day.localeCompare(a.day) || b.st - a.st);
  for (const w of list) w.rows.sort((a, b) => (a.data.o ?? 99) - (b.data.o ?? 99));
  for (const k in ex) ex[k].sort((a, b) => a.day.localeCompare(b.day) || (a.data.st || 0) - (b.data.st || 0));
  return cache = { list, by, ex, days };
}
const wName = w => w.name || (w.rows.length === 1 ? nm(w.rows[0].data.ex) : 'Workout');
const wVol = w => w.rows.reduce((a, r) => a + vol(r.data), 0);
const wSets = w => w.rows.reduce((a, r) => a + work(r.data).length, 0);
function info(n) {
  const x = LIB.find(q => q.n === n); if (x) return x;
  const c = P().custom.find(q => q.n === n); if (!c) return undefined;
  const equip = { cardio: 'cardio', class: 'class', body: 'bodyweight' }[c.t] || 'custom';
  return { n: c.n, t: c.t, muscle: c.m || { cardio: 'Cardio', class: 'Classes and sport' }[c.t] || 'My exercises', equip, mine: true };
}
const allEx = () => [...P().custom.map(c => info(c.n)).filter(x => x?.mine), ...LIB];
const hist = (ex, not) => (idx().ex[ex] || []).filter(r => !not || keyOf(r) !== not);
const lastLog = (ex, not, before) => hist(ex, not).filter(r => !before || r.day <= before).at(-1);
function best(ex, not) {
  const b = { n: 0, w: 0, e1: 0, r: 0, vol: 0, dist: 0, min: 0, pace: Infinity };
  for (const { data: d } of hist(ex, not)) {
    b.n++;
    for (const s of work(d)) { b.w = Math.max(b.w, +s.w || 0); b.r = Math.max(b.r, +s.r); if (d.type === 'lift') b.e1 = Math.max(b.e1, e1rm(s)); }
    b.vol = Math.max(b.vol, vol(d)); b.dist = Math.max(b.dist, +d.dist || 0); b.min = Math.max(b.min, +d.min || 0);
    if (d.dist >= 1 && d.min > 0) b.pace = Math.min(b.pace, d.min / d.dist);
  }
  return b;
}
function prOf(type, ex, s, b) { // which record does this set break? The first time doing an exercise never counts.
  if (!b.n || s.warm) return '';
  if (type === 'lift') return s.w > b.w + .001 ? 'Heaviest ever' : e1rm(s) > b.e1 + .01 ? 'Strongest set ever' : '';
  if (type === 'body') return (s.w || 0) > b.w + .001 ? 'Most weight ever' : !b.w && s.r > b.r ? (timed(ex) ? 'Longest hold ever' : 'Most reps ever') : '';
  if (type === 'cardio') return s.dist > b.dist + .001 ? 'Furthest ever' : s.dist >= 1 && s.min / s.dist < b.pace - .001 ? 'Fastest pace ever' : '';
  return '';
}
function setText(d, s) {
  const r = timed(d.ex) ? s.r + ' s' : s.r;
  if (d.type === 'lift') return `${showW(s.w || 0)} × ${s.r}`;
  return s.w ? `${r} + ${showW(s.w)} ${wu()}` : timed(d.ex) ? r : r + ' reps';
}
function restText(iv) { // "rest 60 to 90 s", or nothing
  const r = iv.map(v => v.rest).filter(v => v > 0); if (!r.length) return '';
  const lo = Math.min(...r), hi = Math.max(...r); return lo === hi ? ` (rest ${lo} s)` : ` (rest ${lo} to ${hi} s)`;
}
function desc(d) {
  if (d.type === 'cardio') return (Array.isArray(d.iv) && d.iv.length > 1 ? plural(d.iv.length, 'interval') + restText(d.iv) + ', ' : '') + `${showD(+d.dist || 0)} ${du()} in ${rnd(+d.min || 0)} min` + (d.dist > 0 && d.min > 0 ? `, ${pace(d.min / (P().km ? d.dist : d.dist * MI))} per ${du()}` : '');
  if (d.type === 'class') return `${rnd(+d.min || 0)} min, effort ${+d.effort || 0}/10`;
  return (Array.isArray(d.sets) ? d.sets : []).map(x => (x.warm ? 'warm-up ' : '') + setText(d, x)).join(', ') + (d.type === 'lift' ? ' ' + wu() : '');
}
// With days on the plan, that is the weekly goal. Without a plan, the number picked in Settings.
const plannedDays = () => Object.values(P().sched).filter(id => (P().routines || []).some(r => r.id === id)).length;
const goalN = () => plannedDays() || P().goal;
function streak() {
  const n = {}, g = goalN();
  idx().days.forEach(d => n[weekOf(d)] = (n[weekOf(d)] || 0) + 1);
  let w = weekOf(today()), s = n[w] >= g ? 1 : 0;
  for (; ;) { w = addDays(w, -7); if (!(n[w] >= g)) return s; s++; }
}
const score = d => d.type === 'cardio' ? +d.dist || 0 : d.type === 'class' ? 0 : Math.max(0, ...work(d).map(s => d.type === 'lift' ? e1rm(s) || +s.w : s.w ? 1e5 + s.w : +s.r));
function monthStats() { // shared with friends on the leaderboards
  const t = today(), m = t.slice(0, 7), g = goalN(), all = [...idx().days].filter(d => d <= t).sort(), ds = all.filter(d => d.startsWith(m)), wk = {};
  ds.forEach(d => wk[weekOf(d)] = (wk[weekOf(d)] || 0) + 1);
  const from = all[0] > m + '-01' ? all[0] : m + '-01', elapsed = Math.round((dt(t) - dt(from)) / 864e5) + 1; // new members count from their first workout
  const met = Object.values(wk).reduce((a, n) => a + Math.min(n, g), 0), due = Math.max(1, Math.round(g * elapsed / 7));
  const improved = Object.values(idx().ex).filter(h => {
    const old = h.filter(r => r.day < m), now = h.filter(r => r.day.startsWith(m));
    return old.length && now.length && Math.max(...now.map(r => score(r.data))) > Math.max(...old.map(r => score(r.data))) + .001;
  }).length;
  return { month: m, days: ds.length, consistency: ds.length ? Math.min(100, Math.round(100 * met / due)) : 0, improved };
}

/* ---------- account ---------- */
let sb = null, me = null, feat = {}, syncing = null, again = false, syncErr = '', entering = null, supaP = null;
function loadSupa() {
  if (EMBED) return Promise.reject(new Error('Accounts are switched off in this preview.'));
  if (sb) return Promise.resolve(sb);
  return supaP ||= new Promise((ok, no) => {
    const go = () => { if (!window.supabase) { supaP = null; return no(new Error('The app couldn’t start the sign-in part. Reload the page and try again.')); } sb = window.supabase.createClient(SUPA_URL, SUPA_KEY, {
      global: { fetch: (url, o = {}) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 20000); return fetch(url, { ...o, signal: o.signal || c.signal }).finally(() => clearTimeout(t)); } }
    }); sb.auth.onAuthStateChange((ev, s) => { setTimeout(() => onAuth(ev, s), 0); }); ok(sb); };
    if (window.supabase) return go();
    const s = document.createElement('script'); s.src = SUPA_JS; s.onload = go;
    s.onerror = () => { s.remove(); supaP = null; no(new Error('No connection. Check your internet and try again.')); };
    const slow = setTimeout(() => s.onerror(), 15000); s.addEventListener('load', () => clearTimeout(slow));
    document.head.append(s);
  });
}
const okd = r => { if (r.error) throw r.error; return r.data; };
function plain(e) { // turn technical errors into something a person can act on
  const m = String(e?.message || e || '');
  if (/invalid login/i.test(m)) return 'That email and password don’t match. Try again, or reset your password.';
  if (/already registered|already exists/i.test(m)) return 'There’s already an account with that email. Log in instead.';
  if (/not confirmed/i.test(m)) return 'Confirm your email first. Check your inbox for the link.';
  if (/validate email|invalid format|email address.*invalid/i.test(m)) return 'Check the email address. It doesn’t look right.';
  if (/password.*(characters|weak|least)/i.test(m)) return 'Use a longer password: 8 characters or more.';
  if (/rate limit|too many|after \d+ seconds/i.test(m)) return 'Too many tries. Wait a minute, then try again.';
  if (/fetch|network|load failed|abort|timed out/i.test(m)) return 'No connection. Check your internet and try again.';
  if (/invite/i.test(m)) return 'That invite code didn’t work. Check it with whoever sent it.';
  return m || 'Something went wrong. Try again.';
}
function openDb(id, name) {
  db = store.get('db:' + id) || blank(id, name); if (name) db.name = name;
  cache = null; db.edit = null; if (!acct()) db.rows = db.rows.filter(r => !r.deleted);
  migrate(); applyTheme(); save(); store.set('last', id);
}
function migrate() { // keep single-exercise templates people made in the first version
  if (db.prefs.routines || !db.prefs.tpl?.length) return;
  const items = db.prefs.tpl.filter(t => t && t.ex).map(t => ({ ex: t.ex, t: t.type, sets: t.sets?.length || 1, reps: t.sets?.[0]?.r || 0 }));
  db.prefs = { ...db.prefs, routines: [{ id: uid(), name: 'My templates', items }] }; db.prefsDirty = true;
}
async function onAuth(ev, s) {
  if (ev === 'PASSWORD_RECOVERY') { recovering = true; return newPassword(); }
  const id = s?.user?.id;
  if (!id) { me = null; return; }
  const saved = s.user.user_metadata?.lang; // the choice follows the account to a new phone
  if (!LANG && ['nb', 'en', 'he'].includes(saved)) return setLang(saved);
  if (LANG && saved !== LANG) sb.auth.updateUser({ data: { lang: LANG } }).catch(() => { });
  if (recovering || entering || (id === me && db?.uid === id)) return entering;
  me = id;
  if (store.get('db:' + id)?.ready) {
    if (db?.uid !== id) { openDb(id); ui.v = 'today'; render(); }
    await sync(); return loadFriends();
  }
  entering = enter().finally(() => entering = null); return entering;
}
let recovering = /type=recovery/.test(location.hash); // known at once, so nothing draws over the new-password box
async function enter() { // the first time this account opens on this phone
  let p;
  try {
    p = okd(await inTime(sb.from('profiles').select('id,name').eq('id', me)))[0];
  } catch (e) { me = null; return welcome('login', plain(e)); }
  if (!p) {
    const j = store.get('join');
    if (!j?.code) return joinView('', j || {});
    try { okd(await inTime(sb.rpc('join_group', { invite: j.code, display_name: j.name }))); store.del('join'); p = okd(await inTime(sb.from('profiles').select('id,name').eq('id', me)))[0]; }
    catch (e) { store.del('join'); return joinView(plain(e), j); }
    if (!p) return joinView('That invite code didn’t work. Check it with whoever sent it.', j);
  }
  const guest = store.get('db:guest');
  openDb(me, p.name); ui.v = 'today'; $('dock').innerHTML = ''; $('view').innerHTML = '<p class="pad" style="padding-top:40px">Getting your workouts</p>';
  await sync(); if (db?.uid !== me) return;
  db.ready = !syncErr; save();
  if (!db.rows.length && !db.prefs.routines && !syncErr) setup(); else render();
  if (syncErr) toast(syncErr);
  if (guest?.rows.some(r => !r.deleted)) askImport(guest);
  loadFriends();
}
function askImport(g) {
  const rows = g.rows.filter(r => !r.deleted);
  confirmSheet('Bring your workouts with you?', `You logged ${plural(rows.length, 'exercise')} on this phone before signing in. Add them to your account?`, 'Add them', () => {
    const now = Date.now();
    for (const r of rows) if (!db.rows.some(x => x.lid === r.lid)) db.rows.push({ lid: r.lid, day: r.day, data: r.data, dirty: now });
    if (!P().routines?.length && g.prefs.routines) { setPref({ ...g.prefs, ...db.prefs, routines: g.prefs.routines, sched: g.prefs.sched || {}, days: g.prefs.days || {}, custom: [...P().custom, ...(g.prefs.custom || []).filter(c => !P().custom.some(q => q.n === c.n))] }); }
    store.del('db:guest'); db.ready = true; touch(); ui.v = 'today'; render(); sync();
  }, 'Not now');
}

/* ---------- sync ----------
   1. Read what the server has. 2. Match it up with this phone. 3. Send deletes, edits, then new rows.
   Rows carry their own id (lid), so a save whose reply got lost is recognised and never sent twice. */
let syncT;
const later = (ms = 1200) => { clearTimeout(syncT); syncT = setTimeout(sync, ms); };
const UNDO = 7000; // deletes wait this long so Undo is always safe
const waiting = () => db.rows.filter(r => r.dirty || r.deleted).length;
function sync() {
  if (!acct() || !me || db.uid !== me || !sb) return Promise.resolve();
  if (syncing) { again = true; return syncing; }
  syncing = doSync().then(() => { syncErr = ''; }).catch(e => { syncErr = plain(e); }).finally(() => { syncing = null; drawSync(); if (again) { again = false; later(300); } });
  drawSync(); return syncing;
}
async function doSync() {
  const mine = db, T = () => sb.from('workouts'), srv = [];
  const chk = () => { if (db !== mine) throw new Error('Switched account'); };
  for (let i = 0; ; i += 1000) {
    const r = okd(await T().select('id,day,data').eq('user_id', me).order('created_at').order('id').range(i, i + 999));
    srv.push(...r); if (r.length < 1000) break;
  }
  chk();
  const byId = new Map(srv.map(r => [r.id, r])), byLid = new Map(srv.filter(r => r.data?.lid).map(r => [r.data.lid, r]));
  for (const r of db.rows) if (!r.id && byLid.has(r.lid)) r.id = byLid.get(r.lid).id;
  db.rows = db.rows.filter(r => {
    if (!r.id) return !(r.deleted && Date.now() - r.deleted > UNDO);
    const s = byId.get(r.id);
    if (!s) { if (r.dirty && !r.deleted) { delete r.id; return true; } return false; } // deleted on another device, unless edited here
    if (!r.dirty && !r.deleted) { r.day = s.day; r.data = s.data; }
    return true;
  });
  const have = new Set(db.rows.map(r => r.id));
  for (const s of srv) if (!have.has(s.id)) db.rows.push({ lid: s.data?.lid || s.id, id: s.id, day: s.day, data: s.data });
  touch(); if (db.ready && ['today', 'progress'].includes(ui.v) && !$('sheet').open) render();

  for (const r of db.rows.filter(r => r.deleted && r.id)) {
    if (Date.now() - r.deleted < UNDO) { later(UNDO + 500); continue; }
    okd(await T().delete().eq('id', r.id)); chk(); db.rows = db.rows.filter(x => x !== r); touch();
  }
  // One workout the server refuses must never hold up the rest, so refusals are collected and reported at the end.
  let refused = null; const lost = e => /fetch|network|load failed|jwt/i.test(String(e?.message));
  for (const r of db.rows.filter(r => r.dirty && r.id && !r.deleted)) {
    const v = r.dirty, res = await T().update({ day: r.day, data: { ...r.data, lid: r.lid } }).eq('id', r.id).select('id'); chk();
    if (res.error) { if (lost(res.error)) throw res.error; refused = res.error; continue; }
    if (!res.data.length) { refused = new Error('refused'); continue; }
    if (r.dirty === v) r.dirty = 0; save();
  }
  const send = async part => {
    const v = part.map(r => r.dirty), res = await T().insert(part.map(r => ({ day: r.day, data: { ...r.data, lid: r.lid } }))).select('id,data'); chk();
    if (res.error) { if (lost(res.error)) throw res.error; if (part.length === 1) refused = res.error; else for (const r of part) await send([r]); return; }
    part.forEach((r, k) => { r.id = res.data.find(g => g.data.lid === r.lid)?.id; if (r.id && r.dirty === v[k]) r.dirty = 0; }); save();
  };
  const fresh = db.rows.filter(r => !r.id && !r.deleted);
  for (let i = 0; i < fresh.length; i += 100) await send(fresh.slice(i, i + 100));
  if (db.prefsDirty) {
    const sent = db.prefs; okd(await sb.from('prefs').upsert({ id: me, data: sent })); chk();
    if (db.prefs === sent) db.prefsDirty = false; save();
  } else {
    const p = okd(await sb.from('prefs').select('data').eq('id', me))[0]; chk();
    if (p?.data && !db.prefsDirty && JSON.stringify(p.data) !== JSON.stringify(db.prefs)) { db.prefs = p.data; migrate(); applyTheme(); touch(); }
  }
  okd(await sb.from('profiles').update({ stats: monthStats(), feed: [] }).eq('id', me)); chk();
  if (!doSync.asked) { doSync.asked = true; const f = await sb.rpc('app_features'); feat = f.error ? {} : f.data || {}; }
  if (refused) throw new Error('One workout couldn’t be backed up. Open it, check the numbers and save it again.');
}
function syncText() {
  if (!acct()) return db.sample ? 'Sample account' : 'Saved on this phone only';
  if (syncing) return 'Backing up';
  if (syncErr) return `Saved on this phone. ${syncErr}`;
  return waiting() || db.prefsDirty || !me ? 'Saved on this phone, not backed up yet' : 'All workouts backed up';
}
function drawSync() { const e = $('syncline'); if (e && db) e.textContent = syncText(); }

/* ---------- export and import ---------- */
function toCsv() {
  const q = v => { let s = String(v ?? ''); if (/^[=+\-@\t]/.test(s) && num(s) == null) s = "'" + s; return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const L = [['Date', 'Workout', 'Exercise', 'Set', 'Type', `Weight (${wu()})`, 'Reps', 'Seconds', `Distance (${du()})`, 'Minutes', 'Effort', 'Note']];
  for (const w of [...idx().list].reverse()) for (const { data: d } of w.rows) {
    const b = [w.day, wName(w), nm(d.ex)];
    if (d.type === 'cardio') L.push([...b, 1, 'Cardio', '', '', '', showD(+d.dist || 0), d.min, '', d.note]);
    else if (d.type === 'class') L.push([...b, 1, 'Class', '', '', '', '', d.min, d.effort, d.note]);
    else (d.sets || []).forEach((s, i) => L.push([...b, i + 1, s.warm ? 'Warm-up' : 'Working', showW(s.w || 0), timed(d.ex) ? '' : s.r, timed(d.ex) ? s.r : '', '', '', '', i ? '' : d.note]));
  }
  return L.map(r => r.map(q).join(',')).join('\r\n');
}
function cleanImport(j) { // accepts backups from this version and the first one; anything malformed is dropped or capped
  const out = [], n = (v, m) => { v = num(v); return v == null || v < 0 ? 0 : Math.min(v, m); };
  for (const r of Array.isArray(j?.workouts) ? j.workouts : []) {
    if (!goodRow(r) || r.day > today()) continue;
    const d = r.data, o = { type: d.type, ex: d.ex.slice(0, 60) };
    if (d.type === 'cardio') Object.assign(o, { dist: n(d.dist, MAX.km), min: n(d.min, MAX.min), ...(Array.isArray(d.iv) && { iv: d.iv.slice(0, 40).map(v => ({ min: n(v?.min, MAX.min), dist: n(v?.dist, MAX.km), ...(v?.spd > 0 && { spd: n(v.spd, 200) }), ...(v?.rest > 0 && { rest: n(v.rest, 3600) }) })) }) });
    else if (d.type === 'class') Object.assign(o, { min: n(d.min, MAX.min), effort: n(d.effort, 10) });
    else {
      o.sets = (Array.isArray(d.sets) ? d.sets : []).slice(0, 50).map(s => ({ r: n(s?.r, MAX.secs), w: n(s?.w, MAX.kg), ...(s?.warm && { warm: true }) })).filter(s => s.r > 0);
      if (!o.sets.length) continue;
    }
    for (const k of ['wid', 'wn', 'note', 'pr']) if (typeof d[k] === 'string') o[k] = d[k].slice(0, 500);
    for (const k of ['st', 'dur', 'o']) if (Number.isFinite(d[k])) o[k] = d[k];
    out.push({ lid: String(d.lid || r.id || uid()).slice(0, 60), day: r.day, data: o });
  }
  return out;
}
const cleanRoutines = L => (Array.isArray(L) ? L : []).filter(r => r && typeof r.name === 'string' && Array.isArray(r.items)).map(r => ({
  id: String(r.id || uid()), name: r.name.slice(0, 40),
  items: r.items.filter(x => x && typeof x.ex === 'string' && ['lift', 'body', 'cardio', 'class'].includes(x.t)).map(x => ({ ex: x.ex.slice(0, 60), t: x.t, sets: Math.min(20, num(x.sets) || 1), reps: num(x.reps) || 0, rest: num(x.rest) || 0 }))
})).filter(r => r.items.length);

/* ---------- sample data ---------- */
function sampleDb() {
  const d = blank('demo', 'Sam'), t = today(), wd = dt(t).getDay(), p = PROGRAMMES.find(x => x.id === 'ppl');
  d.sample = d.ready = true;
  const rs = p.routines.map(([name, items], i) => ({ id: 'demo' + i, name, items: items.map(([ex, sets, reps]) => ({ ex, t: LIB.find(q => q.n === ex).t, sets, reps })) }));
  d.prefs = { goal: 3, routines: rs, sched: { [wd]: 'demo0', [(wd + 2) % 7]: 'demo1', [(wd + 4) % 7]: 'demo2' }, days: {} };
  const START = { // first weight, and what gets added every two weeks
    'Bench press': [60, 2.5], 'Seated dumbbell press': [18, 1], 'Incline dumbbell press': [20, 1], 'Lateral raise': [8, .5], 'Triceps pushdown': [20, 1.25],
    Deadlift: [90, 5], 'Lat pulldown': [50, 2.5], 'Seated cable row': [45, 2.5], 'Face pull': [15, 1.25], 'Hammer curl': [10, .5],
    Squat: [75, 2.5], 'Romanian deadlift': [60, 2.5], 'Leg press': [120, 5], 'Lying leg curl': [35, 2.5], 'Standing calf raise': [60, 2.5]
  }, topE = {}, topW = {};
  for (let w = 11; w >= 1; w--) for (let k = 0; k < 3; k++) {
    if (w === 6 && k === 2) continue; // everyone misses one
    const day = addDays(t, -7 * w + k * 2), st = +dt(day) + 6 * 36e5, wid = `demo-${w}-${k}`, dur = (46 + (w * 7 + k * 5) % 17) * 6e4;
    rs[k].items.forEach((x, o) => {
      const [b, s] = START[x.ex], full = (11 - w) % 2, kg = b + s * Math.floor((11 - w) / 2);
      const sets = Array.from({ length: x.sets }, (_, i) => ({ r: full ? x.reps : Math.max(3, x.reps - Math.min(i, 2)), w: kg })), e = Math.max(...sets.map(e1rm));
      const pr = !topW[x.ex] ? '' : kg > topW[x.ex] ? 'Heaviest ever' : e > topE[x.ex] + .01 ? 'Strongest set ever' : '';
      topE[x.ex] = Math.max(topE[x.ex] || 0, e); topW[x.ex] = Math.max(topW[x.ex] || 0, kg);
      d.rows.push({ lid: wid + '-' + o, day, data: { type: x.t, ex: x.ex, sets, wid, wn: rs[k].name, st, dur, o, ...(pr && { pr }) } });
    });
    if (k === 2 && w % 2) {
      const dist = rnd(4 + (11 - w) * .2);
      d.rows.push({ lid: wid + '-run', day: addDays(day, 1), data: { type: 'cardio', ex: 'Running', dist, min: rnd(dist * (5.9 - (11 - w) * .04), 10), wid: wid + 'r', wn: 'Easy run', st, dur: 0, o: 0 } });
    }
  }
  return d;
}
function sampleFriends() {
  const t = today(), month = t.slice(0, 7), lift = ex => ({ type: 'lift', ex });
  return {
    state: 'ok', names: { s1: 'Priya', s2: 'Tom', s3: 'Marcus' }, inc: [], out: [],
    friends: [['s1', 'Priya', 92, 4, 11], ['s2', 'Tom', 75, 2, 8], ['s3', 'Marcus', 58, 6, 14]].map(([id, name, consistency, improved, days]) => ({ id, name, stats: { month, consistency, improved, days } })),
    plans: [{ id: 'sp', owner: 's1', title: 'Legs with Priya', day: addDays(t, 2), items: [lift('Squat'), lift('Romanian deadlift'), lift('Leg press')], invited: [me], done: [] }],
    act: [
      { user_id: 's1', day: addDays(t, -1), data: { ...lift('Squat'), wn: 'Lower body', wid: 'a', sets: [{ r: 5, w: 80 }] } },
      { user_id: 's1', day: addDays(t, -1), data: { ...lift('Leg press'), wn: 'Lower body', wid: 'a', sets: [{ r: 12, w: 140 }] } },
      { user_id: 's3', day: addDays(t, -2), data: { type: 'cardio', ex: 'Running', wid: 'b', dist: 8, min: 44 } }]
  };
}
