export type LeafSpecies = 'ginkgo' | 'maple' | 'birch';

export interface LeafColorSwatch {
  fill: string;
  underside: string;
  vein: string;
  edge: string;
}

/**
 * Editorial autumn palette calibrated for clear legibility on both
 * alpine light surfaces (#FFFFFF / #F7F9FC) and polar twilight dark surfaces (#0D1520 / #131E2E).
 * Primary hues: warm amber (#D9822B), burnt sienna (#C95B3C), muted ginkgo gold (#DFA837), russet (#B86B43).
 */
export const AUTUMN_PALETTE: Record<'light' | 'dark', readonly LeafColorSwatch[]> = {
  light: [
    {
      fill: '#D9822B',
      underside: '#C06E20',
      vein: 'rgba(116, 58, 16, 0.42)',
      edge: 'rgba(136, 70, 18, 0.28)',
    },
    {
      fill: '#C95B3C',
      underside: '#AD482C',
      vein: 'rgba(104, 34, 18, 0.4)',
      edge: 'rgba(128, 44, 24, 0.26)',
    },
    {
      fill: '#DFA837',
      underside: '#C59024',
      vein: 'rgba(122, 80, 14, 0.44)',
      edge: 'rgba(148, 96, 18, 0.34)',
    },
    {
      fill: '#B86B43',
      underside: '#9C5733',
      vein: 'rgba(92, 46, 22, 0.4)',
      edge: 'rgba(112, 56, 28, 0.26)',
    },
  ],
  dark: [
    {
      fill: '#D9822B',
      underside: '#B86A22',
      vein: 'rgba(255, 228, 184, 0.38)',
      edge: 'rgba(255, 214, 156, 0.22)',
    },
    {
      fill: '#C95B3C',
      underside: '#A94930',
      vein: 'rgba(255, 212, 194, 0.36)',
      edge: 'rgba(255, 190, 168, 0.22)',
    },
    {
      fill: '#DFA837',
      underside: '#BF8D28',
      vein: 'rgba(255, 240, 198, 0.42)',
      edge: 'rgba(255, 232, 174, 0.25)',
    },
    {
      fill: '#B86B43',
      underside: '#995735',
      vein: 'rgba(252, 216, 190, 0.36)',
      edge: 'rgba(246, 200, 168, 0.22)',
    },
  ],
};

/**
 * Species-specific vertical lift factor so a horizontally resting leaf's bottom edge
 * kisses `y = 0` flush along the card top border.
 */
const REST_LIFT_FACTOR: Record<LeafSpecies, number> = {
  ginkgo: 0.5,
  maple: 0.5,
  birch: 0.4,
};

function traceGinkgoPath(ctx: CanvasRenderingContext2D, s: number): void {
  ctx.beginPath();
  // Bi-lobed ginkgo fan with delicate central cleft
  ctx.moveTo(0, 0.26 * s);
  ctx.bezierCurveTo(-0.34 * s, 0.14 * s, -0.62 * s, -0.08 * s, -0.68 * s, -0.36 * s);
  ctx.bezierCurveTo(-0.72 * s, -0.6 * s, -0.46 * s, -0.82 * s, -0.14 * s, -0.72 * s);
  ctx.quadraticCurveTo(-0.04 * s, -0.68 * s, 0, -0.46 * s);
  ctx.quadraticCurveTo(0.04 * s, -0.68 * s, 0.14 * s, -0.72 * s);
  ctx.bezierCurveTo(0.46 * s, -0.82 * s, 0.72 * s, -0.6 * s, 0.68 * s, -0.36 * s);
  ctx.bezierCurveTo(0.62 * s, -0.08 * s, 0.34 * s, 0.14 * s, 0, 0.26 * s);
  ctx.closePath();
}

function strokeGinkgoVeins(ctx: CanvasRenderingContext2D, s: number): void {
  ctx.beginPath();
  // Slender petiole stem
  ctx.moveTo(0, 0.72 * s);
  ctx.quadraticCurveTo(-0.04 * s, 0.48 * s, 0, 0.24 * s);
  // Three radiating fan veins
  ctx.moveTo(0, 0.24 * s);
  ctx.quadraticCurveTo(-0.18 * s, -0.1 * s, -0.34 * s, -0.48 * s);
  ctx.moveTo(0, 0.24 * s);
  ctx.lineTo(0, -0.36 * s);
  ctx.moveTo(0, 0.24 * s);
  ctx.quadraticCurveTo(0.18 * s, -0.1 * s, 0.34 * s, -0.48 * s);
  ctx.stroke();
}

function traceMaplePath(ctx: CanvasRenderingContext2D, s: number): void {
  ctx.beginPath();
  // Minimalist five-point maple silhouette with refined smooth lobes
  ctx.moveTo(0, 0.3 * s);
  // Left basal shoulder
  ctx.quadraticCurveTo(-0.22 * s, 0.38 * s, -0.34 * s, 0.3 * s);
  ctx.quadraticCurveTo(-0.24 * s, 0.18 * s, -0.26 * s, 0.12 * s);
  // Left primary lobe
  ctx.quadraticCurveTo(-0.56 * s, 0.14 * s, -0.72 * s, -0.04 * s);
  ctx.quadraticCurveTo(-0.48 * s, -0.16 * s, -0.32 * s, -0.18 * s);
  // Tall center lobe
  ctx.quadraticCurveTo(-0.3 * s, -0.52 * s, 0, -0.84 * s);
  ctx.quadraticCurveTo(0.3 * s, -0.52 * s, 0.32 * s, -0.18 * s);
  // Right primary lobe
  ctx.quadraticCurveTo(0.48 * s, -0.16 * s, 0.72 * s, -0.04 * s);
  ctx.quadraticCurveTo(0.56 * s, 0.14 * s, 0.26 * s, 0.12 * s);
  // Right basal shoulder
  ctx.quadraticCurveTo(0.24 * s, 0.18 * s, 0.34 * s, 0.3 * s);
  ctx.quadraticCurveTo(0.22 * s, 0.38 * s, 0, 0.3 * s);
  ctx.closePath();
}

function strokeMapleVeins(ctx: CanvasRenderingContext2D, s: number): void {
  ctx.beginPath();
  // Stem and central midrib
  ctx.moveTo(0, 0.76 * s);
  ctx.lineTo(0, -0.58 * s);
  // Two subtle lateral lobe veins
  ctx.moveTo(0, 0.1 * s);
  ctx.lineTo(-0.46 * s, -0.04 * s);
  ctx.moveTo(0, 0.1 * s);
  ctx.lineTo(0.46 * s, -0.04 * s);
  ctx.stroke();
}

function traceBirchPath(ctx: CanvasRenderingContext2D, s: number): void {
  ctx.beginPath();
  // Refined elongated birch/teardrop leaf silhouette
  ctx.moveTo(0, 0.42 * s);
  ctx.bezierCurveTo(-0.48 * s, 0.24 * s, -0.46 * s, -0.32 * s, 0, -0.82 * s);
  ctx.bezierCurveTo(0.46 * s, -0.32 * s, 0.48 * s, 0.24 * s, 0, 0.42 * s);
  ctx.closePath();
}

function strokeBirchVeins(ctx: CanvasRenderingContext2D, s: number): void {
  ctx.beginPath();
  ctx.moveTo(0, 0.76 * s);
  ctx.lineTo(0, -0.62 * s);
  ctx.moveTo(0, 0.08 * s);
  ctx.lineTo(-0.22 * s, -0.1 * s);
  ctx.moveTo(0, -0.12 * s);
  ctx.lineTo(0.2 * s, -0.3 * s);
  ctx.stroke();
}

function drawLeafGeometry(
  ctx: CanvasRenderingContext2D,
  species: LeafSpecies,
  size: number,
  swatch: LeafColorSwatch,
  showingUnderside: boolean,
): void {
  if (species === 'ginkgo') {
    traceGinkgoPath(ctx, size);
  } else if (species === 'maple') {
    traceMaplePath(ctx, size);
  } else {
    traceBirchPath(ctx, size);
  }

  ctx.fillStyle = showingUnderside ? swatch.underside : swatch.fill;
  ctx.fill();

  ctx.strokeStyle = swatch.edge;
  ctx.lineWidth = Math.max(0.55, size * 0.048);
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.strokeStyle = swatch.vein;
  ctx.lineWidth = Math.max(0.6, size * 0.056);
  ctx.lineCap = 'round';
  if (species === 'ginkgo') {
    strokeGinkgoVeins(ctx, size);
  } else if (species === 'maple') {
    strokeMapleVeins(ctx, size);
  } else {
    strokeBirchVeins(ctx, size);
  }
}

export interface DrawFallingLeafOptions {
  x: number;
  y: number;
  size: number;
  species: LeafSpecies;
  colorIdx: number;
  rotation: number;
  pitchCos: number;
  alpha: number;
  resolvedTheme: 'light' | 'dark';
}

export function drawFallingLeaf(ctx: CanvasRenderingContext2D, opts: DrawFallingLeafOptions): void {
  const palette = AUTUMN_PALETTE[opts.resolvedTheme];
  const swatch = palette[opts.colorIdx % palette.length] ?? palette[0];
  if (!swatch) return;

  const showingUnderside = opts.pitchCos < 0;
  // Clamp foreshortening away from 0 so fluttering leaves stay crisp at edge-on angles
  const squashY = Math.max(0.28, Math.abs(opts.pitchCos)) * (showingUnderside ? -1 : 1);

  ctx.save();
  ctx.globalAlpha = opts.alpha;
  ctx.translate(opts.x, opts.y);
  ctx.rotate(opts.rotation);
  ctx.scale(1, squashY);
  drawLeafGeometry(ctx, opts.species, opts.size, swatch, showingUnderside);
  ctx.restore();
}

export interface DrawRestingLeafOptions {
  x: number;
  y: number;
  size: number;
  species: LeafSpecies;
  colorIdx: number;
  tangentAngle: number;
  flipX: 1 | -1;
  squashY: number;
  alpha: number;
  resolvedTheme: 'light' | 'dark';
  /** Extra airborne lift (px) when rustling off the ledge; suppresses contact shadow. */
  liftDistance?: number;
}

export function drawRestingLeaf(ctx: CanvasRenderingContext2D, opts: DrawRestingLeafOptions): void {
  const palette = AUTUMN_PALETTE[opts.resolvedTheme];
  const swatch = palette[opts.colorIdx % palette.length] ?? palette[0];
  if (!swatch) return;

  const lift = opts.liftDistance ?? 0;
  const shadowStrength = Math.max(0, 1 - lift / 12);

  ctx.save();
  ctx.globalAlpha = opts.alpha;
  ctx.translate(opts.x, opts.y);
  ctx.rotate(opts.tangentAngle);

  // Subtle grounded contact shadow along the border line
  if (shadowStrength > 0.05) {
    ctx.save();
    ctx.globalAlpha = opts.alpha * shadowStrength * (opts.resolvedTheme === 'dark' ? 0.32 : 0.14);
    ctx.fillStyle = opts.resolvedTheme === 'dark' ? '#04080F' : '#2C2218';
    ctx.beginPath();
    ctx.ellipse(0, 0.35, opts.size * 0.62, 1.35, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Seat leaf lengthwise along the border with natural oblique perspective
  const liftOffset = REST_LIFT_FACTOR[opts.species] * opts.size * opts.squashY;
  ctx.translate(0, -liftOffset);
  ctx.scale(opts.flipX, opts.squashY);
  // Orient leaf lengthwise along the border with a gentle natural 10-deg crown poise
  ctx.rotate(Math.PI * 0.5 - 0.17);
  drawLeafGeometry(ctx, opts.species, opts.size, swatch, false);
  ctx.restore();
}

/**
 * Selects a harmonized color index biased subtly toward natural species hues
 * (ginkgo favors gold/amber, maple favors sienna/amber, birch spans the full warm palette).
 */
export function pickColorIndexForSpecies(species: LeafSpecies, rand: number): number {
  const r = Math.max(0, Math.min(0.9999, rand));
  if (species === 'ginkgo') {
    if (r < 0.58) return 2; // #DFA837 ginkgo gold
    if (r < 0.88) return 0; // #D9822B warm amber
    return 3; // #B86B43 russet
  }
  if (species === 'maple') {
    if (r < 0.52) return 1; // #C95B3C burnt sienna
    if (r < 0.82) return 0; // #D9822B warm amber
    return 3; // #B86B43 russet
  }
  if (r < 0.34) return 0;
  if (r < 0.62) return 3;
  if (r < 0.84) return 2;
  return 1;
}

export function pickSpecies(rand: number): LeafSpecies {
  const r = Math.max(0, Math.min(0.9999, rand));
  if (r < 0.42) return 'ginkgo';
  if (r < 0.74) return 'maple';
  return 'birch';
}
