export type PetalGlowIntensity = 'none' | 'light' | 'medium';

export interface RenderPetalGlowOptions {
  intensity: PetalGlowIntensity;
  resolvedTheme: 'light' | 'dark';
  seed?: number;
}

const GLOW_SCALE: Record<PetalGlowIntensity, number> = {
  none: 0,
  light: 0.68,
  medium: 1.15,
};

export function parsePetalGlowIntensity(
  attrValue: string | null,
  fallback: PetalGlowIntensity,
): PetalGlowIntensity {
  if (attrValue === 'none' || attrValue === 'light' || attrValue === 'medium') {
    return attrValue;
  }
  return fallback;
}

/**
 * Renders a restrained corner sakura blush wash inside `[data-petal-glow]` containers.
 * Keeps the central content region completely clear while adding a soft spring atmosphere
 * along the upper-right and lower-left rims.
 */
export function renderPetalGlowOverlay(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  dpr: number,
  options: RenderPetalGlowOptions,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const scale = GLOW_SCALE[options.intensity];
  if (scale <= 0) return;

  const isDark = options.resolvedTheme === 'dark';
  const primaryRgb = isDark ? '255, 216, 230' : '246, 184, 204';
  const secondaryRgb = isDark ? '245, 169, 196' : '252, 225, 234';
  const accentRgb = isDark ? '255, 232, 241' : '240, 160, 188';

  const baseAlpha = isDark ? 0.14 : 0.28;

  // Soft corner radial blossom washes focused tightly at opposing corners
  const washSpots = [
    {
      x: w + 8,
      y: -8,
      r: Math.min(180, Math.max(84, w * 0.32)),
      rgb: primaryRgb,
      a: baseAlpha * 1.15 * scale,
    },
    {
      x: w - 18,
      y: 12,
      r: Math.min(105, Math.max(52, w * 0.18)),
      rgb: secondaryRgb,
      a: baseAlpha * 0.72 * scale,
    },
    {
      x: -6,
      y: h + 6,
      r: Math.min(145, Math.max(68, w * 0.24)),
      rgb: primaryRgb,
      a: baseAlpha * 0.85 * scale,
    },
    {
      x: w + 4,
      y: h + 4,
      r: Math.min(90, Math.max(46, w * 0.16)),
      rgb: secondaryRgb,
      a: baseAlpha * 0.45 * scale,
    },
  ];

  for (const spot of washSpots) {
    const grad = ctx.createRadialGradient(spot.x, spot.y, 0, spot.x, spot.y, spot.r);
    grad.addColorStop(0, `rgba(${spot.rgb}, ${Math.min(0.42, spot.a)})`);
    grad.addColorStop(0.55, `rgba(${spot.rgb}, ${Math.min(0.2, spot.a * 0.42)})`);
    grad.addColorStop(1, `rgba(${spot.rgb}, 0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  let seed = options.seed ?? 3109;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Delicate translucent petal silhouettes tucked softly into the upper-right corner
  const cornerBlossoms = options.intensity === 'medium' ? 4 : 2;
  for (let i = 0; i < cornerBlossoms; i++) {
    const px = w - 10 - rand() * Math.min(64, w * 0.16);
    const py = 6 + rand() * Math.min(34, h * 0.34);
    const len = 5.5 + rand() * 4.5;
    const wid = len * (0.54 + rand() * 0.12);
    const angle = Math.PI * (0.55 + rand() * 0.45);
    const alpha = Math.min(0.24, (isDark ? 0.1 : 0.16) * scale * (0.65 + rand() * 0.5));

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(-len, 0);
    ctx.bezierCurveTo(-len * 0.35, -wid * 1.05, len * 0.45, -wid * 1.1, len, -wid * 0.26);
    ctx.quadraticCurveTo(len * 0.72, 0, len, wid * 0.26);
    ctx.bezierCurveTo(len * 0.45, wid * 1.1, -len * 0.35, wid * 1.05, -len, 0);
    ctx.closePath();
    ctx.fillStyle = `rgba(${accentRgb}, ${alpha})`;
    ctx.fill();
    ctx.restore();
  }

  // Subtle top-right & bottom-left blossom pollen shimmer
  const moteCount = Math.round(28 * scale);
  for (let i = 0; i < moteCount; i++) {
    const upperRight = rand() < 0.7;
    let mx: number;
    let my: number;
    let distFactor: number;

    if (upperRight) {
      const spanX = Math.min(130, w * 0.28);
      const spanY = Math.min(72, h * 0.55);
      const rx = rand() ** 2.1 * spanX;
      const ry = rand() ** 1.9 * spanY;
      mx = w - rx;
      my = ry;
      distFactor = (1 - rx / Math.max(1, spanX)) * (1 - ry / Math.max(1, spanY));
    } else {
      const spanX = Math.min(90, w * 0.2);
      const spanY = Math.min(54, h * 0.45);
      const lx = rand() ** 2.1 * spanX;
      const ly = rand() ** 2.0 * spanY;
      mx = lx;
      my = h - ly;
      distFactor = (1 - lx / Math.max(1, spanX)) * (1 - ly / Math.max(1, spanY));
    }

    const r = 0.65 + rand() * 1.1;
    const alpha = Math.min(0.32, (isDark ? 0.08 : 0.12) * (0.35 + distFactor) * scale);
    ctx.beginPath();
    ctx.arc(mx, my, r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${accentRgb}, ${alpha})`;
    ctx.fill();
  }
}
