export type FrostIntensity = 'none' | 'light' | 'medium' | 'heavy';

export interface RenderFrostOptions {
  intensity: FrostIntensity;
  resolvedTheme: 'light' | 'dark';
  seed?: number;
}

const INTENSITY_SCALE: Record<FrostIntensity, number> = {
  none: 0,
  light: 0.52,
  medium: 0.95,
  heavy: 1.4,
};

export function parseFrostIntensity(
  attrValue: string | null,
  fallback: FrostIntensity,
): FrostIntensity {
  if (
    attrValue === 'none' ||
    attrValue === 'light' ||
    attrValue === 'medium' ||
    attrValue === 'heavy'
  ) {
    return attrValue;
  }
  return fallback;
}

export function renderFrostOverlay(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  dpr: number,
  options: RenderFrostOptions,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const scale = INTENSITY_SCALE[options.intensity];
  if (scale <= 0) return;

  const isDark = options.resolvedTheme === 'dark';
  const glowRgb = isDark ? '208, 232, 255' : '184, 216, 246';
  const branchRgb = isDark ? '220, 238, 255' : '124, 174, 224';
  const grainRgb = isDark ? '226, 242, 255' : '142, 189, 234';

  // Tight corner-focused frost haze (keeps center input/content crisp & clean)
  const glowSpots = [
    { x: w, y: 0, r: Math.min(150, w * 0.28), a: 0.34 * scale },
    { x: w, y: h, r: Math.min(130, w * 0.24), a: 0.26 * scale },
    { x: 0, y: h, r: Math.min(92, w * 0.18), a: 0.22 * scale },
    { x: 0, y: 0, r: Math.min(54, w * 0.12), a: 0.08 * scale },
  ];

  for (const spot of glowSpots) {
    const g = ctx.createRadialGradient(spot.x, spot.y, 0, spot.x, spot.y, spot.r);
    g.addColorStop(0, `rgba(${glowRgb}, ${Math.min(0.5, spot.a)})`);
    g.addColorStop(0.52, `rgba(${glowRgb}, ${Math.min(0.26, spot.a * 0.42)})`);
    g.addColorStop(1, `rgba(${glowRgb}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  let seed = options.seed ?? 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Delicate dendritic frost fern branches
  function drawCrystalBranch(
    x: number,
    y: number,
    angle: number,
    len: number,
    depth: number,
    alpha: number,
  ): void {
    if (depth <= 0 || len < 3.2 || !ctx) return;
    const x2 = x + Math.cos(angle) * len;
    const y2 = y + Math.sin(angle) * len;

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = `rgba(${branchRgb}, ${Math.min(0.62, alpha * scale)})`;
    ctx.lineWidth = Math.max(0.35, depth * 0.28);
    ctx.stroke();

    const subCount = 2 + (rand() > 0.35 ? 1 : 0);
    for (let i = 0; i < subCount; i++) {
      const t = 0.32 + (i / subCount) * 0.58;
      const bx = x + (x2 - x) * t;
      const by = y + (y2 - y) * t;
      const dir = i % 2 === 0 ? 1 : -1;
      const spread = 0.46 + rand() * 0.28;
      drawCrystalBranch(
        bx,
        by,
        angle + dir * spread,
        len * (0.4 + rand() * 0.18),
        depth - 1,
        alpha * 0.68,
      );
    }
  }

  // Top-right corner ice ferns
  const topRightCount = Math.round(13 * scale);
  for (let i = 0; i < topRightCount; i++) {
    const startX = w - rand() * Math.min(125, w * 0.28);
    const startY = rand() * 5;
    const angle = Math.PI * (0.42 + rand() * 0.34);
    drawCrystalBranch(startX, startY, angle, 15 + rand() * 24, 3, 0.25 + rand() * 0.14);
  }

  // Right rim shorter dendritic needles
  const rightRimCount = Math.round(11 * scale);
  for (let i = 0; i < rightRimCount; i++) {
    const startX = w - 1;
    const startY = rand() * h;
    const angle = Math.PI + (rand() - 0.5) * 0.85;
    drawCrystalBranch(startX, startY, angle, 13 + rand() * 24, 3, 0.24 + rand() * 0.14);
  }

  // Bottom-left subtle corner frost
  const bottomLeftCount = Math.round(6 * scale);
  for (let i = 0; i < bottomLeftCount; i++) {
    const startX = rand() * Math.min(42, w * 0.15);
    const startY = h - 1;
    const angle = -Math.PI * (0.26 + rand() * 0.34);
    drawCrystalBranch(startX, startY, angle, 12 + rand() * 19, 3, 0.2 + rand() * 0.11);
  }

  // Fine frosted crystal speckle along corners
  const grainCount = Math.round(360 * scale);
  for (let i = 0; i < grainCount; i++) {
    let px: number;
    let py: number;
    let distFactor: number;

    if (rand() < 0.78) {
      const span = Math.min(155, w * 0.32);
      const rx = rand() ** 2.4 * span;
      px = w - rx;
      py = rand() * h;
      distFactor = 1 - rx / Math.max(1, span);
    } else {
      const spanX = Math.min(82, w * 0.2);
      const spanY = Math.min(54, h * 0.55);
      const lx = rand() ** 2.2 * spanX;
      const ly = rand() ** 2.0 * spanY;
      px = lx;
      py = h - ly;
      distFactor = (1 - lx / Math.max(1, spanX)) * (1 - ly / Math.max(1, spanY));
    }

    const r = 0.4 + rand() * 0.85;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${grainRgb}, ${Math.min(0.55, (0.08 + distFactor * 0.28) * scale)})`;
    ctx.fill();
  }
}
