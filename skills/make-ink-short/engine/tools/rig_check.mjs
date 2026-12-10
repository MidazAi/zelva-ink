// The frame-by-frame check, part 1: the rig. It walks every frame of every actor and lists every problem with its time:
// heads floating off necks, hands not on what they hold, feet off (or through) the ground, plus timing problems
// (a shot shorter than 0.6 s, a cut in the middle of a word, an unknown character or set, a changed approved look).
// Part 2 is looking at the pictures: tools/contact_sheet.py makes a sheet every 0.5 s and a strip at every cut.
//
// Usage: node tools/rig_check.mjs <episode>          (writes public/episodes/<episode>/checks/frame-check.md)
import fs from 'node:fs';
import path from 'node:path';
import { faults } from '../src/rig/pose.js';

const id = process.argv[2] || 'harland';
const dir = path.resolve('public/episodes', id);
const ep = JSON.parse(fs.readFileSync(path.join(dir, 'episode.json'), 'utf8'));
const words = ep.words && fs.existsSync(path.join(dir, ep.words)) ? JSON.parse(fs.readFileSync(path.join(dir, ep.words), 'utf8')) : [];
const fps = ep.fps || 24;

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9']/g, '').replace(/'/g, '');
function resolveTime(ref, after = 0) {
  if (ref === undefined) return after;
  if (typeof ref === 'number') return ref;
  const m = /^w:(.+?)(:end)?$/.exec(String(ref).trim());
  if (!m) return Number(ref) || after;
  const want = norm(m[1]);
  const hit = words.find((w) => w.s >= after - 0.01 && norm(w.w) === want) || words.find((w) => norm(w.w) === want);
  if (!hit) return NaN;
  return m[2] ? hit.e : hit.s;
}
const total = ep.duration || (words.length ? words[words.length - 1].e + 0.8 : 5);
const painted = ep.look === 'painted';
const libFile = (src) => (src.startsWith('lib:') ? path.join(dir, '..', '..', 'library', src.slice(4) + '.webp') : path.join(dir, src + '.png'));
const poses = (v) => (typeof v === 'string' ? [v] : (v || []).map((k) => k.pose));
const shots = [];
let prev = 0;
(painted ? ep.pshots || [] : ep.shots).forEach((s, i) => {
  const start = i === 0 ? 0 : resolveTime(s.from, prev);
  shots.push({ s, start });
  if (Number.isFinite(start)) prev = start;
});
shots.forEach((x, i) => (x.end = i + 1 < shots.length ? shots[i + 1].start : total));

const tc = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
const problems = [];
const add = (t, what, where) => problems.push({ t, what, where });

for (const { s, start, end } of shots) {
  if (!Number.isFinite(start)) add(0, `Shot start "${s.from}" is not a word in the voice`, s.id);
  if (end - start < 0.6) add(start, `Shot only ${(end - start).toFixed(2)} s long (minimum 0.6 s)`, s.id);
  const mid = words.find((w) => start > w.s + 0.05 && start < w.e - 0.05);
  if (mid && start > 0) add(start, `Cut lands in the middle of "${mid.w}"`, s.id);
  if (painted) {
    const set = (ep.psets || {})[s.set];
    if (!set) add(start, `Unknown set "${s.set}"`, s.id);
    const need = [...(set ? set.layers.map((l) => l.src) : [])];
    for (const a of s.actors || []) {
      const base = a.who.includes('/') ? `lib:${a.who}/` : `lib:cast/${a.who}/`;
      poses(a.pose).forEach((k) => need.push(base + k));
      if (a.y < 900 || a.y > 2200) add(start, `"${a.who}" feet at y=${a.y}: off the ground?`, s.id);
      if (a.h < 120 || a.h > 2400) add(start, `"${a.who}" height ${a.h} px looks wrong`, s.id);
    }
    if (s.closeup) poses(s.closeup.face).forEach((k) => need.push(`lib:cast/${s.closeup.who}/${k}`));
    for (const src of new Set(need)) if (!fs.existsSync(libFile(src))) add(start, `Missing picture "${src}"`, s.id);
    if (!s.camera && !s.closeup) add(start, 'No camera move: the camera must never stop', s.id);
    continue;
  }
  if (typeof s.set === 'string' && !ep.sets[s.set]) add(start, `Unknown set "${s.set}"`, s.id);
  for (const a of s.actors || []) {
    const m = ep.cast.find((c) => c.id === a.who);
    if (!m) {
      add(start, `Unknown character "${a.who}"`, s.id);
      continue;
    }
    const fallAt = a.fallAt === undefined ? 0 : typeof a.fallAt === 'number' ? a.fallAt : resolveTime(a.fallAt, start) - start;
    let run = null;
    const n = Math.max(1, Math.round((end - start) * fps));
    for (let f = 0; f < n; f++) {
      const t = f / fps;
      const fl = faults(m, { ...a, fallAt }, t);
      const key = fl.map((x) => x.what).join(' + ');
      if (key && (!run || run.key !== key)) {
        if (run) add(run.t, run.key, `${s.id} · ${m.name} (to ${tc(run.last)})`);
        run = { key, t: start + t, last: start + t };
      } else if (key && run) run.last = start + t;
      else if (!key && run) {
        add(run.t, run.key, `${s.id} · ${m.name} (to ${tc(run.last)})`);
        run = null;
      }
    }
    if (run) add(run.t, run.key, `${s.id} · ${m.name} (to ${tc(run.last)})`);
  }
}

// approved looks must not change: compare with the snapshot saved when each character was approved
const snapFile = path.join(dir, 'cast', 'approved.json');
if (fs.existsSync(snapFile)) {
  const snap = JSON.parse(fs.readFileSync(snapFile, 'utf8'));
  for (const m of (ep.cast || []).filter((c) => c.approved)) {
    const was = snap[m.id];
    if (was && JSON.stringify(was) !== JSON.stringify(m)) add(0, `Approved character "${m.name}" has changed since approval`, 'cast');
  }
}

problems.sort((a, b) => a.t - b.t);
const lines = problems.map((p, i) => `${String(i + 1).padStart(2)}. ${tc(p.t)}  ${p.what}  [${p.where}]`);
const report = [`# Frame check: ${ep.title} (${id})`, '', `${shots.length} shots, ${Math.round(total * fps)} frames at ${fps} fps.`, '', problems.length ? `Found ${problems.length} problem${problems.length > 1 ? 's' : ''}:` : 'Clean pass: no rig or timing problems.', '', ...lines, ''].join('\n');
fs.mkdirSync(path.join(dir, 'checks'), { recursive: true });
fs.writeFileSync(path.join(dir, 'checks', 'frame-check.md'), report);
console.log(report);
process.exit(problems.length ? 1 : 0);
