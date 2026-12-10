// One shot at one moment: the sky, the ground, every card at its depth (far to near), the actors, their long
// blue shadows, and the effects. The whole scene goes through one ink filter, so every edge has the same brush wobble.
import React from 'react';
import type { Actor, CastMember, Episode, Piece, SetSpec, Shot, Word } from '../types';
import { cameraAt, projector, H, W, REF_Z } from '../camera';
import { INK, InkDefs, SKIES, type SkyLook } from '../ink/ink';
import { drawCard, drawScreen } from './pieces';
import { Character, faceBlend } from '../cast/Character';
// @ts-ignore: plain JS module shared with the checker
import { poseAt } from '../rig/pose.js';
import { resolveTime, talkAmount } from '../time';

const SCREEN_PIECES = new Set(['road', 'poleline', 'dirt', 'sea']);
const TALL = new Set(['tree', 'pole', 'sign', 'house', 'gas-station', 'pump', 'lighthouse', 'barrel', 'ladder']);

export interface SceneProps {
  ep: Episode;
  words: Word[];
  shot: Shot;
  start: number; // shot start (s)
  end: number;
  t: number; // absolute time (s)
  frame: number;
}

const lerpTimeline = (pts: { at: number; amount: number }[], t: number) => {
  if (!pts.length) return 0;
  if (t <= pts[0].at) return 0;
  for (let i = 1; i < pts.length; i++) {
    if (t < pts[i].at) {
      const a = pts[i - 1];
      const b = pts[i];
      const k = (t - a.at) / Math.max(0.001, b.at - a.at);
      return a.amount + (b.amount - a.amount) * k;
    }
  }
  return pts[pts.length - 1].amount;
};

function faceAt(actor: Actor, words: Word[], t: number) {
  const f = actor.face;
  if (!f) return faceBlend('calm', 'calm', 0);
  if (typeof f === 'string') return faceBlend(f, f, 0);
  const list = f.map((x) => ({ at: resolveTime(x.at, words, 0), expr: x.expr })).sort((a, b) => a.at - b.at);
  let cur = list[0].expr;
  let prev = list[0].expr;
  let since = 99;
  for (const x of list) {
    if (t >= x.at) {
      prev = cur;
      cur = x.expr;
      since = t - x.at;
    }
  }
  return faceBlend(prev, cur, since / 0.18); // the face changes right on the word, over ~4 frames
}

const blinkAt = (t: number, seed: number) => {
  const period = 2.9 + (seed % 5) * 0.47;
  const u = (t + seed * 0.83) % period;
  return u < 0.13 ? Math.sin((u / 0.13) * Math.PI) : 0;
};

export const Scene: React.FC<SceneProps> = ({ ep, words, shot, start, end, t, frame }) => {
  const set: SetSpec = typeof shot.set === 'string' ? ep.sets[shot.set] : shot.set;
  const sky: SkyLook = SKIES[set?.sky || 'sunset'] || SKIES.sunset;
  const ts = t - start;
  const T = Math.max(0.1, end - start);
  const actors = (shot.actors || []).map((a) => ({ ...a }));
  const shakeRef = shot.camera?.shake;
  const shakeAt = shakeRef ? resolveTime(shakeRef.at, words, start) - start : undefined;
  const cam = cameraAt(shot.camera, actors, ts, T, shakeAt);
  const pr = projector(cam);
  const sunPos = { x: set?.sun?.x ?? 640, y: set?.sun?.y ?? 700, r: set?.sun?.r ?? 120 };
  // the sun drifts with the camera only a little: it is very far away
  const sunX = sunPos.x - (cam.x * 0.02) % 200;
  const sunY = cam.horizon - (cam.horizon - sunPos.y);
  const sunSide = sunX > W / 2 ? 1 : -1;
  const shadowDx = -((sunX - W / 2) / (W / 2)) * 240;

  type Item = { z: number; key: string; node: React.ReactNode };
  const items: Item[] = [];
  const shadows: React.ReactNode[] = [];

  const castShadow = (key: string, x: number, z: number, halfW: number, len: number) => {
    const z2 = Math.max(cam.c + 0.25, z - len);
    const a = pr(x - halfW, 0, z);
    const b = pr(x + halfW, 0, z);
    // a long shadow that narrows and fades towards its tip
    const c = pr(x + halfW * 0.45 + shadowDx, 0, z2);
    const d = pr(x - halfW * 0.45 + shadowDx, 0, z2);
    if (!a.vis || !c.vis) return;
    const gid = `sg${key}`;
    shadows.push(
      <g key={key}>
        <linearGradient id={gid} gradientUnits="userSpaceOnUse" x1={(a.X + b.X) / 2} y1={(a.Y + b.Y) / 2} x2={(c.X + d.X) / 2} y2={(c.Y + d.Y) / 2}>
          <stop offset="0" stopColor={INK.shadow} stopOpacity={0.62 * sky.light + 0.18} />
          <stop offset="1" stopColor={INK.shadow} stopOpacity={0.08} />
        </linearGradient>
        <polygon points={`${a.X},${a.Y} ${b.X},${b.Y} ${c.X},${c.Y} ${d.X},${d.Y}`} fill={`url(#${gid})`} />
      </g>,
    );
  };

  (set?.pieces || []).forEach((pc: Piece, i: number) => {
    if (SCREEN_PIECES.has(pc.type)) return;
    const z = pc.z ?? REF_Z;
    const p = pr(pc.x ?? 0, pc.y ?? 0, z);
    if (!p.vis || p.s <= 0) return;
    const lw = 4.4 / Math.pow(p.s, 0.55);
    const paint = pc.paint ? lerpTimeline(pc.paint.map((x) => ({ at: resolveTime(x.at, words, 0), amount: x.amount })), t) : 0;
    const node = drawCard({ pc, lw, t, sky, sun: sunSide, paint });
    if (!node) return;
    if (TALL.has(pc.type) && pc.shadow !== false && (pc.y ?? 0) === 0) castShadow(`s${i}`, pc.x ?? 0, z, (pc.w ?? 120) * 0.25, 1.1);
    items.push({
      z,
      key: `p${i}`,
      node: (
        <g key={`p${i}`} transform={`translate(${p.X},${p.Y}) scale(${pc.flip ? -p.s : p.s},${p.s})`}>
          {node}
        </g>
      ),
    });
  });

  actors.forEach((a, i) => {
    const m: CastMember | undefined = ep.cast.find((c) => c.id === a.who);
    if (!m) return;
    if (a.enterAt !== undefined && ts < a.enterAt) return;
    const x = a.x + (a.walk?.dx || 0) * ts;
    const z = (a.z ?? REF_Z) + (a.walk?.dz || 0) * ts;
    const p = pr(x, 0, z);
    if (!p.vis) return;
    const actorForPose = { ...a, fallAt: typeof a.fallAt === 'number' ? a.fallAt : a.fallAt !== undefined ? resolveTime(a.fallAt as any, words, start) - start : 0 };
    const pose = poseAt(m, actorForPose, ts);
    const lw = 4.4 / Math.pow(p.s, 0.55);
    const face = faceAt(a, words, t);
    const talk = a.talk ? talkAmount(words, t) : 0;
    const blink = blinkAt(t, i * 7 + m.id.length);
    castShadow(`a${i}`, x, z, 60 * (m.height || 1), 1.3);
    items.push({
      z: z - 0.001,
      key: `a${i}`,
      node: (
        <g key={`a${i}`} transform={`translate(${p.X},${p.Y}) scale(${a.flip ? -p.s : p.s},${p.s})`}>
          <Character m={m} p={pose} face={face} talk={talk} blink={blink} lw={lw} sun={a.flip ? -sunSide : sunSide} hold={a.hold} t={t} />
        </g>
      ),
    });
  });

  items.sort((a, b) => b.z - a.z);

  // effects
  const fx = (shot.fx || []).map((f, i) => {
    const at = resolveTime(f.at, words, start);
    const d = t - at;
    if (d < 0) return null;
    if (f.type === 'flash') {
      const o = d < 0.04 ? 0.9 : Math.max(0, 0.9 - (d - 0.04) / 0.18);
      return o > 0 ? <rect key={`fx${i}`} width={W} height={H} fill="#FFF6E0" opacity={o} /> : null;
    }
    if (f.type === 'dust' && d < 1.4) {
      const p = pr(f.x ?? 0, 0, f.z ?? REF_Z);
      return (
        <g key={`fx${i}`} opacity={Math.max(0, 1 - d / 1.4)}>
          {[0, 1, 2, 3, 4].map((k) => (
            <circle key={k} cx={p.X + (k - 2) * 50 * p.s * (1 + d)} cy={p.Y - (20 + k * 9) * p.s * (1 + d * 0.6)} r={(40 + k * 8) * p.s * (0.6 + d)} fill="#E9C8A0" opacity={0.5} />
          ))}
        </g>
      );
    }
    if (f.type === 'smoke' && d < 4) {
      // slow puffs rising and spreading: a chimney, a gun barrel, a fire
      const p = pr(f.x ?? 0, f.y ?? 0, f.z ?? REF_Z);
      return (
        <g key={`fx${i}`}>
          {[0, 1, 2, 3, 4, 5].map((k) => {
            const life = (d * 0.9 + k * 0.33) % 2;
            const o = Math.min(1, life * 3) * Math.max(0, 1 - life / 2) * Math.max(0, 1 - Math.max(0, d - 3));
            return <circle key={k} cx={p.X + Math.sin(k * 1.7 + d) * 18 * p.s + life * 22 * p.s} cy={p.Y - life * 160 * p.s} r={(18 + life * 34) * p.s} fill="#D9CFC4" stroke={INK.line} strokeOpacity={0.35} strokeWidth={1.5} opacity={o * 0.7} />;
          })}
        </g>
      );
    }
    return null;
  });

  const screenPieces = (set?.pieces || []).filter((pc) => SCREEN_PIECES.has(pc.type));
  const hz = pr.horizon;

  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0 }}>
      <InkDefs seed={7} rough={2.4} />
      <defs>
        <linearGradient id="skyg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky.top} />
          <stop offset="0.62" stopColor={sky.mid} />
          <stop offset="1" stopColor={sky.low} />
        </linearGradient>
        <linearGradient id="groundg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky.groundFar} />
          <stop offset="1" stopColor={sky.groundNear} />
        </linearGradient>
        <radialGradient id="sunglow">
          <stop offset="0.25" stopColor={sky.sunGlow} />
          <stop offset="1" stopColor="rgba(0,0,0,0)" />
        </radialGradient>
      </defs>
      <g filter="url(#ink-rough)">
        {/* sky: gradient, the low sun, long streaky clouds */}
        <rect x={0} y={0} width={W} height={Math.max(0, hz) + 4} fill="url(#skyg)" />
        {set?.sky !== 'interior' && (
          <g>
            <circle cx={sunX} cy={sunY} r={sunPos.r * 3.2} fill="url(#sunglow)" />
            <circle cx={sunX} cy={sunY} r={sunPos.r} fill={sky.sun} />
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const y = hz - 160 - i * i * 34 - i * 40;
              const x0 = ((i * 211 + frame * (0.3 + i * 0.05)) % 1400) - 300;
              return <path key={i} d={`M${x0},${y} q${180},${-10} ${420 + i * 40},0`} stroke={i % 2 ? sky.mid : sky.top} strokeOpacity={0.55} strokeWidth={14 + i * 3} strokeLinecap="round" fill="none" />;
            })}
          </g>
        )}
        {/* the ground plane */}
        <rect x={0} y={hz} width={W} height={Math.max(0, H - hz)} fill="url(#groundg)" />
        {Array.from({ length: 9 }, (_, i) => {
          const a = pr(-900 + i * 230, 0, 1.1);
          const b = pr(-900 + i * 230, 0, 80);
          return a.vis ? <line key={i} x1={a.X} y1={a.Y} x2={b.X} y2={b.Y} stroke={INK.line} strokeOpacity={0.12} strokeWidth={3} /> : null;
        })}
        {screenPieces.map((pc, i) => (
          <React.Fragment key={`sp${i}`}>{drawScreen(pc, pr, { lw: 3, t, sky, sun: sunSide }, { ...sunPos, x: sunX })}</React.Fragment>
        ))}
        {/* long blue shadows lie on the ground under everything */}
        {shadows}
        {items.map((it) => it.node)}
      </g>
      {fx}
    </svg>
  );
};
