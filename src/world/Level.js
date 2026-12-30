// Level — the handcrafted continuous world for Chapters 01–03:
//   Chapter 01  The Last Home    (house interior, x −35 … −14)
//   Chapter 02  The Rain         (rainy residential street, x −14 … 46)
//   Chapter 03  The Hunters      (alley + maintenance gate, x 46 … 82)
//
// Built from reusable architectural components (walls, windows, signs,
// pipes, crates,dumpsters, vehicles) with procedural canvas materials.
// Story-critical scenes are composed by hand — nothing here is randomly
// generated narrative content. Deterministic seeds only affect grime.
import * as THREE from 'three';
import {
  asphaltTexture, concreteTexture, brickTexture, plasterTexture, woodTexture,
  rustTexture, facadeTexture, signTexture, glowTexture, rainStreakTexture, seededRng,
} from '../render/Textures.js';
import {
  GEN_FIRST, PLAYABLE_MAX, genBaseY, genLen, genStartX, genEndX,
  genDoors, genSwitchesPerDoor, genPatrols, genDogs, genHasGap, chapterByNumber,
} from '../game/Chapters.js';

export function buildLevel(scene) {
  const colliders = [];
  const occluders = [];
  const ladders = [];
  const animated = [];
  const refs = {};
  const group = new THREE.Group();
  scene.add(group);
  const rng = seededRng(20261230);

  // ---------- shared materials ----------
  const M = {
    asphalt: new THREE.MeshStandardMaterial({ map: asphaltTexture(11, 14, 3), roughness: 0.34, metalness: 0.12, envMapIntensity: 0.7 }),
    concrete: new THREE.MeshStandardMaterial({ map: concreteTexture(23, 8, 1), roughness: 0.6, metalness: 0.05 }),
    concreteDark: new THREE.MeshStandardMaterial({ map: concreteTexture(29, 5, 2, '#2c3036'), roughness: 0.7, metalness: 0.05 }),
    brick: new THREE.MeshStandardMaterial({ map: brickTexture(37, 5, 2), roughness: 0.85 }),
    brickDark: new THREE.MeshStandardMaterial({ map: brickTexture(43, 4, 3, '#2e2a2c'), roughness: 0.9 }),
    plaster: new THREE.MeshStandardMaterial({ map: plasterTexture(41, 4, 1), roughness: 0.92 }),
    wood: new THREE.MeshStandardMaterial({ map: woodTexture(53, 5, 2), roughness: 0.8 }),
    woodDark: new THREE.MeshStandardMaterial({ color: 0x2e2117, roughness: 0.9 }),
    rust: new THREE.MeshStandardMaterial({ map: rustTexture(67, 2, 1), roughness: 0.55, metalness: 0.55 }),
    darkMetal: new THREE.MeshStandardMaterial({ color: 0x23272d, roughness: 0.45, metalness: 0.75 }),
    pipe: new THREE.MeshStandardMaterial({ color: 0x3a4046, roughness: 0.5, metalness: 0.7 }),
    puddle: new THREE.MeshStandardMaterial({ color: 0x111c26, roughness: 0.05, metalness: 0.65, envMapIntensity: 1.4 }),
    silhouette: new THREE.MeshBasicMaterial({ color: 0x05080d }),
    silhouetteFar: new THREE.MeshBasicMaterial({ color: 0x0a1119 }),
  };

  // ---------- helpers ----------
  function box(parent, w, h, d, x, yBottom, z, mat, opts = {}) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, yBottom + h / 2, z);
    mesh.castShadow = opts.castShadow !== false;
    mesh.receiveShadow = true;
    parent.add(mesh);
    if (opts.collide || opts.occlude) {
      const c = { x1: x - w / 2, x2: x + w / 2, y1: yBottom, y2: yBottom + h };
      if (opts.collide) colliders.push(c);
      if (opts.occlude) occluders.push(c);
      if (opts.id) c.__id = opts.id;
      mesh.userData.collider = c;
      return { mesh, collider: c };
    }
    return { mesh };
  }

  function groundYAt(x, maxY = Infinity) {
    let best = -Infinity;
    for (const c of colliders) {
      if (x >= c.x1 && x <= c.x2 && c.y2 <= maxY + 0.01 && c.y2 > best) best = c.y2;
    }
    return best === -Infinity ? 0 : best;
  }

  // ---------- global lights ----------
  const ambient = new THREE.HemisphereLight(0x35445c, 0x0b0d10, 0.55);
  scene.add(ambient);
  const moon = new THREE.DirectionalLight(0x8fb0d8, 1.15);
  moon.position.set(-18, 26, 14);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  moon.shadow.camera.left = -26; moon.shadow.camera.right = 26;
  moon.shadow.camera.top = 20; moon.shadow.camera.bottom = -6;
  moon.shadow.camera.near = 2; moon.shadow.camera.far = 80;
  moon.shadow.bias = -0.0006;
  scene.add(moon); scene.add(moon.target);
  refs.moon = moon;
  refs.followShadow = (x) => {
    const sx = Math.round(x / 8) * 8;
    moon.position.set(sx - 10, 26, 14);
    moon.target.position.set(sx, 0, 0);
  };

  // Distant skyline + moon glow (parallax depth, fog does the softening)
  {
    const sky = new THREE.Group();
    for (let i = 0; i < 22; i++) {
      const w = 6 + rng() * 10, h = 10 + rng() * 22;
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 3), M.silhouetteFar);
      b.position.set(-70 + i * 9 + rng() * 4, h / 2 - 1, -30 - rng() * 22);
      sky.add(b);
    }
    const moonSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(205,225,245,0.9)', 'rgba(205,225,245,0)'), transparent: true, opacity: 0.5, depthWrite: false }));
    moonSprite.scale.set(26, 26, 1); moonSprite.position.set(-52, 30, -70);
    sky.add(moonSprite);
    group.add(sky);
  }

  // =====================================================================
  // CHAPTER 01 — THE HOUSE
  // =====================================================================
  const house = new THREE.Group(); group.add(house);
  // Floor + foundation
  box(house, 22.4, 0.3, 6.4, -24.4, -0.3, -0.6, M.wood, { collide: true });
  box(house, 22.4, 0.5, 6.4, -24.4, -0.55, -0.6, M.concreteDark, {});
  // Back wall (z=-2.4) in segments so the window is a real opening
  // window hole: x -32.2..-29.0, y 0.95..2.35
  box(house, 3.4, 3.6, 0.3, -33.9, 0, -2.4, M.plaster, { occlude: true }); // back wall = background layer // west of window (incl. front door wall visual below)
  box(house, 3.2, 0.95, 0.3, -30.6, 0, -2.4, M.plaster, { occlude: true }); // under window
  box(house, 3.2, 1.25, 0.3, -30.6, 2.35, -2.4, M.plaster, { occlude: true }); // above window
  box(house, 15.2, 3.6, 0.3, -21.4, 0, -2.4, M.plaster, { occlude: true }); // east of window
  // Window frame + rain-streaked glass
  {
    const frameMat = M.woodDark;
    box(house, 3.4, 0.09, 0.18, -30.6, 2.3, -2.38, frameMat, {});
    box(house, 3.4, 0.09, 0.22, -30.6, 0.92, -2.38, frameMat, {});
    box(house, 0.09, 1.48, 0.18, -32.28, 0.92, -2.38, frameMat, {});
    box(house, 0.09, 1.48, 0.18, -28.92, 0.92, -2.38, frameMat, {});
    box(house, 0.06, 1.4, 0.1, -30.6, 0.95, -2.4, frameMat, {});
    const glassCanvas = document.createElement('canvas'); glassCanvas.width = 256; glassCanvas.height = 128;
    const gx = glassCanvas.getContext('2d');
    gx.clearRect(0, 0, 256, 128);
    const gr = seededRng(99);
    for (let i = 0; i < 90; i++) {
      gx.strokeStyle = `rgba(190,215,240,${0.12 + gr() * 0.4})`;
      gx.lineWidth = 1 + gr() * 1.5;
      const sx = gr() * 256, sy = gr() * 60;
      gx.beginPath(); gx.moveTo(sx, sy); gx.lineTo(sx + (gr() - 0.5) * 6, sy + 25 + gr() * 70); gx.stroke();
    }
    const glassTex = new THREE.CanvasTexture(glassCanvas);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.4),
      new THREE.MeshBasicMaterial({ map: glassTex, transparent: true, opacity: 0.55, depthWrite: false }));
    glass.position.set(-30.6, 1.65, -2.42);
    house.add(glass);
    refs.windowGlass = glass;
  }
  // West wall with (unsafe) front door; east wall with back-door opening
  // Front door sits in the west end wall (x=-35.4)
  box(house, 0.3, 3.6, 2.2, -35.4, 0, -1.3, M.plaster, { occlude: true });
  box(house, 0.3, 3.6, 1.5, -35.4, 0, 1.35, M.plaster, { occlude: true });
  box(house, 0.3, 1.3, 1.9, -35.4, 2.3, 0.05, M.plaster, { occlude: true });
  {
    const door = box(house, 0.08, 2.3, 1.85, -35.35, 0, 0.05, M.woodDark, {});
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), M.darkMetal);
    knob.position.set(-35.25, 1.05, 0.72); house.add(knob);
    refs.frontDoor = door.mesh;
    colliders.push({ x1: -35.5, x2: -35.25, y1: 0, y2: 2.3 }); // the watched front door stays shut
  }
  // East wall (x=-14) segments around back-door hole z -0.15..0.95, h2.15
  box(house, 0.3, 3.6, 2.25, -14, 0, -1.28, M.plaster, { occlude: true }); // doorway gap stays open in XY; door collider blocks
  box(house, 0.3, 3.6, 1.15, -14, 0, 1.52, M.plaster, { occlude: true });
  box(house, 0.3, 1.45, 1.1, -14, 2.15, 0.4, M.plaster, { occlude: true });
  {
    const doorPivot = new THREE.Group(); doorPivot.position.set(-14, 0, 0.95); house.add(doorPivot);
    const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.15, 1.1), M.woodDark);
    doorMesh.position.set(0, 1.07, -0.55); doorMesh.castShadow = true; doorPivot.add(doorMesh);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), M.darkMetal);
    knob.position.set(0.07, 1.05, -0.95); doorPivot.add(knob);
    refs.backDoorPivot = doorPivot;
    const c = { x1: -14.2, x2: -13.8, y1: 0, y2: 2.15 };
    colliders.push(c); refs.backDoorCollider = c;
  }
  // Roof beams + partial ceiling (back half) so the camera sees inside
  for (let i = 0; i < 6; i++) box(house, 0.18, 0.22, 4.4, -33 + i * 3.8, 3.45, -0.4, M.woodDark, {});
  box(house, 22, 0.1, 2.6, -24.4, 3.58, -1.6, M.woodDark, {});
  box(house, 22.4, 0.35, 0.25, -24.4, 3.35, 1.75, M.woodDark, {}); // front fascia frames the shot

  // Furniture: sofa, coffee table, TV on stand, drawer cabinet, lamp, bookshelf
  {
    const sofaMat = new THREE.MeshStandardMaterial({ color: 0x4a2c2c, roughness: 0.95 });
    box(house, 2.2, 0.45, 0.85, -26.5, 0.12, -1.35, sofaMat, { occlude: true });
    box(house, 2.2, 0.55, 0.22, -26.5, 0.5, -1.72, sofaMat, { occlude: true });
    box(house, 0.25, 0.62, 0.85, -27.6, 0.12, -1.35, sofaMat, {});
    box(house, 0.25, 0.62, 0.85, -25.4, 0.12, -1.35, sofaMat, {});
    box(house, 1.2, 0.08, 0.55, -26.5, 0.42, -0.55, M.woodDark, {}); // coffee table (page 1 sits here)
    // TV + stand (facing sofa) — living static made from a live canvas
    box(house, 1.5, 0.5, 0.45, -26.5, 0, -2.05, M.woodDark, { occlude: true });
    const tvCanvas = document.createElement('canvas'); tvCanvas.width = 160; tvCanvas.height = 120;
    const tvTex = new THREE.CanvasTexture(tvCanvas); tvTex.colorSpace = THREE.SRGBColorSpace;
    const tvBox = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.85, 0.4), new THREE.MeshStandardMaterial({ color: 0x181a1c, roughness: 0.6 }));
    tvBox.position.set(-26.5, 0.98, -2.05); tvBox.castShadow = true; house.add(tvBox);
    const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.68), new THREE.MeshBasicMaterial({ map: tvTex }));
    tvScreen.position.set(-26.5, 0.98, -1.84); house.add(tvScreen);
    refs.tv = { canvas: tvCanvas, tex: tvTex, acc: 0 };
    animated.push((dt) => {
      refs.tv.acc += dt;
      if (refs.tv.acc < 0.09) return;
      refs.tv.acc = 0;
      const x = refs.tv.canvas.getContext('2d');
      const img = x.createImageData(160, 120);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = (Math.random() * 150) | 0;
        img.data[i] = v * 0.85; img.data[i + 1] = v * 0.95; img.data[i + 2] = v * 1.1; img.data[i + 3] = 255;
      }
      x.putImageData(img, 0, 0);
      // surveillance announcement bar drifting through the noise
      x.fillStyle = 'rgba(180,200,220,0.20)';
      x.fillRect(0, (performance.now() / 40) % 130 - 10, 160, 7);
      refs.tv.tex.needsUpdate = true;
    });
    // Drawer cabinet with the spare key (slides open on interact)
    box(house, 1.5, 0.85, 0.5, -19.6, 0, -2.0, M.woodDark, { occlude: true });
    const drawerFront = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.3, 0.05), new THREE.MeshStandardMaterial({ map: woodTexture(71, 1, 1), roughness: 0.8 }));
    drawerFront.position.set(-19.6, 0.68, -1.72); drawerFront.castShadow = true; house.add(drawerFront);
    refs.drawerFront = drawerFront; refs.drawerOpen = 0;
    animated.push((dt) => {
      const target = refs.drawerTarget || 0;
      refs.drawerOpen += (target - refs.drawerOpen) * Math.min(1, dt * 5);
      drawerFront.position.z = -1.72 + refs.drawerOpen * 0.34;
    });
    // Bookshelf with faded books
    box(house, 1.4, 1.9, 0.35, -17.2, 0, -2.1, M.woodDark, { occlude: true });
    const bookRng = seededRng(5);
    const bookColors = [0x5a3b2e, 0x2e3d4a, 0x4a4432, 0x3d2e3d, 0x584a30];
    for (let shelf = 0; shelf < 3; shelf++) {
      let bx = -17.75;
      while (bx < -16.7) {
        const bw = 0.05 + bookRng() * 0.05, bh = 0.22 + bookRng() * 0.1;
        const book = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.22),
          new THREE.MeshStandardMaterial({ color: bookColors[(bookRng() * bookColors.length) | 0], roughness: 0.9 }));
        book.position.set(bx + bw / 2, 0.35 + shelf * 0.55 + bh / 2, -2.02);
        house.add(book);
        bx += bw + 0.012;
      }
    }
    // Floor lamp — one warm pool of light in the cold house
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.5, 8), M.darkMetal);
    pole.position.set(-23.6, 0.75, -1.8); house.add(pole);
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.26, 14, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xa88a5e, roughness: 0.9, emissive: 0xffb46b, emissiveIntensity: 0.55, side: THREE.DoubleSide }));
    shade.position.set(-23.6, 1.55, -1.8); house.add(shade);
    const lampLight = new THREE.PointLight(0xffb46b, 14, 10, 2);
    lampLight.position.set(-23.6, 1.5, -1.7); house.add(lampLight);
    refs.lampLight = lampLight;
    animated.push((dt, t) => {
      lampLight.intensity = 14 + Math.sin(t * 13) * 0.5 + (Math.random() < 0.004 ? -7 : 0);
    });
    // Ceiling leak drip
    const drip = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), new THREE.MeshBasicMaterial({ color: 0x9fc2dd }));
    drip.position.set(-21.5, 3.0, -0.9); house.add(drip);
    animated.push((dt, t) => {
      const ph = (t * 0.55) % 1;
      drip.position.y = 3.3 - ph * ph * 3.2;
      drip.visible = ph < 0.9;
    });
    // Framed photo, fallen chair — small griefs of an abandoned home
    box(house, 0.7, 0.9, 0.05, -22.2, 1.7, -2.22, M.woodDark, {});
    const fallen = box(house, 0.45, 0.08, 0.45, -28.6, 0.1, -0.6, M.woodDark, {});
    fallen.mesh.rotation.z = 0.7;
  }

  // Searchlight drone outside the window (Chapter 01 cinematic beat)
  {
    const drone = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.62, 0.5, 8), M.darkMetal);
    drone.add(body);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xbfe0ff, emissiveIntensity: 3.2 }));
    eye.position.set(0, -0.3, 0); drone.add(eye);
    // volumetric-feeling cone (additive, fake — no post chain)
    const coneLen = 9;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.7, coneLen, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x9fc4e8, transparent: true, opacity: 0.10, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    cone.position.y = -coneLen / 2 - 0.2; cone.rotation.x = Math.PI;
    drone.add(cone);
    const spot = new THREE.SpotLight(0xbfe0ff, 260, 30, 0.34, 0.55, 1.6);
    spot.position.set(0, -0.3, 0);
    drone.add(spot); drone.add(spot.target);
    drone.position.set(-30.6, 5.6, -8.5);
    house.add(drone);
    refs.drone = drone;
    animated.push((dt, t) => {
      const sweep = Math.sin(t * 0.32);
      drone.position.x = -30.6 + sweep * 3.4;
      drone.position.y = 5.6 + Math.sin(t * 0.9) * 0.14;
      drone.rotation.z = -sweep * 0.18;
      spot.target.position.set(sweep * 6, -4.2, 6.2);
      cone.rotation.z = -sweep * 0.16;
    });
  }

  // =====================================================================
  // CHAPTER 02 — THE RAINY STREET
  // =====================================================================
  const street = new THREE.Group(); group.add(street);
  box(street, 62, 0.35, 7, 16, -0.35, 0, M.asphalt, { collide: true }); // x -15..47
  box(street, 62, 0.12, 1.6, 16, 0, -3.4, M.concreteDark, {}); // far sidewalk strip
  // Puddles catching the streetlights
  const puddleSpots = [[-9, 1.2, 2.6], [0.5, -1.4, 3.4], [11, 0.8, 2.2], [20, -0.6, 3.8], [29, 1.4, 2.6], [38, -1.2, 3.0], [44.5, 0.6, 2.0]];
  for (const [px, pz, ps] of puddleSpots) {
    const p = new THREE.Mesh(new THREE.CircleGeometry(ps, 26), M.puddle);
    p.rotation.x = -Math.PI / 2; p.position.set(px, 0.012, pz);
    p.scale.y = 1; p.receiveShadow = true;
    street.add(p);
  }
  // Residential/commercial facades along the back of the street
  const facadeSeeds = [101, 202, 303, 404, 505, 606, 707, 808, 909, 111];
  let fx = -15;
  for (let i = 0; i < facadeSeeds.length; i++) {
    const w = 6 + rng() * 2.5, h = 7.5 + rng() * 5.5;
    const mat = new THREE.MeshStandardMaterial({ map: facadeTexture(facadeSeeds[i], i % 2 ? '#31363e' : '#38322e', 0.14 + rng() * 0.1), roughness: 0.9 });
    box(street, w, h, 3.5, fx + w / 2, 0, -6.4, mat, { occlude: true }); // facades sit behind the play plane
    fx += w + 0.15;
    if (fx > 46) break;
  }
  // Ground-floor shopfront band + shutters
  box(street, 60, 2.6, 0.5, 16, 0, -4.55, M.concreteDark, {});
  for (let i = 0; i < 8; i++) {
    box(street, 3.2, 2.0, 0.12, -11 + i * 7.2, 0.25, -4.26, M.darkMetal, {});
  }
  // Environmental text (discovered, never explained) -------------------
  function wallSign(lines, w, h, x, y, z, opts = {}, src = street) {
    const tex = signTexture(lines, opts);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.12 }));
    m.position.set(x, y, z);
    m.receiveShadow = true;
    src.add(m);
    return m;
  }
  wallSign(['HUMANS ARE DYING.'], 8.5, 1.7, 7.5, 3.6, -4.28, { bg: '#10141a', fg: '#aeb9c6', font: 96, damaged: true, seed: 3 });
  wallSign(['ALONE.'], 3.4, 1.1, 21.5, 3.1, -4.28, { bg: '#131720', fg: '#8d99a8', font: 120, seed: 5 });
  const flickerSign = wallSign(['INFORMATION IS POWER.'], 7, 1.15, -3.5, 4.3, -4.28,
    { bg: '#0a1210', fg: '#9fd8b8', font: 84, seed: 9 });
  animated.push((dt, t) => {
    const drop = (Math.sin(t * 1.7) > 0.93 || Math.random() < 0.006);
    flickerSign.material.emissiveIntensity = drop ? 0.02 : 0.5 + Math.sin(t * 23) * 0.06;
  });
  // Billboard high over the street
  {
    const tex = signTexture(['THEY FORGOT', 'HOW TO THINK.'], { w: 1024, h: 512, bg: '#12161d', fg: '#c3ccd8', font: 130, sub: 120, seed: 13 });
    const b = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.5),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.1 }));
    b.position.set(35, 7.2, -5.2); b.rotation.x = -0.06;
    street.add(b);
    box(street, 9.3, 4.8, 0.18, 35, 4.9, -5.35, M.darkMetal, {});
  }
  wallSign(['NO FUTURE.'], 4.6, 1.2, 42.5, 2.9, -4.28, { bg: '#161310', fg: '#b8a894', font: 110, damaged: true, seed: 17 });
  wallSign(['THEY ARE WATCHING'], 5.2, 1.3, -10.5, 3.3, -4.28, { bg: '#101318', fg: '#93a5ba', font: 88, seed: 19 });

  // Streetlights (cold pools of light; one faulty)
  refs.lamps = [];
  const lampGlowTex = glowTexture('rgba(190,215,255,0.85)', 'rgba(190,215,255,0)');
  for (const [lx, faulty] of [[-8, false], [4, false], [16, false], [28, true], [40, false]]) {
    const lampGroup = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 4.6, 8), M.darkMetal);
    pole.position.set(lx, 2.3, -3.1); pole.castShadow = true; lampGroup.add(pole);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 8), M.darkMetal);
    arm.rotation.z = Math.PI / 2.3; arm.position.set(lx + 0.6, 4.65, -3.1); lampGroup.add(arm);
    const headMat = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xcfe2ff, emissiveIntensity: 2.6 });
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.24), headMat);
    head.position.set(lx + 1.25, 4.82, -3.1); lampGroup.add(head);
    const light = new THREE.PointLight(0xbfdcff, 26, 15, 2);
    light.position.set(lx + 1.25, 4.6, -3.0); lampGroup.add(light);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: lampGlowTex, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.scale.set(2.6, 2.6, 1); glow.position.copy(head.position); lampGroup.add(glow);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(2.9, 24),
      new THREE.MeshBasicMaterial({ map: glowTexture('rgba(170,200,240,0.20)', 'rgba(170,200,240,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    pool.rotation.x = -Math.PI / 2; pool.position.set(lx + 1.25, 0.02, -2.4);
    lampGroup.add(pool);
    refs.lamps.push({ light, headMat, glow, base: 26, faulty, phase: rng() * 10 });
    street.add(lampGroup);
  }
  animated.push((dt, t) => {
    for (const L of refs.lamps) {
      let f = 0.94 + Math.sin(t * 7 + L.phase) * 0.03 + Math.sin(t * 31 + L.phase) * 0.02;
      if (L.faulty) {
        const cyc = (t + L.phase) % 3.4;
        if (cyc < 0.12) f = 0.25; else if (cyc < 0.2) f = 0.95; else if (cyc < 0.3) f = 0.1;
      }
      L.light.intensity = L.base * f;
      L.headMat.emissiveIntensity = 2.6 * f;
      L.glow.material.opacity = 0.35 * f;
    }
  });

  // Parked vehicles — cover, obstacles, and one climbable van (page 2)
  function vehicle(x, len, color, van = false) {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ map: rustTexture(80 + x, 2, 1), color, roughness: 0.42, metalness: 0.5, envMapIntensity: 0.8 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0d1319, roughness: 0.08, metalness: 0.7, envMapIntensity: 1.3 });
    const bodyH = van ? 1.55 : 0.62;
    const body = new THREE.Mesh(new THREE.BoxGeometry(len, bodyH, 1.78), bodyMat);
    body.position.set(x, 0.32 + bodyH / 2, 0); body.castShadow = true; body.receiveShadow = true; g.add(body);
    if (!van) {
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(len * 0.48, 0.5, 1.62), glassMat);
      cabin.position.set(x - len * 0.04, 0.32 + bodyH + 0.25, 0); cabin.castShadow = true; g.add(cabin);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(len * 0.5, 0.07, 1.66), bodyMat);
      roof.position.set(x - len * 0.04, 0.32 + bodyH + 0.53, 0); g.add(roof);
    } else {
      // cab windshield slope suggestion + cargo ribs
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 1.7), glassMat);
      cab.position.set(x + len / 2 - 0.5, 1.35, 0); g.add(cab);
      for (let i = 0; i < 6; i++) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.07, bodyH - 0.06, 1.8), M.darkMetal);
        rib.position.set(x - len / 2 + 0.5 + i * ((len - 1.6) / 6), 0.32 + bodyH / 2, 0); g.add(rib);
      }
    }
    const wheelGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.24, 14);
    wheelGeo.rotateX(Math.PI / 2);
    for (const [wx, wz] of [[-len / 2 + 0.7, 0.82], [len / 2 - 0.7, 0.82], [-len / 2 + 0.7, -0.82], [len / 2 - 0.7, -0.82]]) {
      const w = new THREE.Mesh(wheelGeo, M.darkMetal);
      w.position.set(x + wx, 0.33, wz); w.castShadow = true; g.add(w);
    }
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 1.3),
      new THREE.MeshStandardMaterial({ color: 0x1a1d20, emissive: 0xffe9bb, emissiveIntensity: 0.06 }));
    hl.position.set(x + len / 2 + 0.01, 0.72, 0); g.add(hl);
    street.add(g);
    if (van) {
      const topY = 0.32 + bodyH + 0.02;
      const c = { x1: x - len / 2, x2: x + len / 2, y1: 0, y2: topY };
      colliders.push(c); occluders.push(c);
      return c;
    }
    // Cars are climbable cover: hood → cabin roof → hood (jump apex clears
    // the hood, the step-up assist carries her onto the cabin).
    const hoodTop = 0.32 + bodyH + 0.04;
    const cabinTop = hoodTop + 0.52;
    const segs = [
      { x1: x - len / 2, x2: x - len * 0.26, y1: 0, y2: hoodTop },
      { x1: x - len * 0.26, x2: x + len * 0.26, y1: 0, y2: cabinTop },
      { x1: x + len * 0.26, x2: x + len / 2, y1: 0, y2: hoodTop },
    ];
    for (const s of segs) colliders.push(s);
    occluders.push({ x1: x - len / 2, x2: x + len / 2, y1: 0, y2: cabinTop });
    return segs[1];
  }
  vehicle(-5.5, 4.1, 0x5a6169);
  vehicle(7.5, 4.3, 0x4c3f3a);
  vehicle(17.5, 4.1, 0x3d4a55);
  vehicle(31, 4.8, 0x565e66, true); // van — roof reachable via crates
  // Crates beside the van (climb route to page 2)
  box(street, 0.62, 0.55, 0.62, 28.0, 0, 0.35, M.wood, { collide: true, occlude: true });
  box(street, 0.62, 0.55, 0.62, 28.0, 0.55, 0.35, M.wood, { collide: true, occlude: true });
  box(street, 0.62, 0.55, 0.62, 28.75, 0, 0.35, M.woodDark, { collide: true, occlude: true });
  box(street, 0.62, 0.55, 0.62, 28.75, 0.55, 0.35, M.wood, { collide: true, occlude: true });
  // Barriers: fallen sign, debris pile, sandbags — jump or crouch past
  {
    const plank = box(street, 2.6, 0.14, 0.9, 12, 0.28, 0, M.rust, { collide: true });
    plank.mesh.rotation.z = 0.12;
    box(street, 0.3, 0.42, 0.9, 11.1, 0, 0, M.darkMetal, { collide: true });
    box(street, 0.3, 0.42, 0.9, 12.9, 0, 0, M.darkMetal, { collide: true });
    for (let i = 0; i < 5; i++) {
      const s = box(street, 0.8, 0.35, 0.7, 23.6 + (i % 2) * 0.7, (i / 2 | 0) * 0.3, -0.2 + (i % 3) * 0.25, M.concreteDark, { collide: i < 3, occlude: i < 3 });
      s.mesh.rotation.y = rng() * 0.6;
    }
    for (let i = 0; i < 4; i++) box(street, 0.9, 0.32, 0.5, 40.6 + (i % 2) * 0.4, (i / 2 | 0) * 0.3, 0.5, new THREE.MeshStandardMaterial({ color: 0x4c4638, roughness: 1 }), { collide: true, occlude: true });
    // Dumpster by the alley mouth
    const dump = box(street, 2.1, 1.15, 1.05, 44.2, 0, -0.25, M.rust, { collide: true, occlude: true });
    const lid = box(street, 2.14, 0.09, 1.09, 44.2, 1.15, -0.25, M.darkMetal, {});
    lid.mesh.rotation.z = 0.04;
    void dump;
  }
  // Hanging cables over the street
  {
    for (const [cx, cy, z] of [[2, 6.5, -2], [18, 7, -1], [33, 6.2, -2.5]]) {
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(cx - 6, cy, z), new THREE.Vector3(cx, cy - 1.7, z + 0.4), new THREE.Vector3(cx + 6, cy + 0.6, z));
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.025, 5), M.darkMetal);
      street.add(tube);
    }
  }
  // Drainage channel with running water sheen
  box(street, 60, 0.04, 0.5, 16, 0.0, 2.3, M.darkMetal, {});
  const waterStrip = new THREE.Mesh(new THREE.PlaneGeometry(60, 0.3), M.puddle);
  waterStrip.rotation.x = -Math.PI / 2; waterStrip.position.set(16, 0.045, 2.3);
  street.add(waterStrip);

  // =====================================================================
  // CHAPTER 03 — THE ALLEY
  // =====================================================================
  const alley = new THREE.Group(); group.add(alley);
  box(alley, 38, 0.35, 6.4, 65, -0.35, 0, M.concrete, { collide: true }); // x 46..84
  // Alley walls (back) + building mass above
  box(alley, 38, 9, 3, 65, 0, -4.6, M.brickDark, { occlude: true });
  box(alley, 38, 2.2, 0.35, 65, 0, -3.0, M.concreteDark, { occlude: true }); // low pipe wall shadow line
  // Broken fence segments on the camera side (sparse — never a full wall)
  for (const [fx2, fw] of [[49, 3], [56, 2.2], [74, 3]]) {
    box(alley, fw, 1.6, 0.08, fx2, 0, 2.6, M.rust, { occlude: true });
  }
  // Entrance arch with a maintenance sign
  box(alley, 0.5, 4.2, 0.5, 46.2, 0, -2.6, M.concreteDark, { occlude: true });
  box(alley, 0.5, 4.2, 0.5, 46.2, 0, 2.4, M.concreteDark, { occlude: true });
  box(alley, 0.45, 0.45, 5.6, 46.2, 4.1, -0.1, M.concreteDark, {});
  wallSign(['MAINTENANCE — AUTHORISED ACCESS ONLY'], 4.6, 0.8, 46.2, 3.35, -2.78, { bg: '#191d22', fg: '#a9b4c2', font: 54, seed: 23 }, alley);
  wallSign(['THEY ARE WATCHING'], 4.2, 1.0, 58, 2.8, -3.08, { bg: '#11151b', fg: '#8fa2b8', font: 80, damaged: true, seed: 29 }, alley);

  // Pipes, junction boxes, cables on the back wall
  for (const [px, pr] of [[50, 0.11], [57.5, 0.07], [63.5, 0.14], [71, 0.08], [76, 0.12]]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(pr, pr, 5.5, 10), M.pipe);
    pipe.position.set(px, 2.75, -2.78); pipe.castShadow = true; alley.add(pipe);
    const elbow = new THREE.Mesh(new THREE.CylinderGeometry(pr, pr, 1.6, 10), M.pipe);
    elbow.rotation.z = Math.PI / 2; elbow.position.set(px + 0.8, 0.35, -2.78); alley.add(elbow);
  }
  // Dumpsters (dog cover) + crates (platform climb)
  box(alley, 2.0, 1.1, 1.0, 52.5, 0, -0.7, M.rust, { collide: true, occlude: true });
  box(alley, 2.0, 1.1, 1.0, 59.5, 0, 0.35, M.rust, { collide: true, occlude: true });
  box(alley, 2.0, 1.1, 1.0, 73.5, 0, -0.35, M.rust, { collide: true, occlude: true });
  box(alley, 0.62, 0.55, 0.62, 62.2, 0, 0.3, M.wood, { collide: true, occlude: true });
  box(alley, 0.62, 0.55, 0.62, 62.85, 0, 0.3, M.woodDark, { collide: true, occlude: true });
  box(alley, 0.62, 0.55, 0.62, 62.85, 0.55, 0.3, M.wood, { collide: true, occlude: true });
  // Raised maintenance platform (y=1.25) with ladder at its east end
  box(alley, 7.5, 0.18, 1.7, 67.5, 1.07, -1.55, M.darkMetal, { collide: true, occlude: true });
  for (const lx of [64.4, 66.6, 68.8, 70.9]) box(alley, 0.14, 1.07, 0.14, lx, 0, -2.2, M.darkMetal, {});
  box(alley, 7.5, 0.07, 0.07, 67.5, 1.95, -2.32, M.rust, {}); // handrail
  ladders.push({ x: 70.95, y1: 0, y2: 1.25 });
  {
    const railMat = M.rust;
    for (const off of [-0.22, 0.22]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 8), railMat);
      rail.position.set(70.95 + off, 0.62, -0.85); alley.add(rail);
    }
    for (let i = 0; i < 5; i++) {
      const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.44, 8), railMat);
      rung.rotation.z = Math.PI / 2;
      rung.position.set(70.95, 0.22 + i * 0.28, -0.85); alley.add(rung);
    }
  }
  // Valve wheel (puzzle step 1: drain the water around the breaker box)
  refs.valveWheel = new THREE.Group();
  refs.valveWheel.position.set(62.4, 0.95, -2.82);
  {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.035, 8, 20), M.rust);
    refs.valveWheel.add(wheel);
    for (let i = 0; i < 3; i++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.04), M.rust);
      spoke.rotation.z = i * Math.PI / 3; refs.valveWheel.add(spoke);
    }
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 8), M.pipe);
    stem.rotation.x = Math.PI / 2; stem.position.z = -0.12; refs.valveWheel.add(stem);
  }
  alley.add(refs.valveWheel);
  refs.valveAngle = 0;
  animated.push((dt) => {
    const target = refs.valveTargetAngle || 0;
    refs.valveAngle += (target - refs.valveAngle) * Math.min(1, dt * 2.4);
    refs.valveWheel.rotation.z = refs.valveAngle;
  });
  // Standing water around the breaker box (blocks the puzzle until drained)
  const drainWater = new THREE.Mesh(new THREE.CircleGeometry(1.5, 24), M.puddle);
  drainWater.rotation.x = -Math.PI / 2; drainWater.position.set(66.5, 0.015, -1.7);
  drainWater.scale.set(1.25, 0.8, 1);
  alley.add(drainWater);
  refs.drainWater = drainWater; refs.drainAmount = 1;
  animated.push((dt) => {
    const target = refs.drained ? 0 : 1;
    refs.drainAmount += (target - refs.drainAmount) * Math.min(1, dt * 0.8);
    drainWater.material.opacity = 1;
    drainWater.scale.set(1.25 * refs.drainAmount + 0.001, 0.8 * refs.drainAmount + 0.001, 1);
    drainWater.visible = refs.drainAmount > 0.03;
  });
  // Breaker box (puzzle step 2) — lever + warning light
  refs.breakerLever = new THREE.Group();
  refs.breakerLever.position.set(66.5, 1.42, -2.8);
  {
    box(alley, 0.95, 1.25, 0.28, 66.5, 0.95, -2.85, M.rust, { occlude: true });
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.05, 0.05), M.darkMetal);
    plate.position.set(66.5, 1.55, -2.69); alley.add(plate);
    const leverBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.12, 12), M.darkMetal);
    leverBase.rotation.x = Math.PI / 2; leverBase.position.set(66.5, 1.42, -2.62); alley.add(leverBase);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 8), M.rust);
    handle.geometry.translate(0, 0.21, 0);
    const grip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), new THREE.MeshStandardMaterial({ color: 0x8a2a22, roughness: 0.5 }));
    grip.position.y = 0.42; handle.add(grip);
    refs.breakerLever.add(handle);
    refs.breakerLever.position.z = -2.6;
    refs.breakerLever.rotation.x = -0.7;
    alley.add(refs.breakerLever);
    refs.breakerLightMat = new THREE.MeshStandardMaterial({ color: 0x220a08, emissive: 0xff3b2a, emissiveIntensity: 1.6 });
    const bl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), refs.breakerLightMat);
    bl.position.set(66.5, 2.05, -2.62); alley.add(bl);
    refs.breakerLightPos = new THREE.Vector3(66.5, 2.05, -2.5);
  }
  animated.push((dt) => {
    const target = refs.breakerThrown ? 0.75 : -0.7;
    refs.breakerLever.rotation.x += (target - refs.breakerLever.rotation.x) * Math.min(1, dt * 7);
  });
  // Steam wisp from a cracked pipe joint
  {
    const steamTex = glowTexture('rgba(190,205,220,0.5)', 'rgba(190,205,220,0)');
    const puffs = [];
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, transparent: true, opacity: 0, depthWrite: false }));
      s.position.set(71, 0.4, -2.7);
      alley.add(s); puffs.push(s);
    }
    animated.push((dt, t) => {
      puffs.forEach((s, i) => {
        const ph = ((t * 0.22) + i / puffs.length) % 1;
        s.position.set(71 + Math.sin(t + i) * 0.12, 0.4 + ph * 1.5, -2.7);
        const sc = 0.5 + ph * 1.3;
        s.scale.set(sc, sc, 1);
        s.material.opacity = 0.16 * Math.sin(ph * Math.PI);
      });
    });
  }

  // Maintenance gate (end of alley) -----------------------------------
  {
    // Posts + header
    box(alley, 0.55, 3.4, 0.55, 77.8, 0, -2.4, M.concreteDark, { occlude: true });
    box(alley, 0.55, 3.4, 0.55, 77.8, 0, 2.2, M.concreteDark, { occlude: true });
    box(alley, 0.5, 0.7, 5.4, 77.8, 3.3, -0.1, M.concreteDark, {});
    wallSign(['MAINTENANCE', 'SECTOR 7 — SUB-BASEMENT'], 3.2, 1.1, 77.5, 3.62, -0.1, { bg: '#14181e', fg: '#9fb0c2', font: 92, sub: 44, seed: 31 }, alley)
      .rotation.y = -Math.PI / 2;
    // Sliding corrugated door
    refs.gateDoor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.0, 4.4), M.rust);
    refs.gateDoor.position.set(77.8, 1.5, -0.1);
    refs.gateDoor.castShadow = true; refs.gateDoor.receiveShadow = true;
    alley.add(refs.gateDoor);
    // ribs on the door
    for (let i = 0; i < 7; i++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.9, 0.12), M.darkMetal);
      rib.position.set(-0.15, 0, -1.9 + i * 0.63);
      refs.gateDoor.add(rib);
    }
    const gc = { x1: 77.55, x2: 78.05, y1: 0, y2: 3.0 };
    colliders.push(gc); refs.gateCollider = gc;
    refs.gateLightMat = new THREE.MeshStandardMaterial({ color: 0x220a08, emissive: 0xff3b2a, emissiveIntensity: 2 });
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), refs.gateLightMat);
    gl.position.set(77.45, 3.45, -2.0); alley.add(gl);
    refs.gateOpenTarget = 0; refs.gateOpenAmount = 0;
    animated.push((dt) => {
      refs.gateOpenAmount += (refs.gateOpenTarget - refs.gateOpenAmount) * Math.min(1, dt * 0.7);
      refs.gateDoor.position.y = 1.5 + refs.gateOpenAmount * 2.85;
      refs.gateCollider.y1 = refs.gateOpenAmount > 0.65 ? 99 : 0;
      refs.gateCollider.y2 = refs.gateOpenAmount > 0.65 ? 100 : 3.0;
    });
    // Descending stairs into the Chapter 04 tunnels (floor y=-2.2)
    for (let i = 0; i < 10; i++) {
      box(alley, 0.65, 0.22, 4.2, 78.5 + i * 0.62, -0.22 * (i + 1), -0.1, M.concreteDark, { collide: true });
    }
  }


  // =====================================================================
  // CHAPTER 04 — BELOW THE CITY (tunnels & submarine dock, x 84..154)
  // Floor y=-2.2. Crawl pipe, disguised pressure puzzle, moving platform
  // over a flooded pit, and the dock reveal at the east end.
  // =====================================================================
  const tunnel = new THREE.Group(); group.add(tunnel);
  refs.pipeStage = 0;
  refs.pipeMats = [];
  refs.valveWheels = {};
  refs.valveSpinTarget = { valveRed: 0, valveBlue: 0, valveYellow: 0 };
  refs.valveSpinCur = { valveRed: 0, valveBlue: 0, valveYellow: 0 };
  {
    const TY = -2.2; // tunnel floor level
    // Floors: west segment, flooded pit bottom, east segment (dock road)
    box(tunnel, 40, 0.35, 6.4, 104, TY - 0.35, -0.1, M.concrete, { collide: true }); // x 84..124
    box(tunnel, 8, 0.35, 6.4, 128, TY - 2.45, -0.1, M.concreteDark, { collide: true }); // pit floor top -4.3
    box(tunnel, 22, 0.35, 6.4, 143, TY - 0.35, -0.1, M.concrete, { collide: true }); // x 132..154
    const pitWater = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 3.4), M.puddle);
    pitWater.rotation.x = -Math.PI / 2; pitWater.position.set(128, TY - 2.12, -0.9);
    tunnel.add(pitWater);
    // Back walls: tunnel run to x=140, then the wider dock chamber
    box(tunnel, 57, 4.6, 0.4, 111.5, TY, -3.3, M.brickDark, { occlude: true });
    box(tunnel, 16, 5.4, 0.4, 148, TY, -6.3, M.brickDark, { occlude: true });
    box(tunnel, 14, 1.6, 0.08, 147, TY, 2.6, M.rust, { occlude: true }); // broken fence, chamber front
    // Pilasters + ceiling beams
    for (let px = 88; px <= 152; px += 8) {
      box(tunnel, 0.55, 3.7, 0.3, px, TY, -3.05, M.concreteDark, {});
      box(tunnel, 0.3, 0.35, 6.6, px, 1.15, -0.1, M.darkMetal, {});
    }
    box(tunnel, 72, 0.35, 6.8, 119, 1.5, -0.1, M.concreteDark, {}); // ceiling slab
    // Wall pipes (long run) + verticals
    const longPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 68, 10), M.pipe);
    longPipe.rotation.z = Math.PI / 2; longPipe.position.set(118, TY + 1.7, -3.05); longPipe.castShadow = true;
    tunnel.add(longPipe);
    for (const px of [92, 104, 116, 128, 140]) {
      const vp = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.6, 8), M.pipe);
      vp.position.set(px, TY + 1.8, -3.12); tunnel.add(vp);
    }
    // Crawl pipe: a fat pipe crosses the walkway; Vanessa must crouch under it
    const crawlPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 6.4, 16), M.rust);
    crawlPipe.rotation.x = Math.PI / 2; crawlPipe.position.set(96, TY + 1.25, -0.1); crawlPipe.castShadow = true;
    tunnel.add(crawlPipe);
    colliders.push({ x1: 95.55, x2: 96.45, y1: TY + 0.75, y2: TY + 1.75 }); // pipe body only: crouch (0.66) slips under, standing (1.06) does not
    // Tunnel lamps (teal work lights; one faulty at the pit)
    refs.tunnelLamps = [];
    for (const lx of [90, 106, 122, 138, 150]) {
      const fixMat = new THREE.MeshStandardMaterial({ color: 0x14201c, emissive: 0x8fd8c8, emissiveIntensity: 2 });
      const fix = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.1, 0.22), fixMat);
      fix.position.set(lx, TY + 3.6, -1.4); tunnel.add(fix);
      const li = new THREE.PointLight(0x8fd8c8, 11, 12, 2);
      li.position.set(lx, TY + 3.35, -0.9); tunnel.add(li);
      refs.tunnelLamps.push({ light: li, mat: fixMat, base: 11, faulty: lx === 122, phase: lx });
    }
    animated.push((dt, t) => {
      for (const L of refs.tunnelLamps) {
        let f = 0.95 + Math.sin(t * 9 + L.phase) * 0.04;
        if (L.faulty && (t + L.phase) % 4.1 < 0.35) f = 0.25;
        L.light.intensity = L.base * f;
        L.mat.emissiveIntensity = 2 * f;
      }
    });
    // Signs (environmental text, discovered never explained)
    wallSign(['SECTOR 7 — SUB-BASEMENT'], 5.2, 1.0, 88, TY + 1.9, -3.07, { bg: '#12161c', fg: '#9fb4c4', font: 76, seed: 41 }, tunnel);
    wallSign(['WATCH YOUR HEAD'], 3.4, 0.9, 93.5, TY + 1.55, -3.07, { bg: '#171410', fg: '#c2b294', font: 84, seed: 43 }, tunnel);
    wallSign(['PRESSURE ROUTE', 'RED — BLUE — YELLOW'], 6.2, 1.5, 108, TY + 2.15, -3.07, { bg: '#10141a', fg: '#aebfd2', font: 84, sub: 52, seed: 47 }, tunnel);
    wallSign(['SUBMARINE DOCK', 'RESTRICTED — SECTOR 7'], 5.4, 1.3, 142, TY + 2.3, -3.07, { bg: '#12161c', fg: '#a9bccd', font: 80, sub: 48, seed: 53 }, tunnel);

    // Cover crates in the puzzle room
    box(tunnel, 0.62, 0.55, 0.62, 103.5, TY, 0.35, M.wood, { collide: true, occlude: true });
    box(tunnel, 0.62, 0.55, 0.62, 103.5, TY + 0.55, 0.35, M.woodDark, { collide: true, occlude: true });
    box(tunnel, 0.62, 0.55, 0.62, 111.5, TY, 0.3, M.wood, { collide: true, occlude: true });
    for (const [bx2, bz2] of [[107, -1.6], [115.5, -1.4]]) {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.9, 14), M.rust);
      barrel.position.set(bx2, TY + 0.45, bz2); barrel.castShadow = true; tunnel.add(barrel);
      // Barrels sit against the back wall (z=-1.4..-1.6): visual cover only,
      // the 2D lane in front of them stays walkable.
    }

    // --- Pressure puzzle: three coloured valves + glowing pipe run ---
    const valveDefs = [
      ['valveRed', 102, 0x8a2a22, '#6e1b16', '1'],
      ['valveBlue', 108, 0x22507a, '#173a5c', '2'],
      ['valveYellow', 114, 0x8a6a1e, '#66501a', '3'],
    ];
    for (const [vid, vx, wheelColor, plaqueBg, num] of valveDefs) {
      const wheelMat = new THREE.MeshStandardMaterial({ color: wheelColor, roughness: 0.45, metalness: 0.6, emissive: wheelColor, emissiveIntensity: 0.25 });
      const wheel = new THREE.Group(); wheel.position.set(vx, TY + 0.9, -2.92);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 8, 20), wheelMat);
      rim.castShadow = true; wheel.add(rim);
      for (let s = 0; s < 3; s++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.045, 0.045), wheelMat);
        spoke.rotation.z = s * Math.PI / 3; wheel.add(spoke);
      }
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 8), M.pipe);
      stem.rotation.x = Math.PI / 2; stem.position.z = -0.14; wheel.add(stem);
      tunnel.add(wheel);
      refs.valveWheels[vid] = wheel;
      const plaqueTex = signTexture([num], { w: 128, h: 128, bg: plaqueBg, fg: '#f3e2c7', font: 92, seed: vx });
      const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34),
        new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.6, emissive: 0xffffff, emissiveMap: plaqueTex, emissiveIntensity: 0.3 }));
      plaque.position.set(vx, TY + 1.55, -3.06);
      tunnel.add(plaque);
    }
    animated.push((dt) => {
      for (const vid of Object.keys(refs.valveWheels)) {
        const cur = refs.valveSpinCur[vid] + ((refs.valveSpinTarget[vid] || 0) - refs.valveSpinCur[vid]) * Math.min(1, dt * 3);
        refs.valveSpinCur[vid] = cur;
        refs.valveWheels[vid].rotation.z = cur;
      }
    });
    // Glowing pipe segments between the valves and the door
    const segRanges = [[99, 105], [105, 111], [111, 118]];
    for (const [sx1, sx2] of segRanges) {
      const segMat = new THREE.MeshStandardMaterial({ color: 0x2e3438, roughness: 0.4, metalness: 0.7, emissive: 0x2affc4, emissiveIntensity: 0.08 });
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, sx2 - sx1, 10), segMat);
      seg.rotation.z = Math.PI / 2;
      seg.position.set((sx1 + sx2) / 2, TY + 0.9, -3.04);
      tunnel.add(seg);
      refs.pipeMats.push(segMat);
    }
    animated.push((dt) => {
      refs.pipeMats.forEach((m, i) => {
        const target = (refs.pipeStage || 0) > i ? 1.7 : 0.08;
        m.emissiveIntensity += (target - m.emissiveIntensity) * Math.min(1, dt * 4);
      });
    });

    // --- Pressure door at x=118 ---
    box(tunnel, 0.5, 3.4, 0.5, 118, TY, -2.35, M.concreteDark, { occlude: true });
    box(tunnel, 0.5, 3.4, 0.5, 118, TY, 2.15, M.concreteDark, { occlude: true });
    box(tunnel, 0.45, 0.55, 5.2, 118, TY + 3.05, -0.1, M.concreteDark, {});
    const pDoor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.9, 3.9), M.rust);
    pDoor.position.set(118, TY + 1.45, -0.1); pDoor.castShadow = true; pDoor.receiveShadow = true;
    tunnel.add(pDoor);
    for (let i = 0; i < 6; i++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.8, 0.12), M.darkMetal);
      rib.position.set(-0.15, 0, -1.65 + i * 0.66); pDoor.add(rib);
    }
    const pDoorCollider = { x1: 117.8, x2: 118.2, y1: TY, y2: TY + 2.9 };
    colliders.push(pDoorCollider);
    refs.doorLightMat = new THREE.MeshStandardMaterial({ color: 0x220a08, emissive: 0xff3b2a, emissiveIntensity: 2 });
    const dl = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), refs.doorLightMat);
    dl.position.set(117.6, TY + 3.25, -2.0); tunnel.add(dl);
    refs.pressureDoor = { mesh: pDoor, collider: pDoorCollider, amount: 0, target: 0 };
    animated.push((dt) => {
      const D = refs.pressureDoor;
      D.amount += (D.target - D.amount) * Math.min(1, dt * 0.8);
      D.mesh.position.y = TY + 1.45 + D.amount * 2.75;
      const open = D.amount > 0.65;
      D.collider.y1 = open ? 99 : TY;
      D.collider.y2 = open ? 100 : TY + 2.9;
    });

    // --- Moving platform over the flooded pit (x 124..132) ---
    const platGroup = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.18, 1.6), M.darkMetal);
    deck.position.set(0, TY - 0.09, 0); deck.castShadow = true; deck.receiveShadow = true;
    platGroup.add(deck);
    const platEdgeMat = new THREE.MeshStandardMaterial({ color: 0x1a1206, emissive: 0xffb84d, emissiveIntensity: 1.6 });
    for (const ex of [-0.8, 0.8]) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), platEdgeMat);
      bulb.position.set(ex, TY + 0.12, 0.72); platGroup.add(bulb);
    }
    const platCollider = { x1: 124.3, x2: 126.1, y1: TY - 0.18, y2: TY };
    colliders.push(platCollider);
    refs.platform = { group: platGroup, collider: platCollider, cx: 125.2, tx: 125.2, dx: 0, westX: 125.2, eastX: 130.9 };
    platGroup.position.set(125.2, 0, 0);
    tunnel.add(platGroup);
    refs.platformLevers = [];
    refs.platformLeverTilt = 0;
    for (const lx of [122.7, 133.3]) {
      box(tunnel, 0.42, 0.9, 0.42, lx, TY, 0.85, M.darkMetal, {}); // pedestal in front plane; lever reached by proximity, lane stays clear
      const handle = new THREE.Group(); handle.position.set(lx, TY + 0.95, 0.85);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 8), M.rust);
      arm.geometry.translate(0, 0.22, 0); handle.add(arm);
      const grip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), new THREE.MeshStandardMaterial({ color: 0x8a2a22, roughness: 0.5 }));
      grip.position.y = 0.45; arm.add(grip);
      handle.rotation.x = 0.5;
      tunnel.add(handle);
      refs.platformLevers.push(handle);
    }
    animated.push((dt) => {
      const P = refs.platform;
      const prev = P.cx;
      const dist = P.tx - P.cx;
      const step = Math.sign(dist) * Math.min(Math.abs(dist), 1.5 * dt);
      P.cx += step;
      P.dx = P.cx - prev;
      P.group.position.x = P.cx;
      P.collider.x1 = P.cx - 0.9;
      P.collider.x2 = P.cx + 0.9;
      for (const h of refs.platformLevers) {
        h.rotation.x += ((refs.platformLeverTilt || 0) - h.rotation.x) * Math.min(1, dt * 6);
      }
    });
    // Pit ladders (escape routes at both banks)
    ladders.push({ x: 124.05, y1: TY - 2.1, y2: TY });
    ladders.push({ x: 131.95, y1: TY - 2.1, y2: TY });
    for (const lx of [124.05, 131.95]) {
      for (const off of [-0.22, 0.22]) {
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.3, 8), M.rust);
        rail.position.set(lx + off, TY - 1.05, 0.5); tunnel.add(rail);
      }
      for (let ry = TY - 1.95; ry < TY - 0.05; ry += 0.3) {
        const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.44, 8), M.rust);
        rung.rotation.z = Math.PI / 2;
        rung.position.set(lx, ry, 0.5); tunnel.add(rung);
      }
    }

    // --- Submarine dock reveal (x 140..154) ---
    {
      const sub = new THREE.Group();
      const hullMat = new THREE.MeshStandardMaterial({ color: 0x2b333b, roughness: 0.5, metalness: 0.6, envMapIntensity: 0.5 });
      const hull = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 14, 22), hullMat);
      hull.rotation.z = Math.PI / 2; hull.position.set(147, TY + 1.3, -4.8); hull.castShadow = true;
      sub.add(hull);
      const nose = new THREE.Mesh(new THREE.SphereGeometry(2, 20, 14), hullMat);
      nose.scale.set(1.6, 1, 1); nose.position.set(154, TY + 1.3, -4.8); sub.add(nose);
      const tower = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.1, 1.5), hullMat);
      tower.position.set(146, TY + 3.4, -4.8); tower.castShadow = true; sub.add(tower);
      const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 8), M.darkMetal);
      scope.position.set(145.2, TY + 4.2, -4.8); sub.add(scope);
      const portMat = new THREE.MeshBasicMaterial({ color: 0xffd9a0 });
      for (let i = 0; i < 6; i++) {
        const port = new THREE.Mesh(new THREE.CircleGeometry(0.16, 14), portMat);
        port.position.set(141.5 + i * 2.1, TY + 1.6, -2.78); sub.add(port);
      }
      tunnel.add(sub);
      const dockWater = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.2), M.puddle);
      dockWater.rotation.x = -Math.PI / 2; dockWater.position.set(147, TY + 0.03, -4.6);
      tunnel.add(dockWater);
      const dockLight = new THREE.PointLight(0xffc98a, 12, 13, 2);
      dockLight.position.set(147, TY + 3.2, -2.6); tunnel.add(dockLight);
      // Scaffold in front of the hull
      box(tunnel, 5, 0.15, 1.1, 145, TY + 1.15, -2.5, M.darkMetal, {});
      box(tunnel, 0.12, 1.2, 0.12, 142.8, TY, -2.5, M.darkMetal, {});
      box(tunnel, 0.12, 1.2, 0.12, 147.2, TY, -2.5, M.darkMetal, {});
    }
    // Dock doorway frame east into the generated chapters (visual only —
    // the lane flows through into Chapter 05)
    box(tunnel, 0.45, 3.4, 0.5, 154, TY, -2.6, M.concreteDark, { occlude: true });
    box(tunnel, 0.45, 3.4, 0.5, 154, TY, 2.2, M.concreteDark, { occlude: true });
    box(tunnel, 0.45, 0.6, 5.3, 154, TY + 3.0, -0.2, M.concreteDark, {});
    const dockSignTex = signTexture(['DOCK 1'], { w: 512, h: 256, bg: '#14181e', fg: '#c8b98a', font: 120, seed: 61 });
    const dockSign = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.1),
      new THREE.MeshStandardMaterial({ map: dockSignTex, roughness: 0.7, emissive: 0xffffff, emissiveMap: dockSignTex, emissiveIntensity: 0.18 }));
    dockSign.position.set(153.76, TY + 2.1, -2.6); dockSign.rotation.y = -Math.PI / 2;
    tunnel.add(dockSign);
    // Chamber drips
    for (const dx2 of [143.5, 149]) {
      const drip = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), new THREE.MeshBasicMaterial({ color: 0x9fc2dd }));
      drip.position.set(dx2, TY + 3.2, -2.7); tunnel.add(drip);
      animated.push((dt, t) => {
        const ph = ((t * 0.4) + dx2 * 0.13) % 1;
        drip.position.y = TY + 3.4 - ph * ph * 3.3;
        drip.visible = ph < 0.92;
      });
    }
  }

  // =====================================================================
  // GENERATED CHAPTERS 05..70 — assembled from Chapters.js specs on the
  // same engine. Per chapter: level-connector steps, floors (optional
  // ladder gap), cover, emissive lamp fixtures, a location sign, a
  // switch-door puzzle, and patrol/dog zones guarding the exit stretch.
  // refs.generated.chapters[i] = {n,startX,endX,baseY,patrols,dogs};
  // refs.genSwitches / refs.genDoors drive Game interactables.
  // =====================================================================
  refs.genDoors = [];
  refs.genSwitches = [];
  refs.generated = { chapters: [] };
  {
    animated.push((dt) => {
      for (const D of refs.genDoors) {
        D.amount += (D.target - D.amount) * Math.min(1, dt * 0.8);
        D.mesh.position.y = D.closedY + D.amount * 2.75;
        const open = D.amount > 0.65;
        D.collider.y1 = open ? 99 : D.baseY;
        D.collider.y2 = open ? 100 : D.baseY + 2.9;
      }
    });
    for (let n = GEN_FIRST; n <= PLAYABLE_MAX; n++) {
      const Sx = genStartX(n), L = genLen(n), Ex = Sx + L, baseY = genBaseY(n);
      const prevY = n === GEN_FIRST ? -2.2 : genBaseY(n - 1);
      const underground = baseY < 0;
      const crng = seededRng(n * 7919);
      const g = new THREE.Group(); group.add(g);
      const chap = { n, startX: Sx, endX: Ex, baseY, patrols: [], dogs: [] };
      refs.generated.chapters.push(chap);
      const lampColor = underground ? (n >= 15 && n <= 23 ? 0x7fb8ff : 0x8fd8c8) : 0xffc98a;

      // Level-connector staircase (solid steps) from the previous chapter
      const hasSteps = prevY !== baseY;
      if (hasSteps) {
        const steps = 5, rise = (baseY - prevY) / steps;
        const solidBottom = Math.min(prevY, baseY) - 0.45;
        for (let i = 0; i < steps; i++) {
          const top = prevY + rise * (i + 1);
          box(g, 0.66, top - solidBottom, 5.2, Sx + 0.33 + i * 0.62, solidBottom, -0.1, M.concreteDark, { collide: true });
        }
      }
      // Entry strip for Ch05: bridges the Ch04 dock floor (ends x=154)
      if (n === GEN_FIRST) {
        box(g, 7, 0.35, 6.4, Sx - 0.5, baseY - 0.35, -0.1, M.concrete, { collide: true });
      }
      // Floors with an optional ladder gap in the first third
      const floorX0 = Sx + (hasSteps ? 3 : 0);
      const gap = genHasGap(n);
      const gapX = Sx + L * 0.3, gapW = 1.9;
      const floorSeg = (a, b) => {
        if (b - a < 0.4) return;
        box(g, b - a, 0.35, 6.4, (a + b) / 2, baseY - 0.35, -0.1, M.concrete, { collide: true });
      };
      if (gap) {
        floorSeg(floorX0, gapX);
        floorSeg(gapX + gapW, Ex);
        box(g, gapW + 0.6, 0.35, 6.4, gapX + gapW / 2, baseY - 2.45, -0.1, M.concreteDark, { collide: true });
        const pitWater = new THREE.Mesh(new THREE.PlaneGeometry(gapW + 0.2, 3.2), M.puddle);
        pitWater.rotation.x = -Math.PI / 2; pitWater.position.set(gapX + gapW / 2, baseY - 2.08, -0.9); g.add(pitWater);
        for (const lx of [gapX + 0.18, gapX + gapW - 0.18]) {
          ladders.push({ x: lx, y1: baseY - 2.1, y2: baseY });
          for (const off of [-0.22, 0.22]) {
            const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.3, 8), M.rust);
            rail.position.set(lx + off, baseY - 1.05, 0.5); g.add(rail);
          }
          for (let ry = baseY - 1.95; ry < baseY - 0.05; ry += 0.3) {
            const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.44, 8), M.rust);
            rung.rotation.z = Math.PI / 2; rung.position.set(lx, ry, 0.5); g.add(rung);
          }
        }
      } else {
        floorSeg(floorX0, Ex);
      }
      // Back wall, pilasters, ceiling (underground) / facades (surface)
      box(g, L + 1, underground ? 4.6 : 6.4, 0.4, Sx + L / 2, baseY, -3.3, underground ? M.brickDark : M.brick, { occlude: true });
      for (let px = Sx + 4; px < Ex; px += 8) box(g, 0.55, underground ? 3.7 : 5.2, 0.3, px, baseY, -3.05, M.concreteDark, {});
      if (underground) {
        box(g, L + 1, 0.35, 6.8, Sx + L / 2, baseY + 3.3, -0.1, M.concreteDark, {});
        for (let px = Sx + 4; px < Ex; px += 8) box(g, 0.3, 0.35, 6.6, px, baseY + 2.95, -0.1, M.darkMetal, {});
      } else {
        for (let i = 0; i < 3; i++) {
          box(g, 5 + crng() * 3, 6 + crng() * 4, 3.5, Sx + 4 + i * (L / 3) + crng() * 3, baseY, -6.6, M.concreteDark, { occlude: true });
        }
      }
      // Lamp fixtures (emissive only: no per-chapter point lights)
      const lampMat = new THREE.MeshStandardMaterial({ color: 0x14181c, emissive: lampColor, emissiveIntensity: 1.8, roughness: 0.6 });
      for (let lx = Sx + 6; lx < Ex - 2; lx += 9) {
        box(g, 0.7, 0.1, 0.22, lx, baseY + (underground ? 3.15 : 3.4), -1.6, lampMat, {});
      }
      // Environmental sign: this chapter's location, painted on the wall
      const locText = ((chapterByNumber(n) || {}).loc || '').split(/[/&—]/)[0].trim().toUpperCase().slice(0, 22);
      if (locText) {
        wallSign([locText], Math.min(6.4, 1.4 + locText.length * 0.34), 1.05,
          Sx + 8, baseY + (underground ? 2.1 : 2.5), -3.07,
          { bg: '#11161d', fg: '#aebfd2', font: locText.length > 14 ? 60 : 84, seed: n * 3 + 1 }, g);
      }
      // Cover crates (step-uppable singles, jumpable doubles) + barrels
      for (const fr of [0.2, 0.42, 0.6, 0.84]) {
        if (crng() < 0.3) continue;
        const cxp = Sx + L * fr;
        if (gap && cxp > gapX - 1 && cxp < gapX + gapW + 1) continue;
        const stack = crng() < 0.3 ? 2 : 1;
        for (let s = 0; s < stack; s++) {
          box(g, 0.62, 0.55, 0.62, cxp, baseY + s * 0.55, 0.35, s ? M.woodDark : M.wood, { collide: true, occlude: true });
        }
      }
      for (let i = 0; i < 2; i++) {
        if (crng() < 0.4) continue;
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.9, 12), M.rust);
        barrel.position.set(Sx + 5 + crng() * (L - 10), baseY + 0.45, -1.7);
        barrel.castShadow = true; g.add(barrel);
      }
      // Switch-door puzzle (all switches on -> door grinds open)
      for (let di = 0; di < genDoors(n); di++) {
        const doorX = Sx + L * 0.68;
        const doorId = `door${n}`;
        box(g, 0.5, 3.4, 0.5, doorX, baseY, -2.35, M.concreteDark, { occlude: true });
        box(g, 0.5, 3.4, 0.5, doorX, baseY, 2.15, M.concreteDark, { occlude: true });
        box(g, 0.45, 0.55, 5.2, doorX, baseY + 2.9, -0.1, M.concreteDark, {});
        const slab = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.9, 3.9), M.rust);
        slab.position.set(doorX, baseY + 1.45, -0.1); slab.castShadow = true; slab.receiveShadow = true; g.add(slab);
        for (let i = 0; i < 4; i++) {
          const rib = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.8, 0.12), M.darkMetal);
          rib.position.set(-0.15, 0, -1.4 + i * 0.95); slab.add(rib);
        }
        const collider = { x1: doorX - 0.2, x2: doorX + 0.2, y1: baseY, y2: baseY + 2.9 };
        colliders.push(collider);
        const switchIds = [];
        const swCount = genSwitchesPerDoor(n);
        for (let k = 0; k < swCount; k++) {
          const swX = Sx + L * (0.3 + k * 0.14);
          const swId = `sw${n}_${k}`;
          switchIds.push(swId);
          box(g, 0.42, 0.9, 0.42, swX, baseY, 0.85, M.darkMetal, {});
          const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 8), M.rust);
          arm.position.set(swX, baseY + 1.05, 0.85); arm.rotation.x = 0.5; g.add(arm);
          const swLampMat = new THREE.MeshStandardMaterial({ color: 0x220a08, emissive: 0xff3b2a, emissiveIntensity: 1.8 });
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), swLampMat);
          bulb.position.set(swX, baseY + 1.32, 0.85); g.add(bulb);
          refs.genSwitches.push({ id: swId, doorId, x: swX, anchor: { x: swX, y: baseY + 0.95 }, lampMat: swLampMat, on: false });
        }
        refs.genDoors.push({ id: doorId, mesh: slab, collider, amount: 0, target: 0, baseY, closedY: baseY + 1.45, switchIds });
        chap.door = doorId;
      }
      // Enemy zones guarding the exit stretch (flat floor, post-door)
      const pCount = genPatrols(n);
      for (let i = 0; i < pCount; i++) {
        const segW = (L * 0.24) / pCount;
        const x1 = Sx + L * 0.76 + i * segW + 0.5;
        const x2 = Math.min(Ex - 2.5, x1 + segW - 0.5);
        if (x2 - x1 > 2) chap.patrols.push({ x1, x2, z: -1.25, startX: (x1 + x2) / 2 });
      }
      if (genDogs(n)) chap.dogs.push({ x1: Sx + L * 0.8, x2: Ex - 3, z: 0.55 });
    }
    // Slice end wall + sign at the last generated chapter
    const endX = genEndX(PLAYABLE_MAX), endY = genBaseY(PLAYABLE_MAX);
    box(group, 0.4, 5.4, 9.5, endX, endY, -1.2, M.concreteDark, { collide: true, occlude: true });
    wallSign(['DEEP STATION'], 4.6, 1.2, endX - 4, endY + 2.4, -3.07,
      { bg: '#14181e', fg: '#c8b98a', font: 92, seed: 71 }, group);
  }

  // Foreground framing silhouettes at zone seams (depth, composed wide)
  {
    const fg1 = box(street, 1.4, 9, 1.2, -16.5, 0, 4.6, M.silhouette, {});
    fg1.mesh.castShadow = false;
    box(street, 1.2, 8, 1.2, 80.5, 0, 4.4, M.silhouette, {}).mesh.castShadow = false;
  }

  // ---------- Rain (points streaks + ground splashes) ----------
  const RAIN_MAX = 1800;
  const rainGeo = new THREE.BufferGeometry();
  const rPos = new Float32Array(RAIN_MAX * 3);
  const rVel = new Float32Array(RAIN_MAX);
  const rRng = seededRng(777);
  for (let i = 0; i < RAIN_MAX; i++) {
    rPos[i * 3] = (rRng() - 0.5) * 46;
    rPos[i * 3 + 1] = rRng() * 14;
    rPos[i * 3 + 2] = (rRng() - 0.5) * 10 - 2;
    rVel[i] = 15 + rRng() * 8;
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
  const rainMat = new THREE.PointsMaterial({
    map: rainStreakTexture(), color: 0xaac6e2, size: 0.5, transparent: true, opacity: 0.55,
    depthWrite: false, sizeAttenuation: true,
  });
  const rainPoints = new THREE.Points(rainGeo, rainMat);
  rainPoints.frustumCulled = false;
  group.add(rainPoints);
  let rainTarget = { x: -20, intensity: 1 };
  const splashPool = [];
  {
    const ringGeo = new THREE.RingGeometry(0.07, 0.11, 14);
    for (let i = 0; i < 34; i++) {
      const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0x9fc0dc, transparent: true, opacity: 0, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.visible = false;
      group.add(m);
      splashPool.push({ mesh: m, t: 1e9 });
    }
  }
  let splashTimer = 0;
  animated.push((dt) => {
    const pos = rainGeo.attributes.position.array;
    const n = rainGeo.drawRange.count === Infinity ? RAIN_MAX : rainGeo.drawRange.count;
    const windX = -1.6;
    for (let i = 0; i < n; i++) {
      pos[i * 3 + 1] -= rVel[i] * dt;
      pos[i * 3] += windX * dt;
      if (pos[i * 3 + 1] < 0) { pos[i * 3 + 1] = 11 + Math.random() * 3; }
      if (pos[i * 3] < -24) pos[i * 3] += 48; else if (pos[i * 3] > 24) pos[i * 3] -= 48;
    }
    rainGeo.attributes.position.needsUpdate = true;
    rainPoints.position.x = Math.round(rainTarget.x / 6) * 6;
    rainMat.opacity = 0.55 * rainTarget.intensity;
    rainPoints.visible = rainTarget.intensity > 0.04;
    // splashes on the ground near the camera focus
    splashTimer -= dt;
    if (splashTimer <= 0 && rainTarget.intensity > 0.3) {
      splashTimer = 0.045;
      const s = splashPool.find((p) => p.t > 0.5);
      if (s) {
        const sx = rainTarget.x + (Math.random() - 0.5) * 22;
        s.mesh.position.set(sx, groundYAt(sx) + 0.03, (Math.random() - 0.5) * 5);
        s.t = 0; s.mesh.visible = true;
      }
    }
    for (const s of splashPool) {
      if (s.t > 0.5) { s.mesh.visible = false; continue; }
      s.t += dt * 2.4;
      const sc = 0.6 + s.t * 1.7;
      s.mesh.scale.set(sc, sc, 1);
      s.mesh.material.opacity = 0.5 * (1 - s.t) * rainTarget.intensity;
    }
  });
  refs.rain = {
    setFocus(x, intensity) { rainTarget.x = x; rainTarget.intensity = intensity; },
    setCount(n) { rainGeo.setDrawRange(0, Math.min(n, RAIN_MAX)); },
  };

  // ---------- Spark bursts (breaker feedback) ----------
  const sparkPool = [];
  {
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(90 * 3), 3));
    const sparkMat = new THREE.PointsMaterial({ color: 0xffc36b, size: 0.09, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const sparks = new THREE.Points(sparkGeo, sparkMat);
    sparks.frustumCulled = false;
    group.add(sparks);
    sparkPool.push({ points: sparks, vel: new Float32Array(90 * 3), t: 1e9 });
  }
  function burst(x, y, z = -2.3, count = 90) {
    const s = sparkPool[0];
    const pos = s.points.geometry.attributes.position.array;
    for (let i = 0; i < count; i++) {
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      const a = Math.random() * Math.PI * 2, sp = 1 + Math.random() * 3.2;
      s.vel[i * 3] = Math.cos(a) * sp;
      s.vel[i * 3 + 1] = Math.abs(Math.sin(a)) * sp * 0.9 + 1;
      s.vel[i * 3 + 2] = (Math.random() - 0.5) * 1.4;
    }
    s.points.geometry.attributes.position.needsUpdate = true;
    s.t = 0;
  }
  animated.push((dt) => {
    for (const s of sparkPool) {
      if (s.t > 1) { s.points.material.opacity = 0; continue; }
      s.t += dt;
      const pos = s.points.geometry.attributes.position.array;
      for (let i = 0; i < 90; i++) {
        s.vel[i * 3 + 1] -= 7 * dt;
        pos[i * 3] += s.vel[i * 3] * dt;
        pos[i * 3 + 1] += s.vel[i * 3 + 1] * dt;
        pos[i * 3 + 2] += s.vel[i * 3 + 2] * dt;
      }
      s.points.geometry.attributes.position.needsUpdate = true;
      s.points.material.opacity = Math.max(0, 1 - s.t);
    }
  });

  // Folded story pages (collectibles) — small paper that catches Vanessa's light
  function makePage(id) {
    const g = new THREE.Group();
    const paper = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.4, 0.015),
      new THREE.MeshStandardMaterial({ color: 0xd8cdb2, roughness: 0.9, emissive: 0xffe9bb, emissiveIntensity: 0.12 }));
    paper.castShadow = true;
    g.add(paper);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,230,180,0.6)', 'rgba(255,230,180,0)'), transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.scale.set(0.85, 0.85, 1);
    g.add(glow);
    g.userData.pageId = id;
    animated.push((dt, t) => {
      if (!g.visible) return;
      g.rotation.y = t * 0.7;
      g.position.y = g.userData.baseY + Math.sin(t * 1.6 + g.userData.baseY) * 0.035;
    });
    return g;
  }
  refs.pages = {};
  const page1 = makePage('page1'); page1.position.set(-26.5, 0.78, -0.55); page1.userData.baseY = 0.78; house.add(page1); refs.pages.page1 = page1;
  const page2 = makePage('page2'); page2.position.set(32.2, 2.2, 0); page2.userData.baseY = 2.2; street.add(page2); refs.pages.page2 = page2;
  const page3 = makePage('page3'); page3.position.set(74.6, 0.55, -0.9); page3.userData.baseY = 0.55; alley.add(page3); refs.pages.page3 = page3;

  // ---------- interact anchors + ladders exported to Game ----------
  const anchors = {
    window: { x: -30.6, y: 1.5 },
    frontDoor: { x: -34.9, y: 1.0 },
    drawer: { x: -19.6, y: 0.8 },
    backDoor: { x: -14.2, y: 1.0 },
    page1: { x: -26.5, y: 0.8 },
    page2: { x: 32.2, y: 2.2 },
    valve: { x: 62.4, y: 0.95 },
    breaker: { x: 66.5, y: 1.45 },
    page3: { x: 74.6, y: 0.55 },
    gate: { x: 77.4, y: 1.4 },
    vanPageHint: { x: 29, y: 1.2 },
    valveRed: { x: 102, y: -1.3 },
    valveBlue: { x: 108, y: -1.3 },
    valveYellow: { x: 114, y: -1.3 },
    pressureDoor: { x: 118, y: -1.4 },
    platLeverW: { x: 122.7, y: -1.6 },
    platLeverE: { x: 133.3, y: -1.6 },
  };

  function update(dt, t) {
    for (const fn of animated) fn(dt, t);
  }

  return { group, colliders, occluders, ladders, anchors, refs, update, groundYAt, burst };
}
