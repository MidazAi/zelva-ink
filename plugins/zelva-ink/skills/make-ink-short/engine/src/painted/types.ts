// The painted look (v2): every picture is a painted layer from the library (public/library/…) or the episode's own
// art folder. A Short is still one episode.json, with "look": "painted". Positions are in pixels of the 1080×1920
// frame as seen at the start of a shot with the camera at rest, measured on the actors' plane (depth 1).
import type { TimeRef } from '../types';

/** "lib:cast/harland/walk" → public/library/cast/harland/walk.png; "art/x" → public/episodes/<id>/art/x.png */
export type Src = string;

export interface PLayer {
  src: Src;
  depth: number; // 1 = the actors' plane; far hills 6–12, foreground grass 0.55–0.8
  cover?: boolean; // a full-frame plate: scaled to cover the frame (with margin) at its depth
  x?: number; // centre x (px), for non-cover layers
  y?: number; // bottom y (px), for non-cover layers
  h?: number; // height (px) at depth 1
  flip?: boolean;
  opacity?: number;
  blur?: number; // px, for depth of field in close-ups
  sway?: number; // gentle wind sway, degrees (grass, trees)
}

export interface PSign {
  // lettering drawn in code onto a painted sign board (AI pictures never get text)
  x: number; y: number; w: number; depth?: number; // centre, top (px at the sign's depth)
  lines: { text: string; size: number; color: string; font?: 'western' | 'serif' | 'sans' }[];
  paint?: { at: TimeRef; amount: number }[]; // white paint covering it, 0 … 1
  rotate?: number;
}

export interface PSet {
  layers: PLayer[];
  signs?: PSign[];
  light?: 'sunset' | 'dusk' | 'night' | 'day' | 'interior';
}

export type PoseKey = string; // a file in the character's folder: stand, walk, walk-away, point, shock, face-angry…

export interface PActor {
  who: string; // the cast folder: lib:cast/<who>/ or art/cast/<who>/
  x: number; // feet centre (px)
  y: number; // feet (px)
  h: number; // height of the picture's content (px)
  depth?: number; // default 1
  pose: PoseKey | { at: TimeRef; pose: PoseKey }[];
  flip?: boolean;
  walk?: { dx?: number; dy?: number; grow?: number; bob?: number }; // px per second; grow = size change per second (walking towards the camera)
  breathe?: boolean; // default true when not walking
  fallAt?: TimeRef; // tips over around the feet
  fallDir?: 1 | -1;
  enterAt?: TimeRef;
}

export interface PCloseup {
  who: string;
  face: PoseKey | { at: TimeRef; pose: PoseKey }[]; // face-calm, face-angry …
  side?: 'left' | 'right'; // where the face sits; default centre
  scale?: number; // 1 = the bust fills the frame height
}

export interface PCamera {
  framing?: 'wide' | 'full' | 'medium' | 'close'; // zoom 1 / 1.12 / 1.45 / 1.9
  target?: string | [number, number]; // an actor, or a point (px)
  move?: 'push' | 'pull' | 'glide-left' | 'glide-right' | 'rise' | 'sink' | 'drift';
  amount?: number;
  shake?: { at: TimeRef; amount?: number };
}

export interface PFx {
  type: 'flash' | 'dust' | 'smoke' | 'sparks';
  at: TimeRef;
  x?: number; y?: number; depth?: number;
}

export interface PShot {
  id: string;
  line?: string;
  from: TimeRef;
  set: string; // a key of ep.psets
  camera?: PCamera;
  actors?: PActor[];
  closeup?: PCloseup;
  fx?: PFx[];
  caption?: boolean;
}
