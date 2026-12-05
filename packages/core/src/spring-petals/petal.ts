export interface PetalPaletteEntry {
  /** Base tone near the narrow petal stem. */
  base: string;
  /** Outer blush tone near the notched petal tip. */
  tip: string;
  /** Softer tone shown when the petal flips to its underside during 3D flutter. */
  underside: string;
  /** Delicate rim stroke for legibility against bright or dark surfaces. */
  stroke: string;
}

const LIGHT_PALETTE: readonly PetalPaletteEntry[] = [
  {
    base: '#EE9FB9',
    tip: '#FCE1EA',
    underside: '#F8CADB',
    stroke: 'rgba(214, 126, 156, 0.28)',
  },
  {
    base: '#F6B8CC',
    tip: '#FFF0F5',
    underside: '#FBD6E3',
    stroke: 'rgba(219, 138, 166, 0.24)',
  },
  {
    base: '#F2A9C2',
    tip: '#FCE1EA',
    underside: '#F7C4D6',
    stroke: 'rgba(208, 118, 149, 0.26)',
  },
];

const DARK_PALETTE: readonly PetalPaletteEntry[] = [
  {
    base: '#F5A9C4',
    tip: '#FFD8E6',
    underside: '#FBE3EC',
    stroke: 'rgba(255, 224, 236, 0.30)',
  },
  {
    base: '#F8BDD2',
    tip: '#FFEAF2',
    underside: '#FFDCE9',
    stroke: 'rgba(255, 234, 242, 0.26)',
  },
  {
    base: '#F09CB9',
    tip: '#FFD8E6',
    underside: '#F8C7D9',
    stroke: 'rgba(255, 214, 230, 0.28)',
  },
];

const LIGHT_FALLBACK: PetalPaletteEntry = {
  base: '#F6B8CC',
  tip: '#FFF0F5',
  underside: '#FBD6E3',
  stroke: 'rgba(219, 138, 166, 0.24)',
};

const DARK_FALLBACK: PetalPaletteEntry = {
  base: '#F5A9C4',
  tip: '#FFD8E6',
  underside: '#FBE3EC',
  stroke: 'rgba(255, 224, 236, 0.30)',
};

export function getPetalPalette(
  resolvedTheme: 'light' | 'dark',
  variant: number,
): PetalPaletteEntry {
  const list = resolvedTheme === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;
  const fallback = resolvedTheme === 'dark' ? DARK_FALLBACK : LIGHT_FALLBACK;
  const idx = Math.abs(Math.floor(variant)) % list.length;
  return list[idx] ?? fallback;
}

/**
 * Traces a delicate cherry blossom (sakura) petal path in local space:
 * tapered narrow base at (-len, 0), fuller shoulders, and subtle sakura V-notch at (+len, 0).
 */
export function traceSakuraPetalPath(
  ctx: CanvasRenderingContext2D,
  len: number,
  wid: number,
): void {
  ctx.beginPath();
  ctx.moveTo(-len, 0);
  ctx.bezierCurveTo(-len * 0.36, -wid * 1.04, len * 0.44, -wid * 1.12, len, -wid * 0.27);
  ctx.quadraticCurveTo(len * 0.72, 0, len, wid * 0.27);
  ctx.bezierCurveTo(len * 0.44, wid * 1.12, -len * 0.36, wid * 1.04, -len, 0);
  ctx.closePath();
}

export interface DrawDriftingPetalOptions {
  x: number;
  y: number;
  len: number;
  wid: number;
  yaw: number;
  pitch: number;
  roll: number;
  alpha: number;
  variant: number;
  resolvedTheme: 'light' | 'dark';
}

/**
 * Draws a drifting sakura petal with 3D-like pitch/roll foreshortening and
 * subtle front-to-underside shading transitions.
 */
export function drawDriftingPetal(
  ctx: CanvasRenderingContext2D,
  options: DrawDriftingPetalOptions,
): void {
  const { x, y, len, wid, yaw, pitch, roll, alpha, variant, resolvedTheme } = options;
  if (alpha <= 0.01) return;

  const palette = getPetalPalette(resolvedTheme, variant);
  const cosPitch = Math.cos(pitch);
  const showingUnderside = cosPitch < 0;
  // Clamp foreshortening so petals stay graceful rather than snapping into 0px lines
  const scaleY = 0.28 + Math.abs(cosPitch) * 0.72;
  const scaleX = 0.72 + Math.abs(Math.cos(roll)) * 0.28;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.translate(x, y);
  ctx.rotate(yaw);
  ctx.scale(scaleX, scaleY);

  traceSakuraPetalPath(ctx, len, wid);

  const grad = ctx.createLinearGradient(-len, 0, len, 0);
  if (showingUnderside) {
    grad.addColorStop(0, palette.underside);
    grad.addColorStop(1, palette.tip);
  } else {
    grad.addColorStop(0, palette.base);
    grad.addColorStop(0.62, palette.underside);
    grad.addColorStop(1, palette.tip);
  }
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = palette.stroke;
  ctx.lineWidth = 0.55;
  ctx.stroke();

  // Whisper-subtle central vein toward the base
  ctx.beginPath();
  ctx.moveTo(-len * 0.84, 0);
  ctx.lineTo(len * 0.24, 0);
  ctx.strokeStyle =
    resolvedTheme === 'dark' ? 'rgba(255, 240, 246, 0.22)' : 'rgba(218, 128, 158, 0.18)';
  ctx.lineWidth = 0.45;
  ctx.stroke();

  ctx.restore();
}

export interface DrawRestingPetalOptions {
  x: number;
  y: number;
  len: number;
  wid: number;
  /** Local border tangent angle in radians. */
  tangentAngle: number;
  /** Slight natural settle tilt offset in radians. */
  tiltOffset: number;
  /** +1 or -1 flip so petals face organically left or right along the border. */
  direction: 1 | -1;
  /** Gentle cup/foreshortening factor (0.45 .. 0.72). */
  flatness: number;
  alpha: number;
  variant: number;
  resolvedTheme: 'light' | 'dark';
}

/**
 * Draws a resting sakura petal nestled flush along a rounded element's top border.
 */
export function drawRestingPetal(
  ctx: CanvasRenderingContext2D,
  options: DrawRestingPetalOptions,
): void {
  const {
    x,
    y,
    len,
    wid,
    tangentAngle,
    tiltOffset,
    direction,
    flatness,
    alpha,
    variant,
    resolvedTheme,
  } = options;
  if (alpha <= 0.01) return;

  const palette = getPetalPalette(resolvedTheme, variant);
  const scaleY = Math.max(0.42, Math.min(0.74, flatness));

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.translate(x, y);
  ctx.rotate(tangentAngle + tiltOffset);
  // Lift slightly along the local surface normal so the petal bottom sits flush on the border
  ctx.translate(0, -wid * scaleY * 0.62);
  ctx.scale(direction, scaleY);

  traceSakuraPetalPath(ctx, len, wid);

  const grad = ctx.createLinearGradient(-len, 0, len, 0);
  grad.addColorStop(0, palette.base);
  grad.addColorStop(0.55, palette.underside);
  grad.addColorStop(1, palette.tip);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = palette.stroke;
  ctx.lineWidth = 0.55;
  ctx.stroke();

  ctx.restore();
}
