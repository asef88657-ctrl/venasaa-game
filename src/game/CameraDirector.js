// CameraDirector — the cinematographer. Side-on framing inspired by the
// design document's references: smooth tracking, dead zone, lookahead,
// contextual zoom per zone, slow reveals, and a drifting menu shot.
// No shake, no random movement — every move is intentional.
import * as THREE from 'three';

// Zone framing by world X (matches Level geography).
const FRAMING = [
  { until: -13.5, z: 8.6, yOff: 1.55, lookY: 1.5, minY: 1.35 },   // house interior (dollhouse cutaway)
  { until: 45.5, z: 10.2, yOff: 1.7, lookY: 1.6, minY: 1.35 },    // rainy street
  { until: 80, z: 9.0, yOff: 1.6, lookY: 1.55, minY: 1.35 },      // alley
  { until: Infinity, z: 11.5, yOff: 1.2, lookY: -1.2, minY: -3.4 }, // tunnels & dock (wider, lower)
];

function framingAt(x) {
  for (const f of FRAMING) if (x < f.until) return f;
  return FRAMING[FRAMING.length - 1];
}

export class CameraDirector {
  constructor(camera) {
    this.cam = camera;
    this.mode = 'menu'; // 'menu' | 'follow' | 'fixed'
    this.focus = new THREE.Vector3(-24, 1.6, 0);
    this._target = new THREE.Vector3(-24, 1.6, 9);
    this._menuT = 0;
    this.reveal = 0; // 0..1 chapter reveal pull-back amount, decays to 0
    this.fixed = null; // {pos, look} while a cinematic trigger owns the camera
    this.cam.position.set(-24, 2.2, 13);
  }

  startReveal() { this.reveal = 1; }

  update(dt, playerPos, playerVelX, facing) {
    if (this.mode === 'menu') {
      this._menuT += dt * 0.045;
      const mx = -26 + Math.sin(this._menuT) * 17 + 6;
      this._target.set(mx, 1.9 + Math.sin(this._menuT * 0.7) * 0.35, 13.5);
      this.focus.lerp(new THREE.Vector3(mx + 1.5, 1.5, 0), Math.min(1, dt * 0.8));
    } else if (this.mode === 'fixed' && this.fixed) {
      this._target.copy(this.fixed.pos);
      this.focus.lerp(this.fixed.look, Math.min(1, dt * 1.6));
    } else {
      const f = framingAt(playerPos.x);
      // Dead zone: camera only moves once Vanessa leaves a comfortable box.
      const dx = playerPos.x - this.focus.x;
      const dead = 1.35;
      let tx = this.focus.x;
      if (dx > dead) tx = playerPos.x - dead;
      else if (dx < -dead) tx = playerPos.x + dead;
      const lookahead = facing * 0.9 + THREE.MathUtils.clamp(playerVelX * 0.22, -0.8, 0.8);
      tx += lookahead * 0.35;
      this.focus.x += (tx - this.focus.x) * Math.min(1, dt * 3.2);
      const ty = Math.max(f.minY ?? 1.35, playerPos.y + f.yOff);
      this.focus.y += (ty - this.focus.y) * Math.min(1, dt * 2.6);
      this.focus.z = 0;
      if (this.reveal > 0) this.reveal = Math.max(0, this.reveal - dt / 3.2);
      const revealEase = this.reveal * this.reveal * (3 - 2 * this.reveal);
      this._target.set(
        this.focus.x + lookahead * 0.4,
        this.focus.y + 0.35 * revealEase,
        f.z + 3.4 * revealEase,
      );
    }
    // Smooth camera body, then look at focus.
    const k = 1 - Math.exp(-dt * 3.4);
    this.cam.position.lerp(this._target, k);
    const look = new THREE.Vector3(this.focus.x, this.focus.y, 0);
    this.cam.lookAt(look);
  }

  /** Snap behind a spawn point (checkpoint loads must not swoop across the map). */
  snapTo(x, y) {
    const f = framingAt(x);
    this.focus.set(x, Math.max(1.35, y + f.yOff), 0);
    this._target.set(x + 0.6, this.focus.y + 0.3, f.z + 2.5);
    this.cam.position.copy(this._target);
    this.cam.lookAt(this.focus.x, this.focus.y, 0);
    this.reveal = 1;
  }
}
