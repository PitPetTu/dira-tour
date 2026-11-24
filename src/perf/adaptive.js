// ---------------------------------------------------------------------------
// ADAPTIVE QUALITY — watches the real frame rate while the view is moving and
// steps the quality tier down (resolution, shadows, AO, lights) when it drops,
// and carefully back up when there is headroom.
//   tier 3: high  (full res ≤2x, AO, all lights, 2K static shadows)
//   tier 2: medium(≤1.5x, no AO)
//   tier 1: low   (1x, 1K shadows, fewer lights)
//   tier 0: lowest(0.75x, no shadows, ambient-only fill)
// ---------------------------------------------------------------------------
export const TIER_PIXEL_RATIO = [0.75, 1, 1.5, 2];

export class AdaptiveQuality {
  constructor({ initial, max, onChange, isTouch }) {
    this.tier = initial; this.max = max; this.onChange = onChange;
    this.auto = true;
    this.low = isTouch ? 27 : 40;     // fps that triggers a downgrade
    this.high = isTouch ? 55 : 58;    // fps that allows an upgrade
    this.reset();
    this.failed = new Set();          // tiers that already proved too slow
  }
  reset() { this.acc = 0; this.n = 0; this.grace = 2.5; this.goodWindows = 0; }

  set(tier, auto = this.auto) {
    this.auto = auto;
    tier = Math.max(0, Math.min(this.max, tier));
    if (tier !== this.tier) { this.tier = tier; this.onChange(tier); }
    this.reset();
  }

  // call once per *rendered* frame while the camera is moving
  sample(dt) {
    if (!this.auto || dt <= 0 || dt > 0.25) return;
    if (this.grace > 0) { this.grace -= dt; return; }
    this.acc += dt; this.n++;
    if (this.acc < 2) return;
    const fps = this.n / this.acc;
    this.acc = 0; this.n = 0;
    if (fps < this.low && this.tier > 0) {
      this.failed.add(this.tier);
      this.set(this.tier - 1);
    } else if (fps > this.high && this.tier < this.max && !this.failed.has(this.tier + 1)) {
      if (++this.goodWindows >= 3) this.set(this.tier + 1);
    } else this.goodWindows = 0;
    this.lastFps = fps;
  }
}
