// Input — keyboard + touch abstraction. One poll() snapshot per frame.
// Controls (from the design document): A/D move, Space jump, S crouch,
// W climb, Shift run, E interact, Esc pause, M mute.

export class Input {
  constructor() {
    this.keys = new Set();
    this.touch = { left: false, right: false, up: false, down: false, run: false, jump: false, crouch: false };
    this._jumpQueued = false;
    this._interactQueued = false;
    this.onPause = null;
    this.onMute = null;
    this._attached = false;
  }

  attach(win = window) {
    if (this._attached) return;
    this._attached = true;
    const prevent = new Set(['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);
    win.addEventListener('keydown', (e) => {
      if (prevent.has(e.code)) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(e.code);
      if (e.code === 'Space') this._jumpQueued = true;
      if (e.code === 'KeyE') this._interactQueued = true;
      if (e.code === 'Escape' && this.onPause) this.onPause();
      if (e.code === 'KeyM' && this.onMute) this.onMute();
      if (e.code === 'Enter' && this.onPause) { /* Enter handled by focused buttons */ }
    });
    win.addEventListener('keyup', (e) => this.keys.delete(e.code));
    win.addEventListener('blur', () => { this.keys.clear(); this._jumpQueued = false; this._interactQueued = false; });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.keys.clear(); });
  }

  /** Touch buttons call this (handled in UI.js). kind: held keys are continuous;
      'jump' / 'interact' are edge-triggered queues. */
  setTouch(name, down) {
    if (name === 'jump') { if (down) this._jumpQueued = true; return; } // edge-triggered only
    if (name === 'interact') { if (down) this._interactQueued = true; return; }
    if (name in this.touch) this.touch[name] = down;
  }

  poll() {
    const k = this.keys, t = this.touch;
    const left = k.has('KeyA') || k.has('ArrowLeft') || t.left;
    const right = k.has('KeyD') || k.has('ArrowRight') || t.right;
    const snapshot = {
      move: (right ? 1 : 0) - (left ? 1 : 0),
      run: k.has('ShiftLeft') || k.has('ShiftRight') || t.run,
      crouch: k.has('KeyS') || k.has('ArrowDown') || t.crouch || t.down,
      up: k.has('KeyW') || k.has('ArrowUp') || t.up,
      down: k.has('KeyS') || k.has('ArrowDown') || t.down,
      jump: this._jumpQueued || t.jump,
      interact: this._interactQueued,
    };
    // Crouch is simply "down pressed" unless climbing (controller decides).
    snapshot.crouch = snapshot.down;
    this._jumpQueued = false;
    this._interactQueued = false;
    return snapshot;
  }

  clearQueues() { this._jumpQueued = false; this._interactQueued = false; }
}
