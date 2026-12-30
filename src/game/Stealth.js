// Stealth — pure detection / line-of-sight math (no rendering imports).
// Unit-tested in tests/run.mjs. Enemies (src/entities/Robots.js) use these
// helpers; keeping them pure makes the AI behaviour verifiable headlessly.

/** Slab-method segment vs AABB intersection. Rects: {x1,x2,y1,y2} or {x,y,w,h}. */
export function segmentHitsRect(x1, y1, x2, y2, r) {
  const rx1 = r.x1 ?? r.x, rx2 = r.x2 ?? (r.x + r.w);
  const ry1 = r.y1 ?? r.y, ry2 = r.y2 ?? (r.y + r.h);
  const dx = x2 - x1, dy = y2 - y1;
  let tmin = 0, tmax = 1;
  if (Math.abs(dx) < 1e-9) { if (x1 < rx1 || x1 > rx2) return false; }
  else {
    let t1 = (rx1 - x1) / dx, t2 = (rx2 - x1) / dx;
    if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
    tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }
  if (Math.abs(dy) < 1e-9) { if (y1 < ry1 || y1 > ry2) return false; }
  else {
    let t1 = (ry1 - y1) / dy, t2 = (ry2 - y1) / dy;
    if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
    tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }
  return true;
}

/** True when nothing in `occluders` blocks the segment eye→target.
    Eye/target are slightly inset into their own rects by callers if needed. */
export function hasLineOfSight(x1, y1, x2, y2, occluders) {
  for (const o of occluders) {
    if (segmentHitsRect(x1, y1, x2, y2, o)) {
      // Ignore hits that only touch the very start/end (target hugging cover
      // is handled by shrinking targets; keep the strict test honest).
      return false;
    }
  }
  return true;
}

/**
 * How fast a detector fills up (per second, 0..~2.5).
 * @param dist metres to the player
 * @param range absolute sense range
 * @param stance 'run' | 'walk' | 'crouch' | 'still' | 'climb'
 */
export function detectionRate(dist, range, stance) {
  if (dist >= range) return 0;
  const prox = 1.7 - dist / range; // 1.7 close … 0.7 at edge
  const stanceFactor = { run: 1.55, walk: 1.0, crouch: 0.42, still: 0.8, climb: 0.9 }[stance] ?? 1.0;
  return Math.max(0, prox * stanceFactor);
}

/** Effective sense range for a stance (crouching shrinks how far you are seen). */
export function effectiveRange(base, stance) {
  if (stance === 'crouch') return base * 0.66;
  if (stance === 'still') return base * 0.85;
  return base;
}

/** Is `target` inside a facing cone? facing = -1 | 1 (side-view world).
    Point-blank targets are always "inside". */
export function inFacingCone(ex, ey, facing, tx, ty, range, cosThreshold = 0.12) {
  const dx = tx - ex, dy = ty - ey;
  const dist = Math.hypot(dx, dy);
  if (dist > range) return false;
  if (dist < 1.4) return true;
  return (dx * facing) / dist > cosThreshold;
}

export function clamp01(v) { return Math.max(0, Math.min(1, v)); }
