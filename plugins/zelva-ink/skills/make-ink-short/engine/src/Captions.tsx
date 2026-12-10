// Zelva-style captions: two or three words at a time, bold rounded yellow with a dark outline, in the lower middle.
import React from 'react';
import { loadFont } from '@remotion/google-fonts/Nunito';
import type { Word } from './types';

const { fontFamily } = loadFont('normal', { weights: ['900'], subsets: ['latin'] });

export interface Chunk {
  text: string;
  s: number;
  e: number;
}

/** Break the voice into caption chunks: at punctuation, at pauses over 0.3 s, or after `max` words. */
export function chunkWords(words: Word[], max = 3): Chunk[] {
  const out: Chunk[] = [];
  let cur: Word[] = [];
  const flush = () => {
    if (!cur.length) return;
    out.push({ text: cur.map((w) => w.w).join(' '), s: cur[0].s, e: cur[cur.length - 1].e });
    cur = [];
  };
  words.forEach((w, i) => {
    const next = words[i + 1];
    cur.push(w);
    const punct = /[.,!?;:]$/.test(w.w);
    const gap = next ? next.s - w.e : 1;
    if (punct || gap > 0.3 || cur.length >= max) flush();
  });
  flush();
  // each chunk stays until the next one starts (or 0.5 s after its last word)
  out.forEach((c, i) => {
    const n = out[i + 1];
    c.e = n ? Math.min(n.s, c.e + 0.5) : c.e + 0.5;
  });
  return out;
}

export const Captions: React.FC<{ chunks: Chunk[]; t: number; color?: string; y?: number }> = ({ chunks, t, color = '#F4CB45', y = 1470 }) => {
  const c = chunks.find((x) => t >= x.s - 0.03 && t < x.e);
  if (!c) return null;
  const k = Math.min(1, (t - (c.s - 0.03)) / 0.1);
  return (
    <div style={{ position: 'absolute', left: 60, right: 60, top: y, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
      <div
        style={{
          fontFamily,
          fontWeight: 900,
          fontSize: 66,
          lineHeight: 1.1,
          color,
          textAlign: 'center',
          letterSpacing: -0.5,
          WebkitTextStroke: '10px #1E1630',
          paintOrder: 'stroke fill',
          textShadow: '0 4px 0 rgba(30,22,48,0.55)',
          transform: `scale(${0.94 + 0.06 * k})`,
          opacity: Math.min(1, k * 1.6),
        }}
      >
        {c.text.replace(/^[a-z]/, (m) => m)}
      </div>
    </div>
  );
};
