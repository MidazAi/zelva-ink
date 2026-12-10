// A character drawn fully in code: split into parts (legs, torso, arms, hands, head, jaw) so it can turn, bend and talk.
// Joints come from src/rig/pose.js. Local units: feet on y = 0, a standard character is 600 tall.
import React, { useId } from 'react';
import type { CastMember, Expr } from '../types';
import { INK } from '../ink/ink';

type V = number[];
type PoseOut = {
  j: Record<string, any>;
  rot: number;
  lift: number;
  head: { turn: number; tilt: number };
  pose: string;
  view: string;
  holdAt: V;
  breathe: number;
  scale: number;
};

interface FaceP {
  brow: number; // degrees, + = inner ends up (sad/worried), − = inner ends down (angry)
  raise: number; // brows up, in head radii
  open: number; // eye opening
  pupil: number;
  curve: number; // mouth smile (+) / frown (−)
  mouthW: number;
  gape: number; // mouth open even when silent
  smirk?: number;
}

export const FACES: Record<Expr, FaceP> = {
  calm: { brow: 0, raise: 0, open: 1, pupil: 1, curve: 0.06, mouthW: 0.3, gape: 0 },
  happy: { brow: -4, raise: 0.05, open: 0.75, pupil: 1, curve: 0.4, mouthW: 0.38, gape: 0.15 },
  sad: { brow: 20, raise: 0.04, open: 0.8, pupil: 1, curve: -0.3, mouthW: 0.26, gape: 0 },
  scared: { brow: 24, raise: 0.15, open: 1.35, pupil: 0.65, curve: -0.12, mouthW: 0.26, gape: 0.45 },
  angry: { brow: -26, raise: -0.06, open: 0.78, pupil: 1.05, curve: -0.22, mouthW: 0.34, gape: 0.1 },
  shocked: { brow: 8, raise: 0.22, open: 1.55, pupil: 0.6, curve: 0, mouthW: 0.2, gape: 0.9 },
  determined: { brow: -13, raise: -0.02, open: 0.88, pupil: 1, curve: -0.06, mouthW: 0.27, gape: 0 },
  sly: { brow: -8, raise: 0.02, open: 0.66, pupil: 1, curve: 0.26, mouthW: 0.3, gape: 0, smirk: 1 },
};

const mix = (a: FaceP, b: FaceP, k: number): FaceP => {
  const l = (x: number, y: number) => x + (y - x) * k;
  return {
    brow: l(a.brow, b.brow), raise: l(a.raise, b.raise), open: l(a.open, b.open), pupil: l(a.pupil, b.pupil),
    curve: l(a.curve, b.curve), mouthW: l(a.mouthW, b.mouthW), gape: l(a.gape, b.gape), smirk: l(a.smirk || 0, b.smirk || 0),
  };
};

export function faceBlend(from: Expr, to: Expr, k: number): FaceP {
  return mix(FACES[from], FACES[to], Math.max(0, Math.min(1, k)));
}

const pts = (a: V[]) => a.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');

/** A limb: ink outline + colour + shadow hatching, as round-capped strokes through the joints. */
const Limb: React.FC<{ a: V; b: V; c: V; w: number; col: string; lw: number; hatchSide: number; taper?: number }> = ({ a, b, c, w, col, lw, hatchSide, taper = 0.84 }) => {
  // two segments: the upper part is thicker than the lower part, so arms and legs don't read as sticks
  const d1 = `M${a[0]},${a[1]} L${b[0]},${b[1]}`;
  const d2 = `M${b[0]},${b[1]} L${c[0]},${c[1]}`;
  const w2 = w * taper;
  return (
    <g>
      <path d={d1} stroke={INK.line} strokeWidth={w + lw * 2} fill="none" strokeLinecap="round" />
      <path d={d2} stroke={INK.line} strokeWidth={w2 + lw * 2} fill="none" strokeLinecap="round" />
      <path d={d1} stroke={col} strokeWidth={w} fill="none" strokeLinecap="round" />
      <path d={d2} stroke={col} strokeWidth={w2} fill="none" strokeLinecap="round" />
      <circle cx={b[0]} cy={b[1]} r={w2 / 2} fill={col} />
      <path d={d1} stroke="url(#hatch)" strokeWidth={w * 0.4} fill="none" strokeLinecap="round" transform={`translate(${-hatchSide * w * 0.27},0)`} />
      <path d={d2} stroke="url(#hatch)" strokeWidth={w2 * 0.4} fill="none" strokeLinecap="round" transform={`translate(${-hatchSide * w2 * 0.27},0)`} />
      {/* a fold line at the joint */}
      <path d={`M${b[0] - w2 * 0.3},${b[1] - 2} q${w2 * 0.3},${w2 * 0.18} ${w2 * 0.6},0`} stroke={INK.line} strokeWidth={lw * 0.7} fill="none" strokeOpacity={0.7} />
    </g>
  );
};

const Hand: React.FC<{ p: V; r: number; lw: number; skin: string }> = ({ p, r, lw, skin }) => (
  <g>
    <ellipse cx={p[0]} cy={p[1]} rx={r * 1.05} ry={r} fill={skin} stroke={INK.line} strokeWidth={lw} />
    <path d={`M${p[0] - r * 0.5},${p[1] - r * 0.2} q${r * 0.5},${r * 0.35} ${r},0`} stroke={INK.line} strokeWidth={lw * 0.6} fill="none" />
  </g>
);

/** A shape with its shadow half hatched and its sunny edge rimmed with warm light. */
const Shaded: React.FC<{ id: string; d: string; fill: string; lw: number; cx: number; sun: number; rim?: number; hatch?: string }> = ({ id, d, fill, lw, cx, sun, rim = 1, hatch = 'url(#hatch)' }) => (
  <g>
    <defs>
      <clipPath id={id}>
        <path d={d} />
      </clipPath>
    </defs>
    <path d={d} fill={fill} />
    <g clipPath={`url(#${id})`}>
      <rect x={sun > 0 ? cx - 2000 : cx} y={-3000} width={2000} height={6000} fill={hatch} transform={`translate(${-sun * 6},0)`} />
      <rect x={sun > 0 ? cx - 2000 : cx} y={-3000} width={2000} height={6000} fill={INK.shadowSoft} transform={`translate(${-sun * 10},0)`} />
      {rim > 0 && <path d={d} fill="none" stroke={INK.rim} strokeWidth={lw * 3.2} strokeOpacity={0.55 * rim} transform={`translate(${-sun * lw * 1.6},0)`} />}
    </g>
    <path d={d} fill="none" stroke={INK.line} strokeWidth={lw} strokeLinejoin="round" />
  </g>
);

/* ---------- hats and hair ---------- */
const Hat: React.FC<{ type: string; col: string; band?: string; c: V; r: number; lw: number; back: boolean }> = ({ type, col, band, c, r, lw, back }) => {
  const [x, y] = c;
  const s = { stroke: INK.line, strokeWidth: lw, strokeLinejoin: 'round' as const };
  switch (type) {
    case 'flatcap':
      return (
        <g>
          <path d={`M${x - r * 1.02},${y - r * 0.38} Q${x - r * 0.95},${y - r * 1.12} ${x + r * 0.05},${y - r * 1.12} Q${x + r * 1.05},${y - r * 1.08} ${x + r * 1.05},${y - r * 0.4} Z`} fill={col} {...s} />
          {!back && <path d={`M${x - r * 0.95},${y - r * 0.4} Q${x},${y - r * 0.12} ${x + r * 1.15},${y - r * 0.36} Q${x + r * 0.2},${y - r * 0.55} ${x - r * 0.95},${y - r * 0.4} Z`} fill={col} {...s} />}
          <path d={`M${x - r * 0.6},${y - r * 0.9} Q${x},${y - r * 0.98} ${x + r * 0.6},${y - r * 0.86}`} fill="none" stroke={INK.line} strokeWidth={lw * 0.6} strokeOpacity={0.6} />
        </g>
      );
    case 'bowler':
      return (
        <g>
          <path d={`M${x - r * 0.82},${y - r * 0.62} Q${x - r * 0.86},${y - r * 1.62} ${x},${y - r * 1.62} Q${x + r * 0.86},${y - r * 1.62} ${x + r * 0.82},${y - r * 0.62} Z`} fill={col} {...s} />
          <path d={`M${x - r * 0.82},${y - r * 0.74} L${x + r * 0.82},${y - r * 0.74} L${x + r * 0.82},${y - r * 0.62} L${x - r * 0.82},${y - r * 0.62} Z`} fill={band || '#2a1d24'} {...s} strokeWidth={lw * 0.7} />
          <path d={`M${x - r * 1.18},${y - r * 0.56} Q${x},${y - r * 0.78} ${x + r * 1.18},${y - r * 0.56} Q${x},${y - r * 0.48} ${x - r * 1.18},${y - r * 0.56} Z`} fill={col} {...s} />
          <path d={`M${x - r * 0.45},${y - r * 1.4} Q${x - r * 0.2},${y - r * 1.52} ${x + r * 0.05},${y - r * 1.5}`} stroke={INK.rim} strokeWidth={lw * 1.4} strokeOpacity={0.6} fill="none" />
        </g>
      );
    case 'fedora':
      return (
        <g>
          <path d={`M${x - r * 1.42},${y - r * 0.6} Q${x},${y - r * 0.92} ${x + r * 1.42},${y - r * 0.6} Q${x},${y - r * 0.4} ${x - r * 1.42},${y - r * 0.6} Z`} fill={col} {...s} />
          <path d={`M${x - r * 0.84},${y - r * 0.7} L${x - r * 0.7},${y - r * 1.45} Q${x},${y - r * 1.2} ${x + r * 0.7},${y - r * 1.45} L${x + r * 0.84},${y - r * 0.7} Z`} fill={col} {...s} />
          <path d={`M${x - r * 0.83},${y - r * 0.72} L${x + r * 0.83},${y - r * 0.72} L${x + r * 0.8},${y - r * 0.9} L${x - r * 0.8},${y - r * 0.9} Z`} fill={band || '#20141c'} {...s} strokeWidth={lw * 0.7} />
        </g>
      );
    case 'cowboy':
      return (
        <g>
          <path d={`M${x - r * 1.8},${y - r * 0.78} Q${x - r * 1.5},${y - r * 0.5} ${x},${y - r * 0.56} Q${x + r * 1.5},${y - r * 0.5} ${x + r * 1.8},${y - r * 0.78} Q${x + r * 1.4},${y - r * 0.6} ${x},${y - r * 0.72} Q${x - r * 1.4},${y - r * 0.6} ${x - r * 1.8},${y - r * 0.78} Z`} fill={col} {...s} />
          <path d={`M${x - r * 0.82},${y - r * 0.68} Q${x - r * 0.9},${y - r * 1.55} ${x - r * 0.3},${y - r * 1.5} Q${x},${y - r * 1.3} ${x + r * 0.3},${y - r * 1.5} Q${x + r * 0.9},${y - r * 1.55} ${x + r * 0.82},${y - r * 0.68} Z`} fill={col} {...s} />
          <path d={`M${x - r * 0.8},${y - r * 0.72} L${x + r * 0.8},${y - r * 0.72} L${x + r * 0.78},${y - r * 0.86} L${x - r * 0.78},${y - r * 0.86} Z`} fill={band || '#5a2f1d'} {...s} strokeWidth={lw * 0.6} />
        </g>
      );
    case 'captain':
      return (
        <g>
          <path d={`M${x - r * 0.98},${y - r * 0.62} L${x - r * 1.08},${y - r * 1.26} Q${x},${y - r * 1.46} ${x + r * 1.08},${y - r * 1.26} L${x + r * 0.98},${y - r * 0.62} Z`} fill={col} {...s} />
          <path d={`M${x - r * 1.0},${y - r * 0.64} L${x + r * 1.0},${y - r * 0.64} L${x + r * 0.98},${y - r * 0.82} L${x - r * 0.98},${y - r * 0.82} Z`} fill={band || '#1b1b2e'} {...s} strokeWidth={lw * 0.7} />
          {!back && <path d={`M${x - r * 0.9},${y - r * 0.62} Q${x},${y - r * 0.32} ${x + r * 0.9},${y - r * 0.62} Z`} fill="#141422" {...s} />}
          {!back && <circle cx={x} cy={y - r * 1.02} r={r * 0.14} fill="#E8C45A" stroke={INK.line} strokeWidth={lw * 0.6} />}
        </g>
      );
    case 'straw':
      return (
        <g>
          <path d={`M${x - r * 1.7},${y - r * 0.66} Q${x},${y - r * 0.95} ${x + r * 1.7},${y - r * 0.66} Q${x},${y - r * 0.42} ${x - r * 1.7},${y - r * 0.66} Z`} fill={col} {...s} />
          <path d={`M${x - r * 0.86},${y - r * 0.74} Q${x - r * 0.84},${y - r * 1.4} ${x},${y - r * 1.42} Q${x + r * 0.84},${y - r * 1.4} ${x + r * 0.86},${y - r * 0.74} Z`} fill={col} {...s} />
          <path d={`M${x - r * 0.86},${y - r * 0.74} Q${x - r * 0.84},${y - r * 1.4} ${x},${y - r * 1.42} Q${x + r * 0.84},${y - r * 1.4} ${x + r * 0.86},${y - r * 0.74} Z`} fill="url(#hatch-fine)" />
          <path d={`M${x - r * 0.84},${y - r * 0.78} L${x + r * 0.84},${y - r * 0.78}`} stroke={band || '#7a3b2a'} strokeWidth={lw * 2.4} />
        </g>
      );
    default:
      return null;
  }
};

const Hair: React.FC<{ style: string; col: string; c: V; r: number; lw: number; back: boolean; hatted: boolean }> = ({ style, col, c, r, lw, back, hatted }) => {
  const [x, y] = c;
  const s = { stroke: INK.line, strokeWidth: lw, strokeLinejoin: 'round' as const };
  if (style === 'bald') {
    return (
      <g>
        <path d={`M${x - r * 0.98},${y - r * 0.05} q${-r * 0.06},${-r * 0.3} ${r * 0.08},${-r * 0.42}`} stroke={col} strokeWidth={lw * 2.6} fill="none" />
        <path d={`M${x + r * 0.98},${y - r * 0.05} q${r * 0.06},${-r * 0.3} ${-r * 0.08},${-r * 0.42}`} stroke={col} strokeWidth={lw * 2.6} fill="none" />
      </g>
    );
  }
  if (back) {
    // the back of the head is hair down to the nape, with a ragged lower edge and a few strands, so it reads as hair
    const n = 7;
    let edge = '';
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const ex = x + r * (0.9 - 1.8 * u);
      const ey = y + r * (0.5 + 0.12 * Math.sin(u * Math.PI)) + (i % 2 ? r * 0.12 : 0);
      edge += ` L${ex},${ey}`;
    }
    const strands = [-0.55, -0.2, 0.15, 0.5].map((k, i) => (
      <path key={i} d={`M${x + r * k},${y - r * 0.55} q${r * 0.06},${r * 0.5} ${-r * 0.02},${r * 0.95}`} stroke={INK.line} strokeOpacity={0.45} strokeWidth={lw * 0.7} fill="none" />
    ));
    return (
      <g>
        <path d={`M${x - r * 0.99},${y + r * 0.3} Q${x - r * 1.06},${y - r * 1.05} ${x},${y - r * 1.06} Q${x + r * 1.06},${y - r * 1.05} ${x + r * 0.99},${y + r * 0.3} L${x + r * 0.9},${y + r * 0.5}${edge} Z`} fill={col} {...s} />
        {strands}
      </g>
    );
  }
  if (hatted) {
    // only the sides show under a hat
    return (
      <g>
        <path d={`M${x - r * 0.98},${y - r * 0.5} Q${x - r * 1.08},${y - r * 0.05} ${x - r * 0.86},${y + r * 0.18} L${x - r * 0.78},${y - r * 0.42} Z`} fill={col} {...s} />
        <path d={`M${x + r * 0.98},${y - r * 0.5} Q${x + r * 1.08},${y - r * 0.05} ${x + r * 0.86},${y + r * 0.18} L${x + r * 0.78},${y - r * 0.42} Z`} fill={col} {...s} />
      </g>
    );
  }
  switch (style) {
    case 'messy':
      return (
        <path
          d={`M${x - r * 1.0},${y - r * 0.15} L${x - r * 1.12},${y - r * 0.7} L${x - r * 0.82},${y - r * 0.82} L${x - r * 0.86},${y - r * 1.16} L${x - r * 0.42},${y - r * 1.02} L${x - r * 0.3},${y - r * 1.32} L${x + r * 0.05},${y - r * 1.06} L${x + r * 0.42},${y - r * 1.3} L${x + r * 0.55},${y - r * 0.98} L${x + r * 0.96},${y - r * 1.08} L${x + r * 0.86},${y - r * 0.72} L${x + r * 1.12},${y - r * 0.6} L${x + r * 1.0},${y - r * 0.15} Q${x + r * 0.7},${y - r * 0.62} ${x},${y - r * 0.6} Q${x - r * 0.7},${y - r * 0.62} ${x - r * 1.0},${y - r * 0.15} Z`}
          fill={col}
          {...s}
        />
      );
    case 'long':
      return <path d={`M${x - r * 1.02},${y + r * 0.9} Q${x - r * 1.2},${y - r * 1.15} ${x},${y - r * 1.08} Q${x + r * 1.2},${y - r * 1.15} ${x + r * 1.02},${y + r * 0.9} L${x + r * 0.84},${y - r * 0.2} Q${x},${y - r * 0.72} ${x - r * 0.84},${y - r * 0.2} Z`} fill={col} {...s} />;
    case 'side-part':
      return <path d={`M${x - r * 1.0},${y - r * 0.1} Q${x - r * 1.04},${y - r * 1.06} ${x - r * 0.2},${y - r * 1.06} Q${x + r * 1.0},${y - r * 1.06} ${x + r * 1.0},${y - r * 0.15} Q${x + r * 0.5},${y - r * 0.82} ${x - r * 0.35},${y - r * 0.7} Q${x - r * 0.8},${y - r * 0.55} ${x - r * 1.0},${y - r * 0.1} Z`} fill={col} {...s} />;
    case 'short':
    default:
      return <path d={`M${x - r * 1.0},${y - r * 0.12} Q${x - r * 1.02},${y - r * 1.06} ${x},${y - r * 1.06} Q${x + r * 1.02},${y - r * 1.06} ${x + r * 1.0},${y - r * 0.12} Q${x + r * 0.75},${y - r * 0.66} ${x},${y - r * 0.66} Q${x - r * 0.75},${y - r * 0.66} ${x - r * 1.0},${y - r * 0.12} Z`} fill={col} {...s} />;
  }
};

/* ---------- props held in the right hand ---------- */
const Prop: React.FC<{ kind?: string; at: V; dir: V; lw: number; s: number }> = ({ kind, at, dir, lw, s }) => {
  if (!kind) return null;
  const ang = (Math.atan2(dir[1], dir[0]) * 180) / Math.PI;
  const t = `translate(${at[0]},${at[1]}) rotate(${ang})`;
  const st = { stroke: INK.line, strokeWidth: lw, strokeLinejoin: 'round' as const };
  switch (kind) {
    case 'gun':
      return (
        <g transform={t}>
          <path d={`M-6,-10 L58,-12 L60,-2 L10,0 L6,22 L-10,24 L-8,4 Z`} fill="#3A3A48" {...st} />
          <rect x={8} y={-16} width={22} height={14} rx={4} fill="#55556a" {...st} />
          <path d={`M14,-14 L40,-14`} stroke={INK.rim} strokeWidth={lw * 1.1} strokeOpacity={0.6} />
        </g>
      );
    case 'brush':
      return (
        <g transform={t}>
          <rect x={-6} y={-5} width={64} height={10} rx={4} fill="#8B5A33" {...st} />
          <rect x={56} y={-14} width={18} height={28} fill="#B9B9C6" {...st} />
          <path d={`M74,-14 L100,-16 L100,16 L74,14 Z`} fill="#FFF7EA" {...st} />
        </g>
      );
    case 'bucket':
      return (
        <g transform={`translate(${at[0]},${at[1]})`}>
          <path d={`M-10,0 Q0,-18 10,0`} stroke={INK.line} strokeWidth={lw} fill="none" />
          <path d={`M-30,8 L30,8 L24,64 L-24,64 Z`} fill="#A7AFC0" {...st} />
          <path d={`M-30,8 L30,8 L28,22 L-28,22 Z`} fill="#FFF7EA" {...st} />
        </g>
      );
    case 'lamp':
      return (
        <g transform={`translate(${at[0]},${at[1]})`}>
          <path d={`M-14,6 L14,6 L18,56 L-18,56 Z`} fill="rgba(255,220,140,0.9)" {...st} />
          <circle cx={0} cy={34} r={60} fill="rgba(255,210,120,0.28)" />
        </g>
      );
    case 'cup':
      return (
        <g transform={`translate(${at[0]},${at[1]})`}>
          <path d={`M-16,-26 L16,-26 L13,8 L-13,8 Z`} fill="#F4EEE2" {...st} />
          <path d={`M16,-18 q14,2 0,18`} stroke={INK.line} strokeWidth={lw} fill="none" />
        </g>
      );
    case 'cigar':
    default:
      return null;
  }
};

export interface CharacterProps {
  m: CastMember;
  p: PoseOut;
  face: FaceP;
  talk: number; // 0 … 1
  blink: number; // 0 … 1 (1 = closed)
  lw: number; // line width in local units
  sun: number; // +1 = the sun is on the screen-right side, −1 = left
  hold?: string;
  t: number;
}

export const Character: React.FC<CharacterProps> = ({ m, p, face, talk, blink, lw, sun, hold, t }) => {
  const uid = useId().replace(/[:]/g, '');
  const { j } = p;
  const back = p.view === 'back';
  const skin = m.skin || INK.skin;
  const shirt = m.shirt || '#EDE3D0';
  const pants = m.overalls || m.pants || '#4A4F7A';
  const shoes = m.shoes || '#2B1E22';
  const r = j.headR as number;
  const build = m.build || 'average';
  const limbW = build === 'stout' ? 46 : build === 'slim' ? 30 : build === 'child' ? 28 : 36;
  const legW = build === 'stout' ? 58 : build === 'slim' ? 38 : build === 'child' ? 32 : 46;
  const armCol = m.sleeves === 'none' ? skin : m.jacket || shirt;
  const bellyB = build === 'stout' ? 58 : build === 'average' ? 16 : 4;

  // torso outline
  const shL: V = j.shL, shR: V = j.shR, hipL: V = j.hipL, hipR: V = j.hipR, neck: V = j.neck;
  const midY = (shL[1] + hipL[1]) / 2;
  const torsoD = `M${shL[0]},${shL[1] + 6} Q${neck[0]},${shL[1] - 16} ${shR[0]},${shR[1] + 6} Q${shR[0] + bellyB * 0.7},${midY} ${hipR[0] + 8},${hipR[1] + 18} L${hipL[0] - 8},${hipL[1] + 18} Q${shL[0] - bellyB * 0.7},${midY} ${shL[0]},${shL[1] + 6} Z`;

  const headC: V = j.headC;
  const tilt = p.head.tilt;
  const turn = back ? 0 : p.head.turn;
  const fx = turn * r * 0.34;
  const jawDrop = talk * r * 0.14 + face.gape * r * 0.08;

  // head silhouette (the chin moves down with the jaw)
  const hx = headC[0], hy = headC[1];
  const wide = build === 'stout' ? 1.1 : 1;
  const headD = `M${hx - r * 0.98 * wide},${hy - r * 0.1} Q${hx - r * 1.02 * wide},${hy - r * 1.02} ${hx},${hy - r * 1.02} Q${hx + r * 1.02 * wide},${hy - r * 1.02} ${hx + r * 0.98 * wide},${hy - r * 0.1} Q${hx + r * 0.96 * wide},${hy + r * 0.72 + jawDrop} ${hx + fx * 0.4},${hy + r * 0.9 + jawDrop} Q${hx - r * 0.96 * wide},${hy + r * 0.72 + jawDrop} ${hx - r * 0.98 * wide},${hy - r * 0.1} Z`;

  const eyeY = hy - r * 0.14 - face.raise * r * 0.3;
  const eyeR = r * 0.16;
  const open = Math.max(0.05, face.open * (1 - blink));
  const browY = hy - r * 0.42 - face.raise * r;
  const mouthY = hy + r * 0.48 + jawDrop * 0.45;
  const mw = face.mouthW * r;
  const smirk = face.smirk || 0;
  const mouthOpen = Math.max(talk * 0.85, face.gape) * r * 0.26;

  const hasHat = m.hat && m.hat.type !== 'none';
  const sideL = (sun > 0 ? -1 : 1) as number;

  return (
    <g transform={`translate(0,${-p.lift}) rotate(${p.rot})`}>
      {/* legs and shoes */}
      <Limb a={hipL} b={j.knL} c={j.ftL} w={legW} col={pants} lw={lw} hatchSide={sideL} />
      <Limb a={hipR} b={j.knR} c={j.ftR} w={legW} col={pants} lw={lw} hatchSide={sideL} />
      {[j.ftL, j.ftR].map((f: V, i: number) => (
        <ellipse key={i} cx={f[0] + (back ? 0 : (i ? 8 : -8))} cy={f[1] - 6} rx={legW * 0.62} ry={legW * 0.32} fill={shoes} stroke={INK.line} strokeWidth={lw} />
      ))}

      {/* back arm first in a back view */}
      {/* torso: shirt, then vest / overalls / jacket on top */}
      <Shaded id={`${uid}t`} d={torsoD} fill={m.jacket || m.vest || shirt} lw={lw} cx={neck[0]} sun={sun} />
      {!back && (m.vest || m.jacket) && (
        <path d={`M${neck[0] - 22},${shL[1] - 2} L${neck[0]},${midY + 10} L${neck[0] + 22},${shR[1] - 2} Z`} fill={m.jacket && m.vest ? m.vest : shirt} stroke={INK.line} strokeWidth={lw} />
      )}
      {!back && m.tie && <path d={`M${neck[0] - 7},${shL[1]} L${neck[0] + 7},${shL[1]} L${neck[0] + 10},${midY - 6} L${neck[0]},${midY + 8} L${neck[0] - 10},${midY - 6} Z`} fill={m.tie} stroke={INK.line} strokeWidth={lw * 0.8} />}
      {!back && (m.vest || m.jacket) && [0, 1, 2].map((i) => <circle key={i} cx={neck[0] + 4} cy={midY + 22 + i * 26} r={4} fill={INK.line} />)}
      {m.overalls && (
        <g>
          <path d={`M${neck[0] - 40},${midY - 10} L${neck[0] + 40},${midY - 10} L${hipR[0] + 6},${hipR[1] + 18} L${hipL[0] - 6},${hipL[1] + 18} Z`} fill={m.overalls} stroke={INK.line} strokeWidth={lw} />
          <path d={`M${neck[0] - 36},${midY - 10} L${shL[0] + 18},${shL[1] + 4} M${neck[0] + 36},${midY - 10} L${shR[0] - 18},${shR[1] + 4}`} stroke={m.overalls} strokeWidth={14} />
          <path d={`M${neck[0] - 36},${midY - 10} L${shL[0] + 18},${shL[1] + 4} M${neck[0] + 36},${midY - 10} L${shR[0] - 18},${shR[1] + 4}`} stroke={INK.line} strokeWidth={lw * 0.6} fill="none" />
          <circle cx={neck[0] - 30} cy={midY - 2} r={5} fill="#E8C45A" stroke={INK.line} strokeWidth={lw * 0.5} />
          <circle cx={neck[0] + 30} cy={midY - 2} r={5} fill="#E8C45A" stroke={INK.line} strokeWidth={lw * 0.5} />
          <path d={`M${neck[0] - 40},${midY - 10} L${neck[0] + 40},${midY - 10} L${hipR[0] + 6},${hipR[1] + 18} L${hipL[0] - 6},${hipL[1] + 18} Z`} fill="url(#stipple)" opacity={0.5} />
        </g>
      )}
      {/* a watch chain on a stout gentleman's vest */}
      {!back && m.vest && build === 'stout' && <path d={`M${neck[0] - 30},${midY + 30} Q${neck[0] - 4},${midY + 52} ${neck[0] + 30},${midY + 30}`} stroke="#E8C45A" strokeWidth={lw * 0.9} fill="none" />}

      {/* arms and hands */}
      <Limb a={shL} b={j.elL} c={j.haL} w={limbW} col={armCol} lw={lw} hatchSide={sideL} />
      <Limb a={shR} b={j.elR} c={j.haR} w={limbW} col={armCol} lw={lw} hatchSide={sideL} />
      <Hand p={j.haL} r={limbW * 0.5} lw={lw} skin={skin} />
      <Hand p={j.haR} r={limbW * 0.5} lw={lw} skin={skin} />
      {hold && <Prop kind={hold} at={p.holdAt} dir={[j.haR[0] - j.elR[0], j.haR[1] - j.elR[1]]} lw={lw} s={1} />}

      {/* neck */}
      <path d={`M${neck[0] - r * 0.34},${neck[1] + 10} L${neck[0] - r * 0.3},${hy + r * 0.5} L${neck[0] + r * 0.3},${hy + r * 0.5} L${neck[0] + r * 0.34},${neck[1] + 10} Z`} fill={skin} stroke={INK.line} strokeWidth={lw} />
      {/* collar */}
      {!back && <path d={`M${neck[0] - r * 0.42},${neck[1] + 4} L${neck[0]},${neck[1] + 22} L${neck[0] + r * 0.42},${neck[1] + 4}`} fill={shirt} stroke={INK.line} strokeWidth={lw} />}

      {/* head: tilts a little, turns by sliding the face */}
      <g transform={`rotate(${tilt},${hx},${hy + r * 0.6})`}>
        {/* ears */}
        {[-1, 1].map((sd) => (
          <ellipse key={sd} cx={hx + sd * r * 0.98 * wide - turn * r * 0.12} cy={hy} rx={r * 0.17} ry={r * 0.25} fill={skin} stroke={INK.line} strokeWidth={lw} />
        ))}
        <Shaded id={`${uid}h`} d={headD} fill={skin} lw={lw} cx={hx} sun={sun} rim={1} />
        {back ? (
          <Hair style={m.hair?.style || 'short'} col={m.hair?.color || '#3a2a22'} c={headC} r={r} lw={lw} back hatted={!!hasHat} />
        ) : (
          <g>
            {/* cheeks: Zelva's flushed faces */}
            <ellipse cx={hx - r * 0.5 + fx} cy={hy + r * 0.22} rx={r * 0.2} ry={r * 0.12} fill="#E05A6A" opacity={0.45} />
            <ellipse cx={hx + r * 0.5 + fx} cy={hy + r * 0.22} rx={r * 0.2} ry={r * 0.12} fill="#E05A6A" opacity={0.45} />
            {(m.stubble || m.beard) && <path d={`M${hx - r * 0.86},${hy + r * 0.2} Q${hx},${hy + r * 1.2 + jawDrop} ${hx + r * 0.86},${hy + r * 0.2} Q${hx},${hy + r * 0.5} ${hx - r * 0.86},${hy + r * 0.2} Z`} fill={m.beard || 'url(#stipple)'} opacity={m.beard ? 1 : 0.9} stroke={m.beard ? INK.line : 'none'} strokeWidth={lw * 0.8} />}
            {/* wrinkles */}
            {Array.from({ length: m.wrinkles || 0 }, (_, i) => (
              <path key={i} d={`M${hx - r * 0.42 + fx},${hy - r * (0.6 + i * 0.13)} Q${hx + fx},${hy - r * (0.66 + i * 0.13)} ${hx + r * 0.42 + fx},${hy - r * (0.6 + i * 0.13)}`} stroke={INK.line} strokeWidth={lw * 0.6} fill="none" strokeOpacity={0.7} />
            ))}
            {/* eyes */}
            {[-1, 1].map((sd) => {
              const ex = hx + sd * r * 0.36 + fx;
              return (
                <g key={sd}>
                  <ellipse cx={ex} cy={eyeY} rx={eyeR} ry={eyeR * 0.82 * open} fill={INK.white} stroke={INK.line} strokeWidth={lw * 0.9} />
                  {open > 0.2 && <circle cx={ex + turn * eyeR * 0.4} cy={eyeY + eyeR * 0.05} r={eyeR * 0.36 * face.pupil} fill={INK.line} />}
                  {/* a heavy upper lid line */}
                  <path d={`M${ex - eyeR * 1.1},${eyeY - eyeR * 0.5 * open} Q${ex},${eyeY - eyeR * 1.0 * open} ${ex + eyeR * 1.1},${eyeY - eyeR * 0.5 * open}`} stroke={INK.line} strokeWidth={lw * 1.3} fill="none" />
                </g>
              );
            })}
            {/* brows */}
            {[-1, 1].map((sd) => {
              const bx = hx + sd * r * 0.38 + fx;
              const ang = -sd * face.brow + (smirk ? sd * 8 : 0);
              return <path key={sd} d={`M${bx - r * 0.22},${browY} L${bx + r * 0.22},${browY}`} stroke={m.hair?.color && m.hair.style !== 'bald' ? m.hair.color : INK.line} strokeWidth={lw * 3.2} strokeLinecap="round" transform={`rotate(${ang},${bx},${browY})`} />;
            })}
            {/* nose */}
            {m.nose === 'long' ? (
              <path d={`M${hx + fx},${hy - r * 0.1} Q${hx + fx + r * 0.36},${hy + r * 0.3} ${hx + fx + r * 0.1},${hy + r * 0.34} Q${hx + fx - r * 0.1},${hy + r * 0.32} ${hx + fx - r * 0.06},${hy + r * 0.22}`} fill={INK.skinShade} stroke={INK.line} strokeWidth={lw} />
            ) : (
              <ellipse cx={hx + fx * 1.3} cy={hy + r * 0.16} rx={r * (m.nose === 'small' ? 0.13 : 0.2)} ry={r * (m.nose === 'small' ? 0.11 : 0.17)} fill={INK.skinShade} stroke={INK.line} strokeWidth={lw} />
            )}
            {/* mouth */}
            {mouthOpen > r * 0.03 ? (
              <ellipse cx={hx + fx + smirk * r * 0.08} cy={mouthY + mouthOpen * 0.3} rx={mw * 0.62} ry={mouthOpen} fill="#5A1F2C" stroke={INK.line} strokeWidth={lw} />
            ) : (
              <path d={`M${hx + fx - mw},${mouthY - face.curve * r * 0.1 + smirk * r * 0.06} Q${hx + fx},${mouthY + face.curve * r * 0.34} ${hx + fx + mw},${mouthY - face.curve * r * 0.1 - smirk * r * 0.12}`} stroke={INK.line} strokeWidth={lw * 1.3} fill="none" strokeLinecap="round" />
            )}
            {m.mustache && <path d={`M${hx + fx - r * 0.46},${mouthY - r * 0.02} Q${hx + fx - r * 0.3},${mouthY - r * 0.3} ${hx + fx},${mouthY - r * 0.2} Q${hx + fx + r * 0.3},${mouthY - r * 0.3} ${hx + fx + r * 0.46},${mouthY - r * 0.02} Q${hx + fx + r * 0.2},${mouthY - r * 0.1} ${hx + fx},${mouthY - r * 0.08} Q${hx + fx - r * 0.2},${mouthY - r * 0.1} ${hx + fx - r * 0.46},${mouthY - r * 0.02} Z`} fill={m.mustache} stroke={INK.line} strokeWidth={lw * 0.9} />}
            {m.cigarette && (
              <g>
                <rect x={hx + fx + mw * 0.6} y={mouthY - 4} width={r * 0.42} height={8} fill="#F6F1E6" stroke={INK.line} strokeWidth={lw * 0.6} transform={`rotate(14,${hx + fx + mw * 0.6},${mouthY})`} />
                <path d={`M${hx + fx + mw * 0.6 + r * 0.44},${mouthY + 4} q${8},${-22 + Math.sin(t * 3) * 4} ${-2},${-44} q${-10},${-22} ${4},${-46}`} stroke="rgba(240,235,250,0.55)" strokeWidth={6} fill="none" strokeLinecap="round" />
              </g>
            )}
            <Hair style={m.hair?.style || 'short'} col={m.hair?.color || '#3a2a22'} c={headC} r={r} lw={lw} back={false} hatted={!!hasHat} />
          </g>
        )}
        {hasHat && <Hat type={m.hat!.type} col={m.hat!.color || '#3B3346'} band={m.hat!.band} c={headC} r={r * wide} lw={lw} back={back} />}
      </g>
    </g>
  );
};
