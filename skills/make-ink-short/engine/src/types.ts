// The episode file format (public/episodes/<id>/episode.json). Everything a Short needs is data:
// the cast, the sets, the shots and their camera moves. Times are seconds from the start of the voice,
// or a word from the script ("w:Kentucky", the first match after the previous shot) so shots stay on the words.

export type Expr = 'calm' | 'happy' | 'sad' | 'scared' | 'angry' | 'shocked' | 'determined' | 'sly';
export const EXPRS: Expr[] = ['calm', 'happy', 'sad', 'scared', 'angry', 'shocked', 'determined', 'sly'];

export type PoseName =
  | 'stand' | 'walk' | 'arms-crossed' | 'hands-on-hips' | 'point' | 'wave' | 'paint' | 'aim' | 'hold' | 'fall' | 'shrug';

export type HatType = 'none' | 'flatcap' | 'bowler' | 'fedora' | 'cowboy' | 'captain' | 'straw';
export type HairStyle = 'short' | 'messy' | 'bald' | 'long' | 'side-part';

export interface CastMember {
  id: string;
  name: string;
  build?: 'slim' | 'average' | 'stout' | 'child';
  height?: number; // 1 = 600 units
  skin?: string;
  hair?: { style?: HairStyle; color?: string };
  hat?: { type: HatType; color?: string; band?: string };
  mustache?: string; // colour, or leave out
  beard?: string;
  stubble?: boolean;
  wrinkles?: number; // 0…3
  nose?: 'bulb' | 'long' | 'small';
  shirt?: string;
  sleeves?: 'long' | 'short' | 'none';
  vest?: string;
  jacket?: string;
  overalls?: string;
  tie?: string;
  pants?: string;
  shoes?: string;
  cigarette?: boolean;
  approved?: boolean; // set by the "approve" step: an approved look must not change
}

export type TimeRef = number | string;

export interface Actor {
  who: string;
  x: number; // world units (the main plane is 1080 wide at the default camera)
  z?: number; // depth: 3 = the main plane, bigger = further away
  view?: 'front' | 'back';
  pose?: PoseName;
  face?: Expr | { at: TimeRef; expr: Expr }[];
  talk?: boolean; // the jaw moves on every voice word inside this shot
  turn?: number; // -1 … 1
  flip?: boolean;
  walk?: { dx?: number; dz?: number }; // units per second
  hold?: 'gun' | 'brush' | 'bucket' | 'lamp' | 'cup' | 'hat' | 'cigar';
  fallAt?: number; // seconds into the shot
  fallDir?: 1 | -1;
  enterAt?: number;
  // deliberate offsets (the frame check reports these)
  headOffset?: [number, number];
  footOffset?: [number, number];
  holdOffset?: [number, number];
}

export interface Piece {
  type: string; // see src/set/pieces.tsx
  x?: number;
  y?: number; // world y of the base (0 = the ground)
  z?: number;
  w?: number;
  h?: number;
  color?: string;
  flip?: boolean;
  text?: string;
  text2?: string;
  paint?: { at: TimeRef; amount: number }[]; // a sign being painted over: 0 … 1
  seed?: number;
  [k: string]: unknown;
}

export interface SetSpec {
  sky?: 'sunset' | 'dusk' | 'day' | 'night' | 'interior';
  sun?: { x: number; y: number; r?: number }; // screen-space (0…1080, 0…1920)
  ground?: string;
  pieces: Piece[];
}

export interface CameraSpec {
  framing?: 'wide' | 'full' | 'medium' | 'close' | 'face' | 'detail';
  target?: string | [number, number, number]; // an actor id, or a world point [x, y, z]
  move?: 'glide-left' | 'glide-right' | 'push' | 'pull' | 'rise' | 'sink' | 'drift';
  amount?: number; // 1 = the default strength
  horizon?: number; // screen y of the horizon (default 820)
  x?: number;
  y?: number;
  zoom?: number;
  shake?: { at: TimeRef; amount?: number };
}

export interface Fx {
  type: 'flash' | 'dust' | 'smoke';
  at: TimeRef;
  x?: number;
  y?: number;
  z?: number;
}

export interface Shot {
  id: string;
  line?: string; // the script line this shot carries
  set: string | SetSpec;
  from: TimeRef;
  camera?: CameraSpec;
  actors?: Actor[];
  fx?: Fx[];
  caption?: boolean;
}

export interface Word {
  w: string;
  s: number;
  e: number;
}

import type { PSet, PShot } from './painted/types';

export interface Episode {
  id: string;
  title: string;
  fps?: number;
  width?: number;
  height?: number;
  duration?: number; // seconds; default = the last word + 0.8
  voice?: string; // file in the episode folder
  words?: string; // word-times.json
  sound?: string; // the sound mix (effects + music) made by tools/sound.py
  soundVolume?: number;
  cast: CastMember[];
  sets: Record<string, SetSpec>;
  shots: Shot[];
  captions?: { on?: boolean; maxWords?: number; color?: string };
  grade?: { warmth?: number; grain?: number; vignette?: number };
  look?: 'ink' | 'painted'; // painted = the library pictures (v2); ink = the code drawings (v1)
  psets?: Record<string, PSet>;
  pshots?: PShot[];
}
