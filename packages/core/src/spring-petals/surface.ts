export interface PetalRect {
  left: number;
  top: number;
  width: number;
  /** Computed CSS border-top-left-radius in px. */
  radiusLeft: number;
  /** Computed CSS border-top-right-radius in px. */
  radiusRight: number;
}

export interface RestingPetalPlacement {
  x: number;
  y: number;
  /** Local border tangent angle in radians (negative on left shoulder, positive on right). */
  angle: number;
  /** Landing/retention factor (0..1); pinches smoothly to 0 on steep vertical edges. */
  retention: number;
}

/**
 * Computes how many pixels the circular top border of a rounded rectangle drops
 * below `rect.top` at horizontal offset `localX` (0 .. width).
 */
export function petalBorderArcDrop(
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
 * Computes the exact tangent angle (in radians) of the rounded top border at `localX`.
 * In canvas coordinates (y downward):
 * - Left curved shoulder slopes upward-right => negative angle (-PI/2 .. 0).
 * - Flat top center => 0.
 * - Right curved shoulder slopes downward-right => positive angle (0 .. +PI/2).
 */
export function petalBorderSlopeAngle(
  localX: number,
  width: number,
  radiusLeft: number,
  radiusRight: number,
): number {
  const maxR = Math.max(0, width * 0.5);
  const rL = Math.max(0, Math.min(radiusLeft, maxR));
  const rR = Math.max(0, Math.min(radiusRight, maxR));

  if (rL > 0 && localX < rL) {
    const u = rL - Math.max(0, localX);
    const radial = Math.sqrt(Math.max(0, rL * rL - u * u));
    return Math.atan2(-u, radial);
  }
  if (rR > 0 && localX > width - rR) {
    const v = Math.min(width, localX) - (width - rR);
    const radial = Math.sqrt(Math.max(0, rR * rR - v * v));
    return Math.atan2(v, radial);
  }
  return 0;
}

/**
 * Smooth landing retention factor (0..1) along the top border.
 * Petals rest cleanly on the flat top and upper curved shoulders, and gently shed
 * off steep vertical corner flanks (> ~48 deg) so resting petals never overhang in mid-air.
 */
export function petalShoulderRetention(
  localX: number,
  width: number,
  radiusLeft: number,
  radiusRight: number,
): number {
  if (width <= 16) return 0;
  const maxR = width * 0.5;
  const rL = Math.max(0, Math.min(radiusLeft, maxR));
  const rR = Math.max(0, Math.min(radiusRight, maxR));

  // Keep a small inset even on sharp corners so a resting petal never hangs past the edge
  if (localX < 6 || localX > width - 6) return 0;

  if (rL > 4 && localX < rL) {
    const u = Math.max(0, localX / rL);
    const t = Math.max(0, Math.min(1, (u - 0.24) / 0.76));
    return t * t * (3 - 2 * t);
  }

  if (rR > 4 && localX > width - rR) {
    const u = Math.max(0, (width - localX) / rR);
    const t = Math.max(0, Math.min(1, (u - 0.24) / 0.76));
    return t * t * (3 - 2 * t);
  }

  const edgeDist = Math.min(localX, width - localX);
  if (edgeDist < 12) {
    const t = Math.max(0, (edgeDist - 6) / 6);
    return t * t * (3 - 2 * t);
  }

  return 1;
}

/**
 * Computes exact screen-space contact point and tangent alignment for a petal
 * resting at horizontal offset `localX` along `rect`'s rounded top border.
 */
export function computeRestingPetalPlacement(
  localX: number,
  rect: PetalRect,
): RestingPetalPlacement {
  const clampedX = Math.max(0, Math.min(rect.width, localX));
  const arcDrop = petalBorderArcDrop(clampedX, rect.width, rect.radiusLeft, rect.radiusRight);
  const angle = petalBorderSlopeAngle(clampedX, rect.width, rect.radiusLeft, rect.radiusRight);
  const retention = petalShoulderRetention(clampedX, rect.width, rect.radiusLeft, rect.radiusRight);

  return {
    x: rect.left + clampedX,
    // +0.6px seat overlap keeps resting petals visually flush on 1px CSS borders
    y: rect.top + arcDrop + 0.6,
    angle,
    retention,
  };
}
