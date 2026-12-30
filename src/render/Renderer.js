// Renderer — WebGL setup, cinematic colour, fog, environment reflections
// and adaptive quality (design doc Phase 5 & 10). No post-processing chain:
// bloom is faked with additive glow sprites, which keeps 60 FPS honest on
// modest hardware while bright sources still halo.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const QUALITY_TIERS = ['low', 'medium', 'high'];

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x070b12);
    this.scene.fog = new THREE.FogExp2(0x0a1018, 0.019);

    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 320);

    // Image-based light so wet asphalt and puddles carry reflections.
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.22;
    pmrem.dispose();

    this.tier = 'high';
    this.autoTier = 'high';
    this._frameEma = 16;
    this._slowTime = 0;
    this.qualityMode = 'auto'; // 'auto' | 'high' | 'medium' | 'low'
    this.shadowLights = [];
    this.rain = null; // set by Level (adaptive rain count)
    this.resize();
  }

  registerShadowLight(light) { this.shadowLights.push(light); }

  setTier(tier) {
    if (!QUALITY_TIERS.includes(tier)) tier = 'high';
    this.tier = tier;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pr = tier === 'high' ? Math.min(dpr, 2) : tier === 'medium' ? Math.min(dpr, 1.5) : 1;
    this.renderer.setPixelRatio(pr);
    const shadowSize = tier === 'high' ? 2048 : 1024;
    for (const l of this.shadowLights) {
      if (l.shadow && l.shadow.mapSize.x !== shadowSize) {
        l.shadow.mapSize.set(shadowSize, shadowSize);
        if (l.shadow.map) { l.shadow.map.dispose(); l.shadow.map = null; }
      }
    }
    if (this.rain) this.rain.setCount(tier === 'low' ? 700 : tier === 'medium' ? 1200 : 1800);
    this.resize();
  }

  setQualityMode(mode) {
    this.qualityMode = mode;
    if (mode !== 'auto') { this.autoTier = mode; this.setTier(mode); }
    else this.setTier(this.autoTier);
  }

  /** Call every frame with real frame ms; returns tier after adaptation. */
  updateAdaptive(frameMs) {
    this._frameEma = this._frameEma * 0.95 + frameMs * 0.05;
    if (this.qualityMode !== 'auto') return this.tier;
    if (this._frameEma > 26) this._slowTime += frameMs / 1000; else this._slowTime = Math.max(0, this._slowTime - frameMs / 1000);
    if (this._slowTime > 2.5) {
      this._slowTime = 0;
      if (this.autoTier === 'high') this.autoTier = 'medium';
      else if (this.autoTier === 'medium') this.autoTier = 'low';
      this.setTier(this.autoTier);
    }
    return this.tier;
  }

  resize() {
    const w = window.innerWidth || 1280, h = window.innerHeight || 720;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  render() { this.renderer.render(this.scene, this.camera); }
}
