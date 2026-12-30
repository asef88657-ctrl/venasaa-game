// Game — orchestrates engine, world, player, enemies, puzzles, UI, audio
// and saving for the playable slice (Part I, Chapters 01–03), structured so
// later chapters plug into the same systems (see docs/ARCHITECTURE.md).
import * as THREE from 'three';
import { Renderer } from '../render/Renderer.js';
import { buildLevel } from '../world/Level.js';
import { Vanessa } from '../entities/Vanessa.js';
import { PatrolRobot, RobotDog, PassiveHuman } from '../entities/Robots.js';
import { PlayerController } from './PlayerController.js';
import { CameraDirector } from './CameraDirector.js';
import { Input } from '../core/Input.js';
import { SaveSystem } from '../core/SaveSystem.js';
import { advanceValve, valveLabel, platformDestination } from './Puzzles.js';
import { AudioEngine } from '../core/AudioEngine.js';
import { UI } from '../ui/UI.js';
import {
  CHAPTERS, CHECKPOINTS, checkpoint as getCheckpoint,
  chapterAtX, genStartX, genEndX, genBaseY, genAudioZone, genRain,
  GEN_ORIGIN_X, PLAYABLE_MAX,
} from './Chapters.js';

const PAGE_TEXTS = {
  page1: 'A folded page, in a careful hand: “…they stopped asking why…”',
  page2: 'On the van roof, weighted with a stone: “THEY FORGOT HOW TO THINK.”',
  page3: 'Scratched into the alley wall: “INFORMATION IS POWER — and power is a kind of thirst.”',
};
const CHAPTER_START = { 1: 'house-start', 2: 'street-entry', 3: 'alley-entry', 4: 'tunnel-entry' };
const CHAPTER_ZONE = {
  1: { audio: 'interior', rain: 0.28 },
  2: { audio: 'street', rain: 1.0 },
  3: { audio: 'alley', rain: 0.85 },
  4: { audio: 'tunnel', rain: 0.0 },
};

function zoneAt(x) {
  if (x < -13.5) return 1;
  if (x < 45.5) return 2;
  if (x < 80) return 3;
  return 4;
}

function zoneInfoForChapter(n) {
  if (n <= 4) return CHAPTER_ZONE[n] || { audio: 'street', rain: 1 };
  return { audio: genAudioZone(n), rain: genRain(n) };
}
function zoneInfoFor(x) {
  return zoneInfoForChapter(chapterAtX(x));
}

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.input = new Input();
    this.save = new SaveSystem();
    this.settings = this.save.loadSettings();
    // Full-story build: every chapter (01-100) is open in Chapter Select
    for (let n = 1; n <= PLAYABLE_MAX; n++) this.save.unlockChapter(n);
    this.audio = new AudioEngine();
    this.audio.volume = this.settings.volume;
    this.audio.muted = this.settings.muted;

    this.renderer = new Renderer(canvas);
    this.level = buildLevel(this.renderer.scene);
    this.renderer.shadowLights.push(this.level.refs.moon);
    this.renderer.rain = this.level.refs.rain;
    this.renderer.setQualityMode(this.settings.quality || 'auto');

    this.vanessa = new Vanessa();
    this.renderer.scene.add(this.vanessa.group);
    this.player = new PlayerController(this.vanessa, this.level.colliders, this.level.ladders, {
      onFootstep: (running) => this.audio.footstep(running),
      onJump: () => this.audio.jump(),
      onLand: () => this.audio.land(),
    });
    this.camera = new CameraDirector(this.renderer.camera);

    // Enemies & population ---------------------------------------------
    this.patrols = [
      new PatrolRobot(0.5, 15.5, -1.25, 9),
      new PatrolRobot(24.5, 41, -1.25, 35),
    ];
    this.dogs = [
      new RobotDog(49, 57.5, 0.55),
      new RobotDog(63.5, 74, 0.55),
    ];
    this.humans = [
      new PassiveHuman(-11, 2, -2.5),
      new PassiveHuman(3, 14, -2.7),
      new PassiveHuman(12, 24, -2.4),
      new PassiveHuman(22, 34, -2.6),
      new PassiveHuman(32, 44, -2.5),
    ];
    // Generated-chapter enemies (05..70) guarding each chapter exit
    for (const gc of this.level.refs.generated?.chapters || []) {
      for (const pr of gc.patrols) this.patrols.push(new PatrolRobot(pr.x1, pr.x2, pr.z, pr.startX));
      for (const dg of gc.dogs) this.dogs.push(new RobotDog(dg.x1, dg.x2, dg.z));
    }
    for (const e of [...this.patrols, ...this.dogs, ...this.humans]) this.renderer.scene.add(e.group);

    // UI ------------------------------------------------------------------
    this.ui = new UI(this.input, {
      onNewGame: () => this.startNewGame(),
      onContinue: () => this.startContinue(),
      onChapter: (n) => this.startChapter(n),
      onResume: () => this.resume(),
      onRestartCheckpoint: () => { this.ui.hideAllScreens(); this.respawn(true); },
      onQuitToMenu: () => this.quitToMenu(),
      onSettings: (s) => this.applySettings(s),
      onUIClick: () => { this.audio.init(); this.audio.uiClick(); },
      onKeepExploring: () => this.keepExploring(),
      onEndMenu: () => this.quitToMenu(),
    });
    this.ui.applySettings(this.settings);
    this.ui.refreshMenu({ hasSave: this.save.hasSave() || this.save.state.playtime > 0, unlocked: this.save.state.unlocked });
    this.ui.setPages(this.save.state.pages.length, 3);

    this.input.onPause = () => this.togglePause();
    this.input.onMute = () => {
      this.settings.muted = !this.settings.muted;
      this.audio.setMuted(this.settings.muted);
      this.save.saveSettings(this.settings);
      this.ui.applySettings(this.settings);
    };
    this.input.attach();

    // Runtime state --------------------------------------------------------
    this.state = 'menu'; // menu | playing | paused | caught | ended
    this.time = 0;
    this._clock = new THREE.Clock();
    this._cinematicT = 0;
    this._gateTimer = -1;
    this._saveTimer = 0;
    this._backDoorAnim = 0;
    this.flags = { ...this.save.state.flags };
    this.player.spawn(-33.4, 0, 1);
    this.applyFlagsToLevel(true);
    this.buildInteractables();
    this.camera.mode = 'menu';
    this.ui.showScreen('menu');
    this.ui.setHudVisible(false);

    window.addEventListener('resize', () => this.renderer.resize());
    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
  }

  // ------------------------------------------------------------------
  applySettings(s) {
    this.settings = s;
    this.save.saveSettings(s);
    this.audio.setVolume(s.volume);
    this.audio.setMuted(s.muted);
    this.renderer.setQualityMode(s.quality || 'auto');
    this.ui.setMutedIcon(s.muted);
  }

  applyFlagsToLevel(setup = false) {
    const R = this.level.refs, f = this.flags;
    R.drawerTarget = f.keyTaken ? 1 : 0;
    R.valveTargetAngle = f.valveDone ? Math.PI * 4 : 0;
    R.drained = !!f.valveDone;
    R.breakerThrown = !!f.breakerDone;
    if (R.breakerLightMat) {
      R.breakerLightMat.emissive.set(f.breakerDone ? 0x2aff66 : 0xff3b2a);
      R.breakerLightMat.emissiveIntensity = f.breakerDone ? 2.2 : 1.6;
    }
    if (f.gateOpen) {
      R.gateOpenTarget = 1; R.gateOpenAmount = 1;
      if (R.gateLightMat) { R.gateLightMat.emissive.set(0x2aff66); R.gateLightMat.emissiveIntensity = 2; }
    } else {
      R.gateOpenTarget = 0; if (setup) R.gateOpenAmount = 0;
    }
    if (f.backDoorOpen) {
      this._backDoorAnim = 1;
      if (R.backDoorPivot) R.backDoorPivot.rotation.y = 1.75;
      if (R.backDoorCollider) { R.backDoorCollider.y1 = 99; R.backDoorCollider.y2 = 100; }
    }
    // Chapter 04: pressure-valve sequence, door and platform state
    const vStep = f.valvesDone ? 3 : (f.valveStep || 0);
    if (R.pipeStage !== undefined) R.pipeStage = vStep;
    const vIds = ['valveRed', 'valveBlue', 'valveYellow'];
    vIds.forEach((vid, i) => {
      const done = f.valvesDone || vStep > i;
      if (R.valveSpinTarget) R.valveSpinTarget[vid] = done ? Math.PI * 4 : 0;
      if (setup && R.valveSpinCur && R.valveWheels && R.valveWheels[vid]) {
        R.valveSpinCur[vid] = R.valveSpinTarget[vid];
        R.valveWheels[vid].rotation.z = R.valveSpinCur[vid];
      }
    });
    if (R.pressureDoor) {
      R.pressureDoor.target = f.valvesDone ? 1 : 0;
      if (setup) R.pressureDoor.amount = f.valvesDone ? 1 : 0;
      if (f.valvesDone && R.doorLightMat) R.doorLightMat.emissive.set(0x2aff66);
    }
    if (R.platform) {
      const east = f.platformSide === 'east';
      R.platform.cx = R.platform.tx = east ? R.platform.eastX : R.platform.westX;
      R.platform.group.position.x = R.platform.cx;
      R.platform.collider.x1 = R.platform.cx - 0.9;
      R.platform.collider.x2 = R.platform.cx + 0.9;
      R.platformLeverTilt = east ? 0.55 : -0.55;
    }
    // Generated chapters 05..70: switch/door states
    if (f.genSwitches) {
      for (const sw of R.genSwitches || []) {
        if (f.genSwitches[sw.id]) {
          sw.on = true;
          if (sw.lampMat) { sw.lampMat.emissive.set(0x2aff66); sw.lampMat.color.set(0x0a2a16); }
        }
      }
      for (const d of R.genDoors || []) {
        if (d.switchIds.every((id) => f.genSwitches[id])) {
          d.target = 1;
          if (setup) d.amount = 1;
        }
      }
    }
    for (const [id, mesh] of Object.entries(R.pages || {})) {
      mesh.visible = !this.save.state.pages.includes(id);
    }
  }

  persistFlags() {
    this.flags = { ...this.flags };
    this.save.write({ flags: this.flags });
  }

  // ------------------------------------------------------------------
  buildInteractables() {
    const A = this.level.anchors;
    const near = (anchor, r = 1.15) => () => {
      const dx = this.player.x - anchor.x, dy = (this.player.y + 0.7) - anchor.y;
      return Math.hypot(dx, dy) < r;
    };
    this.interactables = [
      {
        id: 'window', anchor: A.window, near: near(A.window, 1.3),
        label: () => 'Look outside',
        run: () => this.ui.setHint('Rain on the glass. Beyond it, the machines are still looking.', 3800),
      },
      {
        id: 'frontDoor', anchor: A.frontDoor, near: near(A.frontDoor, 1.2),
        label: () => 'Front door',
        run: () => {
          this.audio.locked();
          this.ui.setHint('Locked — and watched from the street. There must be another way out.', 4200);
        },
      },
      {
        id: 'drawer', anchor: A.drawer, near: near(A.drawer, 1.2),
        label: () => this.flags.keyTaken ? null : 'Open the drawer',
        run: () => {
          this.flags.keyTaken = true;
          this.level.refs.drawerTarget = 1;
          this.audio.clunk(); this.audio.key();
          this.ui.setHint('A small brass key, taped beneath the drawer. She takes it carefully.', 4600);
          this.persistFlags();
        },
      },
      {
        id: 'backDoor', anchor: A.backDoor, near: near(A.backDoor, 1.25),
        label: () => this.flags.backDoorOpen ? null : (this.flags.keyTaken ? 'Unlock the back door' : 'Back door'),
        run: () => {
          if (!this.flags.keyTaken) {
            this.audio.locked();
            this.ui.setHint('Locked. A key would be kept somewhere practical…', 3800);
            return;
          }
          this.flags.backDoorOpen = true;
          this.audio.key(); this.audio.clunk();
          this.ui.setHint('The street is louder than the house. Rain, and patrols.', 4200);
          this.persistFlags();
        },
      },
      ...['page1', 'page2', 'page3'].map((pid) => ({
        id: pid, anchor: A[pid], near: near(A[pid], 1.05),
        label: () => this.save.state.pages.includes(pid) ? null : 'Folded page',
        run: () => {
          this.save.addPage(pid);
          const R = this.level.refs;
          if (R.pages[pid]) R.pages[pid].visible = false;
          // Keep in-memory copy in sync (addPage writes through SaveSystem.state)
          this.ui.setPages(this.save.state.pages.length, 3);
          this.audio.page();
          this.ui.setHint(PAGE_TEXTS[pid], 5200);
        },
      })),
      {
        id: 'valve', anchor: A.valve, near: near(A.valve, 1.25),
        label: () => this.flags.valveDone ? null : 'Turn the valve',
        run: () => {
          this.flags.valveDone = true;
          this.level.refs.drained = true;
          this.level.refs.valveTargetAngle = Math.PI * 4;
          this.audio.valve(); this.audio.clunk();
          this.ui.setHint('Water drains away from the breaker box. The sparks die down.', 4600);
          this.persistFlags();
        },
      },
      {
        id: 'breaker', anchor: A.breaker, near: near(A.breaker, 1.3),
        label: () => this.flags.breakerDone ? null : 'Breaker box',
        run: () => {
          if (!this.flags.valveDone) {
            this.audio.spark();
            this.level.burst(this.player.x + this.player.facing * 0.5, this.player.y + 1.3, -2.2, 50);
            this.ui.setHint('It throws sparks. Standing water pools around the box — she won’t touch it like this.', 4800);
            return;
          }
          this.flags.breakerDone = true;
          this.level.refs.breakerThrown = true;
          const R = this.level.refs;
          if (R.breakerLightMat) { R.breakerLightMat.emissive.set(0x2aff66); R.breakerLightMat.emissiveIntensity = 2.2; }
          this.audio.breaker(); this.audio.spark();
          this.level.burst(66.5, 1.6, -2.3, 90);
          // The noise pulls every hunting dog to the west end of the alley.
          for (const d of this.dogs) d.distract(50.5, 0, 8.5);
          this.ui.setHint('A crack of noise rolls down the alley. Every hunter turns toward it…', 4800);
          this.persistFlags();
          this._gateTimer = 1.4;
        },
      },
      {
        id: 'gate', anchor: A.gate, near: near(A.gate, 1.4),
        label: () => this.flags.gateOpen ? null : 'Maintenance gate',
        run: () => {
          this.audio.locked();
          this.ui.setHint('Dead. No power reaches the gate.', 3400);
        },
      },
      {
        id: 'valveRed', anchor: A.valveRed, near: near(A.valveRed, 1.3),
        label: () => this.flags.valvesDone ? null : valveLabel('valveRed'),
        run: () => this.turnValve('valveRed'),
      },
      {
        id: 'valveBlue', anchor: A.valveBlue, near: near(A.valveBlue, 1.3),
        label: () => this.flags.valvesDone ? null : valveLabel('valveBlue'),
        run: () => this.turnValve('valveBlue'),
      },
      {
        id: 'valveYellow', anchor: A.valveYellow, near: near(A.valveYellow, 1.3),
        label: () => this.flags.valvesDone ? null : valveLabel('valveYellow'),
        run: () => this.turnValve('valveYellow'),
      },
      {
        id: 'pressureDoor', anchor: A.pressureDoor, near: near(A.pressureDoor, 1.5),
        label: () => (this.level.refs.pressureDoor && this.level.refs.pressureDoor.target > 0.5) ? null : 'Pressure door',
        run: () => {
          this.audio.locked();
          this.ui.setHint('Sealed. Three wheel-lights on the wall stay dark — pressure has to build somewhere first.', 3800);
        },
      },
      {
        id: 'platLeverW', anchor: A.platLeverW, near: near(A.platLeverW, 3.2),
        label: () => 'Platform lever',
        run: () => this.usePlatformLever('east'),
      },
      {
        id: 'platLeverE', anchor: A.platLeverE, near: near(A.platLeverE, 3.2),
        label: () => 'Platform lever',
        run: () => this.usePlatformLever('west'),
      },
    ];
    // Generated-chapter switches (05..70): throw every switch to open its door
    for (const sw of this.level.refs.genSwitches || []) {
      this.interactables.push({
        id: sw.id, anchor: sw.anchor, near: near(sw.anchor, 1.4),
        label: () => (sw.on ? null : 'Switch'),
        run: () => this.turnGenSwitch(sw),
      });
    }
  }

  // ------------------------------------------------------------------
  async startNewGame() {
    this.audio.init();
    this.save.clear();
    this.flags = {};
    this.applyFlagsToLevel(true);
    this.save.write({
      chapter: 1, checkpoint: 'house-start', pos: { x: -33.4, y: 0 }, facing: 1,
      pages: [], unlocked: [1], playtime: 0,
    });
    this.flags = {};
    this.applyFlagsToLevel(true);
    this.ui.setPages(0, 3);
    this.ui.refreshMenu({ hasSave: false, unlocked: [1] });
    await this.ui.fadeTo(true, 650);
    this.beginPlay('house-start', 1, true);
    await this.ui.fadeTo(false, 800);
  }

  async startContinue() {
    this.audio.init();
    const st = this.save.state;
    this.flags = { ...st.flags };
    this.applyFlagsToLevel(true);
    const cp = getCheckpoint(st.checkpoint);
    await this.ui.fadeTo(true, 500);
    this.beginPlay(st.checkpoint, Math.max(st.chapter || 1, cp.chapter), false);
    this.ui.setPages(st.pages.length, 3);
    await this.ui.fadeTo(false, 700);
  }

  async startChapter(n) {
    this.audio.init();
    const cpId = CHAPTER_START[n] || `ch${n}-start`;
    this.flags = { ...this.save.state.flags };
    // Chapters 2/3 starts are beyond earlier puzzles; make sure the world
    // state at least matches having passed them (back door open for ch2+).
    if (n >= 2 && !this.flags.backDoorOpen) { this.flags.backDoorOpen = true; this.flags.keyTaken = true; }
    if (n >= 3 && !this.flags.keyTaken) this.flags.keyTaken = true;
    this.applyFlagsToLevel(true);
    this.save.write({ chapter: n, checkpoint: cpId });
    await this.ui.fadeTo(true, 500);
    this.beginPlay(cpId, n, true);
    await this.ui.fadeTo(false, 700);
  }

  beginPlay(checkpointId, chapter, showCard) {
    const cp = getCheckpoint(checkpointId);
    this.state = 'playing';
    this.camera.mode = 'follow';
    this.player.spawn(cp.x, cp.y, cp.facing);
    this.camera.snapTo(cp.x, cp.y);
    this.resetEnemies();
    this._cinematicT = 0;
    this.ui.hideAllScreens();
    this.ui.setHudVisible(true);
    this.ui.setTouchVisible('ontouchstart' in window);
    this.ui.setDanger(0);
    this.ui.setPrompt(null);
    this.input.clearQueues();
    this.audio.setZone(zoneInfoFor(cp.x).audio);
    if (showCard) this.showChapterCard(chapter);
    this.save.write({ chapter, checkpoint: checkpointId, pos: { x: cp.x, y: cp.y }, facing: cp.facing });
  }

  showChapterCard(n) {
    const ch = CHAPTERS.find((c) => c.n === n);
    if (!ch) return;
    this.ui.showTitleCard(
      `Chapter ${String(ch.n).padStart(2, '0')}`,
      ch.title,
      'Part I — The Escape',
      3400,
    );
  }

  resetEnemies() {
    for (const p of this.patrols) p.reset();
    for (const d of this.dogs) d.reset();
  }

  async respawn(announced = false) {
    if (this.state === 'caught') return;
    this.state = 'caught';
    this.audio.caught();
    this.ui.setDanger(1);
    await this.ui.fadeTo(true, 480);
    const cpId = this.save.state.checkpoint || 'house-start';
    const cp = getCheckpoint(cpId);
    this.player.spawn(cp.x, cp.y, cp.facing);
    this.camera.snapTo(cp.x, cp.y);
    this.resetEnemies();
    this.input.clearQueues();
    this.ui.setPrompt(null);
    if (announced) this.ui.setHint('Again. The rain does not stop for anyone.', 3000);
    this.state = 'playing';
    await this.ui.fadeTo(false, 650);
  }

  togglePause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.ui.showScreen('pause');
      this.ui.setTouchVisible(false);
      this.audio.setDanger(0);
      this.ui.setDanger(0);
    } else if (this.state === 'paused') {
      this.resume();
    }
  }

  resume() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.ui.hideAllScreens();
    this.ui.setTouchVisible('ontouchstart' in window);
    this.input.clearQueues();
    this._clock.getDelta();
  }

  async quitToMenu() {
    this.save.write({
      pos: { x: this.player.x, y: this.player.y },
      facing: this.player.facing,
      playtime: this.save.state.playtime || 0,
    });
    this.state = 'menu';
    this.camera.mode = 'menu';
    this.ui.setHudVisible(false);
    this.ui.setTouchVisible(false);
    this.ui.setDanger(0);
    this.ui.setPrompt(null);
    this.audio.setDanger(0);
    this.ui.refreshMenu({ hasSave: true, unlocked: this.save.state.unlocked });
    this.ui.showScreen('menu');
    await this.ui.fadeTo(false, 400);
  }

  keepExploring() {
    this.ui.hideAllScreens();
    this.state = 'playing';
    this.ui.setHudVisible(true);
    this.ui.setTouchVisible('ontouchstart' in window);
    this.ui.fadeTo(false, 500);
  }

  // ------------------------------------------------------------------
  reachCheckpoint(id, chapter) {
    const cp = getCheckpoint(id);
    this.save.write({ checkpoint: id, chapter, pos: { x: cp.x, y: cp.y }, facing: cp.facing });
  }

  enterChapter(n, checkpointId) {
    this.save.unlockChapter(n);
    this.reachCheckpoint(checkpointId, n);
    this.camera.startReveal();
    this.showChapterCard(n);
    this.audio.setZone(zoneInfoForChapter(n).audio);
    if (n === 2) this.ui.setHint('Stay low behind the cars. The patrols carry the light — let it pass overhead.', 5200);
    if (n === 3) this.ui.setHint('Dogs hunt by sound and smell. Crouch. Still. Let them pass.', 5200);
    if (n === 4) this.ui.setHint('Below the rain, the halls smell of iron and oil. The city writes its instructions on the walls here.', 5600);
    this.ui.refreshMenu({ hasSave: true, unlocked: this.save.state.unlocked });
  }

  openGate() {
    this.flags.gateOpen = true;
    const R = this.level.refs;
    R.gateOpenTarget = 1;
    if (R.gateLightMat) { R.gateLightMat.emissive.set(0x2aff66); R.gateLightMat.emissiveIntensity = 2; }
    this.audio.gate();
    this.persistFlags();
    this.ui.setHint('The maintenance gate grinds open. Below, the rain goes quiet.', 4600);
  }

  // Chapter 04 water-pressure puzzle: the painted order is the only key.
  turnValve(id) {
    if (this.flags.valvesDone) return;
    const R = this.level.refs;
    const res = advanceValve(this.flags.valveStep || 0, id);
    if (res.correct) {
      this.flags.valveStep = res.step;
      if (R.valveSpinTarget) R.valveSpinTarget[id] = Math.PI * 4;
      this.audio.valve();
      this.ui.setHint(res.complete ? 'Third wheel shut. Somewhere below, pressure answers.' : 'The wheel turns. The pipe-run lights a little brighter.', 3000);
    } else {
      this.flags.valveStep = 0;
      if (R.valveSpinTarget) for (const k of Object.keys(R.valveSpinTarget)) R.valveSpinTarget[k] = 0;
      this.audio.locked();
      this.ui.setHint('The pressure vents with a shriek. Pipes knock — the sequence starts over.', 3800);
    }
    if (R.pipeStage !== undefined) R.pipeStage = this.flags.valveStep;
    this.persistFlags();
    if (res.complete) this.completeValves();
  }

  completeValves() {
    this.flags.valvesDone = true;
    this.persistFlags();
    const R = this.level.refs;
    if (R.pressureDoor) R.pressureDoor.target = 1;
    if (R.doorLightMat) R.doorLightMat.emissive.set(0x2aff66);
    this.audio.gate();
    this.ui.setHint('Three wheels sigh shut. The pressure door grinds upward.', 4400);
    this.reachCheckpoint('pressure-door', 4);
  }

  usePlatformLever(side) {
    const R = this.level.refs;
    if (!R.platform) return;
    const P = R.platform;
    // On the deck → depart to the far bank. On a bank → call the platform
    // to this bank (never send it away empty and strand Vanessa).
    const onDeck = this.player.grounded && Math.abs(this.player.y + 2.2) < 0.3
      && this.player.x > P.collider.x1 - 0.35 && this.player.x < P.collider.x2 + 0.35;
    const dest = platformDestination({ onDeck, side, tx: P.tx, westX: P.westX, eastX: P.eastX });
    P.tx = dest === 'east' ? P.eastX : P.westX;
    R.platformLeverTilt = dest === 'east' ? 0.55 : -0.55;
    this.flags.platformSide = dest;
    this.persistFlags();
    this.audio.clunk();
  }

  // Generated-chapter switch: flipping all of a door's switches opens it
  turnGenSwitch(sw) {
    if (sw.on) return;
    sw.on = true;
    this.flags.genSwitches = this.flags.genSwitches || {};
    this.flags.genSwitches[sw.id] = true;
    if (sw.lampMat) { sw.lampMat.emissive.set(0x2aff66); sw.lampMat.color.set(0x0a2a16); }
    this.audio.clunk();
    this.persistFlags();
    const door = (this.level.refs.genDoors || []).find((d) => d.id === sw.doorId);
    if (door && door.switchIds.every((id) => this.flags.genSwitches[id])) {
      door.target = 1;
      this.audio.gate();
      this.ui.setHint('Somewhere ahead, a door grinds open.', 3600);
    } else {
      this.ui.setHint('The switch holds. A light answers somewhere down the hall.', 3200);
    }
  }

  endSlice() {
    this.flags.sliceEnded = true;
    this.persistFlags();
    this.save.write({ checkpoint: 'deep-end', chapter: PLAYABLE_MAX, pos: { x: this.player.x, y: this.player.y } });
    this.state = 'ended';
    this.ui.setTouchVisible(false);
    this.ui.setPrompt(null);
    this.ui.showScreen('end');
  }

  // ------------------------------------------------------------------
  updateTriggers(dt) {
    const x = this.player.x;
    const zone = zoneAt(x);
    const zoneInfo = zoneInfoFor(x);
    if (zoneInfo) {
      this.audio.setZone(zoneInfo.audio);
      this.level.refs.rain.setFocus(this.camera.focus.x, (zoneInfo.rain ?? 1) * (this.state === 'menu' ? 0.7 : 1));
    }
    if (this.state !== 'playing') return;

    // Chapter thresholds
    const st = this.save.state;
    if (zone === 2 && st.chapter < 2 && x > -13.6) this.enterChapter(2, 'street-entry');
    else if (zone === 2 && st.chapter === 2 && st.checkpoint === 'street-entry' && x > 20) this.reachCheckpoint('street-mid', 2);
    if (zone === 3 && st.chapter < 3 && x > 45.8) this.enterChapter(3, 'alley-entry');
    if (zone === 4 && st.chapter < 4 && x > 80) {
      // Returning players who finished the old slice at the gate continue below.
      if (this.flags.sliceEnded) { this.flags.sliceEnded = false; this.persistFlags(); }
      this.enterChapter(4, 'tunnel-entry');
    } else if (zone === 4 && st.chapter === 4) {
      if (st.checkpoint === 'tunnel-entry' && x > 100.5) this.reachCheckpoint('pressure-room', 4);
      else if (st.checkpoint === 'pressure-room' && x > 120.5) this.reachCheckpoint('platform-west', 4);
      else if (st.checkpoint === 'platform-west' && x > 133.5) this.reachCheckpoint('platform-east', 4);
    }

    // Flooded pit: falling in returns Vanessa to the last dry checkpoint
    if (x > 123.5 && x < 132.5 && this.player.y < -3.45) this.respawn(true);

    // Generated chapters 05..70: enter on crossing the boundary, and a
    // fall into a ladder gap returns Vanessa to the chapter-start checkpoint
    if (x >= GEN_ORIGIN_X) {
      const gn = chapterAtX(x);
      if (gn >= 5 && st.chapter < gn && x > genStartX(gn) + 3) this.enterChapter(gn, `ch${gn}-start`);
      if (gn >= 5 && x > genStartX(gn) + 6 && this.player.y < genBaseY(gn) - 1.5) this.respawn(true);
    }

    // Chapter 01 window cinematic (once)
    if (!this.flags.windowSeen && x > -32.2 && x < -28.6 && this.player.y < 0.6) {
      this.flags.windowSeen = true;
      this.persistFlags();
      this._cinematicT = 3.4;
      this.camera.mode = 'fixed';
      this.camera.fixed = { pos: new THREE.Vector3(-30.5, 2.05, 6.6), look: new THREE.Vector3(-30.6, 1.35, -1.2) };
      this.ui.setHint('A searchlight sweeps the wet glass. She freezes in its brief light…', 3600);
      this.audio.thunder();
    }

    // End of the playable slice (Chapter 04 dock arrival)
    if (!this.flags.sliceEnded && x > genEndX(PLAYABLE_MAX) - 2.5) this.endSlice();

    // Periodic autosave of playtime
    this._saveTimer += dt;
    if (this._saveTimer > 6) {
      this._saveTimer = 0;
      this.save.write({ playtime: (this.save.state.playtime || 0) + 6, pos: { x: this.player.x, y: this.player.y } });
    }
  }

  updateBackDoor(dt) {
    const target = this.flags.backDoorOpen ? 1 : 0;
    this._backDoorAnim += (target - this._backDoorAnim) * Math.min(1, dt * 2.2);
    const R = this.level.refs;
    if (R.backDoorPivot) R.backDoorPivot.rotation.y = this._backDoorAnim * 1.75;
    if (R.backDoorCollider) {
      const open = this._backDoorAnim > 0.55;
      R.backDoorCollider.y1 = open ? 99 : 0;
      R.backDoorCollider.y2 = open ? 100 : 2.15;
    }
  }

  // ------------------------------------------------------------------
  _loop() {
    requestAnimationFrame(this._loop);
    const rawDt = this._clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    this.renderer.updateAdaptive(Math.max(1, rawDt * 1000));

    if (this.state !== 'paused') {
      this.time += dt;
      const t = this.time;

      // Input snapshot (consumed once per frame while playing)
      let input = { move: 0, run: false, crouch: false, up: false, down: false, jump: false, interact: false };
      if (this.state === 'playing') {
        input = this.input.poll();
        if (this._cinematicT > 0) { input.move = 0; input.jump = false; input.crouch = true; }
      } else {
        this.input.poll();
      }

      if (this.state === 'playing') {
        this.player.update(dt, input, t);

        // Interaction (nearest valid anchor)
        let current = null;
        for (const it of this.interactables) {
          if (it.near() && it.label()) { current = it; break; }
        }
        this.ui.setPrompt(current ? current.label() : null);
        if (current && input.interact) current.run();
      } else if (this.state === 'menu' || this.state === 'ended') {
        // Keep Vanessa breathing in the world behind the menu.
        this.player._syncMesh(t, false);
      }

      // Gate opening delay after the breaker (cinematic beat)
      if (this._gateTimer > 0) {
        this._gateTimer -= dt;
        if (this._gateTimer <= 0 && !this.flags.gateOpen) this.openGate();
      }

      // Window cinematic timer → hand camera back
      if (this._cinematicT > 0) {
        this._cinematicT -= dt;
        if (this._cinematicT <= 0) {
          this.camera.mode = 'follow';
          this.camera.fixed = null;
          this.ui.setHint('The front door is watched from the street. There must be another way out.', 4600);
        }
      }

      this.updateBackDoor(dt);

      // Enemies & population
      const enemyCtx = {
        player: this.player,
        occluders: this.level.occluders,
        groundYAt: this.level.groundYAt,
        onCaught: () => { if (this.state === 'playing') this.respawn(false); },
        audio: this.audio,
      };
      let danger = 0;
      if (this.state === 'playing' || this.state === 'menu' || this.state === 'ended' || this.state === 'caught') {
        for (const p of this.patrols) { if (Math.abs((p.pos ? p.pos.x : p.x) - this.player.x) > 80) continue; p.update(dt, t, enemyCtx); danger = Math.max(danger, p.danger); }
        for (const d of this.dogs) { if (Math.abs((d.pos ? d.pos.x : d.x) - this.player.x) > 80) continue; d.update(dt, t, enemyCtx); danger = Math.max(danger, d.danger); }
        for (const h of this.humans) h.update(dt, t, this.level.groundYAt);
      }
      if (this.state === 'playing') {
        this.ui.setDanger(danger);
        this.audio.setDanger(danger);
      }

      // Broken-door flag isn't persisted mid-swing; puzzle flags already are.
      this.level.update(dt, t);
      // Chapter 04 moving platform carries Vanessa with the deck
      const plat = this.level.refs.platform;
      if (this.state === 'playing' && plat && plat.dx && this.player.grounded
          && Math.abs(this.player.y + 2.2) < 0.3
          && this.player.x > plat.collider.x1 - 0.35 && this.player.x < plat.collider.x2 + 0.35) {
        this.player.pos.x += plat.dx;
      }
      this.level.refs.followShadow(this.player.x);
      this.updateTriggers(dt);
      this.camera.update(dt, this.player.pos, this.player.vel.x, this.player.facing);
      this.audio.update(dt);
    }

    this.renderer.render();
  }
}

// Small re-export so main.js can feature-detect contexts if needed.
export { CHECKPOINTS };
