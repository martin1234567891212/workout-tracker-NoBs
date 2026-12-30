'use strict';
/* Spotter gym tracker: screens and actions. Data, records and sync are in core.js. */

/* ---------- interface plumbing ---------- */
const ui = { v: 'today', arg: null, seg: 'over', metric: 0, mon: today().slice(0, 7), board: 0, slot: 'session', q: '', mus: '', more: 40, day: today() };
const ICONS = {
  today: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', routines: '<path d="M8 6h12M8 12h12M8 18h12M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>', progress: '<path d="M5 20V11M12 20V4M19 20v-7"/>',
  friends: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6M16 4.8a3.5 3.5 0 010 6.5M18 14.500c2.300.700 3.700 2.600 3.700 5.500"/>',
  gear: '<path d="M10.08 4.85 L10.44 2.12 L13.56 2.12 L13.92 4.85 L15.70 5.59 L17.88 3.91 L20.09 6.12 L18.41 8.30 L19.15 10.08 L21.88 10.44 L21.88 13.56 L19.15 13.92 L18.41 15.70 L20.09 17.88 L17.88 20.09 L15.70 18.41 L13.92 19.15 L13.56 21.88 L10.44 21.88 L10.08 19.15 L8.30 18.41 L6.12 20.09 L3.91 17.88 L5.59 15.70 L4.85 13.92 L2.12 13.56 L2.12 10.44 L4.85 10.08 L5.59 8.30 L3.91 6.12 L6.12 3.91 L8.30 5.59z"/><circle cx="12" cy="12" r="3.2"/>', back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', down: '<path d="M5 9l7 7 7-7"/>', up: '<path d="M5 15l7-7 7 7"/>',
  more: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.500"/>', tick: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>'
};
const svg = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;
const ico = (n, a, label, x = '') => `<button class="ico" data-a="${a}" aria-label="${label}" ${x}>${svg(n)}</button>`;
const chev = `<span class="ico" aria-hidden="true">${svg('next')}</span>`;
const gear = ico('gear', 'tab', 'Settings', 'data-v="settings"');
const segs = (a, list, on, attr = 'v') => `<div class="seg">${list.map(([v, n]) => `<button data-a="${a}" data-${attr}="${v}" class="${String(on) === String(v) ? 'on' : ''}" aria-pressed="${String(on) === String(v)}">${n}</button>`).join('')}</div>`;
const freeToast = () => { const d = $('sheet'), t = $('toast'); if (d.contains(t)) document.body.append(t); };
let toastT;
function toast(t, btn, fn) {
  const e = $('toast'), s = document.createElement('span'); e.textContent = ''; s.textContent = t; e.append(s);
  if (btn) { const b = document.createElement('button'); b.textContent = btn; b.onclick = () => { e.style.display = 'none'; fn(); }; e.append(b); }
  ($('sheet').open ? $('sheet') : document.body).append(e); e.style.display = 'flex';
  clearTimeout(toastT); toastT = setTimeout(() => e.style.display = 'none', btn ? 4000 : 3500);
}
function sheet(html, tall) { const d = $('sheet'); freeToast(); const title = () => d.querySelector('h2')?.textContent, was = d.open ? title() : null, at = d.scrollTop; d.className = tall ? 'tall' : ''; d.innerHTML = html; translate(d); if (!d.open) d.showModal(); d.scrollTop = was && was === title() ? at : 0; }
const closeSheet = () => { freeToast(); if ($('sheet').open) $('sheet').close(); };
let onYes;
function confirmSheet(title, text, yes, fn, no = 'Cancel') { onYes = fn; sheet(`<div class="in"><h2>${esc(title)}</h2><p>${esc(text)}</p><button class="btn go full" data-a="yes">${esc(yes)}</button><button class="btn full" data-a="close">${esc(no)}</button></div>`); }
const push = () => { try { window.history.pushState({ v: ui.v, arg: ui.arg }, ''); } catch { } };
function go(v, arg = null) { ui.v = v; ui.arg = arg; push(); render(); scrollTo(0, 0); }
addEventListener('popstate', e => {
  if (!db) return welcome();
  if ($('sheet').open) { closeSheet(); return push(); }                                   // back closes a sheet first
  if (ui.v === 'session' && ui.slot === 'edit' && db.edit) { push(); return act.cancelEdit(); } // and never throws away edits
  if (ui.v === 'routine' && dirtyR()) { push(); return act.leaveR(); }
  ui.v = e.state?.v || 'today'; ui.arg = e.state?.arg ?? null;
  if (ui.v === 'session') { ui.slot = 'session'; if (!db.session) ui.v = 'today'; }
  if (ui.v === 'done') ui.v = 'today';
  render();
});
function applyTheme() { const t = P().theme; if (t !== 'auto') document.documentElement.dataset.theme = t; else if (!EMBED) document.documentElement.removeAttribute('data-theme'); }
const VIEWS = {};
function render() {
  if (!db) return welcome();
  const html = (VIEWS[ui.v] || VIEWS.today)();
  $('view').innerHTML = (db.sample ? `<div class="sample"><span>Sample data, so you can look around</span><button data-a="${EMBED ? 'demo' : 'endDemo'}">${EMBED ? 'Start again' : 'Leave'}</button></div>` : '') + html;
  dock(); if (ui.v === 'exercise') drawChart(); awake(); fadeIn();
}
let shown = '';
function fadeIn() { // a short fade when you go somewhere new, never when the same screen just redraws
  const key = ui.v + '|' + (ui.arg ?? '') + '|' + (ui.v === 'progress' ? ui.seg : '');
  if (key === shown) return; const first = !shown, same = shown.startsWith(ui.v + '|' + (ui.arg ?? '') + '|'); shown = key;
  if (!first && !matchMedia('(prefers-reduced-motion: reduce)').matches) $('view').animate(same ? [{ opacity: .5 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 120, easing: 'ease-out' });
}
function dock() {
  const s = db.session, inS = ui.v === 'session', tabs = [['today', 'Today'], ['routines', 'Routines'], ['progress', 'Progress'], ['friends', 'Friends']];
  $('dock').classList.toggle('tucked', !!ui.tucked);
  $('dock').innerHTML = '<div id="rest"></div><button id="handle" data-a="untuck" aria-label="Show the timer" hidden></button>'
    + (s && !inS ? `<button class="mini" data-a="resume"><span class="grow ell b">${esc(s.name || 'Workout')}</span><span id="miniclock"></span><span class="b">Resume</span></button>` : '')
    + (inS ? '' : `<nav aria-label="Main">${tabs.map(([k, n]) => `<button data-a="tab" data-v="${k}" class="${ui.v === k ? 'on' : ''}" ${ui.v === k ? 'aria-current="page"' : ''}>${svg(k)}${n}</button>`).join('')}</nav>`);
  clockTick();
}

/* ---------- the barbell: real plate colours, loaded to the real weight ---------- */
const PLATES = { // weight, colour, drawn height
  kg: [[20, '--p20', 92], [15, '--p15', 80], [10, '--p10', 66], [5, '--p5', 50], [2.5, '--p25', 40], [1.25, '--steel', 32]], // 20 is the biggest plate in most gyms
  lb: [[45, '--p20', 92], [35, '--p15', 82], [25, '--p10', 70], [10, '--p5', 54], [5, '--p20', 42], [2.5, '--p25', 34]]
};
const barW = () => P().kg ? P().barKg : P().barLb; // in the person's own unit
function load(kg) {
  let side = (showW(kg) - barW()) / 2; const out = [];
  if (side < 0) return { out, left: 0, under: true };
  for (const p of PLATES[wu()]) while (side >= p[0] - .001) { out.push(p); side -= p[0]; }
  return { out, left: rnd(side * 2) };
}
function barSvg(kg, cls = '') {
  let off = 68, h = '';
  for (const [w, c, d] of load(kg).out) {
    const t = w >= 10 ? 13 : 9; if (off + t > 168) break;
    for (const X of [200 - off - t, 200 + off]) h += `<rect x="${X}" y="${50 - d / 2}" width="${t}" height="${d}" rx="2.500" fill="var(${c})" stroke="rgba(0,0,0,.5)"/><rect x="${X + 2.5}" y="${53 - d / 2}" width="2" height="${d - 6}" rx="1" fill="rgba(255,255,255,.35)"/>`;
    off += t + 1;
  }
  return `<svg viewBox="30 0 340 100" class="${cls}" aria-hidden="true"><rect x="0" y="45.500" width="400" height="9" fill="#a4a8af"/><rect x="0" y="46.500" width="400" height="2.500" fill="rgba(255,255,255,.55)"/><rect x="138" y="47" width="124" height="6" fill="#c9ccd2"/><rect x="132" y="40" width="6" height="20" rx="1.500" fill="#6e7279"/><rect x="262" y="40" width="6" height="20" rx="1.500" fill="#6e7279"/>${h}</svg>`;
}
function loadText(kg) {
  const l = load(kg), n = new Map(); if (l.under) return `Lighter than your ${barW()} ${wu()} bar`;
  l.out.forEach(p => n.set(p[0], (n.get(p[0]) || 0) + 1));
  const t = [...n].map(([w, c]) => c > 1 ? `${c} × ${w}` : w).join(' + ');
  return (t ? `Each side: ${t}` : 'Empty bar') + (l.left > .01 ? `, ${l.left} ${wu()} short` : '');
}

/* ---------- today ---------- */
const routines = () => P().routines || [];
const routine = id => routines().find(r => r.id === id);
const mins = r => Math.max(5, Math.round(r.items.reduce((a, x) => a + (x.t === 'cardio' ? 25 : x.t === 'class' ? 45 : (x.sets || 3) * ((x.rest || P().restSec) + 40) / 60), 0) / 5) * 5);
VIEWS.today = () => {
  const s = db.session, t = today(), wd = dt(t).getDay(), D = idx().days, did = D.has(t), r = routine(P().sched[wd]), label = P().days[wd], h = new Date().getHours(), g = goalN();
  let next = '';
  for (let i = 1; i < 8 && !next; i++) { const q = routine(P().sched[(wd + i) % 7]); if (q) next = `Next up: ${q.name}, ${i === 1 ? 'tomorrow' : 'on ' + DOW[(wd + i) % 7]}.`; }
  const lead = (s || r)?.items.find(x => info(x.ex)?.equip === 'barbell'), ll = lead && lastLog(lead.ex), lw = ll ? Math.max(60, ...work(ll.data).map(z => z.w)) : 60;
  let hero;
  if (s) hero = `<h1>${esc(s.name || 'Workout')}</h1><p>In progress, ${plural(s.items.flatMap(i => i.sets).filter(x => x.done).length, 'set')} done</p>${barSvg(lw, 'rack')}<button class="btn" data-a="resume">Resume workout</button>`;
  else if (r && !did) hero = `<h1>${esc(r.name)}</h1><p>${plural(r.items.length, 'exercise')}, about ${mins(r)} minutes</p>${barSvg(lw, 'rack')}<button class="btn" data-a="startR" data-i="${esc(r.id)}">Start workout</button>`;
  else hero = `<h1>${did ? 'Done for today' : label ? esc(label) : routines().length ? 'Rest day' : 'Ready when you are'}</h1><p>${esc(next) || (routines().length ? 'Nothing scheduled. Train anyway if you like.' : 'Start logging now, or set up a routine first.')}</p>${barSvg(did ? 100 : 60, 'rack')}<button class="btn" data-a="choose">${did ? 'Start another workout' : 'Start a workout'}</button>`;
  const wk = weekOf(t), n = [...D].filter(d => weekOf(d) === wk).length, st = streak(), list = idx().list.slice(0, 5), plans = FR.plans.filter(p => p.day >= t);
  const week = [0, 1, 2, 3, 4, 5, 6].map(i => {
    const d = addDays(wk, i), q = d >= t && routine(P().sched[dt(d).getDay()]);
    return `<div>${DOW[dt(d).getDay()].slice(0, 3)}<i class="${D.has(d) ? 'did' : q ? 'plan' : ''} ${d === t ? 'now' : ''}" role="img" aria-label="${short(d)}, ${D.has(d) ? 'trained' : q ? esc(q.name) + ' planned' : 'no workout'}">${dt(d).getDate()}</i></div>`;
  }).join('');
  const planned = [0, 1, 2, 3, 4, 5, 6].map(i => { const d = addDays(wk, i), q = routine(P().sched[dt(d).getDay()]); return q && { d, q }; }).filter(x => x && (x.d >= planStart(dt(x.d).getDay()) || D.has(x.d))), used = new Set();
  const logged = idx().list.filter(w => weekOf(w.day) === wk), take = f => { const w = logged.find(x => !used.has(x.key) && f(x)); if (w) used.add(w.key); return w; };
  planned.forEach(x => x.done = take(w => w.day === x.d && w.name === x.q.name)); // the right workout on the right day first,
  planned.forEach(x => x.done ||= take(w => w.name === x.q.name)); // then the same workout moved to another day,
  planned.forEach(x => x.done ||= take(w => w.day === x.d)); // then anything trained on that day
  const nDone = planned.filter(x => x.done).length, hit = planned.length ? nDone === planned.length : n >= g;
  const planList = planned.length ? `<div class="list" style="margin-top:12px">${planned.map(x => `<div><span><span class="b">${esc(x.q.name)}</span><br><span class="sm mut">${DOW[dt(x.d).getDay()]}</span></span><span class="${x.done ? 'b' : 'mut'}">${x.done ? '✓ Done' : x.d < t ? 'Not done' : x.d === t ? 'Today' : 'Coming'}</span></div>`).join('')}</div>` : '';
  return `<div class="top"><div><h2>${h < 6 || h >= 22 ? 'Night' : h < 12 ? 'Morning' : h < 18 ? 'Afternoon' : 'Evening'}${db.name ? ', ' + esc(db.name) : ''}</h2><p class="sm mut" id="syncline">${esc(syncText())}</p></div>${gear}</div>
  <div class="hero slim">${hero}</div>
  ${(FR.shared || []).length ? `<section><h2>Permanent routines</h2><div class="list">${FR.shared.map(sharedRow).join('')}</div></section>` : ''}
  ${plans.length ? `<section><h2>Training together</h2><div class="list">${plans.slice(0, 6).map(planRow).join('')}</div></section>` : ''}
  <section><h2>${hit ? 'Weekly goal hit' : planned.length ? `${nDone} of ${planned.length} planned done` : `${n} of ${g} this week`}</h2><div class="days">${week}</div>${planList}<p class="sm mut" style="margin-top:12px">${st ? `${plural(st, 'week')} in a row at your goal.` : 'Hit your goal this week to start a streak.'}</p></section>
  <section><div class="row sp"><h2>Recent workouts</h2>${list.length ? '<button class="link" data-a="allhist">See all</button>' : ''}</div>${list.length ? `<div class="list">${list.map(wRow).join('')}</div>` : '<p class="mut" style="margin-top:8px">Your finished workouts show up here.</p>'}</section>`;
};
const prText = p => typeof p === 'string' ? p : 'Record';
const wRow = w => `<button data-a="openW" data-i="${esc(w.key)}"><span class="grow"><span class="b">${esc(wName(w))}</span><br><span class="sm mut">${nice(w.day)}, ${wSets(w) ? plural(wSets(w), 'set') : esc(desc(w.rows[0].data))}${wVol(w) ? `, ${showVol(wVol(w))} lifted` : ''}</span></span>${w.rows.some(r => r.data.pr) ? '<span class="pr">Record</span>' : ''}</button>`;

/* ---------- workout screen ---------- */
const S = () => db[ui.slot];              // the workout on screen: a live one, or a saved one being edited
const workoutNow = () => S().from || S().wid;   // so a workout never competes with itself for records
const FIELDS = ['w', 'r', 'dist', 'min', 'effort', 'iv'];
// intervals are typed as time and speed (what a treadmill shows); the distance follows from those two
const spdOf = v => v.spd ?? (v.dist > 0 && v.min > 0 ? rnd(v.dist / v.min * 60) : null);
function ivDist(v) { if (v.spd == null) return; if (v.min > 0) v.dist = rnd(v.spd * v.min / 60, 1000); else delete v.dist; }
const typed = s => !s.done && FIELDS.some(k => s[k] != null);
function mkItem(ex, t, target = {}) {
  const l = lastLog(ex), n = t === 'cardio' || t === 'class' ? 1 : target.sets || (l && work(l.data).length) || 3;
  return { lid: uid(), ex, t, target: target.reps || 0, rest: target.rest || 0, note: '', sets: Array.from({ length: Math.min(n, 20) }, () => ({ done: false })) };
}
function begin(name, items, extra = {}) { unlockSound(); db.session = { wid: uid(), name, day: today(), start: Date.now(), items, ...extra }; db.rest = null; ui.slot = 'session'; save(); closeSheet(); go('session'); }
function startWith(name, items, extra) {
  if (db.session) return confirmSheet('You already have a workout open', `“${db.session.name || 'Workout'}” is still running. Finish it first, or throw it away and start this one.`, 'Throw it away and start', () => begin(name, items, extra), 'Keep it');
  begin(name, items, extra);
}
function hint(it, j) { // what an empty box suggests: this session's last set, last time's matching set, or the routine's target
  const l = lastLog(it.ex, workoutNow(), S().day), p = l ? work(l.data) : [], k = it.sets.slice(0, j).filter(s => !s.warm).length, q = p[Math.min(k, p.length - 1)], b = it.sets.slice(0, j).filter(s => s.done && !s.warm).at(-1);
  return { r: q?.r || it.target || (timed(it.ex) ? 30 : 8), w: b?.w ?? q?.w ?? (it.t === 'body' ? 0 : null), dist: l?.data.dist, min: l?.data.min, effort: l?.data.effort || 5, prev: p[k] };
}
function goUp(it) { // hit every rep at one weight last time? Suggest the next jump.
  if (ui.slot === 'edit' || it.t !== 'lift' || !it.target || it.skipUp || it.sets.some(s => s.done || s.w != null)) return 0;
  const l = lastLog(it.ex, workoutNow(), S().day), w = l ? work(l.data) : [], top = Math.max(0, ...w.map(s => s.w));
  if (!top || w.length < it.sets.length || !w.every(s => s.w === top && s.r >= it.target)) return 0;
  return top + (P().kg ? (info(it.ex)?.equip === 'dumbbell' ? 1 : 2.5) : 5 / LB);
}
const showsW = it => it.t === 'lift' || it.addW || it.sets.some(s => s.w > 0);
const curSet = it => { const j = it.sets.findIndex(s => !s.done); return j < 0 ? it.sets.length - 1 : j; };
const curW = (it, c) => it.sets[c].w ?? hint(it, c).w ?? readW(barW());
const kept = new Set(); // sections the person has opened, so a redraw doesn't close them
const fold = (key, title, body, cls) => `<details class="${cls}" data-k="${esc(key)}" ${kept.has(key) ? 'open' : ''}><summary>${title}</summary>${body}</details>`;
const howBox = ex => howTo(ex) ? fold('how ' + ex, 'How to do it', `<div class="note" translate="no">${howHtml(ex)}</div>`, 'how') : '';
addEventListener('toggle', e => { const d = e.target; if (d.dataset?.k) d.open ? kept.add(d.dataset.k) : kept.delete(d.dataset.k); }, true);
const rmLink = i => `<button class="link mut rmx" data-a="rmEx" data-i="${i}">Remove exercise</button>`;
function exCard(it, i) {
  const x = info(it.ex), l = lastLog(it.ex, workoutNow(), S().day), up = goUp(it), W = showsW(it), T = timed(it.ex);
  let h = `<div class="ex" id="ex${i}"><div class="row sp"><div class="grow"><h3>${esc(nm(it.ex))}</h3><p class="sm mut">${l ? 'Last time ' + niceLow(l.day) : 'First time logging this'}${it.target ? `, aim for ${it.target}${T ? ' seconds' : ' reps'}` : ''}</p></div>${ico('up', 'minEx', 'Minimize exercise', `data-i="${i}"`)}${ico('more', 'exMenu', 'Options for ' + esc(nm(it.ex)), `data-i="${i}"`)}</div>`;
  if (it.min) return `<div class="ex min" id="ex${i}"><button class="grow" data-a="minEx" data-i="${i}" aria-expanded="false"><h3>${esc(nm(it.ex))}</h3><span class="sm mut">✓ ${it.sets.filter(s => s.done).length}/${it.sets.length}</span></button>${ico('down', 'minEx', 'Show exercise', `data-i="${i}"`)}</div>`;
  h += howBox(it.ex);
  if (it.note) h += `<p class="note" style="margin-top:8px">${esc(it.note)}</p>`;
  if (it.t === 'cardio' || it.t === 'class') {
    const s = it.sets[0], hi = hint(it, 0), f = (k, lab, ph) => `<label class="f">${lab}<input id="s${i}-0-${k}" inputmode="decimal" autocomplete="off" data-k="${k}" data-i="${i}" data-j="0" value="${s[k] == null ? '' : k === 'dist' ? showD(s[k]) : s[k]}" placeholder="${ph ?? ''}"></label>`;
    if (it.t === 'cardio' && s.iv) {
      const cell = (n, k, lab, v) => `<input id="s${i}-0-${k}${n}" inputmode="decimal" autocomplete="off" aria-label="${lab}, interval ${n + 1}" data-k="${k}" data-n="${n}" data-i="${i}" data-j="0" value="${v ?? ''}" placeholder="0">`;
      return h + `<div class="sets" style="margin-bottom:10px"><div class="set iv hd"><span>#</span><span>Min</span><span>${P().km ? 'km/h' : 'mph'}</span><span>Rest (s)</span><span></span></div>${s.iv.map((v, n) => `<div class="set iv"><span class="b">${n + 1}</span>${cell(n, 'ivmin', 'Minutes', v.min)}${cell(n, 'ivspd', 'Speed', spdOf(v) == null ? '' : showD(spdOf(v)))}${cell(n, 'ivrest', 'Rest', v.rest)}${ico('x', 'ivRm', 'Remove interval ' + (n + 1), `data-i="${i}" data-n="${n}"`)}</div>`).join('')}</div><button class="btn full" style="margin-bottom:10px" data-a="ivAdd" data-i="${i}">Add interval</button>${s.pr ? `<p style="margin-bottom:10px"><span class="pr">${esc(s.pr)}</span></p>` : ''}<button class="btn full ${s.done ? 'isdone' : 'go'}" data-a="tick" data-i="${i}" data-j="0" aria-pressed="${s.done}">${s.done ? 'Done. Tap to undo' : 'Mark as done'}</button>${rmLink(i)}</div>`;
    }
    return h + `<div class="two" style="margin:12px 0">${it.t === 'cardio' ? f('dist', `Distance (${du()})`, hi.dist != null ? showD(hi.dist) : '') : f('effort', 'Effort (1 to 10)', hi.effort)}${f('min', 'Minutes', hi.min)}</div>${it.t === 'cardio' ? `<button class="btn full" style="margin-bottom:10px" data-a="ivAdd" data-i="${i}">Add interval</button>` : ''}${s.pr ? `<p style="margin-bottom:10px"><span class="pr">${esc(s.pr)}</span></p>` : ''}<button class="btn full ${s.done ? 'isdone' : 'go'}" data-a="tick" data-i="${i}" data-j="0" aria-pressed="${s.done}">${s.done ? 'Done. Tap to undo' : 'Mark as done'}</button>${rmLink(i)}</div>`;
  }
  if (up) h += `<div class="up row sp"><span>You hit every rep last time. Go up to ${showW(up)} ${wu()}?</span><button class="btn go s" data-a="goUp" data-i="${i}">Use ${showW(up)}</button></div>`;
  if (x?.equip === 'barbell') { const w = curW(it, curSet(it)); h += `<div class="bar"><div id="bar${i}">${barSvg(w)}</div><button class="btn" data-a="nudge" data-i="${i}" data-n="-1" aria-label="Take weight off">−</button><p class="sm mut" id="load${i}">${loadText(w)}</p><button class="btn" data-a="nudge" data-i="${i}" data-n="1" aria-label="Add weight">+</button></div>`; }
  h += `<div class="sets"><div class="set hd ${W ? '' : 'one'}"><span>Set</span><span>Last time</span>${W ? `<span>${it.t === 'body' ? '+ ' : ''}${wu()}</span>` : ''}<span>${T ? 'Secs' : 'Reps'}</span><span>Done</span></div>`;
  let n = 0;
  h += it.sets.map((s, j) => {
    const hi = hint(it, j), pv = !s.warm && hi.prev ? setText({ type: it.t, ex: it.ex }, hi.prev) : ''; if (!s.warm) n++;
    const at = `data-i="${i}" data-j="${j}"`, inp = (k, v, ph) => `<input id="s${i}-${j}-${k}" inputmode="decimal" autocomplete="off" enterkeyhint="done" aria-label="${k === 'w' ? 'Weight' : T ? 'Seconds' : 'Reps'}, set ${j + 1}" data-k="${k}" ${at} value="${v ?? ''}" placeholder="${ph ?? ''}">`;
    return `<div class="set ${W ? '' : 'one'} ${s.done ? 'ok' : ''}"><button class="num" data-a="setMenu" ${at} aria-label="Set ${j + 1} options${s.warm ? ', warm-up' : ''}">${s.warm ? 'W' : n}</button><button class="prev" data-a="usePrev" ${at} ${pv ? `aria-label="Use last time: ${esc(pv)}"` : 'disabled aria-label="Nothing from last time"'}>${esc(pv) || '–'}</button>${W ? inp('w', s.w == null ? null : showW(s.w), hi.w == null ? '' : showW(hi.w)) : ''}${inp('r', s.r, hi.r)}<button class="tick" data-a="tick" ${at} aria-pressed="${s.done}" aria-label="Set ${j + 1} done">${svg('tick')}</button></div>${s.pr ? `<p class="pr">${esc(s.pr)}</p>` : ''}`;
  }).join('');
  return h + `</div><div class="two" style="margin-top:8px"><button class="btn s" data-a="dropSet" data-i="${i}" ${it.sets.length > 1 ? '' : 'disabled'}>Remove set</button><button class="btn s" data-a="addSet" data-i="${i}">Add set</button></div>${rmLink(i)}</div>`;
}
VIEWS.session = () => {
  const s = S(); if (!s) { ui.v = 'today'; ui.slot = 'session'; return VIEWS.today(); }
  const ed = ui.slot === 'edit';
  return `<div class="wtop row sp">${ico(ed ? 'x' : 'down', ed ? 'cancelEdit' : 'minimise', ed ? 'Cancel editing' : 'Hide workout')}<button class="grow" data-a="wDetails" style="text-align:center;min-height:44px" aria-label="Workout name and date"><span class="b ell" style="display:block">${esc(s.name || 'Workout')}</span><span class="sm mut">${ed || s.day !== today() ? nice(s.day) + ' ' : ''}${ed ? '' : '<span id="clock"></span>'}</span></button><button class="btn go s" data-a="finish">${ed ? 'Save' : 'Finish'}</button></div>
  ${s.items.map(exCard).join('') || '<div class="pad" style="padding-top:36px"><h2>What’s first?</h2><p class="mut" style="margin:6px 0 4px">Add an exercise. If you’ve done it before, your last numbers come with it.</p></div>'}
  <div class="pad stack" style="padding-top:18px"><button class="btn full ${s.items.length ? '' : 'go'}" data-a="pickFor" data-to="session">Add exercise</button>${ed ? '' : '<button class="btn line full" data-a="discard">Discard workout</button>'}</div>`;
};
function commit(it, j) { // fill a set's gaps from the hints, then check it makes sense. Returns what's wrong, if anything.
  const s = it.sets[j], h = hint(it, j), bad = (k, m) => ({ k, m });
  if (it.t === 'cardio' && s.iv) {
    const at = s.iv.findIndex(v => !(v.min > 0) || v.dist < 0); if (at >= 0) return bad('ivmin' + at, 'Enter the minutes for every interval.');
    const m = rnd(s.iv.reduce((a, v) => a + v.min, 0)), d = rnd(s.iv.reduce((a, v) => a + (v.dist || 0), 0), 1000);
    if (m > MAX.min) return bad('ivmin0', 'Check the time. The limit is 24 hours.'); if (d > MAX.km) return bad('ivspd0', `Check the distance. The limit is ${showD(MAX.km)} ${du()}.`);
    s.min = m; s.dist = d; return null;
  }
  if (it.t === 'cardio' || it.t === 'class') {
    const m = s.min ?? h.min ?? null, d = s.dist ?? h.dist ?? null, e = s.effort ?? h.effort;
    if (it.t === 'cardio') { if (d == null || d < 0) return bad('dist', 'Enter the distance. Use 0 if you only timed it.'); if (d > MAX.km) return bad('dist', `Check the distance. The limit is ${showD(MAX.km)} ${du()}.`); }
    if (!(m > 0)) return bad('min', 'Enter how many minutes it took.');
    if (m > MAX.min) return bad('min', 'Check the time. The limit is 24 hours.');
    if (it.t === 'class' && !(e >= 1 && e <= 10)) return bad('effort', 'Effort goes from 1 to 10.');
    s.min = m; if (it.t === 'cardio') s.dist = d; else s.effort = Math.round(e); return null;
  }
  const w = s.w ?? h.w, r = Math.round(s.r ?? h.r), T = timed(it.ex), top = T ? MAX.secs : MAX.reps;
  if (it.t === 'lift' && w == null) return bad('w', 'Enter the weight first.');
  if (w < 0 || w > MAX.kg) return bad('w', `Check the weight. The limit is ${fmt(showW(MAX.kg))} ${wu()}.`);
  if (!(r >= 1)) return bad('r', T ? 'Enter at least 1 second.' : 'Enter at least 1 rep.');
  if (r > top) return bad('r', `That’s more than ${fmt(top)}. Check the number.`);
  s.w = w || 0; s.r = r; return null;
}
function odd(it, s) { // possible, but probably a typo
  const b = best(it.ex, workoutNow()); if (!b.n) return '';
  if (it.t === 'lift' && b.w > 0 && s.w > b.w * 1.5 && s.w > b.w + 20) return `${showW(s.w)} ${wu()} is a big jump. Your best is ${showW(b.w)} ${wu()}.`;
  if (it.t === 'cardio' && s.dist >= 1 && s.min / s.dist < 1) return `That works out at ${fmt(showD(s.dist / s.min * 60))} ${du()} an hour.`;
  return '';
}
function setDone(it, s) {
  const b = best(it.ex, workoutNow());
  for (const q of it.sets) if (q !== s && q.done && !q.warm) { b.w = Math.max(b.w, q.w || 0); b.e1 = Math.max(b.e1, e1rm(q)); b.r = Math.max(b.r, q.r || 0); }
  s.pr = prOf(it.t, it.ex, s, b); s.done = true; if (ui.slot === 'session') S().last = Date.now();
}
function markDone(it, j) {
  const s = it.sets[j]; setDone(it, s); if (s.pr) buzz([60, 60, 60]);
  if (ui.slot === 'session' && P().autoRest && (it.t === 'lift' || it.t === 'body') && S().items.some(x => x.sets.some(q => !q.done))) startRest(it.rest || P().restSec);
  save(); render();
}
function focusBad(i, j, e) { toast(e.m); const el = $(`s${i}-${j}-${e.k}`); el?.scrollIntoView({ block: 'center' }); el?.focus(); }

/* ---------- rest timer, sound, screen ---------- */
let ac;
function unlockSound() { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch { } }
function beep() {
  if (!P().sound || !ac) return;
  try {
    [0, .22, .44].forEach((t, i) => {
      const o = ac.createOscillator(), g = ac.createGain(), at = ac.currentTime + t; o.frequency.value = i === 2 ? 1175 : 880;
      g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(.4, at + .02); g.gain.exponentialRampToValueAtTime(.0001, at + .18);
      o.connect(g).connect(ac.destination); o.start(at); o.stop(at + .2);
    });
  } catch { }
}
function buzz(p) { if (P().vibrate) try { navigator.vibrate?.(p); } catch { } }
function startRest(sec) { unlockSound(); db.rest = { end: Date.now() + sec * 1000, total: sec }; save(); clockTick(); }
function clockTick() {
  if (!db) return;
  const s = db.session, el = s ? mmss((Date.now() - s.start) / 1000) : '', c = $('clock'), m = $('miniclock'), r = $('rest');
  if (c) c.textContent = el; if (m) m.textContent = el; if (!r) return;
  const h = $('handle'); if (h) { h.hidden = !(ui.tucked && s && (db.rest || ui.v !== 'session')); if (!h.hidden) h.textContent = '‹ ' + (db.rest ? mmss(Math.max(0, Math.ceil((db.rest.end - Date.now()) / 1000))) : el); }
  if (!db.rest || !s) { if (r.firstChild) r.innerHTML = ''; return; }
  const ms = db.rest.end - Date.now(), left = Math.ceil(ms / 1000);
  if (left <= 0) { db.rest = null; save(); r.innerHTML = ''; if (ms > -5000) { beep(); buzz([200, 100, 200]); toast('Rest over. Next set.'); } return; }
  if (!r.firstChild) r.innerHTML = '<div class="rest"><i></i><button data-a="rest" data-n="-15" aria-label="15 seconds less">−15</button><b role="timer" aria-label="Rest time left"></b><button data-a="rest" data-n="15" aria-label="15 seconds more">+15</button><button data-a="rest" data-n="0">Skip</button><button data-a="tuck" aria-label="Hide the timer">›</button></div>';
  r.querySelector('b').textContent = mmss(left); r.querySelector('i').style.width = Math.max(0, Math.min(100, ms / (db.rest.total * 10))) + '%';
}
setInterval(clockTick, 250);
let lock = null, lockBusy = false;
async function awake() {
  if (lockBusy) return; lockBusy = true;
  try {
    const want = db?.session && ui.v === 'session' && P().awake && document.visibilityState === 'visible';
    if (want && !lock) { lock = await navigator.wakeLock?.request('screen') || null; lock?.addEventListener('release', () => lock = null); }
    else if (!want && lock) await lock.release();
  } catch { }
  lockBusy = false;
}

/* ---------- finishing and saving ---------- */
function rowsFrom(s, dur) {
  return s.items.flatMap((it, o) => {
    const done = it.sets.filter(x => x.done); if (!done.length) return [];
    const d = { ...(it.keep || {}), type: it.t, ex: it.ex, wid: s.wid, wn: s.name || '', st: s.start || 0, dur, o };
    if (it.note) d.note = it.note; else delete d.note;
    const pr = done.map(x => x.pr).filter(Boolean).at(-1); if (pr) d.pr = pr; else delete d.pr;
    if (s.plan) d.session = s.plan;
    if (it.t === 'cardio') { Object.assign(d, { dist: done[0].dist, min: done[0].min }); if (done[0].iv) d.iv = done[0].iv.map(v => ({ min: v.min, dist: v.dist || 0, ...(spdOf(v) > 0 && { spd: spdOf(v) }), ...(v.rest > 0 && { rest: Math.round(Math.min(v.rest, 3600)) }) })); else delete d.iv; }
    else if (it.t === 'class') Object.assign(d, { min: done[0].min, effort: done[0].effort });
    else d.sets = done.map(x => ({ r: x.r, w: x.w || 0, ...(x.warm && { warm: true }), ...(x.rpe && { rpe: x.rpe }) }));
    return [{ lid: it.lid, day: s.day, data: d }];
  });
}
function finishSheet() {
  const s = S(), all = s.items.flatMap(i => i.sets), done = all.filter(x => x.done).length, half = all.filter(typed).length;
  if (!done && !half) return toast('Tick off at least one set first.');
  if (half) return sheet(`<div class="in"><h2>${plural(half, 'set')} not ticked</h2><p>You typed numbers but didn’t mark ${half === 1 ? 'it' : 'them'} as done.</p><button class="btn go full" data-a="tickAll">Tick ${half === 1 ? 'it' : 'them'} and carry on</button>${done ? '<button class="btn full" data-a="dropTyped">Leave out</button>' : ''}<button class="btn line full" data-a="close">Go back</button></div>`);
  for (const [i, x] of s.items.entries()) for (const [j, q] of x.sets.entries()) if (q.done) { const e = commit(x, j); if (e) return focusBad(i, j, e); } // catches bad numbers saved by the old version
  if (ui.slot === 'edit') return saveWorkout();
  sheet(`<div class="in"><h2>Finish workout?</h2><p>${plural(done, 'set')} done${all.length > done ? `. The ${all.length - done} you didn’t tick won’t be saved` : ''}.</p><label class="f">Name<input id="wname" maxlength="60" value="${esc(s.name)}" placeholder="Workout"></label><button class="btn go full" data-a="saveW">Save workout</button><button class="btn full" data-a="close">Keep training</button></div>`);
}
async function saveWorkout() {
  const s = S(), ed = ui.slot === 'edit', now = Date.now(), dur = ed ? s.dur || 0 : Math.max(60000, (s.last || now) - s.start), rows = rowsFrom(s, dur);
  if (!rows.length) return toast('Tick off at least one set first.');
  for (const r of db.rows) if (!r.deleted && keyOf(r) === workoutNow() && !rows.some(n => n.lid === r.lid)) r.deleted = now - UNDO - 1000;
  for (const n of rows) { const r = db.rows.find(x => x.lid === n.lid); if (r) Object.assign(r, { day: n.day, data: n.data, dirty: now, deleted: 0 }); else db.rows.push({ ...n, dirty: now }); }
  const all = s.items.every(it => it.sets.some(x => x.done));
  db[ui.slot] = null; if (!ed) db.rest = null; ui.slot = 'session'; touch(); closeSheet();
  if (ed) { go('workout', s.wid); toast('Workout saved'); } else { navigator.storage?.persist?.().catch(() => { }); go('done', { key: s.wid, rid: s.rid }); }
  sync().then(async () => {
    if (!s.plan || !all || !me) return;
    try { okd(await sb.rpc('mark_done', { session: s.plan })); loadFriends(); } catch { toast('Saved. Your friends won’t see it as done until you’re back online.'); }
  });
}
VIEWS.done = () => {
  const w = idx().by[ui.arg?.key]; if (!w) { ui.v = 'today'; return VIEWS.today(); }
  const pr = w.rows.filter(r => r.data.pr), wk = [...idx().days].filter(d => weekOf(d) === weekOf(today())).length, g = goalN(), r = routine(ui.arg.rid), sets = wSets(w), v = wVol(w);
  const heavy = w.rows.filter(x => info(x.data.ex)?.equip === 'barbell').flatMap(x => work(x.data).map(s => s.w)), changed = r && JSON.stringify(w.rows.map(x => [x.data.ex, work(x.data).length || 1])) !== JSON.stringify(r.items.map(x => [x.ex, x.sets || 1]));
  return `<div class="hero" style="padding-top:calc(36px + env(safe-area-inset-top))"><h1>${pr.length ? (pr.length === 1 ? 'New record' : pr.length + ' new records') : 'Workout saved'}</h1><p>${esc(wName(w))}, ${niceLow(w.day)}</p>${barSvg(Math.max(60, ...heavy), 'rack')}<button class="btn" data-a="tab" data-v="today">Done</button></div>
  <section><div class="fig"><div><b>${hm(w.dur || 60000)}</b><span>training</span></div><div><b>${sets || w.rows.length}</b><span>${sets ? 'working ' + (sets === 1 ? 'set' : 'sets') : w.rows.length === 1 ? 'activity' : 'activities'}</span></div><div><b>${v ? fmt(Math.round(P().kg ? v : v * LB)) : wk + '/' + g}</b><span>${v ? wu() + ' lifted' : 'this week'}</span></div></div></section>
  ${pr.length ? `<section><h2>Records</h2><div class="list">${pr.map(x => `<div><span><span class="b">${esc(nm(x.data.ex))}</span><br><span class="sm mut">${esc(desc(x.data))}</span></span><span class="pr">${esc(x.data.pr)}</span></div>`).join('')}</div></section>` : ''}
  <section class="stack"><p>${wk >= g ? `That’s ${wk} this week. Goal hit.` : `${wk} of ${g} this week.`}</p>${!r ? `<button class="btn full" data-a="asRoutine" data-i="${esc(w.key)}">Save as a routine</button>` : changed ? `<button class="btn full" data-a="updRoutine" data-i="${esc(w.key)}" data-r="${esc(r.id)}">Update “${esc(r.name)}” to match</button>` : ''}<button class="btn line full" data-a="openW" data-i="${esc(w.key)}">See details</button></section>`;
};
VIEWS.workout = () => {
  const w = idx().by[ui.arg]; if (!w) { ui.v = 'progress'; return VIEWS.progress(); }
  return `<div class="top">${ico('back', 'back', 'Back')}<button class="btn s" data-a="editW" data-i="${esc(w.key)}">Edit</button></div><div class="pad"><h1>${esc(wName(w))}</h1><p class="mut" style="margin-top:6px">${nice(w.day)}${w.dur ? ', ' + hm(w.dur) : ''}${wVol(w) ? `, ${showVol(wVol(w))} lifted` : ''}</p></div>
  <section><div class="list">${w.rows.map(r => `<button data-a="exInfo" data-e="${esc(r.data.ex)}"><span class="grow"><span class="b">${esc(nm(r.data.ex))}</span><br><span class="mut">${esc(desc(r.data))}</span>${r.data.note ? `<br><span class="sm">${esc(r.data.note)}</span>` : ''}</span>${r.data.pr ? `<span class="pr">${esc(prText(r.data.pr))}</span>` : ''}</button>`).join('')}</div></section>
  <section class="stack"><button class="btn go full" data-a="repeatW" data-i="${esc(w.key)}">Do this workout again</button><button class="btn full" data-a="asRoutine" data-i="${esc(w.key)}">Save as a routine</button><button class="btn line full" data-a="delW" data-i="${esc(w.key)}">Delete workout</button></section>`;
};

/* ---------- exercise picker ---------- */
let pickTo = 'session';
function picker() {
  ui.q = ''; ui.mus = '';
  sheet(`<div class="stick"><div class="row sp"><h2>Add exercise</h2>${ico('x', 'close', 'Close')}</div><input id="exq" type="search" placeholder="Search ${allEx().length} exercises" aria-label="Search exercises" autocomplete="off"><div class="chips" id="exch"></div></div><div class="pad" id="exl" style="padding-bottom:30px"></div>`, true);
  $('exch').innerHTML = [...(P().custom.length ? [['mine', 'Mine']] : []), ...MUSCLES.map(m => [m, m])].map(([k, n]) => `<button data-a="mus" data-m="${esc(k)}">${musIcon(k)}<span class="b">${esc(n)}</span><span class="sm mut">${plural(allEx().filter(x => k === 'mine' ? x.mine : x.muscle === k).length, 'exercise')}</span></button>`).join('');
  pickList();
}
// a small figure with the trained part lit up, so the group can be found without reading
function musIcon(m) {
  const lit = { Chest: 'c', Back: 'cw', Shoulders: 's', Arms: 'a', Legs: 'l', Glutes: 'g', Core: 'w', 'Full body': 'hcswagl' }[m];
  if (!lit) return `<svg viewBox="0 0 48 56" aria-hidden="true" class="mi line">${m === 'Cardio' ? '<path d="M24 46C9 36 6 29 6 22a9 9 0 0 1 18-4 9 9 0 0 1 18 4c0 7-3 14-18 24z"/><path d="M8 29h9l4-7 6 13 4-6h9"/>'
    : m === 'mine' ? '<path d="M24 10l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z"/>' : '<circle cx="24" cy="28" r="17"/><path d="M24 11v34M7 28h34M12 16c7 7 7 17 0 24M36 16c-7 7-7 17 0 24"/>'}</svg>`;
  const on = k => lit.includes(k) ? ' class="on"' : '';
  return `<svg viewBox="0 0 48 56" aria-hidden="true" class="mi"><circle cx="24" cy="7" r="5"${on('h')}/>
    <path${on('s')} d="M15 14h-2a6 6 0 0 0-6 6v2h8zM33 14h2a6 6 0 0 1 6 6v2h-8z"/>
    <path${on('a')} d="M7 23h7l-3 16H6zM34 23h7l1 16h-5z"/>
    <path${on('c')} d="${m === 'Back' ? 'M16 14h16l-1 11H17z' : 'M16 14h7.500v9H16zM24.500 14H32v9h-7.500z'}"/>
    <path${on('w')} d="${m === 'Back' ? 'M17 26h14l-4 8h-6z' : 'M17 24h14l-1 10H18z'}"/>
    <path${on('g')} d="M17 35h14l2 6H15z"/>
    <path${on('l')} d="M15 42h8l-1 13h-5zM25 42h8l-2 13h-5z"/></svg>`;
}
const exSub = x => esc(x.muscle) + (['cardio', 'class'].includes(x.equip) ? '' : ', ' + (x.equip === 'custom' ? 'your exercise' : x.equip));
function pickList() {
  const q = ui.q.trim().toLowerCase(), ws = q.split(/[\s-]+/).filter(Boolean), used = Object.entries(idx().ex).sort((a, b) => b[1].length - a[1].length).slice(0, 6).map(a => info(a[0])).filter(Boolean);
  for (const b of $('exch').children) { b.classList.toggle('on', b.dataset.m === ui.mus); b.setAttribute('aria-pressed', b.dataset.m === ui.mus); }
  $('exch').hidden = !!(q || ui.mus);
  const head = ui.mus && !q ? `<div class="row exhead">${ico('back', 'mus', 'Back', `data-m="${esc(ui.mus)}"`)}<h3>${esc(ui.mus === 'mine' ? 'Mine' : ui.mus)}</h3></div>` : '';
  const L = allEx().filter(x => (!ui.mus || (ui.mus === 'mine' ? x.mine : x.muscle === ui.mus)) && ws.every(w => (x.n + ' ' + nm(x.n) + ' ' + x.muscle + ' ' + T(x.muscle) + ' ' + x.equip + ' ' + T(x.equip)).toLowerCase().includes(w)));
  if (q) L.sort((a, b) => nm(b.n).toLowerCase().startsWith(q) - nm(a.n).toLowerCase().startsWith(q));
  const pick = x => `<button class="grow" data-a="pickEx" data-e="${esc(x.n)}"><span><span class="b">${esc(nm(x.n))}</span><br><span class="sm mut">${exSub(x)}</span></span></button>`;
  const row = x => x.mine ? `<div>${pick(x)}<button class="btn line s" data-a="delEx" data-from="list" data-e="${esc(x.n)}" aria-label="Delete ${esc(nm(x.n))}">Delete</button></div>` : pick(x), top = !q && !ui.mus ? used : [];
  $('exl').innerHTML = head + `<button class="btn full" style="margin-top:12px" data-a="newEx">${q && !L.length ? `Add “${esc(ui.q.trim())}”` : 'Add my own exercise'}</button>` + (top.length ? `<h3 style="margin:16px 0 8px">You do these most</h3><div class="list">${top.map(row).join('')}</div>` : '<div style="height:12px"></div>')
    + (!q && !ui.mus ? '' : L.length ? `<div class="list">${L.map(row).join('')}</div>` : `<p>Nothing called “${esc(ui.q)}”.</p>`);
}
function exForm(c) {
  sheet(`<div class="in"><h2>${c ? 'Edit exercise' : 'Add my own exercise'}</h2><label class="f">Name<input id="cn" maxlength="40" value="${esc(c ? nm(c.n) : ui.q.trim())}"></label>${c ? '' : '<label class="f">What do you track?<select id="ct"><option value="lift">Weight and reps</option><option value="body">Reps only</option><option value="hold">Time held</option><option value="cardio">Distance and time</option><option value="class">Minutes and effort</option></select></label>'}<label class="f">Muscle group<select id="cm">${['My exercises', ...MUSCLES].map(m => `<option ${c?.m === m ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select></label><button class="btn go full" data-a="saveEx" data-e="${esc(c?.n || '')}">${c ? 'Save changes' : 'Add exercise'}</button>${c ? `<button class="btn line full" data-a="delEx" data-e="${esc(c.n)}">Delete exercise</button>` : ''}<button class="btn full" data-a="close">Cancel</button></div>`);
}

/* ---------- routines ---------- */
let R = null; // the routine being edited
const onDays = id => Object.entries(P().sched).filter(([, v]) => v === id).map(([d]) => +d).sort((a, b) => (a + 6) % 7 - (b + 6) % 7);
VIEWS.routines = () => {
  const L = routines();
  return `<div class="top"><h1>Routines</h1>${gear}</div>${L.length ? `<div class="pad"><div class="list">${L.map(r => { const on = onDays(r.id).map(d => DOW[d].slice(0, 3)).join(', '); return `<div><button class="grow" data-a="editR" data-i="${esc(r.id)}"><span class="b">${esc(r.name)}</span><br><span class="sm mut">${on || 'Not scheduled'}. ${r.items.slice(0, 3).map(x => esc(nm(x.ex))).join(', ')}${r.items.length > 3 ? ` and ${r.items.length - 3} more` : ''}</span></button><button class="btn go s" data-a="startR" data-i="${esc(r.id)}">Start</button></div>`; }).join('')}</div></div>` : '<p class="pad mut">A routine is a list of exercises you repeat. Make your own, or start from a programme below.</p>'}
  <section><div class="stack"><button class="btn full" data-a="newR">Make a routine</button><button class="btn full" data-a="impOpen">Import a plan (PDF or text)</button></div></section>
  <section><h2>Programmes</h2><div class="list">${PROGRAMMES.map(p => `<button data-a="prog" data-i="${p.id}"><span class="grow"><span class="b">${p.name}</span><br><span class="sm mut">${p.level}, ${p.days} days a week</span></span>${chev}</button>`).join('')}</div></section>`;
};
VIEWS.routine = () => {
  if (!R) { ui.v = 'routines'; return VIEWS.routines(); }
  const card = (x, i) => `<div class="ritem"><div class="row sp"><span class="b grow">${esc(nm(x.ex))}</span><span class="row" style="gap:0">${ico('up', 'mvR', 'Move up', `data-i="${i}" data-n="-1" ${i ? '' : 'disabled'}`)}${ico('down', 'mvR', 'Move down', `data-i="${i}" data-n="1" ${i < R.items.length - 1 ? '' : 'disabled'}`)}${ico('x', 'rmR', 'Remove ' + esc(nm(x.ex)), `data-i="${i}"`)}</span></div>${x.t === 'lift' || x.t === 'body' ? `<div class="row sp" style="margin-top:8px"><span>Sets</span><span class="row" style="gap:8px"><button class="btn s" data-a="rSets" data-i="${i}" data-n="-1" aria-label="One set less" ${x.sets > 1 ? '' : 'disabled'}>−</button><b style="min-width:28px;text-align:center">${x.sets || 1}</b><button class="btn s" data-a="rSets" data-i="${i}" data-n="1" aria-label="One set more">+</button></span></div><div class="fig" style="margin-top:8px">${[['reps', timed(x.ex) ? 'Seconds' : 'Reps', x.reps || ''], ['rest', 'Rest (secs)', x.rest || '']].map(([k, l, v]) => `<label class="f">${l}<input id="r${i}${k}" inputmode="numeric" data-r="${k}" data-i="${i}" value="${v}" placeholder="${k === 'rest' ? P().restSec : ''}"></label>`).join('')}</div>` : ''}</div>`;
  return `<div class="top">${ico('back', 'leaveR', 'Back')}<span class="row" style="gap:8px">${routine(R.id) ? '<button class="btn line s" data-a="delR">Delete routine</button>' : ''}<button class="btn go s" data-a="saveR">Save</button></span></div><div class="pad"><label class="f">Routine name<input id="rname" data-r="name" maxlength="40" value="${esc(R.name)}" placeholder="Push day"></label></div>
  <section><h2>Exercises</h2>${R.items.map(card).join('') || '<p class="mut">No exercises yet.</p>'}<button class="btn full" style="margin-top:12px" data-a="pickFor" data-to="routine">Add exercise</button></section>
  <section><h2>Days</h2><p class="mut sm" style="margin-bottom:10px">On these days it’s waiting for you on Today.</p><div class="days">${WEEK.map(d => { const on = R.on.includes(d); return `<div>${DOW[d].slice(0, 3)}<button class="dayb" data-a="dayR" data-d="${d}" aria-pressed="${on}" aria-label="${DOW[d]}"><i class="${on ? 'did' : ''}">${on ? '✓' : ''}</i></button></div>`; }).join('')}</div></section>
  ${routine(R.id) ? '<section class="stack"><button class="btn full" data-a="dupR">Duplicate routine</button></section>' : ''}`;
};
const snapR = () => JSON.stringify([R.name, R.items, R.on]);
const dirtyR = () => !!R && snapR() !== R.was;
function openR(r, isNew) { R = copyOf(r); R.on = onDays(r.id); R.was = isNew ? '' : snapR(); go('routine'); }
function setSched(sched, list) { // the first version of the app reads plan names from "days", so keep both in step
  const days = { ...P().days }, old = P().sched;
  for (let d = 0; d < 7; d++) { const r = list.find(x => x.id === sched[d]); if (r) days[d] = r.name; else { if (old[d]) delete days[d]; delete sched[d]; } }
  setPref({ routines: list, sched, days });
}
const fromW = w => w.rows.map(r => ({ ex: r.data.ex, t: r.data.type, sets: work(r.data).length || 1, reps: work(r.data)[0]?.r || 0 }));
function addProg(p) {
  const made = p.routines.map(([name, items]) => ({ id: uid(), name, items: items.map(([ex, sets, reps]) => ({ ex, t: info(ex).t, sets, reps })) })), sched = {};
  p.plan.forEach((d, i) => sched[d] = made[p.cycle[i]].id); setSched(sched, [...routines(), ...made]);
}

/* ---------- progress ---------- */
VIEWS.progress = () => `<div class="top"><h1>Progress</h1>${gear}</div><div class="pad">${segs('seg', [['over', 'Overview'], ['ex', 'Exercises'], ['hist', 'History'], ['pr', 'Records']], ui.seg)}</div>`
  + (!idx().list.length ? '<section><h2>Nothing to show yet</h2><p class="mut">Finish one workout and your calendar, records and charts start here.</p><button class="btn go full" style="margin:14px 0" data-a="choose">Start a workout</button><button class="btn line full" data-a="pastW">Add a past workout</button></section>' : ui.seg === 'over' ? over() : ui.seg === 'ex' ? exList() : ui.seg === 'pr' ? prList() : histList());
function over() {
  const [y, m] = ui.mon.split('-').map(Number), first = ui.mon + '-01', D = idx().days, t = today(), g = goalN();
  let cal = WEEK.map(d => `<span class="h">${DOW[d].slice(0, 3)}</span>`).join('') + '<span></span>'.repeat(lead(first));
  for (let i = 1; i <= new Date(y, m, 0).getDate(); i++) { const d = ui.mon + '-' + String(i).padStart(2, '0'), now = d === t ? 'now' : ''; cal += D.has(d) ? `<button class="did ${now}" data-a="day" data-d="${d}" aria-label="${short(d)}, trained">${i}</button>` : `<span class="${now}">${i}</span>`; }
  cal += '<span></span>'.repeat(42 - lead(first) - new Date(y, m, 0).getDate());
  const wk = Array.from({ length: 8 }, (_, i) => addDays(weekOf(t), (i - 7) * 7)), cnt = wk.map(w => [...D].filter(d => weekOf(d) === w).length), top = Math.max(g, ...cnt), from = addDays(t, -6), mus = {};
  for (const w of idx().list) if (w.day >= from && w.day <= t) for (const r of w.rows) { const k = info(r.data.ex)?.muscle, n = work(r.data).length; if (n && k) mus[k] = (mus[k] || 0) + n; }
  const ML = Object.entries(mus).sort((a, b) => b[1] - a[1]), miss = ['Chest', 'Back', 'Shoulders', 'Legs'].filter(k => !mus[k]), rec = idx().list.flatMap(w => w.rows.filter(r => r.data.pr).map(r => ({ r, w }))).slice(0, 5);
  return `<section><div class="row sp" style="margin-bottom:8px">${ico('back', 'mon', 'Previous month', 'data-n="-1"')}<h2>${dt(first).toLocaleDateString(LOC, { month: 'long', year: 'numeric' })}</h2>${ico('next', 'mon', 'Next month', `data-n="1" ${ui.mon >= t.slice(0, 7) ? 'disabled' : ''}`)}</div><div class="cal">${cal}</div></section>
  <section><h2>Days trained each week</h2><div class="weeks">${wk.map((w, i) => `<div class="${cnt[i] >= g ? 'hit' : ''}"><b>${cnt[i]}</b><i style="height:${Math.max(2, 64 * cnt[i] / top)}px"></i>${i === 7 ? 'Now' : dt(w).getDate() + '/' + (dt(w).getMonth() + 1)}</div>`).join('')}</div><p class="sm mut" style="margin-top:8px">Navy weeks hit your goal of ${g}. Dates are Mondays.</p></section>
  <section><h2>Working sets, last 7 days</h2>${ML.length ? `<div class="bars">${ML.map(([k, v]) => `<div><span>${esc(k)}</span><i style="width:${100 * v / ML[0][1]}%"></i><b>${v}</b></div>`).join('')}</div>${miss.length && miss.length < 4 ? `<p class="sm mut" style="margin-top:10px">Nothing for ${miss.join(' or ').toLowerCase()} in that time.</p>` : ''}` : '<p class="mut">No sets logged in the last week.</p>'}</section>
  <section><h2>Latest records</h2>${rec.length ? `<div class="list">${rec.map(({ r, w }) => `<button data-a="exInfo" data-e="${esc(r.data.ex)}"><span class="grow"><span class="b">${esc(nm(r.data.ex))}</span><br><span class="sm mut">${nice(w.day)}</span></span><span class="pr">${esc(prText(r.data.pr))}</span></button>`).join('')}</div>` : '<p class="mut">Beat a previous best and it’s listed here.</p>'}</section>`;
}
function bestText(e, type) { const b = best(e); return type === 'lift' ? showW(b.w) + ' ' + wu() : type === 'cardio' ? showD(b.dist) + ' ' + du() : type === 'class' ? rnd(b.min) + ' min' : b.w ? '+' + showW(b.w) + ' ' + wu() : b.r + (timed(e) ? ' s' : ' reps'); }
const lastText = d => d.type === 'lift' ? desc(d).replace(new RegExp(' ' + wu() + '$'), '') : desc(d);
const shortBest = (e, type) => type === 'lift' ? showW(best(e).w) : bestText(e, type);
const exRows = () => Object.entries(idx().ex).sort((a, b) => b[1].at(-1).day.localeCompare(a[1].at(-1).day) || b[1].length - a[1].length);
const exList = () => `<section><p class="sm mut" style="margin-bottom:8px">Weights in ${wu()}.</p><div class="list">${exRows().map(([e, h]) => `<button data-a="exInfo" data-e="${esc(e)}"><span class="grow"><span class="b">${esc(nm(e))}</span><br><span class="sm mut">${nice(h.at(-1).day)}: ${esc(lastText(h.at(-1).data))}</span></span><span class="sm b">${shortBest(e, h.at(-1).data.type)}</span></button>`).join('')}</div></section>`;
function prList() {
  const rows = exRows().filter(([, h]) => ['lift', 'body'].includes(h.at(-1).data.type)).map(([e, h]) => {
    const b = best(e), type = h.at(-1).data.type, weighted = b.w > 0, val = s => weighted ? +s.w || 0 : +s.r;
    let top = null; for (const r of h) for (const s of work(r.data)) if (!top || val(s) > val(top.s) || (val(s) === val(top.s) && +s.r > +top.s.r)) top = { s, day: r.day };
    return top && { e, type, day: top.day, main: weighted ? (type === 'body' ? '+' : '') + showW(top.s.w) : top.s.r + (timed(e) ? ' s' : ''), sub: weighted ? '× ' + top.s.r : timed(e) ? '' : 'reps' };
  }).filter(Boolean).sort((a, b) => a.e.localeCompare(b.e));
  return `<section><p class="sm mut" style="margin-bottom:8px">Your best ever. Weights in ${wu()}.</p>${rows.length ? `<div class="list">${rows.map(r => `<button data-a="exInfo" data-e="${esc(r.e)}"><span class="grow"><span class="b">${esc(nm(r.e))}</span><br><span class="sm mut">${nice(r.day)}</span></span><span><span class="b">${r.main}</span> <span class="sm mut">${r.sub}</span></span></button>`).join('')}</div>` : '<p class="mut">Log a lift and your best shows up here.</p>'}</section>`;
}
function histList() {
  const L = idx().list, months = new Map(); for (const w of L.slice(0, ui.more)) { const k = w.day.slice(0, 7); if (!months.has(k)) months.set(k, []); months.get(k).push(w); }
  return `<section>${[...months].map(([k, ws]) => `<h3 style="margin:20px 0 8px">${dt(k + '-01').toLocaleDateString(LOC, { month: 'long', year: 'numeric' })}</h3><div class="list">${ws.map(wRow).join('')}</div>`).join('')}${L.length > ui.more ? '<button class="btn full" style="margin-top:14px" data-a="more">Show older workouts</button>' : ''}<button class="btn line full" style="margin-top:14px" data-a="pastW">Add a past workout</button></section>`;
}
const maxOf = f => d => Math.max(0, ...work(d).map(f)), same = v => rnd(+v);
const METRICS = { // name, value from a row, how to show it, unit
  lift: [['Strength', maxOf(e1rm), v => showW(v), wu], ['Top weight', maxOf(s => +s.w), v => showW(v), wu], ['Volume', vol, v => Math.round(P().kg ? v : v * LB), wu]],
  body: [['Best set', maxOf(s => +s.r), same, () => ''], ['Total', d => work(d).reduce((a, s) => a + +s.r, 0), same, () => '']],
  cardio: [['Distance', d => +d.dist || 0, v => showD(v), du], ['Minutes', d => +d.min || 0, same, () => 'min']],
  class: [['Minutes', d => +d.min || 0, same, () => 'min']]
};
const metric = type => METRICS[type][Math.min(ui.metric, METRICS[type].length - 1)];
VIEWS.exercise = () => {
  const e = ui.arg, h = hist(e), x = info(e), type = h.at(-1)?.data.type || x?.t || 'lift', b = best(e), mt = metric(type), rec = [];
  if (type === 'lift') rec.push([showW(b.w) + ' ' + wu(), 'heaviest'], [b.e1 ? showW(b.e1) + ' ' + wu() : '–', 'estimated one-rep max'], [showVol(b.vol), 'most in one workout']);
  if (type === 'body') { rec.push([b.r + (timed(e) ? ' s' : ''), timed(e) ? 'longest hold' : 'most reps']); if (b.w) rec.push(['+' + showW(b.w) + ' ' + wu(), 'most added weight']); }
  if (type === 'cardio') rec.push([showD(b.dist) + ' ' + du(), 'furthest'], [b.pace < 1e9 ? pace(P().km ? b.pace : b.pace / MI) : '–', 'fastest pace per ' + du()], [rnd(b.min) + ' min', 'longest']);
  if (type === 'class') rec.push([rnd(b.min) + ' min', 'longest']);
  rec.push([h.length, h.length === 1 ? 'time logged' : 'times logged']);
  return `<div class="top">${ico('back', 'back', 'Back')}${x?.mine ? `<button class="btn s" data-a="editEx" data-e="${esc(e)}">Edit</button>` : ''}</div><div class="pad"><h1>${esc(nm(e))}</h1><p class="mut" style="margin-top:6px">${x ? exSub(x) : 'No longer in your list'}</p>${howBox(e)}</div>`
    + (!h.length ? '<section><p>Log this once and your chart starts here.</p></section>' : `<section><h2>Last time</h2><p><span class="mut">${nice(h.at(-1).day)}:</span> <span class="b">${esc(desc(h.at(-1).data))}</span></p></section><section>${METRICS[type].length > 1 ? segs('metric', METRICS[type].map((q, i) => [i, q[0]]), METRICS[type].indexOf(mt), 'i') : ''}<svg class="chart" id="chart" role="img" aria-label="${mt[0]} over time, best ${esc(bestText(e, type))}"></svg>${mt[0] === 'Strength' ? '<p class="sm mut">Your estimated one-rep max, from sets of 12 reps or fewer. More reps at the same weight counts as progress.</p>' : ''}</section><section><h2>Records</h2><div class="rec">${rec.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')}</div></section>
  <section><h2>Every session</h2><div class="list">${[...h].reverse().slice(0, 60).map(r => `<button data-a="openW" data-i="${esc(keyOf(r))}"><span class="grow"><span class="b">${nice(r.day)}</span><br><span class="mut">${esc(desc(r.data))}</span></span>${r.data.pr ? '<span class="pr">Record</span>' : ''}</button>`).join('')}</div></section>`);
};
function drawChart() {
  const el = $('chart'); if (!el) return;
  const h = hist(ui.arg), mt = metric(h.at(-1).data.type), pts = h.map(r => ({ d: r.day, v: +mt[2](mt[1](r.data)) })).filter(p => p.v > 0).slice(-40), W = el.clientWidth || 340, H = 210, L = 46, B = 26, T = 26, RR = 14;
  el.setAttribute('viewBox', `0 0 ${W} ${H}`);
  if (!pts.length) { el.innerHTML = '<text x="0" y="40">Nothing to chart for this yet</text>'; return; }
  let lo = Math.min(...pts.map(p => p.v)), hi = Math.max(...pts.map(p => p.v)); const pad = (hi - lo) * .15 || hi * .1 || 1; lo = Math.max(0, lo - pad); hi += pad;
  const raw = (hi - lo) / 3, mag = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 2.5, 5, 10].map(k => k * mag).find(k => k >= raw - 1e-9), t0 = +dt(pts[0].d), t1 = +dt(pts.at(-1).d), one = t0 === t1, mid = (L + W - RR) / 2;
  const X = d => one ? mid : L + 6 + (+dt(d) - t0) / (t1 - t0) * (W - L - RR - 6), Y = v => T + (1 - (v - lo) / (hi - lo)) * (H - T - B), a = pts.at(-1);
  let g = ''; for (let v = Math.ceil(lo / st) * st; v <= hi; v += st) g += `<line x1="${L}" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${v >= 10000 ? rnd(v / 1000, 10) + 'k' : fmt(rnd(v))}</text>`;
  g += `<polyline fill="none" stroke="var(--red)" stroke-width="3" stroke-linejoin="round" points="${pts.map(p => X(p.d) + ',' + Y(p.v)).join(' ')}"/>` + pts.map(p => `<circle cx="${X(p.d)}" cy="${Y(p.v)}" r="${p === a ? 5.5 : 3}" fill="var(--red)"/>`).join('')
    + `<text x="${X(a.d) + (one ? 0 : 6)}" y="${Math.max(14, Y(a.v) - 12)}" text-anchor="${one ? 'middle' : 'end'}" style="fill:var(--ink);font-weight:750;font-size:15px">${fmt(a.v)} ${mt[3]()}</text>` + (one ? '' : `<text x="${L}" y="${H - 6}">${short(pts[0].d)}</text>`) + `<text x="${one ? mid : W}" y="${H - 6}" text-anchor="${one ? 'middle' : 'end'}">${short(a.d)}</text>`;
  el.innerHTML = g;
}

/* ---------- friends ---------- */
const noFriends = () => ({ state: 'none', friends: [], inc: [], out: [], act: [], plans: [], names: {} });
let FR = noFriends(), fT;
const nextDays = (p, n) => { const out = []; for (let i = 0; i < 60 && out.length < n; i++) { const d = addDays(today(), i); if ((p.days || []).includes(dt(d).getDay())) out.push(d); } return out; };
const others = p => p.members.filter(u => u !== me).map(who).join(', ');
const isOut = (p, d, u) => (FR.skips || []).some(k => k.plan === p.id && k.day === d && k.user_id === u);
function sharedRow(p) { const d = nextDays(p, 14).find(x => !isOut(p, x, me)); return `<button data-a="openShared" data-i="${esc(p.id)}"><span class="grow"><span class="b">${esc(p.name)}</span><br><span class="sm mut">With ${esc(others(p))}. ${d ? 'Next: ' + nice(d) : 'No fixed day'}</span></span>${chev}</button>`; }
const dayBoxes = () => `<div class="row" style="flex-wrap:wrap;gap:12px">${WEEK.map(i => `<label class="row" style="gap:6px"><input type="checkbox" class="rep" value="${i}">${DOW[i].slice(0, 3)}</label>`).join('')}</div>`;
function sharedView(id) {
  const p = (FR.shared || []).find(x => x.id === id); if (!p) return closeSheet();
  const at = `data-i="${esc(p.id)}"`;
  sheet(`<div class="in"><div class="row sp"><h2>${esc(p.name)}</h2>${ico('x', 'close', 'Close')}</div><p class="mut">Shared with ${esc(others(p))}. You can all change it.</p><p>${p.items.map(x => esc(nm(x.ex)) + (x.sets ? ` (${x.sets})` : '')).join(', ')}</p><button class="btn go full" data-a="startShared" ${at}>Start workout</button>
  <h3>Fixed days (optional)</h3><div class="row" style="flex-wrap:wrap;gap:8px">${WEEK.map(i => `<button class="btn s ${p.days.includes(i) ? 'go' : ''}" data-a="shDay" data-n="${i}" aria-pressed="${p.days.includes(i)}" ${at}>${DOW[i].slice(0, 3)}</button>`).join('')}</div>
  ${p.days.length ? `<h3>Coming up</h3><div class="list">${nextDays(p, 6).map(d => `<div><span class="grow"><span class="b">${nice(d)}</span><br><span class="sm mut">${p.members.filter(u => isOut(p, d, u)).map(u => u === me ? 'You can’t come' : esc(who(u)) + ' can’t come').join(', ') || 'Everyone’s in'}</span></span><button class="btn s" data-a="skip" data-d="${d}" ${at}>${isOut(p, d, me) ? 'I’m in' : 'I can’t come'}</button></div>`).join('')}</div>` : ''}
  <label class="f">Swap the exercises for one of your routines<select data-shr="${esc(p.id)}"><option value="">Keep as it is</option>${routines().map(r => `<option value="${esc(r.id)}">${esc(r.name)}</option>`).join('')}</select></label>
  <button class="btn line full" data-a="endShared" ${at}>Stop sharing this</button></div>`, true);
}
const shareItems = r => r.items.map(x => ({ type: x.t, ex: x.ex, sets: x.sets, reps: x.reps }));
async function loadFriends() {
  if (db?.sample) { FR = sampleFriends(); return; }
  if (!me || db?.uid !== me) { if (FR.state !== 'ok') FR = noFriends(); return; }
  const mine = db;
  try {
    const [fr, ses] = (await Promise.all([sb.from('friendships').select('a,b,status'), sb.from('sessions').select('*').gte('day', addDays(today(), -1)).order('day')])).map(okd);
    const [shared_, skips] = (await Promise.all([sb.from('shared_plans').select('*').order('created_at'), sb.from('shared_skips').select('*').gte('day', today())])).map(okd);
    const other = f => f.a === me ? f.b : f.a, acc = fr.filter(f => f.status === 'accepted').map(other), ids = [...new Set([me, ...fr.map(other), ...ses.flatMap(s => [s.owner, ...(s.invited || [])]), ...shared_.flatMap(p => p.members)])];
    const prof = okd(await sb.from('profiles').select('id,name,stats').in('id', ids));
    const shared = acc.length ? okd(await sb.from('workouts').select('user_id,day,data').in('user_id', acc).gte('day', addDays(today(), -30)).order('day', { ascending: false }).limit(200)) : [];
    if (db !== mine) return;
    FR = { state: 'ok', names: Object.fromEntries(prof.map(p => [p.id, p.name])), friends: prof.filter(p => acc.includes(p.id)), inc: fr.filter(f => f.status === 'pending' && f.b === me).map(f => f.a), out: fr.filter(f => f.status === 'pending' && f.a === me).map(f => f.b), act: shared, plans: ses, shared: shared_, skips };
  } catch (e) { FR = { ...FR, state: 'err', err: plain(e) }; }
  if (['friends', 'today'].includes(ui.v) && db.ready && !$('sheet').open && !$('fq')?.value) render();
}
const who = id => id === me ? 'You' : FR.names[id] || 'Former member';
const planRow = p => `<button data-a="openPlan" data-i="${esc(p.id)}"><span class="grow"><span class="b">${esc(p.title)}</span><br><span class="sm mut">${nice(p.day)}${(p.invited || []).length ? ', with ' + esc([p.owner, ...p.invited].filter(u => u !== me).map(who).join(', ')) : ''}</span></span>${chev}</button>`;
function groupAct(a) { const g = {}; for (const r of a) if (goodRow(r)) (g[r.user_id + keyOf(r)] ||= { u: r.user_id, day: r.day, name: r.data.wn || '', rows: [] }).rows.push(r); return Object.values(g); }
const BOARDS = [['Goal', 'consistency', '%', 'How much of their own weekly goal each person has hit this month.'], ['Improved', 'improved', '', 'Exercises where they’ve beaten their best from before this month.'], ['Days', 'days', '', 'Days trained this month.']];
VIEWS.friends = () => {
  const top = `<div class="top"><h1>Friends</h1>${gear}</div>`;
  if (!acct() && !db.sample) return top + '<section class="stack" style="margin-top:4px"><h2>Train with people you know</h2><p>Plan workouts together, see who’s keeping to their goal and share your history with the people you choose.</p><button class="btn go full" data-a="signup">Create an account</button><button class="btn full" data-a="login">Log in</button></section>';
  if (FR.state !== 'ok' && !FR.friends.length) return top + (FR.state === 'none' && me ? '<p class="pad mut">Loading your friends</p>' : `<section class="stack"><p>${esc(FR.err || 'You need a connection to see your friends.')}</p><button class="btn full" data-a="reloadF">Try again</button></section>`);
  const m = today().slice(0, 7), [, key, unit] = BOARDS[ui.board], rows = [{ name: 'You', v: monthStats()[key], me: 1 }, ...FR.friends.map(p => ({ name: p.name, v: p.stats?.month === m ? +p.stats[key] || 0 : 0 }))].sort((a, b) => b.v - a.v), acts = groupAct(FR.act).slice(0, 8), plans = FR.plans.filter(p => p.day >= today());
  return top + (FR.inc.length ? `<section style="margin:4px 0 30px"><h2>Friend requests</h2><div class="list">${FR.inc.map(i => `<div><span class="b grow">${esc(who(i))}</span><button class="btn s" data-a="unfriend" data-i="${esc(i)}">Decline</button><button class="btn go s" data-a="accept" data-i="${esc(i)}">Accept</button></div>`).join('')}</div></section>` : '')
    + `<section style="margin-top:4px"><h2>This month</h2>${segs('board', BOARDS.map((b, i) => [i, b[0]]), ui.board, 'i')}<div class="swap sm mut">${BOARDS.map((b, i) => `<p${i === ui.board ? '' : ' class="off" aria-hidden="true"'}>${b[3]}</p>`).join('')}</div><div class="list">${rows.map(r => `<div style="min-height:48px"><span class="${r.me ? 'b' : ''}">${rows.filter(q => q.v > r.v).length + 1}. ${esc(r.name)}</span><span class="b">${r.v}${unit}</span></div>`).join('')}</div></section>
  <section><h2>Train together</h2>${plans.length ? `<div class="list" style="margin-bottom:12px">${plans.slice(0, 6).map(planRow).join('')}</div>` : ''}${(FR.shared || []).length ? `<div class="list" style="margin-bottom:12px">${FR.shared.map(sharedRow).join('')}</div>` : ''}<div class="stack"><button class="btn go full" data-a="newShared">Make a permanent routine</button><button class="btn full" data-a="newPlan">Plan a one-time workout</button></div></section>
  <section><h2>What friends did</h2>${acts.length ? `<div class="list">${acts.map(a => { const ex = [...new Set(a.rows.map(r => nm(r.data.ex)))]; return `<div><span><span class="b">${esc(who(a.u))}</span> did ${esc(a.name || ex.slice(0, 2).join(' and '))}<br><span class="sm mut">${nice(a.day)}${a.name ? '. ' + esc(ex.slice(0, 3).join(', ')) : ', ' + esc(desc(a.rows[0].data))}</span></span></div>`; }).join('')}</div>` : '<p class="mut">You see workouts here from friends who share their history with you.</p>'}</section>
  <section><h2>Your friends</h2>${FR.friends.length ? `<div class="list">${FR.friends.map(p => `<button data-a="person" data-i="${esc(p.id)}"><span class="b">${esc(p.name)}</span>${chev}</button>`).join('')}</div>` : '<p class="mut">No friends added yet. Search for someone by name.</p>'}${FR.out.map(i => `<div class="row sp" style="min-height:56px"><span>${esc(who(i))} <span class="mut sm">hasn’t replied yet</span></span><button class="btn s" data-a="unfriend" data-i="${esc(i)}">Cancel</button></div>`).join('')}</section>
  <section><h2>Find someone</h2><input id="fq" type="search" placeholder="Search by name" aria-label="Search members by name" autocomplete="off"><div id="fr" aria-live="polite" style="margin-top:10px"></div></section>`;
};
async function findF(q) {
  const e = $('fr'); if (!e) return; const say = t => e.innerHTML = t ? `<p class="mut">${esc(t)}</p>` : '';
  if (q.length < 2) return say(q ? 'Type at least two letters.' : ''); if (db.sample) return say('Search works once you have an account.');
  try {
    const r = okd(await sb.from('profiles').select('id,name').ilike('name', '%' + q.replace(/[\\%_]/g, '\\$&') + '%').limit(20)), known = new Set([me, ...FR.friends.map(f => f.id), ...FR.inc, ...FR.out]);
    if ($('fq')?.value.trim() !== q) return; const L = r.filter(p => !known.has(p.id));
    if (!L.length) return say('No one new by that name.');
    e.innerHTML = `<div class="list">${L.map(p => `<div><span class="b">${esc(p.name)}</span><button class="btn go s" data-a="addF" data-i="${esc(p.id)}">Add</button></div>`).join('')}</div>`;
  } catch (x) { say(plain(x)); }
}
async function person(id) {
  const n = who(id), nE = esc(n);
  if (db.sample) return sheet(`<div class="in"><h2>${nE}</h2><p>With an account, this shows the workouts ${nE} shares with you and lets you share yours.</p><button class="btn full" data-a="close">Close</button></div>`);
  const [sh, h] = (await Promise.all([sb.from('shares').select('viewer').eq('owner', me).eq('viewer', id), sb.from('workouts').select('user_id,day,data').eq('user_id', id).order('day', { ascending: false }).limit(100)])).map(okd), g = groupAct(h).slice(0, 15);
  sheet(`<div class="in"><div class="row sp"><h2>${nE}</h2>${ico('x', 'close', 'Close')}</div><label class="row sp"><span><span class="b">Share my history with ${nE}</span><br><span class="sm mut">They can see every workout until you switch this off.</span></span><input type="checkbox" data-share="${esc(id)}" ${sh.length ? 'checked' : ''}></label><button class="btn go full" data-a="newShared" data-i="${esc(id)}">Make a permanent routine</button><h3>Their workouts</h3>${g.length ? `<div class="list">${g.map(a => `<div><span><span class="b">${nice(a.day)}</span>${a.rows.map(r => `<br><span class="sm">${esc(nm(r.data.ex))}: <span class="mut">${esc(desc(r.data))}</span></span>`).join('')}</span></div>`).join('')}</div>` : `<p class="mut">${nE} hasn’t shared any workouts with you.</p>`}<button class="btn line full" data-a="askUnf" data-i="${esc(id)}">Remove friend</button>${feat.blocking ? `<div class="two"><button class="btn line" data-a="block" data-i="${esc(id)}">Block</button><button class="btn line" data-a="report" data-i="${esc(id)}">Report</button></div>` : ''}</div>`);
}
function planView(p) {
  const mine = idx().list.some(w => w.rows.some(r => r.data.session === p.id)), done = p.done || [];
  sheet(`<div class="in"><div class="row sp"><h2>${esc(p.title)}</h2>${ico('x', 'close', 'Close')}</div><p class="mut">${nice(p.day)}</p><div class="list">${[p.owner, ...(p.invited || [])].map(u => `<div style="min-height:48px"><span>${esc(who(u))}</span><span class="${done.includes(u) ? 'b' : 'mut'}">${done.includes(u) ? 'Done' : (p.declined || []).includes(u) ? 'Can’t come' : u === me && mine ? 'Partly done' : 'Not yet'}</span></div>`).join('')}</div><p>${(p.items || []).map(x => esc(nm(x.ex))).join(', ')}</p>${p.day <= today() ? `<button class="btn go full" data-a="startPlan" data-i="${esc(p.id)}">Start workout</button>` : '<p class="note">You can start this on the day.</p>'}${[p.owner, ...(p.invited || [])].includes(me) ? `<button class="btn line full" data-a="coming" data-i="${esc(p.id)}">${(p.declined || []).includes(me) ? 'I’m coming after all' : 'I can’t come'}</button>` : ''}${p.owner === me ? `<button class="btn line full" data-a="delPlan" data-i="${esc(p.id)}">Delete ${p.series ? 'this day' : 'plan'}</button>` : ''}${p.owner === me && p.series ? `<button class="btn line full" data-a="delSeries" data-i="${esc(p.series)}">Delete all repeats</button>` : ''}</div>`);
}

/* ---------- settings ---------- */
VIEWS.settings = () => {
  const p = P(), tog = (k, l, s = '') => `<label><span>${l}${s ? `<br><span class="sm mut">${s}</span>` : ''}</span><input type="checkbox" id="p-${k}" data-p="${k}" ${p[k] ? 'checked' : ''}></label>`;
  const pick = (k, o) => `<div style="min-width:160px">${segs('pref', o, p[k]).replaceAll('data-a="pref"', `data-a="pref" data-k="${k}"`)}</div>`, step = (a, n, txt, l) => `<span class="row" style="gap:4px">${ico('back', a, l + ' less', `data-n="${-n}"`)}<b>${txt}</b>${ico('next', a, l + ' more', `data-n="${n}"`)}</span>`;
  const html = `<div class="top">${ico('back', 'back', 'Back')}</div><div class="pad"><h1>Settings</h1></div>
  <section><h2>Training</h2><div class="list"><div><span>Weekly goal</span>${plannedDays() ? `<span class="mut">${plural(plannedDays(), 'day')}, from your plan</span>` : step('goal', 1, plural(p.goal, 'day'), 'One day')}</div><div><span>Weight</span>${pick('kg', [[true, 'kg'], [false, 'lb']])}</div><div><span>Distance</span>${pick('km', [[true, 'km'], [false, 'miles']])}</div><div><span>Barbell (${wu()})</span>${p.kg ? pick('barKg', [[20, 20], [15, 15], [10, 10]]) : pick('barLb', [[45, 45], [35, 35], [15, 15]])}</div><div><span>Custom bar (${wu()})</span><input data-bar="${p.kg ? 'barKg' : 'barLb'}" inputmode="decimal" style="width:100px;text-align:center" value="${esc(barW())}" aria-label="Custom bar weight"></div></div></section>
  <section><h2>During a workout</h2><div class="list">${tog('autoRest', 'Start the rest timer after each set')}<div><span>Rest time</span>${step('restSec', 15, mmss(p.restSec), '15 seconds')}</div>${tog('sound', 'Sound when rest ends', 'Only while Spotter is open on screen')}${tog('vibrate', 'Vibrate', 'Android only')}${tog('awake', 'Keep the screen on')}</div></section>
  <section><h2>Look</h2>${segs('pref', [['auto', 'Match phone'], ['light', 'Light'], ['dark', 'Dark']], p.theme).replaceAll('data-a="pref"', 'data-a="pref" data-k="theme"')}</section>
  <section><h2>Language</h2><div class="seg" translate="no">${FLAGS.map(([v, n, f]) => `<button data-a="lang" data-v="${v}" class="${(LANG || 'en') === v ? 'on' : ''}" aria-pressed="${(LANG || 'en') === v}">${f}${n}</button>`).join('')}</div></section>
  <section><h2>Reminders</h2><p class="mut" style="margin-bottom:10px">Adds your scheduled days to your phone’s calendar, with an alert 30 minutes before.</p><div class="row" style="align-items:end"><label class="f grow">Time<input type="time" id="ptime" data-p="time" value="${esc(p.time)}"></label><button class="btn" data-a="ics">Add to calendar</button></div></section>
  ${p.custom.length ? `<section><h2>My exercises</h2><div class="list">${p.custom.map(c => `<button data-a="editEx" data-e="${esc(c.n)}"><span>${esc(nm(c.n))}</span>${chev}</button>`).join('')}</div></section>` : ''}
  <section><h2>Your data</h2><p class="mut sm" id="syncline" style="margin-bottom:8px">${esc(syncText())}</p><div class="list"><button data-a="csv">Export for a spreadsheet</button><button data-a="backup">Download a backup</button><button data-a="import">Restore a backup</button><button data-a="wipe">Delete all my workouts</button></div><input type="file" id="impf" accept=".json,application/json" hidden></section>
  <section><h2>Account</h2>${acct() ? `<div class="stack"><label class="f">Your name<input id="myname" maxlength="30" value="${esc(db.name)}"></label><button class="btn full" data-a="rename">Save name</button></div><p class="sm mut" style="margin:14px 0">Other members can find you by name and see your monthly scores. They can’t see your workouts unless you share them.</p><div class="list"><button data-a="chpw">Change password</button><button data-a="logout">Log out</button>${feat.accountDeletion ? '<button data-a="delAcc">Delete my account</button>' : ''}</div>` : db.sample ? '<p class="mut">You’re looking at a sample account.</p>' : '<div class="stack"><p>Your workouts are only on this phone. Create an account to back them up.</p><button class="btn go full" data-a="signup">Create an account</button><button class="btn full" data-a="login">Log in</button></div>'}</section>`;
  let n = 0;
  return html.replace(/<section><h2>([^<]*)<\/h2>([\s\S]*?)<\/section>/g, (m, title, inner) => { const key = 'set ' + title; if (!n++ && !kept.has('seen')) { kept.add('seen'); kept.add(key); } return fold(key, `<h2>${title}</h2>`, inner, 'group'); });
};
function newPassword() { sheet('<div class="in"><h2>Choose a new password</h2><label class="f">New password<input id="npw" type="password" autocomplete="new-password" minlength="8"></label><p class="sm mut">8 characters or more.</p><button class="btn go full" data-a="savePw">Save password</button><button class="btn full" data-a="close">Cancel</button></div>'); }
function file(name, text, type) {
  if (EMBED) return sheet(`<div class="in"><h2>${esc(name)}</h2><p>This preview can’t download files, so copy it instead.</p><textarea id="cp" readonly style="height:240px;font-size:13px">${esc(text)}</textarea><button class="btn go full" data-a="copy">Copy</button><button class="btn full" data-a="close">Close</button></div>`);
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const typeDelete = (title, text, btn, a) => sheet(`<div class="in"><h2>${title}</h2><p>${text}</p><label class="f">Type DELETE to confirm<input id="delc" autocomplete="off"></label><button class="btn go full" data-a="${a}">${btn}</button><button class="btn full" data-a="close">Cancel</button></div>`);
const typedDelete = () => $('delc').value.trim().toUpperCase() === 'DELETE' || (toast('Type DELETE to confirm.'), false);

/* ---------- welcome, sign up, set up ---------- */
function welcome(mode = '', err = '', keep = {}) {
  $('dock').innerHTML = ''; closeSheet();
  const f = (id, l, t, ac, x = '') => `<label class="f">${l}<input id="${id}" type="${t}" autocomplete="${ac}" value="${esc(keep[id] || '')}" ${x}></label>`, title = { login: 'Log in', reset: 'Reset password', signup: 'Create an account' }[mode];
  $('view').innerHTML = !mode ? `<div class="wel"><div class="hero"><h1>Spotter</h1><p>The gym tracker that remembers every set, so you always know what to beat.</p>${barSvg(142.5, 'rack')}</div><div class="pad stack" style="padding-top:22px;align-content:start"><ul><li>Log a set with one tap</li><li>Follow a programme or build your own</li><li>Works with no signal</li></ul><button class="btn go full" data-a="signup">Create an account</button><button class="btn full" data-a="login">Log in</button><button class="btn line full" data-a="guest">Use without an account</button><button class="link" style="justify-content:center" data-a="demo">Look around with sample data</button></div></div>`
    : `<div class="top">${ico('back', 'welcome', 'Back')}</div><form class="pad stack" id="authf" data-mode="${mode}"><h1>${title}</h1>${err ? `<p class="note b" role="alert">${esc(err)}</p>` : ''}${mode === 'signup' ? f('nmf', 'Your name', 'text', 'name', 'maxlength="30" required') + f('code', 'Invite code', 'text', 'off', 'required') + '<p class="sm mut">You need a code from someone already on Spotter. No code? Go back and use it without an account.</p>' : ''}${f('em', 'Email', 'email', 'email', 'required')}${mode === 'reset' ? '<p class="mut">We’ll email you a link to choose a new one.</p>' : f('pw', 'Password', 'password', mode === 'login' ? 'current-password' : 'new-password', 'required minlength="8"')}${mode === 'signup' ? '<p class="sm mut">8 characters or more.</p>' : ''}<button class="btn go full" id="authgo">${mode === 'reset' ? 'Send link' : mode === 'signup' ? 'Create account' : 'Log in'}</button>${mode === 'login' ? '<button type="button" class="link" data-a="reset">Forgot your password?</button>' : ''}</form>`;
}
function joinView(err, j = {}) { $('dock').innerHTML = ''; closeSheet(); $('view').innerHTML = `<div class="top"><span></span><button class="btn s" data-a="logout">Log out</button></div><form class="pad stack" id="authf" data-mode="join"><h1>One more thing</h1><p>You’re signed in. Enter your name and invite code to finish.</p>${err ? `<p class="note b" role="alert">${esc(err)}</p>` : ''}<label class="f">Your name<input id="nmf" maxlength="30" required value="${esc(j.name)}"></label><label class="f">Invite code<input id="code" autocomplete="off" required value="${esc(j.code)}"></label><button class="btn go full" id="authgo">Finish</button></form>`; }
const inTime = p => Promise.race([p, new Promise((ok, no) => setTimeout(() => no(new Error('timed out')), 20000))]); // never leave a button spinning
function badName(n) { // slurs match anywhere; milder words only as whole words, so ordinary names get through
  const s = n.toLowerCase().replace(/[013457@$!]/g, c => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' })[c]);
  return /nigg|nigga|neger|fagg?ot|retard|kike|tranny|whore|cunt|fuck|bitch|hitler/.test(s.replace(/[^a-zæøå]/g, '')) || s.split(/[^a-zæøå]+/).some(w => /^(ass|dick|cock|pussy|slut|fag|nazi|rape|kuk|fitte|hore|homo|jævel|faen)$/.test(w));
}
const BAD_NAME = 'That name isn’t allowed. Pick another.';
async function submitAuth(mode) {
  const v = id => $(id)?.value.trim() || '', keep = { em: v('em'), nmf: v('nmf'), code: v('code') }, pw = $('pw')?.value, b = $('authgo'); if ((mode === 'signup' || mode === 'join') && badName(keep.nmf)) return mode === 'join' ? joinView(BAD_NAME, { code: keep.code }) : welcome(mode, BAD_NAME, { ...keep, nmf: '' });
  b.disabled = true; b.textContent = 'One moment';
  try {
    await loadSupa();
    if (mode === 'login') { const d = okd(await inTime(sb.auth.signInWithPassword({ email: keep.em, password: pw }))); await onAuth('SIGNED_IN', d.session); } // go on here, don't only wait for the library to say so
    if (mode === 'signup') { store.set('join', { name: keep.nmf, code: keep.code }); let r = await inTime(sb.auth.signUp({ email: keep.em, password: pw }));
      if (r.error && /already registered|already exists/i.test(r.error.message)) { const l = await inTime(sb.auth.signInWithPassword({ email: keep.em, password: pw })); if (!l.error) r = l; } // a half-finished sign-up: same password, so carry on
      const d = okd(r); if (!d.session) return welcome('login', 'Almost there. Open the link we emailed you, then log in.', keep); await onAuth('SIGNED_IN', d.session); }
    if (mode === 'reset') { okd(await sb.auth.resetPasswordForEmail(keep.em, { redirectTo: location.href.split('#')[0] })); return welcome('login', 'If that email has an account, a reset link is on its way.', keep); }
    if (mode === 'join') { store.set('join', { name: keep.nmf, code: keep.code }); entering = enter().finally(() => entering = null); await entering; }
  } catch (e) { if (mode === 'join') joinView(plain(e), { name: keep.nmf, code: keep.code }); else welcome(mode, plain(e), keep); }
}
const SU = { goal: 3, kg: true, prog: 'full' };
function setup() {
  $('dock').innerHTML = ''; const pick = (k, o) => segs('su', o, SU[k]).replaceAll('data-a="su"', `data-a="su" data-k="${k}"`);
  $('view').innerHTML = `<div class="top"><h1>Set up your training</h1></div><div class="pad stack" style="gap:26px"><div class="stack"><h2>How many days a week?</h2>${pick('goal', [1, 2, 3, 4, 5, 6].map(n => [n, n]))}</div><div class="stack"><h2>Units</h2>${pick('kg', [[true, 'kg and km'], [false, 'lb and miles']])}</div><div class="stack"><h2>Start with a programme</h2><div class="list">${[...PROGRAMMES, { id: '', name: 'I’ll build my own', level: 'Start with an empty list' }].map(p => `<button data-a="su" data-k="prog" data-v="${p.id}" aria-pressed="${SU.prog === p.id}"><span><span class="b">${p.name}</span><br><span class="sm mut">${p.level}${p.days ? `, ${p.days} days` : ''}</span></span><span class="radio ${SU.prog === p.id ? 'on' : ''}">${SU.prog === p.id ? svg('tick') : ''}</span></button>`).join('')}</div></div><button class="btn go full" data-a="suDone">Start using Spotter</button></div>`;
}

/* ---------- actions: every button names one of these in data-a ---------- */
const it = b => S().items[b.dataset.i];
const act = {
  close: closeSheet, yes() { const f = onYes; onYes = null; closeSheet(); return f?.(); },
  back() { if (window.history.state?.v && window.history.length > 1) window.history.back(); else go('today'); },
  tab(b) { go(b.dataset.v); if (['friends', 'today'].includes(b.dataset.v)) loadFriends().then(() => { if (db?.sample && ui.v === b.dataset.v) render(); }); },
  allhist() { ui.seg = 'hist'; go('progress'); }, resume() { ui.slot = 'session'; go('session'); }, minimise() { go('today'); },
  openW(b) { closeSheet(); go('workout', b.dataset.i); }, exInfo(b) { closeSheet(); ui.metric = 0; go('exercise', b.dataset.e); }, metric(b) { ui.metric = +b.dataset.i; render(); },
  seg(b) { ui.seg = b.dataset.v; render(); }, more() { ui.more += 60; render(); }, mon(b) { const [y, m] = ui.mon.split('-').map(Number); ui.mon = iso(new Date(y, m - 1 + +b.dataset.n, 1)).slice(0, 7); render(); },
  day(b) { const L = idx().list.filter(w => w.day === b.dataset.d); if (L.length === 1) return go('workout', L[0].key); sheet(`<div class="in"><h2>${nice(b.dataset.d)}</h2><div class="list">${L.map(wRow).join('')}</div><button class="btn full" data-a="close">Close</button></div>`); },
  // starting a workout
  choose() { sheet(`<div class="in"><h2>Start a workout</h2>${routines().length ? `<div class="list">${routines().map(r => `<button data-a="startR" data-i="${esc(r.id)}"><span class="grow"><span class="b">${esc(r.name)}</span><br><span class="sm mut">${plural(r.items.length, 'exercise')}, about ${mins(r)} minutes</span></span>${chev}</button>`).join('')}</div>` : ''}<button class="btn go full" data-a="empty">Start an empty workout</button><button class="btn full" data-a="close">Cancel</button></div>`); },
  empty() { startWith('', []); }, startR(b) { const r = routine(b.dataset.i); if (r) startWith(r.name, r.items.map(x => mkItem(x.ex, x.t, x)), { rid: r.id }); },
  repeatW(b) { const w = idx().by[b.dataset.i]; startWith(wName(w), fromW(w).map(x => mkItem(x.ex, x.t, { sets: x.sets }))); },
  pastW() { const y = addDays(today(), -1); sheet(`<div class="in"><h2>Add a past workout</h2><label class="f">Date<input id="pastd" type="date" max="${today()}" value="${y}"></label><label class="f">Based on<select id="pastr"><option value="">Empty workout</option>${routines().map(r => `<option value="${esc(r.id)}">${esc(r.name)}</option>`).join('')}</select></label><button class="btn go full" data-a="pastGo">Continue</button><button class="btn full" data-a="close">Cancel</button></div>`); },
  pastGo() { const d = $('pastd').value; if (!d || d > today() || d < '2000-01-01') return toast('Pick today or a date in the past.'); const r = routine($('pastr').value); db.edit = { wid: uid(), name: r?.name || '', day: d, start: +dt(d), dur: 0, items: r ? r.items.map(x => mkItem(x.ex, x.t, x)) : [] }; ui.slot = 'edit'; save(); closeSheet(); go('session'); },
  // sets
  tick(b) {
    const x = it(b), i = b.dataset.i, j = +b.dataset.j, s = x.sets[j]; unlockSound();
    if (s.done) { s.done = false; s.pr = ''; save(); return render(); }
    const e = commit(x, j); if (e) return focusBad(i, j, e);
    const o = odd(x, s); if (o) return confirmSheet('Is that right?', o, 'Yes, log it', () => markDone(x, j), 'Change it');
    markDone(x, j);
  },
  rSets(b) { const x = R.items[b.dataset.i]; x.sets = Math.min(20, Math.max(1, (x.sets || 1) + +b.dataset.n)); render(); },
  dropSet(b) { const x = it(b); if (x.sets.length > 1) act.delSet({ dataset: { i: b.dataset.i, j: x.sets.length - 1 } }); },
  tuck() { slideAway(); }, untuck() { slideBack(); },
  ivAdd(b) { // the first press keeps what's already typed as interval 1; after that each press repeats the one above
    const s = it(b).sets[0], l = s.iv?.at(-1); if (s.iv?.length >= 40) return toast('40 intervals is the limit.');
    if (!s.iv) s.iv = s.min != null || s.dist != null ? [{ min: s.min, dist: s.dist }, {}] : [{}];
    else { // the new one carries on the latest change, up or down: 60, 90 gives 120, and 100, 80 gives 60
      for (const v of s.iv) { const k = spdOf(v); if (k != null) v.spd = k; }
      const p = s.iv.at(-2), next = { ...l };
      for (const k of ['min', 'spd', 'rest']) if (p?.[k] != null && l[k] != null) { const v = l[k] + (l[k] - p[k]); if (v > 0) next[k] = Math.round(v * 100) / 100; }
      ivDist(next); s.iv.push(next);
    }
    s.done = false; s.pr = ''; save(); render(); },
  ivRm(b) { const s = it(b).sets[0]; s.iv.splice(+b.dataset.n, 1); if (!s.iv.length) { delete s.iv; delete s.min; delete s.dist; } s.done = false; s.pr = ''; save(); render(); },
  addSet(b) { const x = it(b), l = x.sets.at(-1); if (x.sets.length >= 50) return toast('50 sets is the limit.'); x.sets.push({ done: false, ...(l && !l.done && !l.warm && l.w != null && { w: l.w }) }); save(); render(); },
  usePrev(b) { const x = it(b), s = x.sets[b.dataset.j], p = hint(x, +b.dataset.j).prev; if (!p || s.done) return; if (x.t === 'lift' || p.w) s.w = p.w || 0; s.r = p.r; save(); render(); },
  nudge(b) {
    const x = it(b), c = curSet(x), s = x.sets[c]; if (s.done) return toast('Every set is done. Add one, or untick one to change it.');
    const st = P().kg ? 2.5 : 5, cur = showW(curW(x, c)), v = Math.min(showW(MAX.kg), Math.max(0, +b.dataset.n > 0 ? Math.floor(cur / st + 1.0001) * st : Math.ceil(cur / st - 1.0001) * st));
    x.sets.forEach((q, k) => { if (k >= c && !q.done && !!q.warm === !!s.warm) q.w = readW(v); }); save(); render();
  },
  goUp(b) { const x = it(b), w = goUp(x); x.sets.forEach(s => { s.w = w; s.r = x.target; }); x.skipUp = true; save(); render(); },
  setMenu(b) { const s = it(b).sets[b.dataset.j], at = `data-i="${b.dataset.i}" data-j="${b.dataset.j}"`; sheet(`<div class="in"><h2>Set ${+b.dataset.j + 1}</h2><button class="btn full" data-a="warm" ${at}>${s.warm ? 'Make it a working set' : 'Make it a warm-up'}</button><p class="sm mut">Warm-ups don’t count towards records or volume.</p><button class="btn line full" data-a="delSet" ${at}>Remove set</button><button class="btn full" data-a="close">Cancel</button></div>`); },
  warm(b) { const x = it(b), s = x.sets[b.dataset.j]; s.warm = !s.warm; s.pr = ''; if (s.done && !s.warm) setDone(x, s); save(); closeSheet(); render(); },
  delSet(b) { const x = it(b), j = +b.dataset.j, [s] = x.sets.splice(j, 1), fill = !x.sets.length; if (fill) x.sets.push({ done: false }); save(); closeSheet(); render(); if (s.done) toast('Set removed', 'Undo', () => { if (fill) x.sets.pop(); x.sets.splice(j, 0, s); save(); render(); }); },
  exMenu(b) { const x = it(b), i = +b.dataset.i, at = `data-i="${i}"`, reps = x.t === 'lift' || x.t === 'body'; sheet(`<div class="in"><h2>${esc(nm(x.ex))}</h2><label class="f">Note<textarea id="exnote" maxlength="300" placeholder="Seat height 4, slow on the way down">${esc(x.note)}</textarea></label>${reps ? `<label class="f">Rest after each set (seconds)<input id="exrest" inputmode="numeric" value="${x.rest || ''}" placeholder="${P().restSec}"></label>` : ''}<button class="btn go full" data-a="saveExM" ${at}>Save</button>${x.t === 'body' && !timed(x.ex) && !showsW(x) ? `<button class="btn full" data-a="addW" ${at}>Track added weight</button>` : ''}<div class="two"><button class="btn" data-a="mvEx" ${at} data-n="-1" ${i ? '' : 'disabled'}>Move up</button><button class="btn" data-a="mvEx" ${at} data-n="1" ${i < S().items.length - 1 ? '' : 'disabled'}>Move down</button></div><button class="btn full" data-a="pickFor" data-to="swap" ${at}>Swap for another exercise</button><button class="btn line full" data-a="rmEx" ${at}>Remove from workout</button><button class="btn full" data-a="close">Cancel</button></div>`); },
  saveExM(b) { const x = it(b), r = num($('exrest')?.value); x.note = $('exnote').value.trim(); x.rest = r == null ? 0 : Math.min(900, Math.max(5, Math.round(r))); save(); closeSheet(); render(); }, addW(b) { it(b).addW = true; save(); closeSheet(); render(); },
  mvEx(b) { const L = S().items, i = +b.dataset.i, j = i + +b.dataset.n;[L[i], L[j]] = [L[j], L[i]]; save(); closeSheet(); render(); $('ex' + j)?.scrollIntoView({ block: 'center' }); },
  minEx(b) { const x = it(b); x.min = !x.min; save(); render(); $('ex' + b.dataset.i)?.scrollIntoView({ block: 'nearest' }); },
  rmEx(b) { const L = S().items, i = +b.dataset.i, [x] = L.splice(i, 1); save(); closeSheet(); render(); toast(nm(x.ex) + ' removed', 'Undo', () => { L.splice(i, 0, x); save(); render(); }); },
  rest(b) { const n = +b.dataset.n; if (!n) db.rest = null; else if (db.rest) { db.rest.end += n * 1000; const left = db.rest.end - Date.now(); if (left <= 0) db.rest = null; else db.rest.total = Math.max(db.rest.total, Math.ceil(left / 1000)); } save(); clockTick(); },
  // finishing
  finish: finishSheet, saveW() { S().name = $('wname').value.trim(); return saveWorkout(); },
  dropTyped() { for (const x of S().items) for (const s of x.sets) if (typed(s)) for (const k of FIELDS) delete s[k]; save(); closeSheet(); render(); return finishSheet(); },
  tickAll() { for (const [i, x] of S().items.entries()) for (const [j, s] of x.sets.entries()) if (typed(s)) { const e = commit(x, j); if (e) { save(); closeSheet(); render(); return focusBad(i, j, e); } setDone(x, s); } save(); closeSheet(); render(); return finishSheet(); },
  discard() { confirmSheet('Discard this workout?', 'Everything in it will be lost.', 'Discard workout', () => { db.session = null; db.rest = null; save(); go('today'); }, 'Keep training'); },
  cancelEdit() { const e = db.edit, f = () => { db.edit = null; ui.slot = 'session'; save(); if (e.from) go('workout', e.from); else go('progress'); }; if (e.was ? snapE(e) === e.was : !e.items.length) return f(); confirmSheet('Leave without saving?', 'Your changes to this workout will be lost.', 'Leave', f, 'Keep editing'); },
  wDetails() { const s = S(); sheet(`<div class="in"><h2>Workout details</h2><label class="f">Name<input id="wdn" maxlength="60" value="${esc(s.name)}" placeholder="Workout"></label><label class="f">Date<input id="wdd" type="date" max="${today()}" value="${s.day}"></label><button class="btn go full" data-a="saveDet">Save</button><button class="btn full" data-a="close">Cancel</button></div>`); },
  saveDet() { const d = $('wdd').value; if (!/^\d{4}-\d\d-\d\d$/.test(d) || d > today() || d < '2000-01-01') return toast('Pick today or a date in the past.'); S().name = $('wdn').value.trim(); S().day = d; save(); closeSheet(); render(); },
  // saved workouts
  editW(b) {
    const w = idx().by[b.dataset.i]; if (!w) return;
    const items = w.rows.map(r => {
      const d = r.data, keep = { ...d }; delete keep.pr; let sets;
      if (d.type === 'cardio') sets = [{ dist: +d.dist || 0, min: +d.min || 0, done: true, ...(Array.isArray(d.iv) && { iv: d.iv.map(v => ({ ...v })) }) }]; else if (d.type === 'class') sets = [{ min: +d.min || 0, effort: +d.effort || 5, done: true }]; else sets = (d.sets || []).map(s => ({ ...s, done: true }));
      if (d.pr && sets.length) (d.type === 'cardio' ? sets[0] : sets.filter(s => !s.warm).reduce((a, s) => !a || s.w > a.w || (s.w === a.w && s.r > a.r) ? s : a, null) || sets[0]).pr = prText(d.pr);
      return { lid: r.lid, ex: d.ex, t: d.type, note: d.note || '', target: 0, rest: 0, keep, sets: sets.length ? sets : [{ done: false }] };
    });
    db.edit = { wid: /^d\d{4}-/.test(w.key) ? uid() : w.key, from: w.key, name: w.name, day: w.day, start: w.st, dur: w.dur, items }; db.edit.was = snapE(db.edit); ui.slot = 'edit'; save(); go('session');
  },
  delW(b) {
    const w = idx().by[b.dataset.i]; confirmSheet('Delete this workout?', `${wName(w)}, ${nice(w.day)}. Your charts and bests will update.`, 'Delete workout', () => {
      const now = Date.now(); w.rows.forEach(r => r.deleted = now); touch(); ui.seg = 'hist'; go('progress'); later(UNDO + 500);
      toast('Workout deleted', 'Undo', () => { w.rows.forEach(r => { r.deleted = 0; if (!db.rows.some(x => x.lid === r.lid)) { delete r.id; r.dirty = Date.now(); db.rows.push(r); } else db.rows.find(x => x.lid === r.lid).deleted = 0; }); touch(); render(); });
    });
  },
  asRoutine(b) { const w = idx().by[b.dataset.i]; openR({ id: uid(), name: w.name, items: fromW(w) }, true); },
  updRoutine(b) { const w = idx().by[b.dataset.i]; setPref({ routines: routines().map(r => r.id !== b.dataset.r ? r : { ...r, items: fromW(w).map(x => { const o = r.items.find(q => q.ex === x.ex); return o ? { ...o, sets: x.sets } : x; }) }) }); render(); toast('Routine updated'); },
  // exercises
  pickFor(b) { pickTo = b.dataset.to === 'swap' ? +b.dataset.i : b.dataset.to; picker(); }, mus(b) { ui.mus = ui.mus === b.dataset.m ? '' : b.dataset.m; pickList(); $('sheet').scrollTop = 0; },
  pickEx(b) {
    const x = info(b.dataset.e); if (!x) return; closeSheet();
    if (pickTo === 'routine') { if (R.items.some(q => q.ex === x.n)) return toast('That’s already in this routine.'); R.items.push({ ex: x.n, t: x.t, sets: x.t === 'cardio' || x.t === 'class' ? 1 : 3, reps: x.t === 'cardio' || x.t === 'class' ? 0 : timed(x.n) ? 30 : 10 }); return render(); }
    const L = S().items; if (L.some(q => q.ex === x.n)) return toast('That’s already in this workout. Add a set to it instead.');
    if (typeof pickTo === 'number') L[pickTo] = mkItem(x.n, x.t, { sets: L[pickTo].sets.length }); else L.push(mkItem(x.n, x.t));
    save(); render(); if (pickTo === 'session') { $('ex' + (L.length - 1))?.scrollIntoView({ block: 'start' }); scrollBy(0, -80); }
  },
  newEx() { exForm(); }, editEx(b) { exForm(P().custom.find(c => c.n === b.dataset.e)); },
  saveEx(b) {
    const old = b.dataset.e, k = $('ct')?.value, m = $('cm').value; let n = $('cn').value.trim().replace(/ ?\(time\)$/i, ''); if (!n) return toast('Give it a name.');
    if (k === 'hold' || (old && timed(old))) n += ' (time)';
    if (allEx().some(x => x.n !== old && nm(x.n).toLowerCase() === nm(n).toLowerCase())) return toast('There’s already an exercise with that name.');
    if (!old) { setPref({ custom: [...P().custom, { n, t: k === 'hold' ? 'body' : k, m }] }); return act.pickEx({ dataset: { e: n } }); }
    const now = Date.now(), ren = L => L.map(q => q.ex === old ? { ...q, ex: n } : q);
    if (n !== old) for (const r of db.rows) if (r.data?.ex === old) { r.data = { ...r.data, ex: n }; r.dirty = now; }
    if (db.session) db.session.items = ren(db.session.items);
    setPref({ custom: P().custom.map(c => c.n === old ? { ...c, n, m } : c), routines: P().routines && routines().map(r => ({ ...r, items: ren(r.items) })) });
    touch(); closeSheet(); if (ui.v === 'exercise') ui.arg = n; render(); toast('Exercise saved');
  },
  delEx(b) { const e = b.dataset.e, list = b.dataset.from === 'list'; confirmSheet(`Delete ${nm(e)}?`, 'Workouts you’ve already logged keep it. It comes out of your list and your routines.', 'Delete exercise', () => { setSched({ ...P().sched }, routines().map(r => ({ ...r, items: r.items.filter(q => q.ex !== e) })).filter(r => r.items.length)); setPref({ custom: P().custom.filter(c => c.n !== e) }); if (R) R.items = R.items.filter(q => q.ex !== e); touch(); closeSheet(); if (ui.v === 'exercise') go('settings'); else render(); if (list) picker(); toast('Exercise deleted'); }); },
  // routines
  newR() { openR({ id: uid(), name: '', items: [] }); }, editR(b) { const r = routine(b.dataset.i); if (r) openR(r); }, mvR(b) { const i = +b.dataset.i, j = i + +b.dataset.n, L = R.items;[L[i], L[j]] = [L[j], L[i]]; render(); }, rmR(b) { R.items.splice(b.dataset.i, 1); render(); }, dayR(b) { const d = +b.dataset.d; R.on = R.on.includes(d) ? R.on.filter(x => x !== d) : [...R.on, d]; render(); },
  saveR() {
    const n = R.name.trim(); if (!n) { $('rname').focus(); return toast('Give your routine a name.'); } if (!R.items.length) return toast('Add at least one exercise.');
    const sched = { ...P().sched }, L = routines(), r = { id: R.id, name: n, items: R.items.map(x => ({ ...x, sets: Math.min(20, Math.max(1, x.sets || 1)) })) };
    for (const d in sched) if (sched[d] === r.id) delete sched[d]; R.on.forEach(d => sched[d] = r.id);
    setSched(sched, L.some(x => x.id === r.id) ? L.map(x => x.id === r.id ? r : x) : [...L, r]); R = null; go('routines'); toast('Routine saved');
  },
  leaveR() { const f = () => { R = null; go('routines'); }; if (dirtyR()) return confirmSheet('Leave without saving?', 'Your changes to this routine will be lost.', 'Leave', f, 'Keep editing'); f(); },
  dupR() { openR({ id: uid(), name: (R.name + ' copy').slice(0, 40), items: R.items }, true); }, delR() { const id = R.id; confirmSheet('Delete this routine?', 'Workouts you’ve logged with it stay in your history.', 'Delete routine', () => { R = null; setSched({ ...P().sched }, routines().filter(x => x.id !== id)); go('routines'); }); },
  prog(b) { const p = PROGRAMMES.find(x => x.id === b.dataset.i); sheet(`<div class="in"><h2>${p.name}</h2><p>${p.blurb}</p>${p.note ? `<p class="note">${p.note}</p>` : ''}${p.routines.map(([n, L]) => `<div><h3>${n}</h3><p class="mut">${L.map(([e, s, r]) => `${nm(e)} ${s} × ${r}${timed(e) ? ' s' : ''}`).join(', ')}</p></div>`).join('')}<p class="note">Goes on ${p.plan.map(d => DOW[d]).join(', ').replace(/, (\w+)$/, ' and $1')}. You can change the days.${Object.keys(P().sched).length ? ' It replaces your current weekly schedule, but keeps your routines.' : ''}</p><button class="btn go full" data-a="addProg" data-i="${p.id}">Use this programme</button><button class="btn full" data-a="close">Cancel</button></div>`); },
  addProg(b) { addProg(PROGRAMMES.find(p => p.id === b.dataset.i)); closeSheet(); render(); scrollTo(0, 0); toast('Programme added'); },
  // friends
  async reloadF() { if (!me) await connect(); await loadFriends(); render(); }, board(b) { ui.board = +b.dataset.i; render(); }, person: b => person(b.dataset.i),
  async addF(b) { okd(await sb.from('friendships').insert({ a: me, b: b.dataset.i })); $('fq').value = ''; toast('Request sent'); await loadFriends(); }, async accept(b) { okd(await sb.from('friendships').update({ status: 'accepted' }).eq('a', b.dataset.i).eq('b', me)); await loadFriends(); },
  async unfriend(b) { const o = b.dataset.i; okd(await sb.from('friendships').delete().or(`and(a.eq.${me},b.eq.${o}),and(a.eq.${o},b.eq.${me})`)); okd(await sb.from('shares').delete().eq('owner', me).eq('viewer', o)); await loadFriends(); },
  askUnf(b) { const i = b.dataset.i; confirmSheet(`Remove ${who(i)}?`, 'They stop seeing your workouts and leave your leaderboard. They aren’t told.', 'Remove friend', () => act.unfriend({ dataset: { i } })); },
  block(b) { const i = b.dataset.i; confirmSheet(`Block ${who(i)}?`, 'They’re removed as a friend and can’t send you requests.', 'Block', async () => { okd(await sb.from('blocks').insert({ blocked: i })); await act.unfriend({ dataset: { i } }); toast('Blocked'); }); },
  report(b) { sheet(`<div class="in"><h2>Report ${esc(who(b.dataset.i))}</h2><label class="f">What happened?<textarea id="rpt" maxlength="1000"></textarea></label><button class="btn go full" data-a="sendRpt" data-i="${esc(b.dataset.i)}">Send report</button><button class="btn full" data-a="close">Cancel</button></div>`); },
  async sendRpt(b) { const t = $('rpt').value.trim(); if (!t) return toast('Say what happened.'); okd(await sb.from('reports').insert({ about: b.dataset.i, reason: t })); closeSheet(); toast('Report sent'); },
  newPlan() {
    if (db.sample) return toast('Planning works once you have an account.'); if (!FR.friends.length) return toast('Add a friend first.'); if (!routines().length) return toast('Make a routine first, then plan it with friends.');
    sheet(`<div class="in"><h2>Plan a workout with friends</h2><label class="f">Day<input id="pday" type="date" min="${today()}" value="${addDays(today(), 1)}"></label><label class="f">Routine<select id="prt">${routines().map(r => `<option value="${esc(r.id)}">${esc(r.name)}</option>`).join('')}</select></label><h3>Repeat on</h3><div class="row" style="flex-wrap:wrap;gap:12px">${WEEK.map(i => `<label class="row" style="gap:6px"><input type="checkbox" class="rep" value="${i}">${DOW[i].slice(0, 3)}</label>`).join('')}</div><label class="f">For how long<select id="pweeks">${[1, 2, 4, 8, 12].map(n => `<option value="${n}">${plural(n, 'week')}</option>`).join('')}<option value="0">Until we stop</option></select></label><p class="sm mut">Leave the days unticked to use the day you picked.</p><h3>Who’s coming?</h3>${FR.friends.map(f => `<label class="row sp"><span>${esc(f.name)}</span><input type="checkbox" class="inv" value="${esc(f.id)}"></label>`).join('')}<button class="btn go full" data-a="savePlan">Save plan</button><button class="btn full" data-a="close">Cancel</button></div>`);
  },
  async savePlan() { const r = routine($('prt').value), day = $('pday').value, inv = [...document.querySelectorAll('.inv:checked')].map(x => x.value); if (!day || day < today()) return toast('Pick today or later.'); if (!inv.length) return toast('Choose at least one friend.'); const ticked = [...document.querySelectorAll('.rep:checked')].map(x => +x.value), weeks = +$('pweeks').value, wanted = ticked.length ? ticked : [dt(day).getDay()], dates = [];
    for (let i = 0; i < weeks * 7; i++) { const d = addDays(day, i); if (wanted.includes(dt(d).getDay())) dates.push(d); }
    if (!weeks) { okd(await sb.from('shared_plans').insert({ members: [me, ...inv], name: r.name, items: shareItems(r), days: wanted })); closeSheet(); toast('Permanent routine saved'); await loadFriends(); return render(); }
    const series = dates.length > 1 ? uid() : null, items = r.items.map(x => ({ type: x.t, ex: x.ex, sets: x.sets, reps: x.reps }));
    okd(await sb.from('sessions').insert(dates.map(d => ({ day: d, title: r.name, items, invited: inv, series })))); closeSheet(); toast(dates.length > 1 ? `${dates.length} workouts planned` : 'Plan saved. It’s on your friends’ Today screen.'); await loadFriends(); },
  async coming(b) { const p = FR.plans.find(x => String(x.id) === b.dataset.i), yes = (p.declined || []).includes(me); okd(await sb.rpc('set_coming', { session: p.id, coming: yes })); closeSheet(); toast(yes ? 'You’re in' : 'Marked as not coming'); await loadFriends(); render(); },
  delSeries(b) { const i = b.dataset.i; confirmSheet('Delete all repeats?', 'Every upcoming day in this plan disappears for everyone.', 'Delete all', async () => { okd(await sb.from('sessions').delete().eq('series', i).gte('day', today())); await loadFriends(); render(); }); },
  newShared(b) {
    if (db.sample) return toast('This works once you have an account.'); if (!FR.friends.length) return toast('Add a friend first.'); if (!routines().length) return toast('Make a routine first, then share it.');
    sheet(`<div class="in"><h2>Make a permanent routine</h2><label class="f">Routine<select id="prt">${routines().map(r => `<option value="${esc(r.id)}">${esc(r.name)}</option>`).join('')}</select></label><h3>With</h3>${FR.friends.map(f => `<label class="row sp"><span>${esc(f.name)}</span><input type="checkbox" class="inv" value="${esc(f.id)}" ${b.dataset.i === f.id ? 'checked' : ''}></label>`).join('')}<h3>Fixed days (optional)</h3>${dayBoxes()}<button class="btn go full" data-a="saveShared">Save</button><button class="btn full" data-a="close">Cancel</button></div>`, true);
  },
  async saveShared() { const r = routine($('prt').value), inv = [...document.querySelectorAll('.inv:checked')].map(x => x.value), days = [...document.querySelectorAll('.rep:checked')].map(x => +x.value); if (!inv.length) return toast('Choose at least one friend.'); okd(await sb.from('shared_plans').insert({ members: [me, ...inv], name: r.name, items: shareItems(r), days })); closeSheet(); toast('Permanent routine saved'); await loadFriends(); render(); },
  openShared(b) { sharedView(b.dataset.i); },
  startShared(b) { const p = FR.shared.find(x => x.id === b.dataset.i); closeSheet(); startWith(p.name, p.items.map(x => mkItem(x.ex, x.type, x)), { shared: p.id }); },
  async shDay(b) { const p = FR.shared.find(x => x.id === b.dataset.i), n = +b.dataset.n, days = p.days.includes(n) ? p.days.filter(x => x !== n) : [...p.days, n]; okd(await sb.from('shared_plans').update({ days }).eq('id', p.id)); await loadFriends(); render(); sharedView(p.id); },
  async skip(b) { const plan = b.dataset.i, day = b.dataset.d, p = FR.shared.find(x => x.id === plan); okd(await (isOut(p, day, me) ? sb.from('shared_skips').delete().eq('plan', plan).eq('day', day).eq('user_id', me) : sb.from('shared_skips').insert({ plan, day }))); await loadFriends(); render(); sharedView(plan); },
  endShared(b) { const i = b.dataset.i; confirmSheet('Stop sharing this?', 'It disappears for everyone in it. Logged workouts stay.', 'Stop sharing', async () => { okd(await sb.from('shared_plans').delete().eq('id', i)); await loadFriends(); render(); }); },
  openPlan(b) { const p = FR.plans.find(x => String(x.id) === b.dataset.i); if (p) planView(p); }, startPlan(b) { const p = FR.plans.find(x => String(x.id) === b.dataset.i); startWith(p.title, (p.items || []).map(x => mkItem(x.ex, x.type, x)), { plan: p.id }); },
  delPlan(b) { const i = b.dataset.i; confirmSheet('Delete this plan?', 'It disappears for everyone you invited.', 'Delete plan', async () => { okd(await sb.from('sessions').delete().eq('id', i)); await loadFriends(); }); },
  // settings
  pref(b) { const v = b.dataset.v; setPref({ [b.dataset.k]: v === 'true' ? true : v === 'false' ? false : /^\d+$/.test(v) ? +v : v }); applyTheme(); render(); }, goal(b) { setPref({ goal: Math.min(7, Math.max(1, P().goal + +b.dataset.n)) }); render(); }, restSec(b) { setPref({ restSec: Math.min(600, Math.max(15, P().restSec + +b.dataset.n)) }); render(); },
  async rename() { const n = $('myname').value.trim(); if (!n) return toast('Enter a name.'); if (badName(n)) return toast(BAD_NAME); if (!me) return toast('You need a connection to change your name.'); okd(await sb.from('profiles').update({ name: n.slice(0, 30) }).eq('id', me)); db.name = n; save(); toast('Name saved'); },
  chpw() { if (!me) return toast('You need a connection to change your password.'); newPassword(); },
  async savePw() { const p = $('npw').value; if (p.length < 8) return toast('Use 8 characters or more.'); okd(await sb.auth.updateUser({ password: p })); closeSheet(); toast('Password changed'); if (recovering) { recovering = false; const s = okd(await sb.auth.getSession()).session; if (s) await onAuth('SIGNED_IN', s); } },
  logout() {
    const f = async () => { const id = db?.uid; clearTimeout(syncT); try { await sb?.auth.signOut(); } catch { } me = null; if (id && acct()) store.del('db:' + id); store.del('last'); store.del('join'); db = null; cache = null; FR = noFriends(); feat = {}; doSync.asked = false; applyTheme(); welcome(); };
    if (db && (waiting() || db.prefsDirty || db.session)) return confirmSheet('Log out now?', db.session ? 'You have a workout in progress. If you log out you’ll lose it.' : 'Some changes haven’t been backed up yet. If you log out you’ll lose them.', 'Log out anyway', f, 'Stay logged in'); return f();
  },
  delAcc() { typeDelete('Delete your account?', 'This removes your account, workouts, routines and friends for good. It can’t be undone. Download a backup first if you want one.', 'Delete my account', 'delAcc2'); },
  async delAcc2() { if (!typedDelete()) return; okd(await sb.rpc('delete_my_account')); db.rows = []; db.session = null; db.prefsDirty = false; closeSheet(); await act.logout(); toast('Account deleted'); },
  wipe() { if (!idx().list.length) return toast('There’s nothing to delete.'); typeDelete('Delete all your workouts?', `All ${idx().list.length} go, and your records with them. Routines and settings stay. It can’t be undone.`, 'Delete all workouts', 'wipe2'); },
  wipe2() { if (!typedDelete()) return; const t = Date.now() - UNDO - 1000; if (acct()) db.rows.forEach(r => r.deleted = t); else db.rows = []; touch(); closeSheet(); render(); toast('All workouts deleted'); sync(); },
  csv() { file(`nobs-workouts-${today()}.csv`, (EMBED ? '' : '\ufeff') + toCsv(), 'text/csv'); }, import() { $('impf').click(); }, async copy() { await navigator.clipboard.writeText($('cp').value); toast('Copied'); },
  backup() { file(`spotter-backup-${today()}.json`, JSON.stringify({ app: 'Spotter', version: 2, name: db.name, settings: db.prefs, workouts: db.rows.filter(r => !r.deleted).map(r => ({ day: r.day, data: { ...r.data, lid: r.lid } })) }, null, 1), 'application/json'); },
  ics() {
    const c = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'], ds = Object.keys(P().sched).map(Number); if (!ds.length) return toast('Schedule a routine first, under Routines.');
    const tm = /^\d\d:\d\d$/.test(P().time) ? P().time.replace(':', '') : '1800', stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
    const ev = ds.map(d => { let day = today(); while (dt(day).getDay() !== d) day = addDays(day, 1); return ['BEGIN:VEVENT', `UID:nobs-${db.uid}-${d}@nobs`, 'DTSTAMP:' + stamp, `DTSTART:${day.replace(/-/g, '')}T${tm}00`, 'DURATION:PT1H', 'RRULE:FREQ=WEEKLY;BYDAY=' + c[d], 'SUMMARY:' + routine(P().sched[d]).name.replace(/[\\;,]/g, m => '\\' + m), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Workout', 'TRIGGER:-PT30M', 'END:VALARM', 'END:VEVENT'].join('\r\n'); });
    file('nobs-workouts.ics', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Spotter//EN', ...ev, 'END:VCALENDAR', ''].join('\r\n'), 'text/calendar');
  },
  // welcome
  welcome() { if (db) return render(); welcome(); }, signup() { if (EMBED) return toast('Accounts are switched off in this preview.'); welcome('signup'); }, login() { if (EMBED) return toast('Accounts are switched off in this preview.'); welcome('login'); }, reset() { welcome('reset', '', { em: $('em').value }); },
  guest() { openDb('guest'); ui.v = 'today'; if (!db.ready) return setup(); render(); scrollTo(0, 0); },
  demo() { db = sampleDb(); cache = null; ui.slot = 'session'; applyTheme(); save(); if (!EMBED) store.set('last', 'demo'); loadFriends(); go('today'); }, endDemo() { store.del('db:demo'); store.del('last'); db = null; cache = null; FR = noFriends(); welcome(); scrollTo(0, 0); },
  su(b) { const v = b.dataset.v, k = b.dataset.k, y = scrollY; SU[k] = k === 'goal' ? +v : k === 'kg' ? v === 'true' : v; setup(); scrollTo(0, y); },
  suDone() { setPref({ goal: SU.goal, kg: SU.kg, km: SU.kg, routines: [] }); if (SU.prog) addProg(PROGRAMMES.find(p => p.id === SU.prog)); db.ready = true; save(); go('today'); }
};
const snapE = e => JSON.stringify([e.items, e.day, e.name]);

/* ---------- events ---------- */
document.addEventListener('click', async e => {
  if (e.target === $('sheet')) return closeSheet();
  const b = e.target.closest('[data-a]'), f = b && !b.disabled && act[b.dataset.a]; if (!f) return;
  try { const r = f(b); if (r?.then) { b.disabled = true; await r; } } catch (x) { console.error(x); toast(plain(x)); } finally { if (b.isConnected) b.disabled = false; }
});
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'authf') submitAuth(e.target.dataset.mode); });
document.addEventListener('focusin', e => { if (e.target.matches('.set input,.two input,.fig input')) setTimeout(() => { try { e.target.select(); } catch { } }, 0); }); // typing replaces the old number
document.addEventListener('input', e => { // saves as you type, without redrawing, so nothing jumps and no tap gets lost
  const t = e.target, d = t.dataset;
  if (d.k) {
    const s = S().items[d.i].sets[d.j], n = num(t.value), iv = d.k.startsWith('iv'), o = iv ? s.iv[d.n] : s, k = iv ? d.k.slice(2) : d.k; if (iv && o.spd == null && spdOf(o) != null) o.spd = spdOf(o); if (n == null) delete o[k]; else o[k] = k === 'w' ? readW(n) : k === 'dist' || k === 'spd' ? readD(n) : n; if (iv) { ivDist(o); if (k === 'spd' && n == null) delete o.dist; }
    if (s.done) { s.done = false; s.pr = ''; const row = t.closest('.set'), b = row?.querySelector('.tick') || t.closest('.ex').querySelector('.isdone'); if (row) { row.classList.remove('ok'); if (row.nextElementSibling?.matches('.pr')) row.nextElementSibling.remove(); } else if (b) { b.className = 'btn full go'; b.textContent = 'Mark as done'; } b?.setAttribute('aria-pressed', 'false'); }
    return save();
  }
  if (d.r) { if (d.r === 'name') R.name = t.value; else { const n = num(t.value); R.items[d.i][d.r] = n == null ? 0 : Math.min({ sets: 20, reps: 3600, rest: 900 }[d.r], Math.max(0, Math.round(n))); } return; }
  if (t.id === 'exq') { ui.q = t.value; return pickList(); }
  if (t.id === 'fq') { clearTimeout(fT); fT = setTimeout(() => findF(t.value.trim()), 300); }
});
document.addEventListener('change', async e => {
  const t = e.target, d = t.dataset;
  if (d.k === 'w' && S()) { const w = S().items[d.i]?.sets[d.j]?.w, l = $('load' + d.i); if (l && w != null) { l.textContent = loadText(w); $('bar' + d.i).innerHTML = barSvg(w); } return; }
  if (d.shr) { const r = routine(t.value); if (!r) return; try { okd(await sb.from('shared_plans').update({ items: shareItems(r), name: r.name }).eq('id', d.shr)); toast('Exercises updated'); await loadFriends(); render(); sharedView(d.shr); } catch (x) { toast(plain(x)); } return; }
  if (d.bar) { const n = num(t.value); if (n == null || n < 0 || n > (d.bar === 'barKg' ? 100 : 220)) toast('Enter the bar’s weight.'); else setPref({ [d.bar]: rnd(n) }); return render(); }
  if (d.p) { setPref({ [d.p]: t.type === 'checkbox' ? t.checked : t.value }); return awake(); }
  if (d.share) { const on = t.checked; try { okd(await (on ? sb.from('shares').upsert({ owner: me, viewer: d.share }) : sb.from('shares').delete().eq('owner', me).eq('viewer', d.share))); toast(on ? 'Sharing on' : 'Sharing off'); } catch (x) { t.checked = !on; toast(plain(x)); } return; }
  if (t.id === 'impf' && t.files[0]) {
    let j; try { j = JSON.parse(await t.files[0].text()); } catch { t.value = ''; return toast('That file isn’t a Spotter backup.'); } t.value = '';
    const L = cleanImport(j), have = new Set(db.rows.filter(r => !r.deleted).flatMap(r => [r.lid, r.id])), add = L.filter(r => !have.has(r.lid)); if (!L.length) return toast('No workouts found in that file.'); if (!add.length) return toast('You already have everything in that backup.');
    confirmSheet('Restore this backup?', `It adds ${plural(add.length, 'logged exercise')} to your history. Nothing you have now is removed.`, 'Restore', () => {
      const now = Date.now(); for (const r of add) db.rows.push({ ...r, lid: db.rows.some(x => x.lid === r.lid) ? uid() : r.lid, dirty: now });
      const rs = cleanRoutines(j.settings?.routines), cu = (Array.isArray(j.settings?.custom) ? j.settings.custom : []).filter(c => c && typeof c.n === 'string' && ['lift', 'body', 'cardio', 'class'].includes(c.t) && !info(c.n)).map(c => ({ n: c.n.slice(0, 60), t: c.t, ...(typeof c.m === 'string' && { m: c.m.slice(0, 40) }) }));
      if (cu.length) setPref({ custom: [...P().custom, ...cu] }); if (rs.length && !routines().length) setPref({ routines: rs }); touch(); render(); toast('Backup restored'); sync();
    });
  }
});
document.addEventListener('keydown', e => { if (e.key !== 'Enter' || !e.target.matches('.set input')) return; e.preventDefault(); const r = e.target.closest('.set'), L = [...r.querySelectorAll('input')], n = L[L.indexOf(e.target) + 1]; if (n) n.focus(); else r.querySelector('.tick').click(); });
let swipe = null, swiped = 0, sliding = false;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const slide = (el, frames, ms, easing = 'cubic-bezier(.22,1,.36,1)') => el && !calm() ? Promise.race([el.animate(frames, { duration: ms, easing, fill: 'backwards' }).finished.catch(() => { }), new Promise(ok => setTimeout(ok, ms + 100))]) : Promise.resolve();
const bars = () => [...document.querySelectorAll('#dock .rest, #dock .mini')];
async function slideAway() {
  if (sliding || ui.tucked) return; sliding = true;
  await Promise.all(bars().map(el => slide(el, [{ transform: el.style.transform || 'translateX(0)', opacity: el.style.opacity || 1 }, { transform: 'translateX(105%)', opacity: .4 }], 150, 'cubic-bezier(.4,0,1,1)')));
  ui.tucked = true; dock(); sliding = false;
  slide($('handle'), [{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }], 170);
}
async function slideBack() {
  if (sliding || !ui.tucked) return; sliding = true;
  await slide($('handle'), [{ transform: 'translateX(0)' }, { transform: 'translateX(100%)' }], 90, 'ease-in');
  ui.tucked = false; dock(); sliding = false;
  for (const el of bars()) slide(el, [{ transform: 'translateX(105%)', opacity: .4 }, { transform: 'translateX(0)', opacity: 1 }], 200);
}
document.addEventListener('pointerdown', e => { const el = e.target.closest('.rest, .mini'); swipe = el ? { x: e.clientX, y: e.clientY, el } : null; });
document.addEventListener('pointermove', e => { // the bar follows the finger
  if (!swipe) return; const dx = e.clientX - swipe.x; if (!swipe.drag && (dx < 8 || Math.abs(e.clientY - swipe.y) > dx)) return;
  swipe.drag = true; swipe.el.style.transform = `translateX(${Math.max(0, dx)}px)`; swipe.el.style.opacity = Math.max(.4, 1 - Math.max(0, dx) / 500);
});
const endSwipe = e => {
  if (!swipe) return; const { el, x, y, drag } = swipe, dx = e.clientX - x; swipe = null; if (!drag) return;
  swiped = Date.now();
  if (e.type === 'pointerup' && dx > 60 && Math.abs(e.clientY - y) < 80) return slideAway();
  const from = el.style.transform; el.style.transform = el.style.opacity = ''; slide(el, [{ transform: from }, { transform: 'translateX(0)' }], 160);
};
document.addEventListener('pointerup', endSwipe);
document.addEventListener('pointercancel', endSwipe);
document.addEventListener('click', e => { if (Date.now() - swiped < 300) { e.stopPropagation(); e.preventDefault(); } }, true);
addEventListener('resize', () => { if (db && ui.v === 'exercise') drawChart(); });
addEventListener('online', () => { if (acct()) { if (me) later(300); else connect(); } });
document.addEventListener('visibilitychange', () => {
  awake(); clockTick(); if (document.visibilityState !== 'visible' || !db) return;
  if (acct()) { if (me) later(500); else connect(); }
  if (ui.day !== today()) { ui.day = today(); if (ui.v === 'today' && !$('sheet').open) render(); }
});
addEventListener('storage', e => { if (db && e.key === KEY + 'db:' + db.uid && e.newValue && document.visibilityState === 'hidden') { db = JSON.parse(e.newValue); cache = null; render(); } });

/* ---------- import a plan from pasted text or a PDF: read, show, let the person fix, then save ---------- */
const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/';
let IMP = null;
const impKey = s => String(s).toLowerCase().replace(/ \(time\)$/, '').replace(/\bdb\b/g, 'dumbbell').replace(/\bbb\b/g, 'barbell').replace(/\bohp\b/g, 'overhead press').replace(/\brdl\b/g, 'romanian deadlift')
  .replace(/flyes|flies/g, 'fly').replace(/[^a-z0-9æøå]+/g, ' ').trim().split(' ').map(w => /^(biceps|triceps|abs)$/.test(w) || /ss$/.test(w) ? w : w.replace(/s$/, '')).join('');
function impFind(n) {
  const all = allEx(), k = impKey(n), hit = q => all.find(x => impKey(x.n) === q || impKey(nm(x.n)) === q);
  return hit(k) || (k.startsWith('barbell') ? hit(k.slice(7)) : undefined);
}
function impParse(text) {
  const out = [], skipped = []; let cur = null;
  const open = name => { cur = { name: name.slice(0, 40), items: [] }; out.push(cur); };
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.replace(/\s+/g, ' ').replace(/^\s*(?:[-•*▪·]|\d{1,2}[.)](?=\s)|[A-H]\d[.):]?(?=\s))\s*/, '').trim(); if (!line) continue;
    const m = line.match(/(\d{1,2})\s*(?:sets?\s*(?:of|x|×)?|x|×|\*)\s*(\d{1,4})(?:\s*(?:-|–|to)\s*\d{1,4})?\s*(sec(?:onds?|s)?\b|s\b)?(?:\s*reps?\b)?/i)
      || line.match(/(?<=\s)(\d{1,2})\s+(\d{1,3})(?:\s*[-–]\s*\d{1,3})?()$/);
    if (m) {
      const clean = s => s.replace(/^[\s:,;|()\-–]+|[\s:,;|(\-–@]+$/g, ''), name = clean(line.slice(0, m.index)) || clean(line.slice(m.index + m[0].length));
      if (!/[a-zæøå]{2}/i.test(name)) { skipped.push(line); continue; }
      if (!cur) open('Imported plan');
      cur.items.push({ name: name.slice(0, 40), sets: Math.min(20, Math.max(1, +m[1])), reps: Math.min(3600, +m[2]), secs: !!m[3] });
    } else if (line.length <= 40 && (/:$/.test(line) || /^(day|dag|week|uke|workout|push|pull|legs?|upper|lower|full ?body|chest|back|shoulders?|arms|mon|tue|wed|thu|fri|sat|sun|mandag|tirsdag|onsdag|torsdag|fredag|lørdag|søndag)/i.test(line))) open(line.replace(/:$/, ''));
    else skipped.push(line);
  }
  return { list: out.filter(r => r.items.length).slice(0, 14), skipped };
}
async function impPdf(file) {
  const lib = await import(PDFJS + 'pdf.min.mjs'); lib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.mjs';
  const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise, lines = [];
  for (let i = 1; i <= Math.min(doc.numPages, 20); i++) {
    const rows = [];
    for (const t of (await (await doc.getPage(i)).getTextContent()).items) {
      if (!t.str?.trim()) continue; const x = t.transform[4], y = t.transform[5];
      let row = rows.find(r => Math.abs(r.y - y) < 3); if (!row) rows.push(row = { y, parts: [] }); row.parts.push({ x, s: t.str });
    }
    rows.sort((a, b) => b.y - a.y).forEach(r => lines.push(r.parts.sort((a, b) => a.x - b.x).map(p => p.s).join(' ')));
  }
  return lines.join('\n');
}
function impStart() {
  sheet(`<div class="in"><h2>Import a plan</h2><p>Choose a PDF or text file, or paste the plan below. You check it before anything is saved.</p><label class="f">File<input type="file" id="impfile" accept=".pdf,.txt,application/pdf,text/plain"></label><label class="f">Plan<textarea id="imptext" rows="9" placeholder="Push day&#10;Bench press 4x6&#10;Lateral raise 3x15"></textarea></label><button class="btn go full" data-a="impRead">Read the plan</button><button class="btn full" data-a="close">Cancel</button></div>`, true);
}
function impShow() {
  const field = (i, j, k, label, v, extra = '') => `<label class="f">${label}<input id="imp${i}-${j}${k}" data-imp="${k}" data-i="${i}" data-j="${j}" value="${esc(v)}" ${extra}></label>`;
  sheet(`<div class="in"><h2>Check the plan</h2><p class="mut">Fix anything that was read wrong.</p><datalist id="implist">${allEx().map(x => `<option value="${esc(nm(x.n))}">`).join('')}</datalist>${IMP.list.map((r, i) => `<div class="stack"><label class="f">Routine name<input data-imp="routine" data-i="${i}" maxlength="40" value="${esc(r.name)}"></label>${r.items.map((x, j) => `<div class="ritem">${field(i, j, 'name', 'Exercise', x.name, 'list="implist" maxlength="40"')}${impFind(x.name) ? '' : '<p class="sm mut">Not on the list. It will be added to your exercises.</p>'}<div class="fig">${field(i, j, 'sets', 'Sets', x.sets, 'inputmode="numeric"')}${field(i, j, 'reps', x.secs ? 'Seconds' : 'Reps', x.reps, 'inputmode="numeric"')}</div><button class="btn s" data-a="impRm" data-i="${i}" data-j="${j}">Remove</button></div>`).join('')}</div>`).join('')}${IMP.skipped.length ? `<details><summary>${plural(IMP.skipped.length, 'line')} not used</summary><p class="sm mut">${IMP.skipped.slice(0, 40).map(esc).join('<br>')}</p></details>` : ''}<button class="btn go full" data-a="impSave">Save as routines</button><button class="btn full" data-a="close">Cancel</button></div>`, true);
}
function impSave() {
  const custom = [...P().custom], made = [];
  for (const r of IMP.list) {
    const items = [];
    for (const x of r.items) {
      let n = x.name.trim().replace(/ ?\(time\)$/i, ''); if (!n) continue;
      let found = impFind(n) || custom.find(c => impKey(c.n) === impKey(n));
      if (!found) { found = { n: x.secs ? n + ' (time)' : n, t: 'lift' }; if (x.secs) found.t = 'body'; custom.push({ n: found.n, t: found.t, m: 'My exercises' }); }
      const flat = found.t === 'cardio' || found.t === 'class';
      if (!items.some(q => q.ex === found.n)) items.push({ ex: found.n, t: found.t, sets: flat ? 1 : Math.min(20, Math.max(1, Math.round(+x.sets) || 1)), reps: flat ? 0 : Math.min(3600, Math.max(0, Math.round(+x.reps) || 0)) });
    }
    if (items.length) made.push({ id: uid(), name: r.name.trim().slice(0, 40) || 'Imported plan', items });
  }
  if (!made.length) return toast('There’s nothing to save.');
  if (custom.length > P().custom.length) setPref({ custom });
  setSched({ ...P().sched }, [...routines(), ...made]); IMP = null; closeSheet(); go('routines'); toast(made.length === 1 ? 'Routine saved' : `${made.length} routines saved`);
}
Object.assign(act, {
  impOpen() { impStart(); },
  impRead() { const p = impParse($('imptext').value); if (!p.list.length) return toast('I couldn’t find any lines like “Bench press 3x8”.'); IMP = p; impShow(); },
  impRm(b) { const r = IMP.list[b.dataset.i]; r.items.splice(b.dataset.j, 1); if (!r.items.length) IMP.list.splice(b.dataset.i, 1); if (IMP.list.length) impShow(); else impStart(); },
  impSave() { impSave(); }
});
document.addEventListener('input', e => {
  const d = e.target.dataset; if (!d.imp || !IMP) return;
  if (d.imp === 'routine') IMP.list[d.i].name = e.target.value; else IMP.list[d.i].items[d.j][d.imp] = e.target.value;
});
document.addEventListener('change', async e => {
  const t = e.target; if (t.id !== 'impfile' || !t.files[0]) return; const f = t.files[0], box = $('imptext');
  try {
    if (f.size > 8e6) return toast('That file is too big.');
    toast('Reading the file…');
    const text = /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name) ? await impPdf(f) : await f.text();
    if (!text.trim()) return toast('No text found. A scanned or photographed PDF can’t be read.');
    box.value = text.slice(0, 20000); toast('File read. Tap “Read the plan”.');
  } catch { toast('Couldn’t read that file. Check your connection, or paste the text instead.'); }
});

/* ---------- start ---------- */
async function connect() {
  try { await loadSupa(); const s = okd(await sb.auth.getSession()).session; if (s && recovering) newPassword(); else if (s) await onAuth('SIGNED_IN', s); else if (acct()) { syncErr = 'Log in again to back up.'; drawSync(); } }
  catch (e) { syncErr = plain(e); drawSync(); }
}
function boot() {
  const last = store.get('last');
  if (EMBED || location.hash === '#demo') { const d = store.get('db:demo'); if (!d) act.demo(); else { db = d; db.edit = null; applyTheme(); loadFriends(); render(); } }
  else if (last && store.get('db:' + last)) { openDb(last); if (db.sample) loadFriends(); if (db.uid === 'guest' && !db.ready) setup(); else render(); if (acct()) connect(); }
  else { welcome(); let signedIn = /access_token|code=|type=recovery/.test(location.href); try { signedIn ||= Object.keys(localStorage).some(k => /^sb-.*-auth-token$/.test(k)); } catch { } if (signedIn) connect(); if (/error_code=otp_expired|error=access_denied/.test(location.hash)) welcome('reset', 'That link has expired or has already been used. Send a new one.'); }
  if (!EMBED && 'serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => { });
}
Object.assign(act, { lang(b) { save(); setLang(b.dataset.v); } });
boot();
if (!LANG && !EMBED && !/type=recovery|error=/.test(location.hash) && location.hash !== '#demo' && !store.get('langAsked') && !store.get('last')) { // brand new people only, once; anyone already using the app changes it in Settings
  store.set('langAsked', 1);
  sheet(`<div class="in" translate="no"><h2>Choose language<br>Velg språk</h2><div class="two">${FLAGS.filter(x => x[0] !== 'he').map(([v, n, f]) => `<button class="btn pick" data-a="lang" data-v="${v}">${f}${n}</button>`).join('')}</div></div>`);
  $('sheet').className = 'mid';
}
