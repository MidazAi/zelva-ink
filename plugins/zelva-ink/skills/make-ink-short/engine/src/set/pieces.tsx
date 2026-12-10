// Set pieces, drawn in code. Each "card" piece is drawn in local units with its base at (0, 0) and placed
// by the camera at its depth (src/set/Scene.tsx). "Screen" pieces (sky, road, pole lines) use the projector directly.
import React from 'react';
import type { Piece } from '../types';
import { INK, rng, type SkyLook } from '../ink/ink';
import type { Projector } from '../camera';

export interface PieceCtx {
  pc: Piece;
  lw: number;
  t: number;
  sky: SkyLook;
  sun: number; // +1 sun on the right
  paint: number; // 0 … 1 for signs
}

const st = (lw: number) => ({ stroke: INK.line, strokeWidth: lw, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const });

/** A flat face with its shadow side hatched (sun from the other side) and a warm rim on the lit edge. */
const Block: React.FC<{ x: number; y: number; w: number; h: number; fill: string; lw: number; sun: number; rim?: boolean; pattern?: string }> = ({ x, y, w, h, fill, lw, sun, rim = true, pattern }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} fill={fill} {...st(lw)} />
    {pattern && <rect x={x} y={y} width={w} height={h} fill={`url(#${pattern})`} />}
    <rect x={sun > 0 ? x : x + w * 0.55} y={y} width={w * 0.45} height={h} fill="url(#hatch)" opacity={0.85} />
    {rim && <line x1={sun > 0 ? x + w - lw : x + lw} y1={y + lw} x2={sun > 0 ? x + w - lw : x + lw} y2={y + h - lw} stroke={INK.rim} strokeWidth={lw * 2.2} strokeOpacity={0.7} />}
    <rect x={x} y={y} width={w} height={h} fill="none" {...st(lw)} />
  </g>
);

export function drawCard(ctx: PieceCtx): React.ReactNode {
  const { pc, lw, sky, sun, t } = ctx;
  const w = pc.w ?? 0;
  const h = pc.h ?? 0;
  const col = pc.color;
  const R = rng(pc.seed ?? 3);
  switch (pc.type) {
    case 'mountains': {
      const W2 = w || 4200;
      const H2 = h || 300;
      const n = 9;
      let d = `M${-W2 / 2},0`;
      for (let i = 0; i <= n; i++) {
        const x = -W2 / 2 + (W2 * i) / n;
        d += ` L${x - W2 / n / 2},${-H2 * (0.45 + R() * 0.55)} L${x},${-H2 * (0.2 + R() * 0.35)}`;
      }
      d += ` L${W2 / 2},0 Z`;
      return <path d={d} fill={col || sky.far} stroke={INK.lineSoft} strokeWidth={lw * 0.7} strokeOpacity={0.6} />;
    }
    case 'hills': {
      const W2 = w || 3200;
      const H2 = h || 200;
      const d = `M${-W2 / 2},0 Q${-W2 * 0.35},${-H2} ${-W2 * 0.12},${-H2 * 0.5} Q${W2 * 0.1},${-H2 * 0.05} ${W2 * 0.25},${-H2 * 0.75} Q${W2 * 0.4},${-H2 * 1.05} ${W2 / 2},${-H2 * 0.3} L${W2 / 2},40 L${-W2 / 2},40 Z`;
      return (
        <g>
          <path d={d} fill={col || sky.mid2} {...st(lw * 0.8)} />
          <path d={d} fill="url(#stipple)" opacity={0.35} />
        </g>
      );
    }
    case 'tree': {
      const H2 = h || 520;
      const trunk = `M-16,0 Q-10,${-H2 * 0.3} -22,${-H2 * 0.55} L22,${-H2 * 0.55} Q12,${-H2 * 0.3} 18,0 Z`;
      const blobs = Array.from({ length: 7 }, (_, i) => ({ x: (R() - 0.5) * H2 * 0.55, y: -H2 * (0.62 + R() * 0.3), r: H2 * (0.16 + R() * 0.1), i }));
      return (
        <g>
          <path d={trunk} fill="#4A3030" {...st(lw)} />
          <path d={trunk} fill="url(#hatch)" />
          {pc.bare
            ? [[-1, 0.7], [1, 0.75], [-0.6, 0.9], [0.5, 0.95]].map(([sx, k], i) => (
                <path key={i} d={`M0,${-H2 * 0.5} Q${sx * H2 * 0.15},${-H2 * (k - 0.1)} ${sx * H2 * 0.3},${-H2 * k}`} fill="none" {...st(lw * 1.4)} />
              ))
            : blobs.map((b) => (
                <g key={b.i}>
                  <circle cx={b.x} cy={b.y} r={b.r} fill={col || '#3E4A3A'} {...st(lw)} />
                  <circle cx={b.x} cy={b.y} r={b.r} fill="url(#hatch)" opacity={0.8} />
                  <path d={`M${b.x + (sun > 0 ? b.r * 0.2 : -b.r * 0.9)},${b.y - b.r * 0.6} a${b.r * 0.8},${b.r * 0.8} 0 0 1 ${b.r * 0.7},${b.r * 0.5}`} stroke={INK.rim} strokeWidth={lw * 1.8} fill="none" strokeOpacity={0.55} />
                </g>
              ))}
        </g>
      );
    }
    case 'pole': {
      const H2 = h || 640;
      return (
        <g>
          <rect x={-9} y={-H2} width={18} height={H2} fill="#4A3030" {...st(lw)} />
          <rect x={-70} y={-H2 + 40} width={140} height={14} fill="#4A3030" {...st(lw)} />
          {[-56, -20, 20, 56].map((x) => <rect key={x} x={x - 4} y={-H2 + 28} width={8} height={14} fill="#E8E2D0" {...st(lw * 0.6)} />)}
        </g>
      );
    }
    case 'house':
    case 'gas-station': {
      const W2 = w || (pc.type === 'gas-station' ? 760 : 460);
      const H2 = h || 330;
      const wall = col || '#B89A86';
      const roofCol = (pc.roof as string) || '#5A3A46';
      const gas = pc.type === 'gas-station';
      return (
        <g>
          {/* body */}
          <Block x={-W2 / 2} y={-H2} w={W2 * (gas ? 0.62 : 1)} h={H2} fill={wall} lw={lw} sun={sun} pattern="wood" />
          {/* roof */}
          <path d={`M${-W2 / 2 - 30},${-H2} L${-W2 / 2 + W2 * (gas ? 0.31 : 0.5)},${-H2 - H2 * 0.5} L${-W2 / 2 + W2 * (gas ? 0.62 : 1) + 30},${-H2} Z`} fill={roofCol} {...st(lw)} />
          <path d={`M${-W2 / 2 - 30},${-H2} L${-W2 / 2 + W2 * (gas ? 0.31 : 0.5)},${-H2 - H2 * 0.5} L${-W2 / 2 + W2 * (gas ? 0.62 : 1) + 30},${-H2} Z`} fill="url(#hatch-fine)" />
          {/* door and a warm window */}
          <rect x={-W2 / 2 + W2 * 0.06} y={-H2 * 0.62} width={W2 * 0.12} height={H2 * 0.62} fill="#2A1C26" {...st(lw)} />
          <rect x={-W2 / 2 + W2 * (gas ? 0.3 : 0.6)} y={-H2 * 0.7} width={W2 * 0.16} height={H2 * 0.34} fill="#FFC970" {...st(lw)} />
          <path d={`M${-W2 / 2 + W2 * (gas ? 0.38 : 0.68)},${-H2 * 0.7} v${H2 * 0.34} M${-W2 / 2 + W2 * (gas ? 0.3 : 0.6)},${-H2 * 0.53} h${W2 * 0.16}`} {...st(lw * 0.8)} />
          {gas && (
            <g>
              {/* canopy on posts */}
              <path d={`M${W2 * 0.12},${-H2 * 0.92} L${W2 * 0.55},${-H2 * 0.82} L${W2 * 0.55},${-H2 * 0.74} L${W2 * 0.12},${-H2 * 0.84} Z`} fill={roofCol} {...st(lw)} />
              {[0.2, 0.5].map((k) => <rect key={k} x={W2 * k - 7} y={-H2 * 0.8} width={14} height={H2 * 0.8} fill="#4A3030" {...st(lw)} />)}
              {[0.28, 0.4].map((k) => (
                <g key={k} transform={`translate(${W2 * k},0)`}>
                  <rect x={-24} y={-170} width={48} height={170} rx={8} fill="#C8342F" {...st(lw)} />
                  <circle cx={0} cy={-196} r={26} fill="#FFF1D6" {...st(lw)} />
                  <rect x={-14} y={-140} width={28} height={36} fill="#F6EBD2" {...st(lw * 0.7)} />
                  <rect x={-24} y={-170} width={20} height={170} fill="url(#hatch)" opacity={0.6} />
                </g>
              ))}
            </g>
          )}
          {/* a long blue shadow under the eaves */}
          <rect x={-W2 / 2} y={-H2} width={W2 * (gas ? 0.62 : 1)} height={H2 * 0.14} fill={INK.shadowSoft} />
        </g>
      );
    }
    case 'pump':
      return (
        <g>
          <rect x={-26} y={-180} width={52} height={180} rx={8} fill="#C8342F" {...st(lw)} />
          <circle cx={0} cy={-208} r={28} fill="#FFF1D6" {...st(lw)} />
          <rect x={-16} y={-150} width={32} height={40} fill="#F6EBD2" {...st(lw * 0.7)} />
          <rect x={-26} y={-180} width={22} height={180} fill="url(#hatch)" opacity={0.6} />
        </g>
      );
    case 'sign': {
      // a roadside billboard on two posts; `paint` (0…1) is the rival's white paint covering it
      const W2 = w || 520;
      const H2 = h || 230;
      const post = (pc.post as number) ?? 220;
      const top = -post - H2;
      const k = ctx.paint;
      return (
        <g>
          {[-W2 * 0.36, W2 * 0.36].map((x) => <rect key={x} x={x - 13} y={-post - 20} width={26} height={post + 20} fill="#5A3A2E" {...st(lw)} />)}
          <rect x={-W2 / 2} y={top} width={W2} height={H2} rx={6} fill="#3E2C3A" {...st(lw)} />
          <rect x={-W2 / 2} y={top} width={W2} height={H2} fill="url(#wood)" />
          <text x={0} y={top + H2 * 0.48} textAnchor="middle" fontFamily="Georgia, serif" fontWeight={900} fontStyle="italic" fontSize={H2 * 0.36} fill="#E8433A" stroke={INK.line} strokeWidth={lw * 0.9} paintOrder="stroke">
            {pc.text || "HARLAND'S"}
          </text>
          <text x={0} y={top + H2 * 0.8} textAnchor="middle" fontFamily="Georgia, serif" fontWeight={900} fontSize={H2 * 0.2} fill="#F3C64B" stroke={INK.line} strokeWidth={lw * 0.7} paintOrder="stroke">
            {pc.text2 || 'GAS · EATS →'}
          </text>
          {/* the white paint, brushed on in rough strokes with drips */}
          {k > 0.001 && (
            <g>
              {Array.from({ length: 5 }, (_, i) => {
                const y = top + H2 * (0.1 + i * 0.18);
                const len = Math.max(0, Math.min(1, k * 1.3 - i * 0.06)) * W2;
                return len > 2 ? <path key={i} d={`M${-W2 / 2 + 4},${y} L${-W2 / 2 + len},${y + (i % 2 ? 6 : -4)}`} stroke="#FBF6EC" strokeWidth={H2 * 0.24} strokeLinecap="round" opacity={0.96} /> : null;
              })}
              {Array.from({ length: 6 }, (_, i) => {
                const x = -W2 / 2 + W2 * (0.08 + i * 0.16);
                const on = k * W2 * 1.2 > x + W2 / 2;
                const len = on ? 18 + ((i * 37) % 40) * Math.min(1, k * 1.5) : 0;
                return on ? <path key={`d${i}`} d={`M${x},${top + H2 - 6} v${len}`} stroke="#FBF6EC" strokeWidth={9} strokeLinecap="round" /> : null;
              })}
            </g>
          )}
          <rect x={-W2 / 2} y={top} width={W2} height={H2} rx={6} fill="none" {...st(lw)} />
        </g>
      );
    }
    case 'ladder': {
      const H2 = h || 440;
      return (
        <g transform="rotate(-12)">
          {[-40, 40].map((x) => <rect key={x} x={x - 8} y={-H2} width={16} height={H2} fill="#8B5A33" {...st(lw)} />)}
          {Array.from({ length: Math.floor(H2 / 60) }, (_, i) => <rect key={i} x={-40} y={-50 - i * 60} width={80} height={10} fill="#8B5A33" {...st(lw * 0.8)} />)}
        </g>
      );
    }
    case 'fence': {
      const W2 = w || 900;
      const n = Math.max(2, Math.round(W2 / 110));
      return (
        <g>
          {[-70, -36].map((y) => <rect key={y} x={-W2 / 2} y={y - 6} width={W2} height={12} fill="#6A4632" {...st(lw * 0.8)} />)}
          {Array.from({ length: n + 1 }, (_, i) => <rect key={i} x={-W2 / 2 + (W2 * i) / n - 7} y={-96} width={14} height={96} fill="#5A3A2E" {...st(lw * 0.8)} />)}
        </g>
      );
    }
    case 'grass': {
      const W2 = w || 400;
      return (
        <g>
          {Array.from({ length: Math.round(W2 / 26) }, (_, i) => {
            const x = -W2 / 2 + R() * W2;
            const hh = 30 + R() * 50;
            const sw = Math.sin(t * 1.3 + i) * 5;
            return <path key={i} d={`M${x},0 Q${x + sw},${-hh * 0.5} ${x + sw * 2 + (R() - 0.5) * 14},${-hh}`} stroke={col || '#4B3A2C'} strokeWidth={lw * 1.1} fill="none" strokeLinecap="round" />;
          })}
        </g>
      );
    }
    case 'rocks':
      return (
        <g>
          {[0, 1, 2].map((i) => {
            const x = (i - 1) * (w || 120) * 0.45;
            const r2 = 26 + R() * 30;
            return <path key={i} d={`M${x - r2},0 Q${x - r2 * 0.9},${-r2 * 1.1} ${x},${-r2} Q${x + r2},${-r2 * 0.9} ${x + r2},0 Z`} fill={col || '#7A6060'} {...st(lw)} />;
          })}
        </g>
      );
    case 'doorway': {
      // a close building edge with a dark doorway: good for "waiting in the door" shots
      const H2 = h || 640;
      const W2 = w || 520;
      return (
        <g>
          <Block x={-W2 / 2} y={-H2} w={W2} h={H2} fill={col || '#A88A78'} lw={lw} sun={sun} pattern="wood" />
          <rect x={-W2 * 0.18} y={-H2 * 0.8} width={W2 * 0.36} height={H2 * 0.8} fill="#1F1420" {...st(lw)} />
          <rect x={-W2 * 0.18} y={-H2 * 0.8} width={W2 * 0.36} height={H2 * 0.1} fill="#3A2633" />
        </g>
      );
    }
    case 'wall': {
      // an interior back wall with a window letting in the low sun
      const W2 = w || 1800;
      const H2 = h || 900;
      return (
        <g>
          <rect x={-W2 / 2} y={-H2} width={W2} height={H2} fill={col || '#8A5A4C'} {...st(lw)} />
          <rect x={-W2 / 2} y={-H2} width={W2} height={H2} fill="url(#wood)" opacity={0.5} />
          <rect x={-120} y={-H2 * 0.72} width={240} height={260} fill="#FFD48A" {...st(lw)} />
          <path d={`M0,${-H2 * 0.72} v260 M-120,${-H2 * 0.72 + 130} h240`} {...st(lw)} />
          <path d={`M-120,${-H2 * 0.72 + 260} L-360,0 L260,0 L120,${-H2 * 0.72 + 260} Z`} fill="rgba(255,200,120,0.25)" />
        </g>
      );
    }
    case 'table':
      return (
        <g>
          <rect x={-(w || 300) / 2} y={-150} width={w || 300} height={22} fill="#6A4632" {...st(lw)} />
          {[-1, 1].map((sd) => <rect key={sd} x={sd * ((w || 300) / 2 - 30) - 8} y={-130} width={16} height={130} fill="#5A3A2E" {...st(lw)} />)}
        </g>
      );
    case 'lighthouse': {
      const H2 = h || 900;
      return (
        <g>
          <path d={`M-90,0 L-55,${-H2 * 0.82} L55,${-H2 * 0.82} L90,0 Z`} fill="#F1E6D6" {...st(lw)} />
          {[0.15, 0.45].map((k) => <path key={k} d={`M${-90 + 35 * k * 1.6},${-H2 * k} L${90 - 35 * k * 1.6},${-H2 * k} L${90 - 35 * (k + 0.15) * 1.6},${-H2 * (k + 0.15)} L${-90 + 35 * (k + 0.15) * 1.6},${-H2 * (k + 0.15)} Z`} fill="#C8342F" {...st(lw)} />)}
          <rect x={-62} y={-H2 * 0.95} width={124} height={H2 * 0.13} fill="#FFD27A" {...st(lw)} />
          <path d={`M-70,${-H2 * 0.95} L0,${-H2} L70,${-H2 * 0.95} Z`} fill="#3A2633" {...st(lw)} />
          <path d={`M-90,0 L-55,${-H2 * 0.82} L0,${-H2 * 0.82} L0,0 Z`} fill="url(#hatch)" opacity={0.7} />
        </g>
      );
    }
    case 'fallen-hat':
      return (
        <g transform="rotate(-8)">
          <ellipse cx={0} cy={-10} rx={110} ry={26} fill={col || '#3B3346'} {...st(lw)} />
          <path d={`M-70,-16 Q-74,-110 0,-110 Q74,-110 70,-16 Z`} fill={col || '#3B3346'} {...st(lw)} />
          <path d={`M-70,-30 L70,-30 L70,-16 L-70,-16 Z`} fill="#20141C" {...st(lw * 0.7)} />
          <path d={`M-40,-90 Q-20,-104 6,-102`} stroke={INK.rim} strokeWidth={lw * 2.4} strokeOpacity={0.7} fill="none" />
          <ellipse cx={30} cy={6} rx={170} ry={18} fill={INK.shadowSoft} />
        </g>
      );
    case 'barrel':
      return (
        <g>
          <path d={`M-50,0 Q-62,-80 -50,-160 L50,-160 Q62,-80 50,0 Z`} fill="#7A4A32" {...st(lw)} />
          {[-30, -130].map((y) => <path key={y} d={`M-56,${y} L56,${y}`} {...st(lw * 1.4)} />)}
          <path d={`M-50,0 Q-62,-80 -50,-160 L0,-160 L0,0 Z`} fill="url(#hatch)" opacity={0.6} />
        </g>
      );
    default:
      return null;
  }
}

/** Screen-space pieces drawn with the projector: the sky backdrop, roads on the ground plane, pole lines with wires. */
export function drawScreen(pc: Piece, pr: Projector, ctx: Omit<PieceCtx, 'pc' | 'paint'>, sunPos: { x: number; y: number; r: number }): React.ReactNode {
  const { sky, t } = ctx;
  const lwS = 3.4;
  switch (pc.type) {
    case 'road': {
      const half = (pc.w ?? 260) / 2;
      const x0 = pc.x ?? 0;
      const bend = (pc.bend as number) ?? 0;
      const zs = [1.2, 2, 3, 4.5, 7, 11, 18, 30, 60];
      const L: string[] = [];
      const Rr: string[] = [];
      const C: { X: number; Y: number }[] = [];
      zs.forEach((z) => {
        const xc = x0 + bend * Math.pow((z - 1.2) / 10, 1.6) * 60;
        const a = pr(xc - half, 0, z);
        const b = pr(xc + half, 0, z);
        const c = pr(xc, 0, z);
        if (a.vis) {
          L.push(`${a.X.toFixed(1)},${a.Y.toFixed(1)}`);
          Rr.unshift(`${b.X.toFixed(1)},${b.Y.toFixed(1)}`);
          C.push({ X: c.X, Y: c.Y });
        }
      });
      if (L.length < 2) return null;
      return (
        <g key="road">
          <polygon points={[...L, ...Rr].join(' ')} fill={(pc.color as string) || '#5C4A5E'} stroke={INK.line} strokeWidth={lwS} />
          <polyline points={C.map((p) => `${p.X},${p.Y}`).join(' ')} fill="none" stroke="#F3C64B" strokeWidth={6} strokeDasharray="34 28" strokeOpacity={0.8} />
        </g>
      );
    }
    case 'poleline': {
      const zs = (pc.zs as number[]) || [3, 6, 10, 16, 26];
      const x = pc.x ?? 300;
      const H2 = pc.h ?? 640;
      const tops = zs.map((z) => pr(x, -H2 + 40, z)).filter((p) => p.vis);
      const bases = zs.map((z) => pr(x, 0, z));
      return (
        <g key="poleline">
          {zs.map((z, i) => {
            const b = bases[i];
            const tp = pr(x, -H2, z);
            if (!b.vis) return null;
            const wpx = Math.max(2, 18 * b.s);
            return (
              <g key={i}>
                <line x1={b.X} y1={b.Y} x2={tp.X} y2={tp.Y} stroke="#3A2630" strokeWidth={wpx} />
                <line x1={tp.X - 70 * b.s} y1={tp.Y + 40 * b.s} x2={tp.X + 70 * b.s} y2={tp.Y + 40 * b.s} stroke="#3A2630" strokeWidth={Math.max(2, 12 * b.s)} />
              </g>
            );
          })}
          {tops.length > 1 &&
            [-50, 50].map((dx) => (
              <path
                key={dx}
                d={tops
                  .map((p, i) => {
                    if (i === 0) return `M${p.X + dx * p.s},${p.Y}`;
                    const q = tops[i - 1];
                    const mx = (q.X + dx * q.s + p.X + dx * p.s) / 2;
                    const my = (q.Y + p.Y) / 2 + 24 * Math.min(q.s, 1.5);
                    return `Q${mx},${my} ${p.X + dx * p.s},${p.Y}`;
                  })
                  .join(' ')}
                fill="none"
                stroke="#2A1C26"
                strokeWidth={2}
              />
            ))}
        </g>
      );
    }
    case 'dirt': {
      // a ground patch with stipple and long streaks (pc.x, pc.z, pc.w, pc.d = depth extent)
      const z0 = pc.z ?? 2.5;
      const d = (pc.d as number) ?? 2;
      const half = (pc.w ?? 600) / 2;
      const a = pr((pc.x ?? 0) - half, 0, z0);
      const b = pr((pc.x ?? 0) + half, 0, z0);
      const c = pr((pc.x ?? 0) + half, 0, z0 + d);
      const e = pr((pc.x ?? 0) - half, 0, z0 + d);
      if (!a.vis) return null;
      return <polygon key="dirt" points={`${a.X},${a.Y} ${b.X},${b.Y} ${c.X},${c.Y} ${e.X},${e.Y}`} fill="url(#stipple)" opacity={0.5} />;
    }
    case 'sea': {
      const y = pr(0, 0, 200).Y;
      return (
        <g key="sea">
          <rect x={0} y={y - 2} width={1080} height={pr(0, 0, 4).Y - y + 2} fill={(pc.color as string) || '#3E4F9A'} />
          {Array.from({ length: 10 }, (_, i) => {
            const yy = y + 10 + i * i * 6;
            const off = Math.sin(t * 0.8 + i) * 20;
            return <path key={i} d={`M${60 + off + i * 37},${yy} h${90 + i * 10}`} stroke={sky.low} strokeOpacity={0.6} strokeWidth={2 + i * 0.4} />;
          })}
        </g>
      );
    }
    default:
      return null;
  }
}
