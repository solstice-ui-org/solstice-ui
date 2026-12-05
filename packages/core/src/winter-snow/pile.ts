export interface PileRect {
  left: number;
  top: number;
  width: number;
  /** Computed CSS border-top-left-radius in px. */
  radiusLeft: number;
  /** Computed CSS border-top-right-radius in px. */
  radiusRight: number;
}

export interface DrawPileOptions {
  sampleStep: number;
  maxHeight: number;
  resolvedTheme: 'light' | 'dark';
  seed?: number;
}

/**
 * Computes how many pixels the circular top border of a rounded rectangle drops
 * below `rect.top` at horizontal offset `localX` (0 .. width).
 */
export function borderArcDrop(
  localX: number,
  width: number,
  radiusLeft: number,
  radiusRight: number,
): number {
  const maxR = Math.max(0, width * 0.5);
  const rL = Math.max(0, Math.min(radiusLeft, maxR));
  const rR = Math.max(0, Math.min(radiusRight, maxR));

  if (rL > 0 && localX < rL) {
    const dx = rL - Math.max(0, localX);
    return rL - Math.sqrt(Math.max(0, rL * rL - dx * dx));
  }
  if (rR > 0 && localX > width - rR) {
    const dx = Math.min(width, localX) - (width - rR);
    return rR - Math.sqrt(Math.max(0, rR * rR - dx * dx));
  }
  return 0;
}

/**
 * Physical retention factor (0..1) along the top edge based on surface slope.
 * On the flat top edge snow sticks freely (1.0). Along a rounded corner the
 * tangent steepens rapidly: once the slope approaches snow's angle of repose
 * (~45–55 deg), flakes slide off and drift thickness pinches cleanly to zero
 * right on the curved border itself (never floating in mid-air).
 */
export function shoulderRetention(
  localX: number,
  width: number,
  radiusLeft: number,
  radiusRight: number,
): number {
  if (width <= 8) return 0;
  const maxR = width * 0.5;
  const rL = Math.max(0, Math.min(radiusLeft, maxR));
  const rR = Math.max(0, Math.min(radiusRight, maxR));

  // Left curved shoulder
  if (rL > 2 && localX < rL) {
    // Fraction from outer vertical edge (0) to flat-top tangent point (1)
    const u = Math.max(0, localX / rL);
    // Below ~18% of radius the border is nearly vertical (>60°); snow sheds off
    const t = Math.max(0, Math.min(1, (u - 0.16) / 0.84));
    return t * t * (3 - 2 * t);
  }

  // Right curved shoulder
  if (rR > 2 && localX > width - rR) {
    const distFromRight = width - localX;
    const u = Math.max(0, distFromRight / rR);
    const t = Math.max(0, Math.min(1, (u - 0.16) / 0.84));
    return t * t * (3 - 2 * t);
  }

  // Sharp corners (border-radius ~ 0): tiny natural 5px taper at very tips
  const edgeDist = Math.min(localX, width - localX);
  if (edgeDist < 6) {
    const t = Math.max(0, edgeDist / 6);
    return t * t * (3 - 2 * t);
  }

  return 1;
}

/**
 * Deterministic spatial capacity modulation (0.52 .. 1.0) so accumulated snow
 * settles into natural wind-sculpted dunes instead of flattening into a ruler-straight bar.
 */
export function columnCapacityFactor(i: number, totalCols: number, seed = 1337): number {
  const u = totalCols > 1 ? i / (totalCols - 1) : 0.5;
  const phaseA = (seed % 97) * 0.13;
  const phaseB = (seed % 53) * 0.27;
  const dune =
    0.76 +
    Math.sin(u * Math.PI * 5.2 + phaseA) * 0.11 +
    Math.cos(u * Math.PI * 11.7 + phaseB) * 0.075 +
    Math.sin(u * Math.PI * 23.4 + phaseA * 1.7) * 0.045 +
    Math.cos(u * Math.PI * 47.0 + phaseB * 0.9) * 0.025;
  return Math.max(0.45, Math.min(1.04, dune));
}

export function createHeightfield(
  width: number,
  sampleStep: number,
  maxHeight: number,
  seedInitial: boolean,
  seed = 1337,
): Float32Array {
  const cols = Math.max(10, Math.ceil(width / sampleStep) + 1);
  const heights = new Float32Array(cols);

  if (seedInitial && maxHeight > 0) {
    const phase = (seed % 71) * 0.19;
    for (let i = 0; i < cols; i++) {
      const u = i / (cols - 1);
      const cap = maxHeight * columnCapacityFactor(i, cols, seed);
      const micro =
        Math.sin(u * 42 + phase) * 0.55 +
        Math.cos(u * 97 + phase * 1.3) * 0.32 +
        Math.sin(u * 185 + phase * 0.7) * 0.18;
      // Seed at ~38% of local natural drift capacity with gentle organic undulations
      const initial = cap * 0.38 + micro * Math.min(1, maxHeight / 8);
      heights[i] = Math.max(0.6, Math.min(cap * 0.65, initial));
    }
    avalancheRelax(heights, 0.55, 2);
  }

  return heights;
}

/**
 * Cellular sandpile avalanche relaxation (angle of repose).
 * Snow slides downhill only where adjacent columns exceed `maxSlope`, preserving
 * crisp organic micro-ridges instead of blurring everything flat.
 */
export function avalancheRelax(heights: Float32Array, maxSlope = 0.58, iterations = 2): void {
  const n = heights.length;
  if (n < 3) return;

  for (let iter = 0; iter < iterations; iter++) {
    for (let i = 1; i < n - 1; i++) {
      const curr = heights[i] ?? 0;
      const left = heights[i - 1] ?? 0;
      const right = heights[i + 1] ?? 0;

      const diffL = curr - left;
      if (diffL > maxSlope) {
        const transfer = (diffL - maxSlope) * 0.42;
        heights[i] = (heights[i] ?? 0) - transfer;
        heights[i - 1] = left + transfer;
      }

      const updatedCurr = heights[i] ?? 0;
      const diffR = updatedCurr - right;
      if (diffR > maxSlope) {
        const transfer = (diffR - maxSlope) * 0.42;
        heights[i] = updatedCurr - transfer;
        heights[i + 1] = right + transfer;
      }
    }
  }
}

export function smoothHeightfield(heights: Float32Array, iterations = 1): void {
  avalancheRelax(heights, 0.55, iterations);
}

export function depositSnowAt(
  heights: Float32Array,
  localX: number,
  radius: number,
  sampleStep: number,
  maxHeight: number,
  seed = 1337,
): void {
  if (maxHeight <= 0 || heights.length < 3) return;
  const centerIdx = Math.round(localX / sampleStep);
  const spread = 4;
  // Smaller, finer deposition per flake for realistic granular growth
  const amount = 0.16 + radius * 0.14;

  for (let offset = -spread; offset <= spread; offset++) {
    const idx = centerIdx + offset;
    if (idx >= 0 && idx < heights.length) {
      const weight = Math.exp(-(offset * offset) / (2 * 1.65 * 1.65));
      const cap = maxHeight * columnCapacityFactor(idx, heights.length, seed);
      const curr = heights[idx] ?? 0;
      if (curr < cap) {
        // Soft asymptotic approach to local dune cap so peaks stay rounded & natural
        const headroom = Math.max(0.08, (cap - curr) / Math.max(1, cap));
        heights[idx] = Math.min(cap, curr + amount * weight * (0.35 + 0.65 * headroom));
      }
    }
  }

  // Local angle-of-repose avalanche cascade
  const start = Math.max(1, centerIdx - spread - 2);
  const end = Math.min(heights.length - 2, centerIdx + spread + 2);
  const maxSlope = 0.55;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = start; i <= end; i++) {
      const curr = heights[i] ?? 0;
      const left = heights[i - 1] ?? 0;
      const right = heights[i + 1] ?? 0;
      if (curr - left > maxSlope) {
        const t = (curr - left - maxSlope) * 0.4;
        heights[i] = curr - t;
        heights[i - 1] = left + t;
      }
      const c2 = heights[i] ?? 0;
      if (c2 - right > maxSlope) {
        const t = (c2 - right - maxSlope) * 0.4;
        heights[i] = c2 - t;
        heights[i + 1] = right + t;
      }
    }
  }
}

export function resampleHeightfield(prev: Float32Array, nextCols: number): Float32Array {
  const cols = Math.max(10, nextCols);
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
  return shoulderRetention(localX, width, cornerInset, cornerInset);
}

/**
 * Draws the snowdrift flush against the element's true rounded top border:
 * - Upper contour = borderSurfaceY(x) - retainedHeight(x) + crisp powdery micro-texture
 * - Lower contour = exact borderSurfaceY(x) following the circular corner arcs back
 * - Highlight stroke is drawn ONLY on the top snow crest so the bottom fuses cleanly onto the border.
 */
export function drawSnowPile(
  ctx: CanvasRenderingContext2D,
  rect: PileRect,
  heights: Float32Array,
  options: DrawPileOptions,
): void {
  const n = heights.length;
  if (n < 3 || options.maxHeight <= 0 || rect.width < 16) return;

  const { left, top, width, radiusLeft, radiusRight } = rect;
  const { sampleStep, maxHeight, resolvedTheme, seed = 1337 } = options;

  // Trim outer vertical-wall zone where retention is 0 so path starts/ends cleanly on the arc
  const startX = Math.min(width * 0.2, Math.max(0, radiusLeft * 0.16));
  const endX = Math.max(width * 0.8, width - Math.max(0, radiusRight * 0.16));
  const startIdx = Math.max(0, Math.floor(startX / sampleStep));
  const endIdx = Math.min(n - 1, Math.ceil(endX / sampleStep));
  if (endIdx - startIdx < 2) return;

  const topPoints: Array<{ x: number; y: number }> = [];
  const bottomPoints: Array<{ x: number; y: number }> = [];

  for (let i = startIdx; i <= endIdx; i++) {
    const localX = Math.min(width, i * sampleStep);
    const arcDrop = borderArcDrop(localX, width, radiusLeft, radiusRight);
    const retention = shoulderRetention(localX, width, radiusLeft, radiusRight);

    // Slight +0.8px seat overlap so snow hugs the 1px CSS border with zero subpixel gap
    const baseY = top + arcDrop + 0.8;
    // Crisp high-frequency snow-grain micro-roughness proportional to thickness
    const rawH = (heights[i] ?? 0) * retention;
    const grain =
      rawH > 0.3
        ? (Math.sin(i * 1.9 + seed) * 0.28 + Math.cos(i * 3.7 + seed * 0.5) * 0.18) *
          Math.min(1, rawH / 3)
        : 0;
    const h = Math.max(0, rawH + grain);

    topPoints.push({ x: left + localX, y: baseY - h });
    bottomPoints.push({ x: left + localX, y: baseY });
  }

  ctx.save();

  // 1. Filled snow body: top ridge left-to-right, then exact curved card border right-to-left
  ctx.beginPath();
  const firstBottom = bottomPoints[0];
  if (!firstBottom) {
    ctx.restore();
    return;
  }
  ctx.moveTo(firstBottom.x, firstBottom.y);

  for (let i = 0; i < topPoints.length; i++) {
    const pt = topPoints[i];
    if (!pt) continue;
    if (i === 0) {
      ctx.lineTo(pt.x, pt.y);
    } else {
      const prev = topPoints[i - 1];
      if (!prev) continue;
      const midX = (prev.x + pt.x) * 0.5;
      const midY = (prev.y + pt.y) * 0.5;
      ctx.quadraticCurveTo(prev.x, prev.y, midX, midY);
    }
  }
  const lastTop = topPoints[topPoints.length - 1];
  if (lastTop) ctx.lineTo(lastTop.x, lastTop.y);

  // Return strictly along the rounded-rectangle top border curve
  for (let i = bottomPoints.length - 1; i >= 0; i--) {
    const bp = bottomPoints[i];
    if (bp) ctx.lineTo(bp.x, bp.y);
  }
  ctx.closePath();

  const maxArcDrop = Math.max(
    borderArcDrop(startX, width, radiusLeft, radiusRight),
    borderArcDrop(endX, width, radiusLeft, radiusRight),
  );
  const grad = ctx.createLinearGradient(0, top - maxHeight, 0, top + maxArcDrop + 2);
  if (resolvedTheme === 'dark') {
    grad.addColorStop(0, 'rgba(236, 246, 255, 0.92)');
    grad.addColorStop(0.55, 'rgba(208, 230, 252, 0.78)');
    grad.addColorStop(1, 'rgba(182, 214, 246, 0.42)');
  } else {
    grad.addColorStop(0, 'rgba(156, 198, 240, 0.88)');
    grad.addColorStop(0.5, 'rgba(184, 217, 248, 0.92)');
    grad.addColorStop(1, 'rgba(206, 230, 252, 0.86)');
  }
  ctx.fillStyle = grad;
  ctx.fill();

  // 2. Crisp icy crest highlight ONLY along the upper snow ridge (no bottom outline!)
  ctx.beginPath();
  for (let i = 0; i < topPoints.length; i++) {
    const pt = topPoints[i];
    if (!pt) continue;
    if (i === 0) {
      ctx.moveTo(pt.x, pt.y);
    } else {
      const prev = topPoints[i - 1];
      if (!prev) continue;
      const midX = (prev.x + pt.x) * 0.5;
      const midY = (prev.y + pt.y) * 0.5;
      ctx.quadraticCurveTo(prev.x, prev.y, midX, midY);
    }
  }
  if (lastTop) ctx.lineTo(lastTop.x, lastTop.y);
  ctx.strokeStyle =
    resolvedTheme === 'dark' ? 'rgba(246, 251, 255, 0.68)' : 'rgba(98, 158, 220, 0.82)';
  ctx.lineWidth = resolvedTheme === 'dark' ? 0.9 : 1.05;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.restore();
}
