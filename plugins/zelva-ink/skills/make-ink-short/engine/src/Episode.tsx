// A whole Short: the shot under the playhead, captions, the voice and the sound mix, and the paper grade on top.
import React, { useMemo } from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Episode as Ep, Word } from './types';
import { Scene } from './set/Scene';
import { timeShots } from './time';
import { Captions, chunkWords } from './Captions';
import { PaperGrade, SKIES } from './ink/ink';
import { PaintedScene } from './painted/PaintedScene';

export interface EpisodeProps {
  episode: string;
  ep?: Ep;
  words?: Word[];
  captions?: boolean;
  audio?: boolean;
  [k: string]: unknown;
}

export const EpisodeView: React.FC<EpisodeProps> = ({ episode, ep, words = [], captions = true, audio = true }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const painted = ep?.look === 'painted';
  const shots = useMemo(() => (ep ? timeShots(painted ? { ...ep, shots: (ep.pshots || []) as never } : ep, words) : []), [ep, words, painted]);
  const chunks = useMemo(() => chunkWords(words, ep?.captions?.maxWords ?? 3), [words, ep]);
  if (!ep) return <AbsoluteFill style={{ background: '#222', color: '#fff', fontSize: 40, padding: 60 }}>Episode "{episode}" not found in public/episodes/</AbsoluteFill>;
  const t = frame / fps;
  const cur = shots.find((s) => t >= s.start && t < s.end) || shots[shots.length - 1];
  const set = painted ? undefined : typeof cur.shot.set === 'string' ? ep.sets[cur.shot.set] : cur.shot.set;
  const pset = painted ? ep.psets?.[(cur.shot as unknown as { set: string }).set] : undefined;
  const sky = SKIES[(painted ? pset?.light : set?.sky) || 'sunset'];
  const dir = `episodes/${episode}/`;
  return (
    <AbsoluteFill style={{ background: '#140E1E', overflow: 'hidden' }}>
      {painted ? (
        <PaintedScene episode={episode} psets={ep.psets || {}} words={words} shot={cur.shot as never} start={cur.start} end={cur.end} t={t} frame={frame} />
      ) : (
        <Scene ep={ep} words={words} shot={cur.shot} start={cur.start} end={cur.end} t={t} frame={frame} />
      )}
      <PaperGrade w={width} h={height} sky={sky} frame={frame} grain={ep.grade?.grain ?? (painted ? 0.16 : undefined)} vignette={ep.grade?.vignette ?? (painted ? 0.35 : undefined)} warmth={ep.grade?.warmth ?? (painted ? 0.4 : undefined)} />
      {captions && ep.captions?.on !== false && cur.shot.caption !== false && <Captions chunks={chunks} t={t} color={ep.captions?.color} />}
      {audio && ep.voice && <Audio src={staticFile(dir + ep.voice)} />}
      {audio && ep.sound && <Audio src={staticFile(dir + ep.sound)} volume={ep.soundVolume ?? 0.8} />}
    </AbsoluteFill>
  );
};
