// 2.5D camera: every drawing is a flat card at a depth z. The camera has a lens (k), a dolly (c) and a position.
// Screen scale of a card = k * 3 / (z - c), so near cards move and grow more than far ones: that is the parallax
// that makes flat drawings feel deep. The camera never stops inside a shot (Zelva's rule): every move is continuous.
import type { Actor, CameraSpec } from './types';

export const W = 1080;
export const H = 1920;
export const REF_Z = 3;

const FRAMING: Record<string, { k: number; fy: number }> = {
  wide: { k: 0.95, fy: -250 },
  full: { k: 1.45, fy: -300 },
  medium: { k: 2.15, fy: -400 },
  close: { k: 3.3, fy: -490 },
  face: { k: 5.0, fy: -548 },
  detail: { k: 3.6, fy: -300 },
};

export interface Projector {
  (x: number, y: number, z: number): { X: number; Y: number; s: number; vis: boolean };
  k: number;
  c: number;
  horizon: number;
}

export interface CamState {
  x: number;
  yc: number;
  k: number;
  c: number;
  horizon: number;
  shakeX: number;
  shakeY: number;
}

/**
 * The camera at time u (0…1 through the shot, T seconds long, t seconds in).
 * `actors` are the shot's actors (for target framing); `shakeAt` is seconds into the shot.
 */
export function cameraAt(spec: CameraSpec | undefined, actors: Actor[], t: number, T: number, shakeAt?: number): CamState {
  const s = spec || {};
  const fr = FRAMING[s.framing || 'medium'] || FRAMING.medium;
  let k = s.zoom ?? fr.k;
  let tx = 0;
  let ty = fr.fy;
  let tz = REF_Z;
  if (Array.isArray(s.target)) {
    [tx, ty, tz] = s.target;
  } else {
    const a = (s.target && actors.find((x) => x.who === s.target)) || actors[0];
    if (a) {
      tx = a.x;
      tz = a.z ?? REF_Z;
      // the camera follows walkers a little, so it keeps them while gliding
      if (a.walk?.dx) tx += a.walk.dx * t * 0.7;
      if (a.walk?.dz) tz += a.walk.dz * t * 0.5;
    }
  }
  if (s.x !== undefined) tx = s.x;
  if (s.y !== undefined) ty = s.y;
  const A = s.amount ?? 1;
  const horizon = s.horizon ?? 820;
  let c = 0;
  let x = tx;
  let yOff = 0;
  const main = (k * REF_Z) / Math.max(0.4, tz);
  switch (s.move || 'drift') {
    case 'glide-left':
      x += (-46 * A * (t - T / 2)) / main;
      break;
    case 'glide-right':
      x += (46 * A * (t - T / 2)) / main;
      break;
    case 'push':
      c = Math.min(tz - 0.6, 0.5 * A) * (t / Math.max(T, 0.001));
      break;
    case 'pull':
      c = Math.min(tz - 0.6, 0.5 * A) * (1 - t / Math.max(T, 0.001));
      break;
    case 'rise':
      yOff = (-34 * A * (t - T / 2)) / main;
      break;
    case 'sink':
      yOff = (34 * A * (t - T / 2)) / main;
      break;
    case 'drift':
    default:
      x += (Math.sin(t * 0.7) * 14 * A) / main;
      yOff = (Math.sin(t * 0.53 + 1) * 8 * A) / main;
      c = 0.06 * A * (t / Math.max(T, 0.001));
      break;
  }
  const sNow = (k * REF_Z) / Math.max(0.2, tz - c);
  // the target sits at the frame's centre; solve the camera height that puts it there with this horizon
  let yc = ty + yOff - (H / 2 - horizon) / sNow;
  yc = Math.min(yc, -30);
  let shakeX = 0;
  let shakeY = 0;
  if (shakeAt !== undefined && t >= shakeAt) {
    const d = t - shakeAt;
    const amp = Math.exp(-d * 7) * 14;
    shakeX = Math.sin(d * 63) * amp;
    shakeY = Math.cos(d * 51) * amp * 0.7;
  }
  return { x, yc, k, c, horizon, shakeX, shakeY };
}

export function projector(cam: CamState): Projector {
  const p = ((x: number, y: number, z: number) => {
    const d = z - cam.c;
    if (d < 0.15) return { X: 0, Y: 0, s: 0, vis: false };
    const s = (cam.k * REF_Z) / d;
    return { X: W / 2 + (x - cam.x) * s + cam.shakeX, Y: cam.horizon + (y - cam.yc) * s + cam.shakeY, s, vis: true };
  }) as Projector;
  p.k = cam.k;
  p.c = cam.c;
  p.horizon = cam.horizon + cam.shakeY;
  return p;
}
