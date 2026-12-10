import type { Episode, Shot, TimeRef, Word } from './types';

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9']/g, '').replace(/'/g, '');

/** Seconds for a time reference. "w:Kentucky" = the first word "Kentucky" at or after `after`. "w:Kentucky:end" = its end. */
export function resolveTime(ref: TimeRef | undefined, words: Word[], after = 0): number {
  if (ref === undefined) return after;
  if (typeof ref === 'number') return ref;
  const m = /^w:(.+?)(:end)?$/.exec(ref.trim());
  if (!m) {
    const n = Number(ref);
    return Number.isFinite(n) ? n : after;
  }
  const want = norm(m[1]);
  const hit = words.find((w) => w.s >= after - 0.01 && norm(w.w) === want) ?? words.find((w) => norm(w.w) === want);
  if (!hit) return after;
  return m[2] ? hit.e : hit.s;
}

export interface TimedShot {
  shot: Shot;
  index: number;
  start: number;
  end: number;
}

export function episodeDuration(ep: Episode, words: Word[]): number {
  if (ep.duration) return ep.duration;
  const last = words.length ? words[words.length - 1].e : 5;
  return last + 0.8;
}

/** Shots in order, each running until the next one starts. */
export function timeShots(ep: Episode, words: Word[]): TimedShot[] {
  const out: TimedShot[] = [];
  let prev = 0;
  ep.shots.forEach((shot, i) => {
    const start = i === 0 ? 0 : resolveTime(shot.from, words, prev);
    out.push({ shot, index: i, start, end: 0 });
    prev = start;
  });
  const total = episodeDuration(ep, words);
  out.forEach((s, i) => (s.end = i + 1 < out.length ? out[i + 1].start : total));
  return out;
}

/** 0 … 1 jaw opening for the voice at time t: open on each word, a beat per syllable-ish chunk. */
export function talkAmount(words: Word[], t: number): number {
  const w = words.find((x) => t >= x.s - 0.02 && t <= x.e + 0.02);
  if (!w) return 0;
  const len = Math.max(0.08, w.e - w.s);
  const beats = Math.max(1, Math.round(len / 0.16));
  const u = (t - w.s) / len;
  return Math.max(0, Math.sin(u * Math.PI * beats)) * 0.9 + 0.1;
}
