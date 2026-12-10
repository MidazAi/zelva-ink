// One shot in the painted look. The camera is the same 2.5D idea as the ink engine: each painted layer is a flat card
// at a depth, and a dolly + pan moves near cards more than far ones. On top: cut-out characters that breathe, walk and
// change pose on the words, close-ups whose faces change on the feeling words, code-lettered signs, and hits.
import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Rye';
import type { Word } from '../types';
import { resolveTime } from '../time';
import type { PActor, PCamera, PFx, PLayer, PSet, PShot, PSign } from './types';

const { fontFamily: WESTERN } = loadFont();
const W = 1080;
const H = 1920;
const CX = W / 2;
const CY = H / 2;
const ZOOM: Record<string, number> = { wide: 1, full: 1.12, medium: 1.45, close: 1.9 };

export const srcUrl = (src: string, episode: string) =>
  src.startsWith('lib:') ? staticFile(`library/${src.slice(4)}.webp`) : staticFile(`episodes/${episode}/${src}.png`);

interface Cam { ox: number; oy: number; c: number; shx: number; shy: number }

const ease = (u: number) => 0.6 * u + 0.4 * (0.5 - 0.5 * Math.cos(Math.PI * u)); // constant motion, soft ends

function camAt(spec: PCamera | undefined, actors: PActor[], t: number, T: number, words: Word[], start: number): Cam {
  const s = spec || {};
  const A = s.amount ?? 1;
  const u = ease(Math.min(1, Math.max(0, t / Math.max(T, 0.01))));
  let Z = ZOOM[s.framing || 'full'] ?? 1.12;
  let tx = CX;
  let ty = CY;
  if (Array.isArray(s.target)) [tx, ty] = s.target;
  else {
    const a = (s.target && actors.find((x) => x.who === s.target)) || actors[0];
    if (a) {
      tx = a.x + (a.walk?.dx || 0) * t * 0.7;
      ty = a.y - a.h * 0.55 + (a.walk?.dy || 0) * t * 0.7;
    }
  }
  let ox = 0;
  let oy = 0;
  switch (s.move || 'drift') {
    case 'push': Z *= 1 + 0.16 * A * u; break;
    case 'pull': Z *= 1 + 0.16 * A * (1 - u); break;
    case 'glide-left': ox = -110 * A * (u - 0.5); Z *= 1.03; break;
    case 'glide-right': ox = 110 * A * (u - 0.5); Z *= 1.03; break;
    case 'rise': oy = -90 * A * (u - 0.5); Z *= 1.03; break;
    case 'sink': oy = 90 * A * (u - 0.5); Z *= 1.03; break;
    default: Z *= 1 + 0.05 * A * u; ox = Math.sin(t * 0.6) * 14 * A; oy = Math.sin(t * 0.45 + 1) * 9 * A;
  }
  const pull = 1 - 1 / Z; // how far the camera turns towards its target (none at the widest framing)
  ox += (tx - CX) * pull;
  oy += (ty - CY) * pull * 0.85;
  let shx = 0;
  let shy = 0;
  if (s.shake) {
    const at = resolveTime(s.shake.at, words, start) - start;
    if (t >= at) {
      const d = t - at;
      const amp = Math.exp(-d * 6.5) * 22 * (s.shake.amount ?? 1);
      shx = Math.sin(d * 61) * amp;
      shy = Math.cos(d * 47) * amp * 0.7;
    }
  }
  return { ox, oy, c: 1 - 1 / Z, shx, shy };
}

/** Screen position and scale of a point (px at rest on its own depth) for this camera. */
function proj(cam: Cam, x: number, y: number, depth: number) {
  const k = depth / Math.max(0.12, depth - cam.c);
  return { X: CX + (x - CX - cam.ox / depth) * k + cam.shx, Y: CY + (y - CY - cam.oy / depth) * k + cam.shy, k };
}

const timeline = <T extends string>(v: T | { at: string | number; pose: T }[], words: Word[], start: number, t: number) => {
  if (typeof v === 'string') return { cur: v as T, prev: v as T, mix: 1 };
  let cur = v[0].pose;
  let prev = v[0].pose;
  let since = 99;
  for (const k of v) {
    const at = resolveTime(k.at, words, start) - start;
    if (t >= at) { prev = cur; cur = k.pose; since = t - at; }
  }
  return { cur, prev, mix: Math.min(1, since / 0.18) };
};

const Plate: React.FC<{ L: PLayer; cam: Cam; episode: string; frame: number; extraBlur?: number }> = ({ L, cam, episode, frame, extraBlur = 0 }) => {
  const d = L.depth;
  const blur = (L.blur || 0) + extraBlur;
  if (L.cover) {
    const margin = 1.1 + 0.22 / Math.max(0.5, d);
    const h0 = H * margin;
    const w0 = (h0 * 1024) / 1536;
    const p = proj(cam, CX, CY, d);
    // keep the picture's own shape: as tall as the cover height, and at least as wide as the cover width
    const hh = h0 * p.k;
    const ww = w0 * p.k;
    const sway = L.sway ? Math.sin(frame / 24 * 1.3 + d * 3) * L.sway : 0;
    return (
      <Img src={srcUrl(L.src, episode)} style={{
        position: 'absolute', left: p.X, top: p.Y, height: hh, minWidth: ww, width: 'auto', objectFit: 'cover', opacity: L.opacity ?? 1,
        transform: `translate(-50%,-50%) ${L.flip ? 'scaleX(-1) ' : ''}rotate(${sway}deg)`, transformOrigin: '50% 100%',
        filter: blur ? `blur(${blur}px)` : undefined,
      }} />
    );
  }
  const p = proj(cam, L.x ?? CX, L.y ?? H, d);
  const hh = (L.h ?? 600) * p.k;
  return (
    <div style={{ position: 'absolute', left: p.X, top: p.Y, transform: 'translate(-50%,-100%)', opacity: L.opacity ?? 1, filter: blur ? `blur(${blur}px)` : undefined }}>
      <Img src={srcUrl(L.src, episode)} style={{ height: hh, display: 'block', transform: L.flip ? 'scaleX(-1)' : undefined }} />
    </div>
  );
};

const Sign: React.FC<{ s: PSign; cam: Cam; words: Word[]; start: number; t: number }> = ({ s, cam, words, start, t }) => {
  const d = s.depth ?? 1;
  const p = proj(cam, s.x, s.y, d);
  let amount = 0;
  if (s.paint?.length) {
    for (const k of s.paint) {
      const at = resolveTime(k.at, words, start) - start;
      if (t >= at) amount = k.amount;
    }
    // each new coat rolls on over 0.6 s
    const last = [...s.paint].reverse().find((k) => t >= resolveTime(k.at, words, start) - start);
    const prevIdx = last ? s.paint.indexOf(last) - 1 : -1;
    const from = prevIdx >= 0 ? s.paint[prevIdx].amount : 0;
    if (last) {
      const since = t - (resolveTime(last.at, words, start) - start);
      amount = from + (last.amount - from) * Math.min(1, since / 0.6);
    }
  }
  const w = s.w;
  const hTot = s.lines.reduce((a, l) => a + l.size * 1.15, 0);
  const fam = (f?: string) => (f === 'serif' ? 'Georgia, serif' : f === 'sans' ? 'Arial Black, sans-serif' : WESTERN);
  let yy = 0;
  return (
    <div style={{ position: 'absolute', left: p.X, top: p.Y, transform: `translate(-50%,0) scale(${p.k}) rotate(${s.rotate || 0}deg)`, transformOrigin: '50% 0' }}>
      <svg width={w} height={hTot + 20} viewBox={`0 0 ${w} ${hTot + 20}`} style={{ overflow: 'visible' }}>
        {s.lines.map((l, i) => {
          yy += l.size * 1.1;
          return (
            <text key={i} x={w / 2} y={yy} textAnchor="middle" fontFamily={fam(l.font)} fontSize={l.size} fill={l.color}
              stroke="#1B1020" strokeWidth={l.size * 0.06} paintOrder="stroke" style={{ letterSpacing: '0.02em' }}>{l.text}</text>
          );
        })}
        {amount > 0 && (
          <g>
            <path d={`M -10 -4 L ${w * amount} -4 ${Array.from({ length: 9 }, (_, i) => `L ${w * amount + Math.sin(i * 2.1) * 14} ${(i + 1) * (hTot + 14) / 9}`).join(' ')} L -10 ${hTot + 14} Z`}
              fill="#EEE6D6" opacity={0.97} />
            {Array.from({ length: Math.ceil(amount * 9) }, (_, i) => (
              <path key={i} d={`M ${(i + 0.5) * w / 9.5} ${hTot + 10} q 3 ${18 + (i * 37) % 26} 0 ${30 + (i * 53) % 40}`} stroke="#EEE6D6" strokeWidth={7} strokeLinecap="round" fill="none" />
            ))}
          </g>
        )}
      </svg>
    </div>
  );
};

const Actor: React.FC<{ a: PActor; cam: Cam; episode: string; words: Word[]; start: number; t: number; seed: number }> = ({ a, cam, episode, words, start, t, seed }) => {
  if (a.enterAt !== undefined && t < resolveTime(a.enterAt, words, start) - start) return null;
  const d = a.depth ?? 1;
  const walking = !!(a.walk && (a.walk.dx || a.walk.dy || a.walk.grow));
  const x = a.x + (a.walk?.dx || 0) * t;
  const y = a.y + (a.walk?.dy || 0) * t;
  const hh0 = a.h * (1 + (a.walk?.grow || 0) * t);
  const p = proj(cam, x, y, d);
  const hh = hh0 * p.k;
  const step = walking ? Math.abs(Math.sin(t * Math.PI * 1.8 + seed)) : 0;
  const bob = walking ? -step * (a.walk?.bob ?? 9) * p.k : 0;
  const tilt = walking ? Math.sin(t * Math.PI * 1.8 + seed) * 1.1 : Math.sin(t * 0.9 + seed) * 0.35;
  const breathe = !walking && a.breathe !== false ? 1 + 0.008 * Math.sin(t * 1.75 + seed * 2) : 1;
  let fall = 0;
  if (a.fallAt !== undefined) {
    const fa = resolveTime(a.fallAt, words, start) - start;
    if (t > fa) { const u = Math.min(1, (t - fa) / 0.5); fall = 86 * u * u * (a.fallDir ?? 1); }
  }
  const pose = timeline(a.pose, words, start, t);
  const base = a.who.includes("/") ? `lib:${a.who}/` : `lib:cast/${a.who}/`; // "props/bowler" for a prop
  const img = (k: string, op: number) => (
    <Img src={srcUrl(base + k, episode)} style={{ position: 'absolute', left: 0, bottom: 0, height: hh, transform: `translateX(-50%) ${a.flip ? 'scaleX(-1)' : ''}`, opacity: op }} />
  );
  return (
    <div style={{ position: 'absolute', left: p.X, top: p.Y + bob, width: 0, height: 0, transform: `rotate(${tilt + fall}deg) scaleY(${breathe})`, transformOrigin: '0 0' }}>
      {/* a soft contact shadow, cast away from the low sun */}
      <div style={{ position: 'absolute', left: -hh * 0.05, top: -hh * 0.025, width: hh * 0.62, height: hh * 0.05, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(40,30,90,0.5), rgba(40,30,90,0))', transform: 'skewX(-40deg)', opacity: fall ? 0 : 1 }} />
      {pose.mix < 1 && img(pose.prev, 1 - pose.mix)}
      {img(pose.cur, pose.mix)}
    </div>
  );
};

const FxLayer: React.FC<{ f: PFx; cam: Cam; words: Word[]; start: number; t: number }> = ({ f, cam, words, start, t }) => {
  const at = resolveTime(f.at, words, start) - start;
  const d = t - at;
  if (d < 0 || d > 3) return null;
  const p = proj(cam, f.x ?? CX, f.y ?? CY, f.depth ?? 1);
  if (f.type === 'flash') {
    return (
      <>
        <AbsoluteFill style={{ background: '#FFF3D6', opacity: Math.max(0, 0.85 - d * 5), mixBlendMode: 'screen' }} />
        <div style={{ position: 'absolute', left: p.X - 160 * p.k, top: p.Y - 160 * p.k, width: 320 * p.k, height: 320 * p.k, borderRadius: '50%', background: 'radial-gradient(closest-side, #FFF8D0, #FFB43A 45%, rgba(255,120,40,0) 70%)', opacity: Math.max(0, 1 - d * 6) }} />
      </>
    );
  }
  const n = f.type === 'smoke' ? 7 : f.type === 'sparks' ? 14 : 9;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 + i;
        const life = Math.min(1, d / (f.type === 'smoke' ? 2.6 : 1.4));
        const r = (f.type === 'smoke' ? 60 : 120) * life * (0.6 + ((i * 37) % 10) / 15) * p.k;
        const x = p.X + Math.cos(a) * r;
        const y = p.Y - (f.type === 'smoke' ? 220 * life * p.k : Math.abs(Math.sin(a)) * r * 0.5);
        const size = (f.type === 'sparks' ? 8 : 90 + 120 * life) * p.k;
        const color = f.type === 'dust' ? 'rgba(214,150,96,0.55)' : f.type === 'smoke' ? 'rgba(220,215,230,0.45)' : '#FFD27A';
        return <div key={i} style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: '50%', background: `radial-gradient(closest-side, ${color}, rgba(0,0,0,0))`, opacity: 1 - life }} />;
      })}
    </>
  );
};

export interface PaintedSceneProps {
  episode: string;
  psets: Record<string, PSet>;
  words: Word[];
  shot: PShot;
  start: number;
  end: number;
  t: number;
  frame: number;
}

export const PaintedScene: React.FC<PaintedSceneProps> = ({ episode, psets, words, shot, start, end, t, frame }) => {
  const set = psets[shot.set];
  const ts = t - start;
  const actors = shot.actors || [];
  const cam = camAt(shot.camera, actors, ts, end - start, words, start);
  if (!set) return <AbsoluteFill style={{ background: '#300', color: '#fff', fontSize: 40, padding: 60 }}>Unknown set "{shot.set}"</AbsoluteFill>;
  const layers = [...set.layers].sort((a, b) => b.depth - a.depth);
  if (shot.closeup) {
    const cu = shot.closeup;
    const face = timeline(cu.face, words, start, ts);
    const push = 1 + 0.07 * ease(Math.min(1, ts / Math.max(0.01, end - start)));
    const hh = H * (cu.scale ?? 0.98) * push;
    const fx = (cu.side === 'left' ? 400 : cu.side === 'right' ? 680 : CX) + cam.shx;
    const bgCam = { ...cam, c: 1 - 1 / (1.35 * push) };
    return (
      <AbsoluteFill style={{ overflow: 'hidden' }}>
        {layers.filter((L) => L.depth > 1.2).map((L, i) => <Plate key={i} L={L} cam={bgCam} episode={episode} frame={frame} extraBlur={7} />)}
        {[face.prev, face.cur].map((k, i) => (i === 0 && face.mix >= 1 ? null : (
          <Img key={k + i} src={srcUrl(`lib:cast/${cu.who}/${k}`, episode)} style={{ position: 'absolute', left: fx, top: H + 30 + cam.shy, height: hh, transform: 'translate(-50%,-100%)', opacity: i === 0 ? 1 - face.mix : face.mix }} />
        )))}
        {(shot.fx || []).map((f, i) => <FxLayer key={i} f={f} cam={cam} words={words} start={start} t={ts} />)}
      </AbsoluteFill>
    );
  }
  // draw back to front; actors go between the layers by depth
  const items: { depth: number; el: React.ReactNode }[] = [];
  layers.forEach((L, i) => items.push({ depth: L.depth, el: <Plate key={'l' + i} L={L} cam={cam} episode={episode} frame={frame} /> }));
  (set.signs || []).forEach((s, i) => items.push({ depth: (s.depth ?? 1) - 0.001, el: <Sign key={'s' + i} s={s} cam={cam} words={words} start={start} t={ts} /> }));
  actors.forEach((a, i) => items.push({ depth: (a.depth ?? 1) - 0.002 - i * 0.0001, el: <Actor key={'a' + i} a={a} cam={cam} episode={episode} words={words} start={start} t={ts} seed={i * 1.7} /> }));
  items.sort((a, b) => b.depth - a.depth);
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      {items.map((it) => it.el)}
      {(shot.fx || []).map((f, i) => <FxLayer key={'f' + i} f={f} cam={cam} words={words} start={start} t={ts} />)}
    </AbsoluteFill>
  );
};
