export type FrostIntensity = 'none' | 'light' | 'medium' | 'heavy';

export interface RenderFrostOptions {
  intensity: FrostIntensity;
  resolvedTheme: 'light' | 'dark';
  seed?: number;
}

const INTENSITY_SCALE: Record<FrostIntensity, number> = {
  none: 0,
  light: 0.55,
  medium: 1.0,
  heavy: 1.45,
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
  const glowRgb = isDark ? '205, 228, 255' : '180, 212, 245';
  const branchRgb = isDark ? '218, 236, 255' : '126, 174, 224';
  const grainRgb = isDark ? '224, 240, 255' : '142, 188, 232';

  const glowSpots = [
    { x: w, y: 0, r: 165, a: 0.32 * scale },
    { x: w, y: h, r: 155, a: 0.28 * scale },
    { x: w * 0.86, y: h * 0.5, r: 140, a: 0.14 * scale },
    { x: 0, y: h, r: 105, a: 0.22 * scale },
    { x: 0, y: 0, r: 65, a: 0.09 * scale },
  ];

  for (const spot of glowSpots) {
    const g = ctx.createRadialGradient(spot.x, spot.y, 0, spot.x, spot.y, spot.r);
    g.addColorStop(0, `rgba(${glowRgb}, ${Math.min(0.55, spot.a)})`);
    g.addColorStop(0.5, `rgba(${glowRgb}, ${Math.min(0.32, spot.a * 0.45)})`);
    g.addColorStop(1, `rgba(${glowRgb}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  let seed = options.seed ?? 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  function drawCrystalBranch(
    x: number,
    y: number,
    angle: number,
    len: number,
    depth: number,
    alpha: number,
  ): void {
    if (depth <= 0 || len < 4 || !ctx) return;
    const x2 = x + Math.cos(angle) * len;
    const y2 = y + Math.sin(angle) * len;

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = `rgba(${branchRgb}, ${Math.min(0.75, alpha * scale)})`;
    ctx.lineWidth = Math.max(0.45, depth * 0.36);
    ctx.stroke();

    const subCount = 2 + (rand() > 0.45 ? 1 : 0);
    for (let i = 0; i < subCount; i++) {
      const t = 0.35 + (i / subCount) * 0.55;
      const bx = x + (x2 - x) * t;
      const by = y + (y2 - y) * t;
      const dir = i % 2 === 0 ? 1 : -1;
      const spread = 0.42 + rand() * 0.32;
      drawCrystalBranch(
        bx,
        by,
        angle + dir * spread,
        len * (0.42 + rand() * 0.2),
        depth - 1,
        alpha * 0.72,
      );
    }
  }

  const topBranches = Math.round(14 * scale);
  for (let i = 0; i < topBranches; i++) {
    const startX = w - rand() * Math.min(145, w * 0.35);
    const startY = rand() * 10;
    const angle = Math.PI * (0.38 + rand() * 0.35);
    drawCrystalBranch(startX, startY, angle, 20 + rand() * 32, 3, 0.26 + rand() * 0.14);
  }

  const rightBranches = Math.round(10 * scale);
  for (let i = 0; i < rightBranches; i++) {
    const startX = w - 2;
    const startY = rand() * h;
    const angle = Math.PI + (rand() - 0.5) * 0.9;
    drawCrystalBranch(startX, startY, angle, 18 + rand() * 30, 3, 0.24 + rand() * 0.14);
  }

  const bottomLeftBranches = Math.round(6 * scale);
  for (let i = 0; i < bottomLeftBranches; i++) {
    const startX = rand() * Math.min(54, w * 0.2);
    const startY = h - 2;
    const angle = -Math.PI * (0.25 + rand() * 0.35);
    drawCrystalBranch(startX, startY, angle, 16 + rand() * 24, 3, 0.2 + rand() * 0.12);
  }

  const grainCount = Math.round(380 * scale);
  for (let i = 0; i < grainCount; i++) {
    let px: number;
    let py: number;
    let distFactor: number;

    if (rand() < 0.76) {
      const span = Math.min(185, w * 0.42);
      const rx = rand() ** 2.2 * span;
      px = w - rx;
      py = rand() * h;
      distFactor = 1 - rx / Math.max(1, span);
    } else {
      const spanX = Math.min(95, w * 0.25);
      const spanY = Math.min(65, h * 0.65);
      const lx = rand() ** 2.1 * spanX;
      const ly = rand() ** 1.8 * spanY;
      px = lx;
      py = h - ly;
      distFactor = (1 - lx / Math.max(1, spanX)) * (1 - ly / Math.max(1, spanY));
    }

    const r = 0.5 + rand() * 1.1;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${grainRgb}, ${Math.min(0.65, (0.1 + distFactor * 0.3) * scale)})`;
    ctx.fill();
  }
}
