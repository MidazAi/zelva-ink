// The character sheet for the "characters" step: front, three-quarter and back, plus every face.
// Approve a character only from this sheet; once approved (cast[].approved = true) its look must not change.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import type { Episode, Expr } from './types';
import { EXPRS } from './types';
import { Character, faceBlend } from './cast/Character';
import { InkDefs, INK } from './ink/ink';
// @ts-ignore
import { poseAt } from './rig/pose.js';
import { loadFont } from '@remotion/google-fonts/Nunito';

const { fontFamily } = loadFont('normal', { weights: ['800'], subsets: ['latin'] });

export const CastSheet: React.FC<{ episode: string; who?: string; ep?: Episode; [k: string]: unknown }> = ({ ep, who }) => {
  if (!ep) return null;
  const m = ep.cast.find((c) => c.id === who) || ep.cast[0];
  const views: { label: string; view: 'front' | 'back'; turn: number }[] = [
    { label: 'FRONT', view: 'front', turn: 0 },
    { label: '3/4', view: 'front', turn: 0.85 },
    { label: 'BACK', view: 'back', turn: 0 },
  ];
  const lw = 4.2;
  return (
    <AbsoluteFill style={{ background: INK.paper }}>
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute' }}>
        <InkDefs />
        <g filter="url(#ink-rough)">
          {views.map((v, i) => {
            const p = poseAt(m, { pose: 'stand', view: v.view, turn: v.turn }, 0.4);
            return (
              <g key={i} transform={`translate(${190 + i * 270},${990}) scale(1.08)`}>
                <ellipse cx={0} cy={0} rx={90} ry={14} fill={INK.shadowSoft} />
                <Character m={m} p={{ ...p, head: { ...p.head, turn: v.turn } }} face={faceBlend('calm', 'calm', 0)} talk={0} blink={0} lw={lw} sun={1} t={0} />
              </g>
            );
          })}
          {(EXPRS as Expr[]).map((e, i) => {
            const p = poseAt(m, { pose: 'stand' }, 0.4);
            const col = i % 4;
            const row = Math.floor(i / 4);
            const cx = 1060 + col * 215;
            const cy = 330 + row * 400;
            return (
              <g key={e}>
                <clipPath id={`fc${i}`}>
                  <rect x={cx - 98} y={cy - 210} width={196} height={250} rx={22} />
                </clipPath>
                <rect x={cx - 98} y={cy - 210} width={196} height={250} rx={22} fill="#FFF8EC" stroke={INK.line} strokeWidth={3} />
                <g clipPath={`url(#fc${i})`}>
                  <g transform={`translate(${cx - p.j.headC[0] * 1.6},${cy - 70 - p.j.headC[1] * 1.6}) scale(1.6)`}>
                    <Character m={m} p={p} face={faceBlend(e, e, 0)} talk={e === 'shocked' || e === 'scared' ? 0.5 : 0} blink={0} lw={lw} sun={1} t={0} />
                  </g>
                </g>
              </g>
            );
          })}
        </g>
      </svg>
      <div style={{ position: 'absolute', left: 60, top: 40, fontFamily, fontSize: 54, color: INK.line }}>{m.name}{m.approved ? '  ✓ approved' : ''}</div>
      <div style={{ position: 'absolute', left: 60, top: 110, fontFamily, fontSize: 26, color: INK.lineSoft }}>cast/{m.id} · front · 3/4 · back · {EXPRS.length} faces</div>
      {(EXPRS as Expr[]).map((e, i) => (
        <div key={e} style={{ position: 'absolute', left: 1060 + (i % 4) * 215 - 98, width: 196, top: 330 + Math.floor(i / 4) * 400 + 52, textAlign: 'center', fontFamily, fontSize: 24, color: INK.line }}>
          {e}
        </div>
      ))}
    </AbsoluteFill>
  );
};

// Every pose and prop on one sheet: the "what can a character do" catalog.
const POSES: { pose: string; hold?: string; label: string; fallAt?: number }[] = [
  { pose: 'stand', label: 'stand' },
  { pose: 'walk', label: 'walk' },
  { pose: 'arms-crossed', label: 'arms-crossed' },
  { pose: 'hands-on-hips', label: 'hands-on-hips' },
  { pose: 'point', label: 'point' },
  { pose: 'wave', label: 'wave' },
  { pose: 'shrug', label: 'shrug' },
  { pose: 'paint', hold: 'brush', label: 'paint + brush' },
  { pose: 'aim', hold: 'gun', label: 'aim + gun' },
  { pose: 'hold', hold: 'lamp', label: 'hold + lamp' },
  { pose: 'hold', hold: 'bucket', label: 'hold + bucket' },
  { pose: 'hold', hold: 'cup', label: 'hold + cup' },
];

export const PoseSheet: React.FC<{ episode: string; who?: string; ep?: Episode; [k: string]: unknown }> = ({ ep, who }) => {
  if (!ep) return null;
  const m = ep.cast.find((c) => c.id === who) || ep.cast[0];
  return (
    <AbsoluteFill style={{ background: INK.paper }}>
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute' }}>
        <InkDefs />
        <g filter="url(#ink-rough)">
          {POSES.map((q, i) => {
            const p = poseAt(m, { pose: q.pose, hold: q.hold }, 0.35);
            const x = 140 + (i % 6) * 300;
            const y = 520 + Math.floor(i / 6) * 470;
            return (
              <g key={i} transform={`translate(${x},${y}) scale(0.62)`}>
                <ellipse cx={0} cy={0} rx={90} ry={14} fill={INK.shadowSoft} />
                <Character m={m} p={p} face={faceBlend('calm', 'calm', 0)} talk={0} blink={0} lw={4.6} sun={1} hold={q.hold} t={0.35} />
              </g>
            );
          })}
        </g>
      </svg>
      {POSES.map((q, i) => (
        <div key={i} style={{ position: 'absolute', left: 140 + (i % 6) * 300 - 140, width: 280, top: 520 + Math.floor(i / 6) * 470 + 14, textAlign: 'center', fontFamily, fontSize: 24, color: INK.line }}>
          {q.label}
        </div>
      ))}
      <div style={{ position: 'absolute', left: 60, top: 28, fontFamily, fontSize: 40, color: INK.line }}>Poses and props · {m.name}</div>
    </AbsoluteFill>
  );
};
