import React from 'react';
import { Composition, staticFile, type CalculateMetadataFunction } from 'remotion';
import { EpisodeView, type EpisodeProps } from './Episode';
import { CastSheet, PoseSheet } from './CastSheet';
import type { Episode, Word } from './types';
import { episodeDuration } from './time';

async function load(id: string): Promise<{ ep?: Episode; words: Word[] }> {
  try {
    const ep: Episode = await fetch(staticFile(`episodes/${id}/episode.json`)).then((r) => r.json());
    let words: Word[] = [];
    if (ep.words) {
      try {
        words = await fetch(staticFile(`episodes/${id}/${ep.words}`)).then((r) => r.json());
      } catch {
        words = [];
      }
    }
    return { ep, words };
  } catch {
    return { words: [] };
  }
}

const episodeMeta: CalculateMetadataFunction<EpisodeProps> = async ({ props }) => {
  const { ep, words } = await load(props.episode);
  const fps = ep?.fps ?? 24;
  const dur = ep ? episodeDuration(ep, words) : 3;
  return { durationInFrames: Math.max(1, Math.round(dur * fps)), fps, width: ep?.width ?? 1080, height: ep?.height ?? 1920, props: { ...props, ep, words } };
};

const sheetMeta: CalculateMetadataFunction<{ episode: string; who?: string; ep?: Episode }> = async ({ props }) => {
  const { ep } = await load(props.episode);
  return { props: { ...props, ep } };
};

export const Root: React.FC = () => (
  <>
    {/* render: npx remotion render Episode renders/v1.mp4 --props='{"episode":"harland"}' */}
    <Composition id="Episode" component={EpisodeView as any} width={1080} height={1920} fps={24} durationInFrames={240} defaultProps={{ episode: 'harland' }} calculateMetadata={episodeMeta as any} />
    {/* a character sheet: npx remotion still CastSheet out.png --props='{"episode":"harland-ink","who":"harland"}' */}
    <Composition id="CastSheet" component={CastSheet as any} width={1920} height={1080} fps={24} durationInFrames={1} defaultProps={{ episode: 'harland-ink', who: 'harland' }} calculateMetadata={sheetMeta as any} />
    {/* every pose and prop: npx remotion still PoseSheet out.png --props='{"episode":"harland-ink","who":"rival"}' */}
    <Composition id="PoseSheet" component={PoseSheet as any} width={1920} height={1080} fps={24} durationInFrames={1} defaultProps={{ episode: 'harland-ink', who: 'harland' }} calculateMetadata={sheetMeta as any} />
  </>
);
