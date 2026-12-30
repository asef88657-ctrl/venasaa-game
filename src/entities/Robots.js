// Robots & passive humans — original mechanical designs built from
// primitives with procedural animation. Detection behaviour uses the pure
// helpers in src/game/Stealth.js; this file only moves bodies and eyes.
import * as THREE from 'three';
import { glowTexture } from '../render/Textures.js';
import { hasLineOfSight, detectionRate, effectiveRange, inFacingCone, clamp01 } from '../game/Stealth.js';

const MAT = {
  hull: new THREE.MeshStandardMaterial({ color: 0x3a4046, roughness: 0.38, metalness: 0.82, envMapIntensity: 0.9 }),
  hullDark: new THREE.MeshStandardMaterial({ color: 0x22262c, roughness: 0.5, metalness: 0.7 }),
  joint: new THREE.MeshStandardMaterial({ color: 0x14171b, roughness: 0.6, metalness: 0.6 }),
  accent: new THREE.MeshStandardMaterial({ color: 0x14181d, roughness: 0.4, metalness: 0.8 }),
};

function glowSprite(color, scale, opacity) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(color, 'rgba(0,0,0,0)'), transparent: true, opacity,
    depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  s.scale.set(scale, scale, 1);
  return s;
}

// ---------------------------------------------------------------------
// Patrol robot — tall sentry with searchlight. States: patrol → suspicious
// (detection filling) → chase → search → patrol.
// ---------------------------------------------------------------------
export class PatrolRobot {
  constructor(x1, x2, z = 0, startX = null) {
    this.x1 = x1; this.x2 = x2; this.z = z;
    this.pos = new THREE.Vector2(startX ?? (x1 + x2) / 2, 0);
    this.facing = 1;
    this.speed = 1.15;
    this.state = 'patrol';
    this.detection = 0;
    this.pauseT = 0;
    this.loseT = 0;
    this.lastSeen = new THREE.Vector2();
    this.caught = false;
    this._phase = 0;
    this._alertBeeps = 0;
    this.build();
  }

  build() {
    const g = new THREE.Group();
    // Legs — two piston columns
    this.legL = new THREE.Group(); this.legL.position.set(0, 0.95, 0.17);
    this.legR = new THREE.Group(); this.legR.position.set(0, 0.95, -0.17);
    for (const leg of [this.legL, this.legR]) {
      const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.55, 0.16), MAT.hull);
      thigh.position.y = -0.27; thigh.castShadow = true; leg.add(thigh);
      const shin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.12), MAT.hullDark);
      shin.position.y = -0.72; leg.add(shin);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.09, 0.18), MAT.joint);
      foot.position.set(0.06, -0.98, 0); foot.castShadow = true; leg.add(foot);
      g.add(leg);
    }
    // Torso — heavy armoured chest with vents and a shoulder lamp housing
    this.torso = new THREE.Group(); this.torso.position.y = 0.95;
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.85, 0.72), MAT.hull);
    chest.position.y = 0.45; chest.castShadow = true; this.torso.add(chest);
    const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.6, 0.55), MAT.accent);
    chestPlate.position.set(0.3, 0.42, 0); this.torso.add(chestPlate);
    for (let i = 0; i < 3; i++) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.4), MAT.joint);
      vent.position.set(0.36, 0.62 - i * 0.13, 0); this.torso.add(vent);
    }
    // Head with the great eye
    this.head = new THREE.Group(); this.head.position.set(0.08, 1.02, 0);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.4), MAT.hullDark);
    skull.castShadow = true; this.head.add(skull);
    this.eyeMat = new THREE.MeshStandardMaterial({ color: 0x0a0f14, emissive: 0x9fd8ff, emissiveIntensity: 2.4 });
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), this.eyeMat);
    eye.position.set(0.2, 0.02, 0); this.head.add(eye);
    this.eyeGlow = glowSprite('rgba(159,216,255,0.7)', 0.85, 0.5);
    this.eyeGlow.position.set(0.24, 0.02, 0); this.head.add(this.eyeGlow);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.36), MAT.hull);
    brow.position.set(0.2, 0.14, 0); this.head.add(brow);
    this.torso.add(this.head);
    // Arms — one holds the searchlight drum, the other hangs like a counterweight
    this.armL = new THREE.Group(); this.armL.position.set(0.05, 0.78, 0.44);
    this.armR = new THREE.Group(); this.armR.position.set(0.05, 0.78, -0.44);
    for (const [arm, left] of [[this.armL, true], [this.armR, false]]) {
      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.5, 0.13), MAT.hull);
      upper.position.y = -0.25; upper.castShadow = true; arm.add(upper);
      const claw = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.16), MAT.joint);
      claw.position.set(0.03, -0.55, 0); arm.add(claw);
      void left;
      this.torso.add(arm);
    }
    // Searchlight on the front shoulder + real spotlight + fake cone
    this.lampHead = new THREE.Group(); this.lampHead.position.set(0.34, 0.82, 0.3);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.22, 14), MAT.hullDark);
    drum.rotation.z = Math.PI / 2; this.lampHead.add(drum);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.12, 16),
      new THREE.MeshBasicMaterial({ color: 0xd9efff }));
    lens.position.x = 0.12; lens.rotation.y = Math.PI / 2; this.lampHead.add(lens);
    this.spot = new THREE.SpotLight(0xcfe6ff, 120, 22, 0.36, 0.6, 1.5);
    this.spot.position.set(0.15, 0, 0);
    this.lampHead.add(this.spot);
    this.lampHead.add(this.spot.target);
    this.spot.target.position.set(6, -2.2, 0);
    const coneLen = 7;
    this.lampCone = new THREE.Mesh(new THREE.ConeGeometry(1.55, coneLen, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xa9cfee, transparent: true, opacity: 0.075, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    this.lampCone.geometry.translate(0, -coneLen / 2, 0);
    this.lampCone.position.set(0.16, 0, 0);
    this.lampCone.rotation.z = -Math.PI / 2 + 0.32;
    this.lampHead.add(this.lampCone);
    this.torso.add(this.lampHead);
    g.add(this.torso);
    // Small red status beacon travelling up the spine
    this.beaconMat = new THREE.MeshStandardMaterial({ color: 0x150505, emissive: 0xff2a1a, emissiveIntensity: 0.8 });
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), this.beaconMat);
    beacon.position.set(-0.3, 1.72, 0); g.add(beacon);
    this.group = g;
  }

  get eyePos() { return { x: this.pos.x, y: this.pos.y + 2.15 }; }
  get danger() { return this.detection; }

  reset() {
    this.pos.set((this.x1 + this.x2) / 2, 0);
    this.state = 'patrol'; this.detection = 0; this.pauseT = 0; this.facing = 1; this.caught = false;
  }

  update(dt, t, ctx) {
    const { player, occluders, onCaught, audio } = ctx;
    const eye = this.eyePos;
    const px = player.x, py = player.eyeY;
    const dist = Math.hypot(px - eye.x, py - eye.y);
    const range = effectiveRange(9.5, player.stance);
    const sees = dist <= range && inFacingCone(eye.x, eye.y, this.facing, px, py, range + 1.2, 0.05)
      && hasLineOfSight(eye.x, eye.y, px, py, occluders.filter((o) => !(px > o.x1 && px < o.x2 && py > o.y1 && py < o.y2)));

    if (sees && this.state !== 'chase') {
      this.detection = clamp01(this.detection + detectionRate(dist, range, player.stance) * dt * 0.85);
      this.lastSeen.set(px, player.y);
      if (this.detection >= 1) {
        this.state = 'chase';
        if (audio) audio.robotAlert();
      }
    } else if (this.state === 'chase') {
      this.detection = 1;
      this.lastSeen.set(px, py);
    } else {
      this.detection = clamp01(this.detection - dt * 0.22);
    }

    let moveSpeed = 0;
    if (this.state === 'chase') {
      if (!sees) this.loseT += dt; else this.loseT = 0;
      const tx = sees ? px : this.lastSeen.x;
      const dir = Math.sign(tx - this.pos.x);
      if (dir !== 0) { this.facing = dir; moveSpeed = 3.35; }
      if (this.loseT > 2.6) { this.state = 'search'; this.loseT = 0; }
      if (Math.abs(px - this.pos.x) < 0.85 && Math.abs(player.y - this.pos.y) < 1.4 && !this.caught) {
        this.caught = true; onCaught('patrol');
      }
    } else if (this.state === 'search') {
      const dir = Math.sign(this.lastSeen.x - this.pos.x);
      if (Math.abs(this.lastSeen.x - this.pos.x) > 0.5) { this.facing = dir || this.facing; moveSpeed = 1.7; }
      else {
        this.pauseT += dt;
        this.head.rotation.y = Math.sin(t * 0.9) * 0.7;
        if (this.pauseT > 2.2) { this.state = 'patrol'; this.detection = 0.35; this.pauseT = 0; }
      }
      if (sees) { this.state = 'chase'; }
    } else {
      // Patrol between bounds, pausing to scan at each end.
      if (this.pauseT > 0) {
        this.pauseT -= dt;
        this.head.rotation.y = Math.sin(t * 1.3) * 0.55;
        if (this.pauseT <= 0) this.facing *= -1;
      } else {
        moveSpeed = this.speed;
        this.head.rotation.y *= 0.9;
        if (this.facing > 0 && this.pos.x >= this.x2) this.pauseT = 1.3;
        if (this.facing < 0 && this.pos.x <= this.x1) this.pauseT = 1.3;
      }
    }

    this.pos.x += this.facing * moveSpeed * dt;
    this.pos.x = THREE.MathUtils.clamp(this.pos.x, this.x1 - 1.5, this.x2 + 1.5);
    if (moveSpeed > 0) this._phase += dt * (moveSpeed > 2 ? 8.5 : 5.2);
    const ph = this._phase;
    const amp = moveSpeed > 0 ? 0.5 : 0.03;
    this.legL.rotation.z = Math.sin(ph) * amp;
    this.legR.rotation.z = -Math.sin(ph) * amp;
    this.armL.rotation.z = -Math.sin(ph) * amp * 0.6 - 0.15;
    this.armR.rotation.z = Math.sin(ph) * amp * 0.6 - 0.1;
    this.torso.position.y = 0.95 + Math.abs(Math.sin(ph)) * (moveSpeed > 0 ? 0.035 : 0.006);
    this.torso.rotation.z = moveSpeed > 2 ? 0.06 : 0.01;
    if (this.state !== 'search') this.head.rotation.y *= 0.92;

    // Eye + lamp tell the player what the robot knows, without UI text.
    const d = this.detection;
    const col = d < 0.45 ? new THREE.Color(0x9fd8ff) : d < 0.99 ? new THREE.Color(0xffb84d) : new THREE.Color(0xff3524);
    this.eyeMat.emissive.copy(col);
    this.eyeGlow.material.color.copy(col);
    this.beaconMat.emissiveIntensity = 0.6 + d * 2.4 + (d >= 1 ? Math.sin(t * 9) * 0.7 : 0);
    if (this.state === 'chase') {
      this.spot.target.position.set((px - this.pos.x) * this.facing, (py - eye.y) * 0.9, 0);
      this.spot.intensity = 170;
    } else {
      this.spot.target.position.set(6, -2.2, 0);
      this.spot.intensity = 110 + d * 60;
    }
    this.lampCone.material.opacity = 0.06 + d * 0.045;

    this.group.position.set(this.pos.x, this.pos.y, this.z);
    this.group.rotation.y = this.facing < 0 ? Math.PI : 0;
  }
}

// ---------------------------------------------------------------------
// Robot dog — quadruped hunter. States: patrol/sniff → stalk → chase →
// search; 'distracted' when the breaker noise pulls it away (puzzle).
// ---------------------------------------------------------------------
export class RobotDog {
  constructor(x1, x2, z = 0.9) {
    this.x1 = x1; this.x2 = x2; this.z = z;
    this.pos = new THREE.Vector2((x1 + x2) / 2, 0);
    this.facing = 1;
    this.state = 'patrol';
    this.detection = 0;
    this.pauseT = 0;
    this.loseT = 0;
    this.distractT = 0;
    this.distractTarget = new THREE.Vector2();
    this.lastSeen = new THREE.Vector2();
    this.caught = false;
    this._phase = 0;
    this._leapV = 0;
    this._leapY = 0;
    this.build();
  }

  build() {
    const g = new THREE.Group();
    this.bodyG = new THREE.Group(); this.bodyG.position.y = 0.62; g.add(this.bodyG);
    const hull = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.34, 0.34), MAT.hull);
    hull.castShadow = true; this.bodyG.add(hull);
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.1, 0.18), MAT.hullDark);
    spine.position.y = 0.2; this.bodyG.add(spine);
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.38, 0.38), MAT.accent);
    chest.position.set(0.34, -0.02, 0); chest.castShadow = true; this.bodyG.add(chest);
    // Head (snout dips by state)
    this.head = new THREE.Group(); this.head.position.set(0.55, 0.1, 0);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.26, 0.28), MAT.hull);
    skull.castShadow = true; this.head.add(skull);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.15, 0.17), MAT.hullDark);
    snout.position.set(0.26, -0.05, 0); this.head.add(snout);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x0a0a0a, emissive: 0xff2211, emissiveIntensity: 1.4 }));
    nose.position.set(0.4, -0.03, 0); this.head.add(nose);
    this.eyeMatL = new THREE.MeshStandardMaterial({ color: 0x100505, emissive: 0xff3524, emissiveIntensity: 1.8 });
    for (const s of [1, -1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), this.eyeMatL);
      eye.position.set(0.18, 0.04, s * 0.1); this.head.add(eye);
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.09), MAT.joint);
      ear.position.set(-0.1, 0.2, s * 0.1); ear.rotation.z = -0.35; this.head.add(ear);
    }
    this.eyeGlow = glowSprite('rgba(255,53,36,0.75)', 0.4, 0.4);
    this.eyeGlow.position.set(0.2, 0.04, 0.12); this.head.add(this.eyeGlow);
    this.bodyG.add(this.head);
    // Tail antenna
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.5, 6), MAT.joint);
    tail.position.set(-0.55, 0.18, 0); tail.rotation.z = 0.8; this.bodyG.add(tail);
    // Legs
    this.legs = [];
    for (const [lx, lz] of [[0.36, 0.13], [0.36, -0.13], [-0.36, 0.13], [-0.36, -0.13]]) {
      const leg = new THREE.Group(); leg.position.set(lx, 0.52, lz);
      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.34, 0.09), MAT.hullDark);
      upper.position.y = -0.17; upper.castShadow = true; leg.add(upper);
      const paw = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.1), MAT.joint);
      paw.position.set(0.03, -0.36, 0); leg.add(paw);
      g.add(leg); this.legs.push(leg);
    }
    this.group = g;
  }

  get danger() { return this.detection; }
  get eyePos() { return { x: this.pos.x + this.facing * 0.4, y: this.pos.y + 0.68 }; }

  reset() {
    this.pos.set((this.x1 + this.x2) / 2, 0);
    this.state = 'patrol'; this.detection = 0; this.pauseT = 0; this.distractT = 0; this.caught = false; this._leapY = 0; this._leapV = 0;
  }

  /** Called by the breaker puzzle: investigate the noise for a few seconds. */
  distract(x, y, duration = 7) {
    this.state = 'distracted';
    this.distractTarget.set(x, y);
    this.distractT = duration;
    this.detection = Math.min(this.detection, 0.4);
  }

  update(dt, t, ctx) {
    const { player, occluders, groundYAt, onCaught, audio } = ctx;
    const eye = this.eyePos;
    const px = player.x, py = player.eyeY;
    const dist = Math.hypot(px - eye.x, py - eye.y);
    const stance = player.stance;
    // Dogs hunt by sound + smell as much as sight.
    const hearRange = stance === 'run' ? 8.5 : stance === 'walk' ? 5.5 : stance === 'still' ? 2.2 : stance === 'crouch' ? 3.2 : 5;
    const sightRange = effectiveRange(7.5, stance);
    const sees = dist <= sightRange && inFacingCone(eye.x, eye.y, this.facing, px, py, sightRange + 1, -0.25)
      && hasLineOfSight(eye.x, eye.y, px, py, occluders.filter((o) => !(px > o.x1 && px < o.x2 && py > o.y1 && py < o.y2)));
    const hears = dist <= hearRange && Math.abs(player.y - this.pos.y) < 1.6;
    const senses = sees || hears;

    if (this.state === 'distracted') {
      this.distractT -= dt;
      // Broken only by stepping on it — or by being clearly seen while close.
      if (dist < 0.55 || (dist < 1.15 && sees)) {
        this.state = 'chase'; this.detection = 1;
      } else if (this.distractT <= 0) {
        this.state = 'patrol'; this.detection = 0.3;
      }
    } else if (senses) {
      const rate = (sees ? detectionRate(dist, sightRange, stance) : 0.55) * (hears && stance === 'run' ? 1.5 : 1);
      this.detection = clamp01(this.detection + rate * dt * (sees ? 1.15 : 0.8));
      this.lastSeen.set(px, player.y);
      if (this.detection >= 1 && this.state !== 'chase') {
        this.state = 'chase';
        if (audio) audio.dogBark(dist);
      } else if (this.detection > 0.25 && this.state === 'patrol') {
        this.state = 'stalk';
      }
    } else if (this.state !== 'chase') {
      this.detection = clamp01(this.detection - dt * 0.18);
      if (this.detection < 0.2 && this.state === 'stalk') this.state = 'patrol';
    }

    let moveSpeed = 0;
    let moveDir = 0;
    let sniffing = false;
    if (this.state === 'distracted') {
      const dx = this.distractTarget.x - this.pos.x;
      if (Math.abs(dx) > 0.8) { moveDir = Math.sign(dx); moveSpeed = 3.1; }
      else sniffing = true;
    } else if (this.state === 'chase') {
      const fresh = sees || dist < 2.6;
      if (fresh) { this.loseT = 0; this.lastSeen.set(px, player.y); }
      else this.loseT += dt;
      const tx = fresh ? px : this.lastSeen.x;
      const dx = tx - this.pos.x;
      if (Math.abs(dx) > 0.3) { moveDir = Math.sign(dx); moveSpeed = 4.85; }
      if (this.loseT > 1.8) { this.state = 'search'; this.loseT = 0; this.detection = 0.7; }
      if (Math.abs(px - this.pos.x) < 0.72 && Math.abs(player.y - this.pos.y) < 0.9 && !this.caught) {
        this.caught = true; onCaught('dog');
      }
    } else if (this.state === 'stalk') {
      const dx = this.lastSeen.x - this.pos.x;
      if (Math.abs(dx) > 0.6) { moveDir = Math.sign(dx); moveSpeed = 2.0; }
      else sniffing = true;
    } else if (this.state === 'search') {
      const dx = this.lastSeen.x - this.pos.x;
      if (Math.abs(dx) > 0.5) { moveDir = Math.sign(dx); moveSpeed = 1.8; }
      else {
        sniffing = true;
        this.pauseT += dt;
        if (this.pauseT > 2.4) { this.state = 'patrol'; this.pauseT = 0; this.detection = 0.25; }
      }
    } else {
      // patrol / sniff cycle inside its ground
      if (this.pauseT > 0) {
        this.pauseT -= dt; sniffing = true;
        if (this.pauseT <= 0) this.facing *= -1;
      } else {
        moveDir = this.facing; moveSpeed = 1.25;
        if (this.facing > 0 && this.pos.x >= this.x2) this.pauseT = 1.6 + Math.random();
        if (this.facing < 0 && this.pos.x <= this.x1) this.pauseT = 1.6 + Math.random();
      }
    }

    if (moveDir !== 0) {
      this.facing = moveDir;
      // Leap small rises/barriers instead of clipping through them.
      const aheadX = this.pos.x + moveDir * 0.75;
      const groundAhead = groundYAt(aheadX, this.pos.y + 0.45);
      if (groundAhead > this.pos.y + 0.5 && this._leapY <= 0.01) this._leapV = 5.2;
      this.pos.x += moveDir * moveSpeed * dt;
    }
    // Vertical: follow ground, plus leap arc.
    if (this._leapV !== 0 || this._leapY > 0) {
      this._leapY += this._leapV * dt;
      this._leapV -= 13 * dt;
      if (this._leapY <= 0) { this._leapY = 0; this._leapV = 0; }
    }
    const gy = groundYAt(this.pos.x, this.pos.y + 0.45);
    this.pos.y += ((gy + this._leapY) - this.pos.y) * Math.min(1, dt * 14);

    if (moveSpeed > 0) this._phase += dt * (moveSpeed > 3.5 ? 13 : 8);
    const ph = this._phase;
    const gallop = moveSpeed > 3.5;
    const amp = moveSpeed > 0 ? (gallop ? 0.85 : 0.5) : 0;
    this.legs[0].rotation.z = Math.sin(ph) * amp;
    this.legs[3].rotation.z = Math.sin(ph) * amp;
    this.legs[1].rotation.z = -Math.sin(ph) * amp;
    this.legs[2].rotation.z = -Math.sin(ph) * amp;
    this.bodyG.position.y = 0.62 + (moveSpeed > 0 ? Math.abs(Math.sin(ph)) * 0.05 : Math.sin(t * 2) * 0.008);
    this.bodyG.rotation.z = gallop ? Math.sin(ph) * 0.07 : 0;
    // Head: low sniffing when unsure, level and locked when hunting.
    const headTarget = sniffing ? -0.55 + Math.sin(t * 3.4) * 0.08 : this.state === 'chase' ? -0.05 : -0.18;
    this.head.rotation.z += (headTarget - this.head.rotation.z) * Math.min(1, dt * 6);
    const d = this.detection;
    this.eyeMatL.emissiveIntensity = 1.1 + d * 2.6;
    this.eyeGlow.material.opacity = 0.25 + d * 0.5;

    this.group.position.set(this.pos.x, this.pos.y, this.z);
    this.group.rotation.y = this.facing < 0 ? Math.PI : 0;
  }
}

// ---------------------------------------------------------------------
// Passive humans — the exhausted population under robot supervision.
// Slow loops, bowed heads, dark aura. They never notice Vanessa.
// ---------------------------------------------------------------------
export class PassiveHuman {
  constructor(x1, x2, z, speed = 0.55, tint = 0x2c2f36) {
    this.x1 = x1; this.x2 = x2; this.z = z;
    this.speed = speed;
    this.pos = x1 + Math.random() * (x2 - x1);
    this.facing = Math.random() > 0.5 ? 1 : -1;
    this.pauseT = Math.random() * 3;
    this._phase = Math.random() * 10;
    const g = new THREE.Group();
    const coat = new THREE.MeshStandardMaterial({ color: tint, roughness: 1 });
    const skin = new THREE.MeshStandardMaterial({ color: 0x8f8478, roughness: 0.9 });
    this.legL = new THREE.Group(); this.legL.position.set(0, 0.78, 0.07);
    this.legR = new THREE.Group(); this.legR.position.set(0, 0.78, -0.07);
    for (const leg of [this.legL, this.legR]) {
      const geo = new THREE.CylinderGeometry(0.05, 0.04, 0.78, 7);
      geo.translate(0, -0.39, 0);
      const m = new THREE.Mesh(geo, coat); leg.add(m); g.add(leg);
    }
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.85, 10), coat);
    body.position.y = 1.18; body.castShadow = true; g.add(body);
    this.armL = new THREE.Group(); this.armL.position.set(0, 1.5, 0.2);
    this.armR = new THREE.Group(); this.armR.position.set(0, 1.5, -0.2);
    for (const arm of [this.armL, this.armR]) {
      const geo = new THREE.CylinderGeometry(0.04, 0.035, 0.6, 7);
      geo.translate(0, -0.3, 0);
      arm.add(new THREE.Mesh(geo, coat));
      arm.rotation.z = 0.12;
      g.add(arm);
    }
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), skin);
    head.position.set(0.05, 1.72, 0); head.rotation.z = 0.35; g.add(head);
    // The dark, almost-black atmosphere around them (versus Vanessa's light)
    const aura = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture('rgba(2,3,6,0.85)', 'rgba(2,3,6,0)'), transparent: true, opacity: 0.5, depthWrite: false,
    }));
    aura.scale.set(1.9, 1.9, 1); aura.position.y = 1.1;
    g.add(aura);
    this.group = g;
    this.body = body;
  }

  update(dt, t, groundYAt) {
    if (this.pauseT > 0) {
      this.pauseT -= dt;
    } else {
      this.pos += this.facing * this.speed * dt;
      this._phase += dt * 4.2;
      if (this.pos > this.x2) { this.pos = this.x2; this.facing = -1; this.pauseT = 1 + Math.random() * 3; }
      if (this.pos < this.x1) { this.pos = this.x1; this.facing = 1; this.pauseT = 1 + Math.random() * 3; }
    }
    const moving = this.pauseT <= 0;
    const sw = moving ? Math.sin(this._phase) * 0.32 : 0;
    this.legL.rotation.z = sw; this.legR.rotation.z = -sw;
    this.armL.rotation.z = 0.12 - sw * 0.7; this.armR.rotation.z = 0.12 + sw * 0.7;
    this.body.rotation.z = 0.09; // permanently stooped by exhaustion
    const gy = groundYAt ? groundYAt(this.pos, 2) : 0;
    this.group.position.set(this.pos, gy + (moving ? Math.abs(Math.sin(this._phase)) * 0.015 : 0), this.z);
    this.group.rotation.y = this.facing < 0 ? Math.PI : 0;
    void t;
  }
}
