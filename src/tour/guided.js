// ---------------------------------------------------------------------------
// GUIDED TOUR — walks the visitor through the stops listed in tour.json,
// pausing at each viewpoint with a short caption. Any user input pauses it.
// ---------------------------------------------------------------------------
const deg = Math.PI / 180;

export class GuidedTour {
  constructor({ nav, config, onStop, onCaption, onState, teleport }) {
    Object.assign(this, { nav, config, onStop, onCaption, onState, teleport });
    this.active = false; this.paused = false; this.i = 0; this.wait = 0; this.phase = 'idle';
  }

  get stops() { return this.config.tour.map((s) => ({ ...s, room: this.config.rooms.find((r) => r.id === s.stop) })).filter((s) => s.room); }

  start() {
    this.active = true; this.paused = false; this.i = 0;
    this.onState('playing');
    this.go();
  }

  go() {
    const stop = this.stops[this.i];
    if (!stop) return this.finish();
    const v = stop.room.view;
    this.phase = 'walking';
    this.onCaption(this.i, stop, 'walking');
    const ok = this.nav.walkTo(v.x, v.z, {
      yaw: v.yaw * deg, pitch: (v.pitch ?? 0) * deg, speed: 1.15, faceTravel: true,
      onArrive: () => this.arrive(),
    });
    if (!ok) this.teleport(v, () => this.arrive());
  }

  arrive() {
    if (!this.active) return;
    const stop = this.stops[this.i];
    this.phase = 'dwell';
    this.wait = stop.seconds ?? 5;
    this.onCaption(this.i, stop, 'dwell');
  }

  update(dt) {
    if (!this.active || this.paused) return;
    if (this.phase === 'dwell') {
      // slow, gentle look-around while dwelling
      this.nav.yaw += Math.sin(performance.now() / 2600) * dt * 0.04;
      this.wait -= dt;
      if (this.wait <= 0) { this.i++; this.go(); }
    }
  }

  pause() {
    if (!this.active || this.paused) return;
    this.paused = true; this.nav.stop(); this.onState('paused');
  }
  resume() {
    if (!this.active) return;
    this.paused = false; this.onState('playing');
    if (this.phase === 'walking') this.go(); else this.arrive();
  }
  stop() {
    if (!this.active) return;
    this.active = false; this.nav.stop(); this.phase = 'idle'; this.onState('stopped');
  }
  finish() { this.active = false; this.phase = 'idle'; this.onState('done'); this.onStop?.(); }
}
