// Vanessa — original character model built from primitives, animated
// procedurally. Design rules (doc Phase 3): about 10 years old, short,
// small silhouette, no visible facial features, no dialogue. She reads
// through posture and movement. A faint warm halo/light surrounds her:
// a visual metaphor for creativity and independent thought — not a power.
import * as THREE from 'three';
import { glowTexture } from '../render/Textures.js';

function limb(mat, rTop, rBot, len) {
  // Pivot at the top so rotation swings from the shoulder/hip.
  const geo = new THREE.CylinderGeometry(rTop, rBot, len, 8);
  geo.translate(0, -len / 2, 0);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

export class Vanessa {
  constructor() {
    this.group = new THREE.Group();
    const coat = new THREE.MeshStandardMaterial({ color: 0x232733, roughness: 0.85, metalness: 0.05 });
    const coatDark = new THREE.MeshStandardMaterial({ color: 0x171b23, roughness: 0.9, metalness: 0.05 });
    const skin = new THREE.MeshStandardMaterial({ color: 0xcbb9a4, roughness: 0.75, metalness: 0 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x14100d, roughness: 0.95 });
    const scarfMat = new THREE.MeshStandardMaterial({ color: 0x7a2e26, roughness: 0.9 });

    // Legs (pivot groups at hips, y≈0.44)
    this.legL = new THREE.Group(); this.legL.position.set(0, 0.44, 0.055);
    this.legR = new THREE.Group(); this.legR.position.set(0, 0.44, -0.055);
    for (const [leg, mat] of [[this.legL, coatDark], [this.legR, coatDark]]) {
      leg.add(limb(mat, 0.045, 0.038, 0.4));
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.07), coatDark);
      boot.position.set(0.03, -0.415, 0); boot.castShadow = true;
      leg.add(boot);
      this.group.add(leg);
    }

    // Coat torso — tapered cylinder, open storytelling silhouette
    this.body = new THREE.Group(); this.body.position.y = 0.4;
    const coatMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.165, 0.46, 12), coat);
    coatMesh.position.y = 0.23; coatMesh.castShadow = true;
    this.body.add(coatMesh);
    const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 10), coat);
    shoulders.scale.set(1, 0.62, 1.25); shoulders.position.y = 0.45; shoulders.castShadow = true;
    this.body.add(shoulders);

    // Arms (pivot at shoulders)
    this.armL = new THREE.Group(); this.armL.position.set(0, 0.44, 0.135);
    this.armR = new THREE.Group(); this.armR.position.set(0, 0.44, -0.135);
    for (const arm of [this.armL, this.armR]) {
      arm.add(limb(coat, 0.036, 0.03, 0.34));
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), skin);
      hand.position.y = -0.36; arm.add(hand);
      this.body.add(arm);
    }

    // Head — faceless; hair mass + fringe shadow. A tiny nose shadow only.
    this.head = new THREE.Group(); this.head.position.y = 0.56;
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.105, 18, 14), skin);
    skull.position.y = 0.06; skull.castShadow = true;
    this.head.add(skull);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.112, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
    hair.position.set(-0.012, 0.075, 0); hair.rotation.z = 0.25;
    this.head.add(hair);
    const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.12, 0.13, 14, 1, true), hairMat);
    bob.position.set(-0.02, 0.0, 0);
    this.head.add(bob);
    // Scarf — the one warm colour accent on her silhouette
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.028, 8, 16), scarfMat);
    scarf.rotation.x = Math.PI / 2; scarf.position.y = -0.045;
    this.head.add(scarf);
    const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.02), scarfMat);
    scarfTail.position.set(-0.13, -0.1, 0.02); scarfTail.rotation.z = 0.5;
    this.head.add(scarfTail);
    this.body.add(this.head);
    this.group.add(this.body);

    // Subtle warm halo — light + soft glow sprite (kept "barely visible")
    this.haloLight = new THREE.PointLight(0xffc98a, 2.2, 3.4, 2);
    this.haloLight.position.y = 0.75;
    this.group.add(this.haloLight);
    this.haloSprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture('rgba(255,214,160,0.55)', 'rgba(255,214,160,0)'),
      transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    this.haloSprite.scale.set(1.15, 1.15, 1);
    this.haloSprite.position.y = 0.62;
    this.group.add(this.haloSprite);

    this._phase = 0;
    this._scarfTail = scarfTail;
  }

  /**
   * state: { speed (m/s signed by facing handled outside), moving, running,
   *          grounded, vy, crouch01, climbing, facing }
   */
  animate(dt, t, s) {
    this.group.rotation.y = s.facing < 0 ? Math.PI : 0;
    const speedAbs = Math.abs(s.speed || 0);
    if (s.moving && s.grounded) this._phase += dt * (s.running ? 11.5 : 8.0);
    const ph = this._phase;
    const swing = s.climbing ? 0.55 : s.running ? 0.85 : 0.5;
    const amp = s.moving && s.grounded ? swing : 0;
    const legSwing = Math.sin(ph) * amp;
    const armSwing = Math.sin(ph) * amp * 0.85;

    if (s.climbing) {
      const c = Math.sin(t * 5) * 0.5;
      this.legL.rotation.z = -c * 0.7; this.legR.rotation.z = c * 0.7;
      this.armL.rotation.z = -0.7 - c * 0.4; this.armR.rotation.z = -2.2 + c * 0.4;
      this.body.rotation.z = 0.08;
    } else if (!s.grounded) {
      // Airborne: legs trail, arms reach — vulnerability, not heroics.
      const rising = (s.vy || 0) > 0;
      this.legL.rotation.z = rising ? -0.35 : 0.25;
      this.legR.rotation.z = rising ? 0.15 : -0.45;
      this.armL.rotation.z = rising ? -0.9 : -0.35;
      this.armR.rotation.z = rising ? -1.25 : -0.6;
      this.body.rotation.z = THREE.MathUtils.clamp(-(s.vy || 0) * 0.012, -0.14, 0.18);
    } else if (s.crouch01 > 0.05) {
      const c = s.crouch01;
      this.legL.rotation.z = -0.9 * c + legSwing * 0.3 * (1 - c);
      this.legR.rotation.z = 0.35 * c - legSwing * 0.3 * (1 - c);
      this.armL.rotation.z = -0.55 * c - armSwing * 0.4;
      this.armR.rotation.z = -0.75 * c + armSwing * 0.4;
      this.body.rotation.z = 0.34 * c;
      this.body.position.y = 0.4 - 0.17 * c;
    } else {
      this.legL.rotation.z = legSwing;
      this.legR.rotation.z = -legSwing;
      this.armL.rotation.z = -armSwing - 0.06;
      this.armR.rotation.z = armSwing - 0.06;
      this.body.rotation.z = (s.running ? 0.13 : 0.03) ;
      this.body.position.y = 0.4 + Math.abs(Math.sin(ph)) * (s.moving ? 0.018 : 0);
    }
    if (s.climbing) this.body.position.y = 0.4;

    // Idle breathing + head micro-movement. She notices things before speaking.
    const breathe = Math.sin(t * 1.7) * 0.006;
    this.body.position.y += breathe * (s.moving ? 0.3 : 1);
    this.head.rotation.z = s.crouch01 > 0.5 ? -0.18 : Math.sin(t * 0.6) * 0.035;
    this.head.rotation.x = s.crouch01 > 0.5 ? 0.12 : 0;
    if (this._scarfTail) this._scarfTail.rotation.z = 0.5 + Math.sin(t * 2.3 + ph) * 0.12 + speedAbs * 0.05;

    // Halo breathes very subtly; brighter while she is still and unafraid.
    const calm = !s.moving && s.grounded ? 1 : 0.75;
    this.haloLight.intensity = (1.9 + Math.sin(t * 1.3) * 0.35) * calm;
    this.haloSprite.material.opacity = 0.13 + Math.sin(t * 1.3) * 0.03;
  }
}
