export interface SurfaceRect {
  left: number;
  top: number;
  width: number;
  /** Computed CSS border-top-left-radius in px. */
  radiusLeft: number;
  /** Computed CSS border-top-right-radius in px. */
  radiusRight: number;
}

export interface SurfaceSample {
  x: number;
  y: number;
  arcDrop: number;
  tangent: number;
  retention: number;
}

/**
 * Maximum surface slope angle (radians, ~43 deg) on which a dry leaf can settle
 * before sliding off along the rounded corner shoulder.
 */
export const MAX_REST_SLOPE_RAD = 0.75;

function smoothstep(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped * clamped * (3 - 2 * clamped);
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
 * Computes the exact border tangent angle (radians in Canvas 2D space, where +y is down)
 * along a rounded rectangle's top edge at horizontal offset `localX` (0 .. width).
 *
 * - Flat middle edge: `0`
 * - Left curved shoulder: negative (`-PI/2 .. 0`), sloping upward to the right
 * - Right curved shoulder: positive (`0 .. +PI/2`), sloping downward to the right
 */
export function borderArcTangent(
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
    const dy = Math.sqrt(Math.max(0, rL * rL - dx * dx));
    return Math.atan2(-dx, dy);
  }
  if (rR > 0 && localX > width - rR) {
    const dx = Math.min(width, localX) - (width - rR);
    const dy = Math.sqrt(Math.max(0, rR * rR - dx * dx));
    return Math.atan2(dx, dy);
  }
  return 0;
}

/**
 * Physical retention factor (0 .. 1) along the top edge based on exact corner tangent slope.
 * On the flat top edge leaves settle freely (`1`). Along rounded corners the retention drops
 * smoothly to `0` once the border approaches `maxSlopeRad` (~43 deg) so leaves slide cleanly
 * off steep vertical corners instead of floating or clinging unnaturally.
 */
export function shoulderRetention(
  localX: number,
  width: number,
  radiusLeft: number,
  radiusRight: number,
  maxSlopeRad = MAX_REST_SLOPE_RAD,
): number {
  if (width <= 16 || localX < 0 || localX > width) return 0;

  // Prevent leaves from overhanging past sharp vertical corners
  const edgeDist = Math.min(localX, width - localX);
  if (edgeDist <= 4) return 0;
  const edgeFade = edgeDist < 10 ? smoothstep((edgeDist - 4) / 6) : 1;

  const absAngle = Math.abs(borderArcTangent(localX, width, radiusLeft, radiusRight));
  if (absAngle >= maxSlopeRad) return 0;

  const slopeRatio = absAngle / maxSlopeRad;
  const slopeRetention = slopeRatio <= 0.35 ? 1 : 1 - smoothstep((slopeRatio - 0.35) / 0.65);

  return edgeFade * slopeRetention;
}

/**
 * Computes the tiny vertical seat offset (px) that keeps a resting leaf flush against
 * both the 1px CSS top border and the convex sag of curved corners (zero floating gap).
 */
export function borderSeatOffset(
  localX: number,
  width: number,
  radiusLeft: number,
  radiusRight: number,
  leafHalfLength: number,
): number {
  const maxR = Math.max(0, width * 0.5);
  const rL = Math.max(0, Math.min(radiusLeft, maxR));
  const rR = Math.max(0, Math.min(radiusRight, maxR));

  let activeR = 0;
  if (rL > 4 && localX < rL) {
    activeR = rL;
  } else if (rR > 4 && localX > width - rR) {
    activeR = rR;
  }

  const chordSag = activeR > 4 ? Math.min(2.2, leafHalfLength ** 2 / (2 * activeR)) : 0;
  return 0.85 + chordSag * 0.5;
}

/**
 * Evaluates world position, drop, tangent slope, and retention along a target's top border.
 */
export function sampleSurfaceBorder(rect: SurfaceRect, localX: number): SurfaceSample {
  const clampedX = Math.max(0, Math.min(rect.width, localX));
  const arcDrop = borderArcDrop(clampedX, rect.width, rect.radiusLeft, rect.radiusRight);
  const tangent = borderArcTangent(clampedX, rect.width, rect.radiusLeft, rect.radiusRight);
  const retention = shoulderRetention(clampedX, rect.width, rect.radiusLeft, rect.radiusRight);
  return {
    x: rect.left + clampedX,
    y: rect.top + arcDrop,
    arcDrop,
    tangent,
    retention,
  };
}
