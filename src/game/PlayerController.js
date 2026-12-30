// PlayerController — 2.5D side-view movement with hand-rolled AABB physics.
// Walking, running, jumping, crouching and ladder climbing, per the design
// doc (Phase 6). The world is real 3D; gameplay lives on the X/Y plane so
// camera composition stays cinematic (INSIDE-style side framing).
import * as THREE from 'three';

const GRAVITY = -19;
const WALK = 2.5, RUN = 4.7;
const JUMP_V = 7.6;

export class PlayerController {
  constructor(model, colliders, ladders, hooks = {}) {
    this.m = model;               // Vanessa instance (has .group + .animate)
    this.colliders = colliders;
    this.ladders = ladders;
    this.hooks = hooks;           // { onFootstep(running), onJump(), onLand() }
    this.pos = new THREE.Vector2(-31, 0); // feet centre
    this.vel = new THREE.Vector2(0, 0);
    this.facing = 1;
    this.grounded = false;
    this.crouch01 = 0;
    this.climbing = false;
    this.climbLadder = null;
    this.width = 0.46;
    this.standH = 1.06;
    this.crouchH = 0.66;
    this._wasGrounded = false;
    this._stepAcc = 0;
    this._coyote = 0;
    this._jumpBuffer = 0;
    this.minY = (colliders.length ? Math.min(...colliders.map((c) => c.y1)) : 0) - 2;
  }

  get height() { return THREE.MathUtils.lerp(this.standH, this.crouchH, this.crouch01); }
  get x() { return this.pos.x; }
  get y() { return this.pos.y; }
  get eyeY() { return this.pos.y + this.height * 0.85; }
  /** Posture label used by stealth (Stealth.js). */
  get stance() {
    if (this.climbing) return 'climb';
    if (this.crouch01 > 0.5) return Math.abs(this.vel.x) > 0.4 ? 'crouch' : 'still';
    if (!this.grounded) return 'walk';
    if (Math.abs(this.vel.x) > 3.4) return 'run';
    if (Math.abs(this.vel.x) > 0.2) return 'walk';
    return 'still';
  }

  spawn(x, y, facing = 1) {
    this.pos.set(x, y);
    this.vel.set(0, 0);
    this.facing = facing;
    this.climbing = false;
    this.crouch01 = 0;
    this._syncMesh(0);
  }

  _overlaps(c, x, y, h) {
    const hw = this.width / 2;
    return x + hw > c.x1 && x - hw < c.x2 && y + h > c.y1 && y < c.y2 - 0.001;
  }

  _ladderAt(x, y) {
    for (const l of this.ladders) {
      if (Math.abs(x - l.x) < 0.55 && y > l.y1 - 0.6 && y < l.y2 + 0.3) return l;
    }
    return null;
  }

  update(dt, input, t) {
    const stanceH = this.height;
    const wantCrouch = input.crouch && !this.climbing && this.grounded;
    const targetCrouch = wantCrouch ? 1 : 0;
    this.crouch01 += (targetCrouch - this.crouch01) * Math.min(1, dt * 12);
    if (Math.abs(this.crouch01 - targetCrouch) < 0.02) this.crouch01 = targetCrouch;

    // --- Ladder attach / detach ---
    if (!this.climbing) {
      const lad = this._ladderAt(this.pos.x, this.pos.y);
      if (lad && (input.up || input.down) && (this.grounded || input.up)) {
        this.climbing = true; this.climbLadder = lad;
        this.pos.x = lad.x; this.vel.set(0, 0);
        if (input.down && !this.grounded) { /* grabbed mid-air by a pipe */ }
      }
    } else {
      const lad = this.climbLadder;
      const climbSpeed = 2.1;
      let cy = 0;
      if (input.up) cy += climbSpeed;
      if (input.down) cy -= climbSpeed;
      this.pos.y += cy * dt;
      this.pos.x = lad.x;
      if (this.pos.y <= lad.y1) { this.pos.y = lad.y1; this.climbing = false; this.grounded = true; }
      if (this.pos.y >= lad.y2) { this.pos.y = lad.y2; this.climbing = false; this.grounded = false; this.vel.y = 0; }
      if (input.jump) { this.climbing = false; this.vel.y = JUMP_V * 0.8; this.vel.x = -this.facing * 1.2; this._jumpBuffer = 0; }
      else if (input.move !== 0 && cy === 0 && this.pos.y > lad.y1 + 0.05 && this.pos.y < lad.y2 - 0.05) {
        this.climbing = false; this.vel.x = input.move * 1.5;
      }
      // Ground collision while climbing down onto a floor
      if (this.climbing) {
        for (const c of this.colliders) {
          if (this._overlaps(c, this.pos.x, this.pos.y - 0.02, this.height) && this.pos.y > c.y1 && this.pos.y < c.y2) {
            // pushed out sideways handled by ladder x lock; stand if feet inside floor top region
            if (Math.abs(this.pos.y - c.y2) < 0.4 || Math.abs(this.pos.y - c.y1) > 0) { /* keep climbing */ }
          }
        }
      }
      this.vel.x = 0; this.vel.y = cy;
      this._syncMesh(t, true);
      return;
    }

    // --- Horizontal movement ---
    const maxSpeed = input.run && !wantCrouch ? RUN : (wantCrouch ? 1.5 : WALK);
    const accel = this.grounded ? 14 : 6;
    let targetVx = 0;
    if (input.move !== 0) {
      targetVx = input.move * maxSpeed;
      this.facing = input.move;
    }
    const rate = (this.grounded ? 12 : 3.5) * dt;
    this.vel.x += (targetVx - this.vel.x) * Math.min(1, rate * accel / 6);
    if (input.move === 0 && this.grounded) this.vel.x *= Math.max(0, 1 - dt * 14);

    // --- Jump (coyote time + buffer make it forgiving, never unfair) ---
    if (input.jump) this._jumpBuffer = 0.12; else this._jumpBuffer -= dt;
    if (this.grounded) this._coyote = 0.1; else this._coyote -= dt;
    if (this._jumpBuffer > 0 && (this.grounded || this._coyote > 0) && !wantCrouch) {
      this.vel.y = JUMP_V;
      this.grounded = false;
      this._jumpBuffer = 0; this._coyote = 0;
      if (this.hooks.onJump) this.hooks.onJump();
    }

    // --- Gravity + integration with axis-separated collision ---
    this.vel.y += GRAVITY * dt;
    if (this.vel.y < -16) this.vel.y = -16;

    // X axis (with a small step-up assist so ledges and crates flow)
    this.pos.x += this.vel.x * dt;
    for (const c of this.colliders) {
      if (this._overlaps(c, this.pos.x, this.pos.y, this.height)) {
        const stepUp = c.y2 - this.pos.y;
        if (stepUp > 0 && stepUp <= 0.6 && this.vel.y <= 0.5) {
          let blocked = false;
          for (const o of this.colliders) {
            if (o !== c && this._overlaps(o, this.pos.x, c.y2 + 0.001, this.height)) { blocked = true; break; }
          }
          if (!blocked) { this.pos.y = c.y2; continue; }
        }
        const hw = this.width / 2;
        if (this.vel.x > 0) this.pos.x = c.x1 - hw - 0.001;
        else if (this.vel.x < 0) this.pos.x = c.x2 + hw + 0.001;
        else {
          // Stationary overlap (spawn/step edge): exit by the nearer side.
          const penWest = (this.pos.x + hw) - c.x1;
          const penEast = c.x2 - (this.pos.x - hw);
          this.pos.x = penWest <= penEast ? c.x1 - hw - 0.001 : c.x2 + hw + 0.001;
        }
        this.vel.x = 0;
      }
    }

    // Y axis — land only if the feet were above (or just at) the top last
    // frame. Side penetrations are pushed out on X next frame and must
    // NEVER teleport the player on top of a wall.
    const wasGrounded = this.grounded;
    const prevVy = this.vel.y;
    const prevFeet = this.pos.y;
    this.pos.y += this.vel.y * dt;
    this.grounded = false;
    for (const c of this.colliders) {
      if (this._overlaps(c, this.pos.x, this.pos.y, this.height)) {
        if (prevVy <= 0 && prevFeet >= c.y2 - 0.35) {
          this.pos.y = c.y2; this.vel.y = 0; this.grounded = true;
        } else if (prevVy > 0 && prevFeet + this.height <= c.y1 + 0.35) {
          this.pos.y = c.y1 - this.height - 0.001; this.vel.y = 0;
        }
        // else: horizontal penetration — X resolution next frame pushes out.
      }
    }
    // World floor safety (level geometry should always provide colliders).
    // minY derives from the lowest collider in the world (-2 pre-tunnel,
    // -4.65 with the Chapter 04 pit), so underground floors work too.
    if (this.pos.y < this.minY) { this.pos.y = this.minY; this.vel.y = 0; this.grounded = true; }

    if (this.grounded && !wasGrounded && prevVy < -3 && this.hooks.onLand) this.hooks.onLand();

    // Footstep events timed to stride
    if (this.grounded && Math.abs(this.vel.x) > 0.5) {
      this._stepAcc += Math.abs(this.vel.x) * dt;
      const stride = input.run ? 1.7 : 1.25;
      if (this._stepAcc > stride) { this._stepAcc = 0; if (this.hooks.onFootstep) this.hooks.onFootstep(input.run && !wantCrouch); }
    }

    this._syncMesh(t, false);
    void stanceH;
  }

  _syncMesh(t, climbing) {
    this.m.group.position.set(this.pos.x, this.pos.y, 0);
    this.m.animate(0.016, t, {
      speed: this.vel.x,
      moving: Math.abs(this.vel.x) > 0.25 || climbing,
      running: Math.abs(this.vel.x) > 3.2,
      grounded: this.grounded || climbing,
      vy: this.vel.y,
      crouch01: this.crouch01,
      climbing,
      facing: this.facing,
    });
  }
}
