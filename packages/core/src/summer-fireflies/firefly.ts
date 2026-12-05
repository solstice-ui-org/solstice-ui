import type { SeasonalPreset } from '../shared/seasonal';

export type AttractZone = 'top-left' | 'top-right' | 'top-rim';

export interface AttractRect {
  left: number;
  top: number;
  width: number;
  height: number;
  /** Computed CSS border-top-left-radius in px. */
  radiusLeft: number;
  /** Computed CSS border-top-right-radius in px. */
  radiusRight: number;
}

export interface FireflyPresetProfile {
  density: number;
  speed: number;
  glowRadius: number;
  brightness: number;
  attractRatio: number;
}

export interface FireflyTrailPoint {
  x: number;
  y: number;
}

export interface FireflyParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Normalized depth in [0, 1] controlling size, parallax, and luminosity. */
  depth: number;
  /** Palette tone index (0..2). */
  tone: 0 | 1 | 2;
  /** Independent bioluminescence phase offset (radians). */
  glowPhase: number;
  /** Full breathing cycle period in seconds. */
  glowCycle: number;
  /** Minimum resting ember luminance in [0.08, 0.3]. */
  minGlow: number;
  /** Harmonic wandering parameters for smooth figure-eight / meandering flight. */
  wanderPhaseA: number;
  wanderPhaseB: number;
  wanderFreqA: number;
  wanderFreqB: number;
  cruiseSpeed: number;
  /** Optional surface-affinity orbit assignment. */
  targetIndex: number;
  zone: AttractZone;
  anchorRatio: number;
  /** Swirl sign (+1 or -1) for gentle pointer-parting air eddy. */
  swirlSign: 1 | -1;
  /** Transient luminance boost when gently parted by cursor. */
  startleBoost: number;
  /** Short recent trail for delicate low-alpha afterglow. */
  trail: FireflyTrailPoint[];
  trailAccum: number;
}

export interface PointerState {
  active: boolean;
  x: number;
  y: number;
}

export interface RepulsionVector {
  fx: number;
  fy: number;
  proximity: number;
}

export interface ResolvedFireflyConfig {
  preset: SeasonalPreset;
  density: number;
  speed: number;
  glowRadius: number;
  brightness: number;
  attractRatio: number;
}

export const FIREFLY_PRESETS: Record<SeasonalPreset, FireflyPresetProfile> = {
  subtle: {
    density: 16,
    speed: 0.78,
    glowRadius: 14,
    brightness: 0.82,
    attractRatio: 0.3,
  },
  balanced: {
    density: 30,
    speed: 1,
    glowRadius: 18,
    brightness: 1,
    attractRatio: 0.42,
  },
  festive: {
    density: 50,
    speed: 1.2,
    glowRadius: 22,
    brightness: 1.16,
    attractRatio: 0.52,
  },
};

export function resolveFireflyPreset(preset: SeasonalPreset = 'balanced'): FireflyPresetProfile {
  return FIREFLY_PRESETS[preset] ?? FIREFLY_PRESETS.balanced;
}

export function resolveFireflyConfig(options: {
  preset?: SeasonalPreset;
  density?: number;
  speed?: number;
  glowRadius?: number;
}): ResolvedFireflyConfig {
  const preset = options.preset ?? 'balanced';
  const profile = resolveFireflyPreset(preset);
  return {
    preset,
    density: Math.max(0, Math.round(options.density ?? profile.density)),
    speed: Math.max(0.1, options.speed ?? profile.speed),
    glowRadius: Math.max(4, options.glowRadius ?? profile.glowRadius),
    brightness: profile.brightness,
    attractRatio: profile.attractRatio,
  };
}

/**
 * Smooth asymmetric bioluminescence breathing curve in [minGlow, 1].
 * Rises gracefully to a warm luminous crest and lingers softly before resting dim.
 */
export function computeFireflyGlow(
  timeSec: number,
  phase: number,
  cycleDuration: number,
  minGlow = 0.14,
): number {
  const safeCycle = Math.max(0.4, cycleDuration);
  const clampedMin = Math.max(0, Math.min(0.95, minGlow));
  const theta = (timeSec / safeCycle) * Math.PI * 2 + phase;
  // Monotonic phase skew: gentle brisk inhale (~41% cycle) followed by lingering soft exhale (~59%)
  const skewed = theta + 0.28 * (1 - Math.cos(theta));
  const base = 0.5 - 0.5 * Math.cos(skewed);
  const pulse = base ** 2.15;
  const shimmer = 1 + 0.03 * Math.sin(theta * 3 + phase * 1.7);
  const glow = clampedMin + (1 - clampedMin) * pulse * shimmer;
  return Math.max(clampedMin, Math.min(1, glow));
}

/**
 * Computes a calm figure-eight / elliptical hover anchor along the top edge or upper corners
 * of a marked `[data-firefly-attract]` / `[data-season-surface]` element without entering
 * the interior text zone.
 */
export function computeAttractAnchor(
  rect: AttractRect,
  zone: AttractZone,
  anchorRatio: number,
  timeSec: number,
  phaseA: number,
  phaseB: number,
): { x: number; y: number } {
  const rL = Math.min(rect.radiusLeft, rect.width * 0.35);
  const rR = Math.min(rect.radiusRight, rect.width * 0.35);

  if (zone === 'top-left') {
    const cx = rect.left + Math.min(rL * 0.45, 16) - 6;
    const cy = rect.top - 11;
    return {
      x: cx + Math.sin(timeSec * 0.62 + phaseA) * 20,
      y: cy + Math.sin(timeSec * 1.24 + phaseB) * 8.5,
    };
  }

  if (zone === 'top-right') {
    const cx = rect.left + rect.width - Math.min(rR * 0.45, 16) + 6;
    const cy = rect.top - 11;
    return {
      x: cx + Math.sin(timeSec * 0.58 + phaseA) * 20,
      y: cy + Math.sin(timeSec * 1.16 + phaseB) * 8.5,
    };
  }

  // 'top-rim': gentle meandering glide along the top crown of the card
  const clampedRatio = Math.max(0.14, Math.min(0.86, anchorRatio));
  const cx = rect.left + rect.width * clampedRatio;
  const cy = rect.top - 14;
  const swayX = Math.min(44, Math.max(14, rect.width * 0.13));
  return {
    x: cx + Math.sin(timeSec * 0.52 + phaseA) * swayX,
    y: cy + Math.sin(timeSec * 1.04 + phaseB) * 7.5,
  };
}

/**
 * Smooth quadratic cursor-parting repulsion force with a hint of tangential air swirl.
 */
export function computePointerRepulsion(
  x: number,
  y: number,
  pointerX: number,
  pointerY: number,
  radius = 112,
  strength = 135,
  swirlSign: 1 | -1 = 1,
): RepulsionVector {
  if (radius <= 0 || strength <= 0) {
    return { fx: 0, fy: 0, proximity: 0 };
  }
  const dx = x - pointerX;
  const dy = y - pointerY;
  const distSq = dx * dx + dy * dy;
  if (distSq >= radius * radius) {
    return { fx: 0, fy: 0, proximity: 0 };
  }

  const dist = Math.sqrt(distSq);
  const proximity = 1 - dist / radius;
  const falloff = proximity ** 2;

  if (dist < 0.001) {
    return {
      fx: swirlSign * strength * 0.5,
      fy: -strength * 0.85,
      proximity: 1,
    };
  }

  const nx = dx / dist;
  const ny = dy / dist;
  // Subtle tangential component so fireflies curve gracefully around the pointer
  const tx = -ny * swirlSign;
  const ty = nx * swirlSign;
  const mag = strength * falloff;

  return {
    fx: (nx + tx * 0.22) * mag,
    fy: (ny + ty * 0.22) * mag,
    proximity,
  };
}

export function createFireflyParticle(
  width: number,
  height: number,
  targetRects: readonly AttractRect[],
  attractRatio: number,
  random: () => number = Math.random,
): FireflyParticle {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const depth = 0.2 + random() * 0.8;
  const toneRoll = random();
  const tone: 0 | 1 | 2 = toneRoll < 0.48 ? 0 : toneRoll < 0.78 ? 1 : 2;

  let targetIndex = -1;
  let zone: AttractZone = 'top-rim';
  const anchorRatio = 0.16 + random() * 0.68;

  if (targetRects.length > 0 && random() < attractRatio) {
    targetIndex = Math.floor(random() * targetRects.length);
    const zoneRoll = random();
    zone = zoneRoll < 0.3 ? 'top-left' : zoneRoll < 0.6 ? 'top-right' : 'top-rim';
  }

  const wanderPhaseA = random() * Math.PI * 2;
  const wanderPhaseB = random() * Math.PI * 2;

  let x = random() * safeW;
  let y = random() * safeH;
  const targetRect = targetIndex >= 0 ? targetRects[targetIndex] : undefined;
  if (targetRect && targetRect.width >= 24) {
    const anchor = computeAttractAnchor(
      targetRect,
      zone,
      anchorRatio,
      0,
      wanderPhaseA,
      wanderPhaseB,
    );
    x = anchor.x + (random() - 0.5) * 28;
    y = anchor.y + (random() - 0.5) * 18;
  }

  return {
    x,
    y,
    vx: (random() - 0.5) * 10,
    vy: (random() - 0.5) * 8,
    depth,
    tone,
    glowPhase: random() * Math.PI * 2,
    glowCycle: 3.2 + random() * 4.2,
    minGlow: 0.1 + random() * 0.12,
    wanderPhaseA,
    wanderPhaseB,
    wanderFreqA: 0.28 + random() * 0.34,
    wanderFreqB: 0.19 + random() * 0.28,
    cruiseSpeed: (11 + depth * 15) * (0.85 + random() * 0.3),
    targetIndex,
    zone,
    anchorRatio,
    swirlSign: random() < 0.5 ? 1 : -1,
    startleBoost: 0,
    trail: [],
    trailAccum: 0,
  };
}

export interface StepMotionOptions {
  dt: number;
  timeSec: number;
  width: number;
  height: number;
  speed: number;
  targetRects: readonly AttractRect[];
  pointer: PointerState | null;
  interactive: boolean;
}

/**
 * Advances a single firefly using smooth dual-harmonic meandering, gentle surface-affinity
 * orbiting around marked elements' top edges & corners, and soft pointer-parting repulsion.
 */
export function stepFireflyMotion(particle: FireflyParticle, opts: StepMotionOptions): void {
  const { dt, timeSec, width, height, speed, targetRects, pointer, interactive } = opts;
  const scaledT = timeSec * speed;

  // 1. Dual-harmonic steering angle (organic figure-eight / meandering paths, never straight lines)
  const heading =
    particle.wanderPhaseA +
    Math.sin(scaledT * particle.wanderFreqA + particle.wanderPhaseB) * 1.9 +
    Math.cos(scaledT * particle.wanderFreqB * 0.71 + particle.wanderPhaseA * 1.3) * 1.15;

  const targetVx = Math.cos(heading) * particle.cruiseSpeed * speed;
  const targetVy = Math.sin(heading) * particle.cruiseSpeed * 0.72 * speed;

  let ax = (targetVx - particle.vx) * 1.55;
  let ay = (targetVy - particle.vy) * 1.55;

  // 2. Surface affinity near [data-firefly-attract] / [data-season-surface] top rim & corners
  const assignedRect =
    particle.targetIndex >= 0 && particle.targetIndex < targetRects.length
      ? targetRects[particle.targetIndex]
      : undefined;

  if (
    assignedRect &&
    assignedRect.width >= 24 &&
    assignedRect.top >= -80 &&
    assignedRect.top <= height + 80
  ) {
    const anchor = computeAttractAnchor(
      assignedRect,
      particle.zone,
      particle.anchorRatio,
      scaledT,
      particle.wanderPhaseA,
      particle.wanderPhaseB,
    );
    const dx = anchor.x - particle.x;
    const dy = anchor.y - particle.y;
    const dist = Math.hypot(dx, dy);
    // Gentle spring tether: lets the firefly breathe & weave naturally while staying near the crown
    const spring = dist > 56 ? 1.45 : 0.78;
    ax += dx * spring;
    ay += dy * (spring * 1.18);

    // Keep attracted fireflies from drifting deep over inner card copy
    const innerLeft = assignedRect.left + 16;
    const innerRight = assignedRect.left + assignedRect.width - 16;
    const innerTop = assignedRect.top + 8;
    const innerBottom = assignedRect.top + assignedRect.height - 10;
    if (
      particle.x > innerLeft &&
      particle.x < innerRight &&
      particle.y > innerTop &&
      particle.y < innerBottom
    ) {
      ay -= 92;
    }
  } else {
    // Soft margin containment so free-wandering fireflies curve back gracefully inside the stage
    const marginX = Math.min(48, width * 0.12);
    const marginY = Math.min(44, height * 0.14);
    if (particle.x < marginX) {
      ax += ((marginX - particle.x) / Math.max(1, marginX)) * 32;
    } else if (particle.x > width - marginX) {
      ax -= ((particle.x - (width - marginX)) / Math.max(1, marginX)) * 32;
    }
    if (particle.y < marginY) {
      ay += ((marginY - particle.y) / Math.max(1, marginY)) * 28;
    } else if (particle.y > height - marginY) {
      ay -= ((particle.y - (height - marginY)) / Math.max(1, marginY)) * 28;
    }
  }

  // 3. Subtle cursor parting repulsion
  let startled = 0;
  if (interactive && pointer?.active) {
    const rep = computePointerRepulsion(
      particle.x,
      particle.y,
      pointer.x,
      pointer.y,
      115,
      155,
      particle.swirlSign,
    );
    ax += rep.fx;
    ay += rep.fy;
    startled = rep.proximity;
  }

  // Smooth exponential decay on startle glow boost
  if (startled > 0) {
    particle.startleBoost = Math.min(0.28, Math.max(particle.startleBoost, startled * 0.24));
  } else if (particle.startleBoost > 0.001) {
    particle.startleBoost = Math.max(0, particle.startleBoost - dt * 0.45);
  }

  // Integrate velocity with soft viscous air damping
  particle.vx += ax * dt;
  particle.vy += ay * dt;
  const drag = Math.exp(-1.25 * dt);
  particle.vx *= drag;
  particle.vy *= drag;

  const maxSpeed = (64 + particle.depth * 32) * Math.max(0.8, speed);
  const currentSpeed = Math.hypot(particle.vx, particle.vy);
  if (currentSpeed > maxSpeed) {
    const clampScale = maxSpeed / currentSpeed;
    particle.vx *= clampScale;
    particle.vy *= clampScale;
  }

  particle.x += particle.vx * dt;
  particle.y += particle.vy * dt;

  // Hard wrap safety only if a firefly somehow escapes far outside the viewport
  const pad = 44;
  if (particle.x < -pad) particle.x = width + pad * 0.5;
  if (particle.x > width + pad) particle.x = -pad * 0.5;
  if (particle.y < -pad) particle.y = height + pad * 0.5;
  if (particle.y > height + pad) particle.y = -pad * 0.5;

  // Record delicate short afterglow trail
  particle.trailAccum += dt;
  if (particle.trailAccum >= 0.05) {
    particle.trailAccum = 0;
    particle.trail.push({ x: particle.x, y: particle.y });
    if (particle.trail.length > 3) {
      particle.trail.shift();
    }
  }
}

interface PaletteSwatch {
  haloRgb: string;
  midRgb: string;
  coreRgb: string;
  glintRgb: string;
}

const DARK_PALETTE: readonly [PaletteSwatch, PaletteSwatch, PaletteSwatch] = [
  // Warm golden-lime (#E6F58E)
  {
    haloRgb: '230, 245, 142',
    midRgb: '242, 252, 182',
    coreRgb: '253, 255, 232',
    glintRgb: '255, 255, 248',
  },
  // Meadow bioluminescent lime (#B8E986)
  {
    haloRgb: '184, 233, 134',
    midRgb: '216, 248, 178',
    coreRgb: '244, 255, 230',
    glintRgb: '252, 255, 246',
  },
  // Lantern warm amber-gold (#FFE38C)
  {
    haloRgb: '255, 227, 140',
    midRgb: '255, 240, 184',
    coreRgb: '255, 252, 234',
    glintRgb: '255, 255, 248',
  },
];

const LIGHT_PALETTE: readonly [PaletteSwatch, PaletteSwatch, PaletteSwatch] = [
  // Sunlit amber-gold (#D4A438)
  {
    haloRgb: '212, 164, 56',
    midRgb: '234, 192, 86',
    coreRgb: '188, 132, 22',
    glintRgb: '255, 249, 226',
  },
  // Summer dew-mote celadon (#7CB9A8)
  {
    haloRgb: '124, 185, 168',
    midRgb: '154, 208, 192',
    coreRgb: '72, 144, 126',
    glintRgb: '240, 253, 249',
  },
  // Warm honey-ochre glint
  {
    haloRgb: '218, 156, 48',
    midRgb: '244, 204, 112',
    coreRgb: '176, 116, 18',
    glintRgb: '255, 248, 220',
  },
];

export interface DrawFireflyOptions {
  glow: number;
  glowRadius: number;
  brightness: number;
  resolvedTheme: 'light' | 'dark';
}

export function drawFirefly(
  ctx: CanvasRenderingContext2D,
  particle: FireflyParticle,
  opts: DrawFireflyOptions,
): void {
  const { glowRadius, brightness, resolvedTheme } = opts;
  const isDark = resolvedTheme === 'dark';
  const swatch = isDark ? DARK_PALETTE[particle.tone] : LIGHT_PALETTE[particle.tone];

  const effectiveGlow = Math.max(0.08, Math.min(1, opts.glow + particle.startleBoost));
  const depthScale = 0.65 + particle.depth * 0.55;
  const haloR = Math.max(4, glowRadius * depthScale * (0.58 + 0.52 * effectiveGlow));
  const coreR = (1.2 + particle.depth * 1.15) * (0.76 + 0.34 * effectiveGlow);

  // 1. Ultra-delicate drifting light wake
  if (effectiveGlow > 0.32 && particle.trail.length > 0) {
    for (let i = 0; i < particle.trail.length; i++) {
      const pt = particle.trail[i];
      if (!pt) continue;
      const frac = (i + 1) / (particle.trail.length + 1);
      const wakeAlpha = effectiveGlow * frac * (isDark ? 0.14 : 0.11) * Math.min(1.2, brightness);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(0.7, coreR * (0.55 + frac * 0.45)), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${swatch.haloRgb}, ${wakeAlpha})`;
      ctx.fill();
    }
  }

  // 2. Soft radial bioluminescence / sunlit mote halo
  const haloGrad = ctx.createRadialGradient(
    particle.x,
    particle.y,
    0,
    particle.x,
    particle.y,
    haloR,
  );
  const haloStrength = Math.min(1.25, brightness) * effectiveGlow;

  if (isDark) {
    haloGrad.addColorStop(0, `rgba(${swatch.midRgb}, ${Math.min(0.62, 0.5 * haloStrength)})`);
    haloGrad.addColorStop(0.28, `rgba(${swatch.haloRgb}, ${Math.min(0.36, 0.28 * haloStrength)})`);
    haloGrad.addColorStop(0.62, `rgba(${swatch.haloRgb}, ${Math.min(0.14, 0.1 * haloStrength)})`);
    haloGrad.addColorStop(1, `rgba(${swatch.haloRgb}, 0)`);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, haloR, 0, Math.PI * 2);
    ctx.fillStyle = haloGrad;
    ctx.fill();
    ctx.restore();

    // Crisp luminous nucleus
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, coreR, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${swatch.coreRgb}, ${Math.min(0.98, 0.28 + 0.7 * effectiveGlow)})`;
    ctx.fill();

    // Pinpoint inner spark at peak swell
    if (effectiveGlow > 0.55) {
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, coreR * 0.48, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${swatch.glintRgb}, ${Math.min(0.95, (effectiveGlow - 0.45) * 1.4)})`;
      ctx.fill();
    }
  } else {
    // Refined sunlit amber-gold & translucent dew-mote appearance on bright daylight surfaces
    haloGrad.addColorStop(0, `rgba(${swatch.midRgb}, ${Math.min(0.46, 0.36 * haloStrength)})`);
    haloGrad.addColorStop(0.34, `rgba(${swatch.haloRgb}, ${Math.min(0.22, 0.17 * haloStrength)})`);
    haloGrad.addColorStop(0.7, `rgba(${swatch.haloRgb}, ${Math.min(0.08, 0.06 * haloStrength)})`);
    haloGrad.addColorStop(1, `rgba(${swatch.haloRgb}, 0)`);

    ctx.beginPath();
    ctx.arc(particle.x, particle.y, haloR, 0, Math.PI * 2);
    ctx.fillStyle = haloGrad;
    ctx.fill();

    // Crisp sunlit amber/jade mote body
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, coreR * 1.05, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${swatch.coreRgb}, ${Math.min(0.9, 0.34 + 0.52 * effectiveGlow)})`;
    ctx.fill();

    // Warm ivory specular highlight dot inside the dew-mote
    ctx.beginPath();
    ctx.arc(
      particle.x - coreR * 0.22,
      particle.y - coreR * 0.22,
      Math.max(0.55, coreR * 0.46),
      0,
      Math.PI * 2,
    );
    ctx.fillStyle = `rgba(${swatch.glintRgb}, ${Math.min(0.92, 0.42 + 0.48 * effectiveGlow)})`;
    ctx.fill();
  }
}
