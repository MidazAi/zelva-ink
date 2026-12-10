// Our ink style, in code (rules/our-style.md is the written version of the same numbers).
// Brush outlines: one dark ink colour, rough edges from a fixed displacement map, line weight 3.2–5 at the main plane.
// Hatching: thin parallel lines in shadow blue on the side away from the sun. Stipple: dots on stubble, dirt and grain.
// Printed paper grain over everything. A warm low sun and deep blue shadows.
import React from 'react';

export const INK = {
  line: '#1E1630',
  lineSoft: '#3B2E52',
  shadow: '#33407F', // deep blue shadow
  shadowSoft: 'rgba(52,62,140,0.42)',
  rim: '#FFC46B', // the warm low sun on edges
  white: '#FFF4E2',
  paper: '#F3E6CE',
  skin: '#F0A08E',
  skinShade: '#C9707A',
  blood: '#B8323A',
};

export interface SkyLook {
  top: string;
  mid: string;
  low: string;
  sun: string;
  sunGlow: string;
  groundFar: string;
  groundNear: string;
  far: string; // far hills / mountains
  mid2: string;
  light: number; // 0 … 1, how strong the warm rim is
  tint: string; // a full-frame colour wash (multiply)
}

export const SKIES: Record<string, SkyLook> = {
  sunset: {
    top: '#5B2F7A', mid: '#D9475A', low: '#F7A03F', sun: '#FFE27A', sunGlow: 'rgba(255,214,110,0.55)',
    groundFar: '#C76A4E', groundNear: '#8A4A4C', far: '#7B4A7E', mid2: '#9C5560', light: 1, tint: 'rgba(255,150,110,0.10)',
  },
  dusk: {
    top: '#1F2457', mid: '#5D3F86', low: '#E07A63', sun: '#FFC97A', sunGlow: 'rgba(255,190,120,0.35)',
    groundFar: '#5D4466', groundNear: '#3A2E4F', far: '#3E3567', mid2: '#4D3C6A', light: 0.6, tint: 'rgba(80,90,200,0.12)',
  },
  day: {
    top: '#6FA8DC', mid: '#A9CDE8', low: '#F4E3B5', sun: '#FFF6D0', sunGlow: 'rgba(255,248,220,0.4)',
    groundFar: '#C9B27B', groundNear: '#A28A55', far: '#8EA6C2', mid2: '#B7A57A', light: 0.5, tint: 'rgba(255,230,180,0.06)',
  },
  night: {
    top: '#0B1030', mid: '#18224D', low: '#2D3A6E', sun: '#F5F1D6', sunGlow: 'rgba(220,230,255,0.25)',
    groundFar: '#1C2346', groundNear: '#111633', far: '#1A2148', mid2: '#232B55', light: 0.25, tint: 'rgba(40,60,160,0.16)',
  },
  interior: {
    top: '#5A3B3A', mid: '#7A4C40', low: '#A3644A', sun: '#FFD08A', sunGlow: 'rgba(255,200,120,0.4)',
    groundFar: '#5E3A33', groundNear: '#46292A', far: '#6B4440', mid2: '#7E5246', light: 0.7, tint: 'rgba(255,150,90,0.08)',
  },
};

/** Shared SVG definitions: the brush filter, hatching and stipple patterns. Put once inside the scene <svg>. */
export const InkDefs: React.FC<{ seed?: number; rough?: number }> = ({ seed = 7, rough = 2.6 }) => (
  <defs>
    <filter id="ink-rough" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.032" numOctaves="2" seed={seed} result="n" />
      <feDisplacementMap in="SourceGraphic" in2="n" scale={rough} xChannelSelector="R" yChannelSelector="G" />
    </filter>
    <pattern id="hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
      <line x1="0" y1="0" x2="0" y2="9" stroke={INK.shadow} strokeWidth="2.1" strokeOpacity="0.75" />
    </pattern>
    <pattern id="hatch-fine" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
      <line x1="0" y1="0" x2="0" y2="6" stroke={INK.line} strokeWidth="1.2" strokeOpacity="0.55" />
    </pattern>
    <pattern id="cross" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
      <line x1="0" y1="0" x2="0" y2="10" stroke={INK.shadow} strokeWidth="1.8" strokeOpacity="0.7" />
      <line x1="0" y1="0" x2="10" y2="0" stroke={INK.shadow} strokeWidth="1.4" strokeOpacity="0.5" />
    </pattern>
    <pattern id="stipple" width="14" height="14" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="3" r="1.3" fill={INK.line} fillOpacity="0.55" />
      <circle cx="9" cy="6" r="1.1" fill={INK.line} fillOpacity="0.45" />
      <circle cx="5" cy="11" r="1.2" fill={INK.line} fillOpacity="0.5" />
      <circle cx="12" cy="12" r="0.9" fill={INK.line} fillOpacity="0.4" />
    </pattern>
    <pattern id="wood" width="40" height="12" patternUnits="userSpaceOnUse">
      <path d="M0 4 Q10 1 20 4 T40 4" stroke={INK.line} strokeOpacity="0.35" strokeWidth="1.4" fill="none" />
      <path d="M0 10 Q14 7 26 10 T40 9" stroke={INK.line} strokeOpacity="0.25" strokeWidth="1.1" fill="none" />
    </pattern>
  </defs>
);

/** Printed paper grain + vignette + the warm grade, drawn over the whole frame. */
export const PaperGrade: React.FC<{ w: number; h: number; sky: SkyLook; grain?: number; vignette?: number; warmth?: number; frame: number }> = ({
  w, h, sky, grain = 0.32, vignette = 0.5, warmth = 1, frame,
}) => (
  <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
    <defs>
      <filter id="grain">
        {/* the grain changes every 2 frames, like printed film, never every frame */}
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={Math.floor(frame / 2) % 50} />
        <feColorMatrix type="matrix" values="0 0 0 0 0.25  0 0 0 0 0.18  0 0 0 0 0.12  0 0 0 1.2 -0.35" />
      </filter>
      <radialGradient id="vig" cx="50%" cy="46%" r="72%">
        <stop offset="60%" stopColor="#000" stopOpacity="0" />
        <stop offset="100%" stopColor="#120A20" stopOpacity={vignette} />
      </radialGradient>
    </defs>
    <rect width={w} height={h} fill={sky.tint} style={{ mixBlendMode: 'multiply' }} opacity={warmth} />
    <rect width={w} height={h} filter="url(#grain)" opacity={grain} style={{ mixBlendMode: 'multiply' }} />
    <rect width={w} height={h} fill="url(#vig)" />
  </svg>
);

/** A deterministic random generator so drawings never change between renders. */
export const rng = (seed: number) => {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
};

export const STROKE = { stroke: INK.line, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
