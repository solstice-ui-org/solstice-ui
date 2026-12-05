export interface PileRect {
  left: number;
  top: number;
  width: number;
}

export interface DrawPileOptions {
  sampleStep: number;
  maxHeight: number;
  cornerInset: number;
  resolvedTheme: 'light' | 'dark';
}

export function createHeightfield(
  width: number,
  sampleStep: number,
  maxHeight: number,
  seedInitial: boolean,
): Float32Array {
  const cols = Math.max(8, Math.ceil(width / sampleStep) + 1);
  const heights = new Float32Array(cols);

  if (seedInitial && maxHeight > 0) {
    const baseRatio = Math.min(1, maxHeight / 9.5);
    for (let i = 0; i < cols; i++) {
      const t = i / (cols - 1);
      const wave =
        Math.sin(t * 26) * 0.9 + Math.sin(t * 63 + 1.3) * 0.55 + Math.cos(t * 115 + 0.4) * 0.3;
      heights[i] = Math.min(maxHeight, Math.max(1.1 * baseRatio, (3.1 + wave) * baseRatio));
    }
    smoothHeightfield(heights, 3);
  }

  return heights;
}

export function smoothHeightfield(heights: Float32Array, iterations = 1): void {
  const n = heights.length;
  for (let iter = 0; iter < iterations; iter++) {
    for (let i = 1; i < n - 1; i++) {
      const prev = heights[i - 1] ?? 0;
      const curr = heights[i] ?? 0;
      const next = heights[i + 1] ?? 0;
      heights[i] = prev * 0.22 + curr * 0.56 + next * 0.22;
    }
  }
}

export function depositSnowAt(
  heights: Float32Array,
  localX: number,
  radius: number,
  sampleStep: number,
  maxHeight: number,
): void {
  if (maxHeight <= 0 || heights.length < 3) return;
  const centerIdx = Math.round(localX / sampleStep);
  const spread = 5;
  const amount = 0.28 + radius * 0.22;

  for (let offset = -spread; offset <= spread; offset++) {
    const idx = centerIdx + offset;
    if (idx >= 0 && idx < heights.length) {
      const weight = Math.exp(-(offset * offset) / (2 * 2.1 * 2.1));
      const curr = heights[idx] ?? 0;
      heights[idx] = Math.min(maxHeight, curr + amount * weight);
    }
  }

  const start = Math.max(1, centerIdx - spread - 1);
  const end = Math.min(heights.length - 2, centerIdx + spread + 1);
  for (let i = start; i <= end; i++) {
    const prev = heights[i - 1] ?? 0;
    const curr = heights[i] ?? 0;
    const next = heights[i + 1] ?? 0;
    heights[i] = prev * 0.2 + curr * 0.6 + next * 0.2;
  }
}

export function resampleHeightfield(prev: Float32Array, nextCols: number): Float32Array {
  const cols = Math.max(8, nextCols);
  if (prev.length === cols) return prev;
  const next = new Float32Array(cols);
  if (prev.length === 0) return next;

  for (let i = 0; i < cols; i++) {
    const srcIdx = Math.min(prev.length - 1, Math.round((i / (cols - 1)) * (prev.length - 1)));
    next[i] = prev[srcIdx] ?? 0;
  }
  return next;
}

export function edgeTaper(localX: number, width: number, cornerInset: number): number {
  if (width <= 8) return 0;
  const inset = Math.max(1, Math.min(cornerInset, width * 0.25));
  const leftRatio = Math.min(1, Math.max(0, (localX - 4) / inset));
  const rightRatio = Math.min(1, Math.max(0, (width - 4 - localX) / inset));
  const r = Math.min(leftRatio, rightRatio);
  return r * r * (3 - 2 * r);
}

export function drawSnowPile(
  ctx: CanvasRenderingContext2D,
  rect: PileRect,
  heights: Float32Array,
  options: DrawPileOptions,
): void {
  const n = heights.length;
  if (n < 2 || options.maxHeight <= 0 || rect.width < 16) return;

  const baseY = rect.top + 1.5;
  const { left, width } = rect;
  const { sampleStep, maxHeight, cornerInset, resolvedTheme } = options;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(left + 4, baseY);

  for (let i = 0; i < n; i++) {
    const localX = Math.min(width, i * sampleStep);
    const h = (heights[i] ?? 0) * edgeTaper(localX, width, cornerInset);
    const x = left + localX;
    const y = baseY - h;

    if (i === 0) {
      ctx.lineTo(x, y);
    } else {
      const prevLocalX = (i - 1) * sampleStep;
      const prevH = (heights[i - 1] ?? 0) * edgeTaper(prevLocalX, width, cornerInset);
      const midX = left + (prevLocalX + localX) * 0.5;
      const midY = baseY - (prevH + h) * 0.5;
      ctx.quadraticCurveTo(left + prevLocalX, baseY - prevH, midX, midY);
    }
  }

  ctx.lineTo(left + width - 4, baseY);
  ctx.closePath();

  const grad = ctx.createLinearGradient(0, baseY - maxHeight, 0, baseY + 2);
  if (resolvedTheme === 'dark') {
    grad.addColorStop(0, 'rgba(232, 244, 255, 0.90)');
    grad.addColorStop(0.55, 'rgba(206, 228, 252, 0.72)');
    grad.addColorStop(1, 'rgba(182, 212, 246, 0.25)');
  } else {
    grad.addColorStop(0, 'rgba(176, 210, 246, 0.88)');
    grad.addColorStop(0.55, 'rgba(202, 227, 252, 0.78)');
    grad.addColorStop(1, 'rgba(224, 240, 255, 0.42)');
  }
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle =
    resolvedTheme === 'dark' ? 'rgba(244, 250, 255, 0.48)' : 'rgba(138, 186, 236, 0.46)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}
