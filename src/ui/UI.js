// UI — DOM layer: main menu, chapter select, settings, credits, pause,
// title cards, interaction prompt, hints, danger vignette and touch controls.
// The 3D world is always rendered behind the menus (live attract camera).
import { CHAPTERS } from '../game/Chapters.js';

const $ = (id) => document.getElementById(id);

export class UI {
  constructor(input, cb = {}) {
    this.input = input;
    this.cb = cb; // { onNewGame, onContinue, onChapter(n), onResume, onRestartCheckpoint, onQuitToMenu, onSettings(s), onUIClick, onKeepExploring, onEndMenu }
    this.screens = {
      menu: $('menu'), chapters: $('chapters-panel'), settings: $('settings-panel'),
      credits: $('credits-panel'), pause: $('pause-menu'), end: $('end-card'), error: $('error-box'),
    };
    this._settingsReturn = 'menu';
    this._hintTimer = null;
    this._titleTimer = null;
    this._bind();
  }

  _click(id, fn) {
    const el = $(id);
    if (el) el.addEventListener('click', () => { if (this.cb.onUIClick) this.cb.onUIClick(); fn(); });
  }

  _bind() {
    this._click('btn-new', () => this.cb.onNewGame && this.cb.onNewGame());
    this._click('btn-continue', () => this.cb.onContinue && this.cb.onContinue());
    this._click('btn-chapters', () => this.showScreen('chapters'));
    this._click('btn-settings', () => { this._settingsReturn = 'menu'; this.showScreen('settings'); });
    this._click('btn-credits', () => this.showScreen('credits'));
    this._click('btn-chapters-back', () => this.showScreen(this._fromPause ? 'pause' : 'menu'));
    this._click('btn-settings-back', () => this.showScreen(this._settingsReturn));
    this._click('btn-credits-back', () => this.showScreen('menu'));
    this._click('btn-resume', () => this.cb.onResume && this.cb.onResume());
    this._click('btn-restart-checkpoint', () => this.cb.onRestartCheckpoint && this.cb.onRestartCheckpoint());
    this._click('btn-pause-settings', () => { this._settingsReturn = 'pause'; this.showScreen('settings'); });
    this._click('btn-quit-menu', () => this.cb.onQuitToMenu && this.cb.onQuitToMenu());
    this._click('btn-keep-exploring', () => this.cb.onKeepExploring && this.cb.onKeepExploring());
    this._click('btn-end-menu', () => this.cb.onEndMenu && this.cb.onEndMenu());

    const emitSettings = () => {
      if (!this.cb.onSettings) return;
      this.cb.onSettings({
        quality: $('set-quality').value,
        volume: Number($('set-volume').value) / 100,
        muted: !$('set-mute').checked,
      });
    };
    $('set-quality').addEventListener('change', emitSettings);
    $('set-volume').addEventListener('input', emitSettings);
    $('set-mute').addEventListener('change', emitSettings);

    // Touch controls → Input abstraction
    const wrap = $('touch-controls');
    if (wrap) {
      wrap.querySelectorAll('button[data-touch]').forEach((btn) => {
        const name = btn.dataset.touch;
        const down = (e) => { e.preventDefault(); this.input.setTouch(name, true); btn.classList.add('active'); };
        const up = (e) => { e.preventDefault(); this.input.setTouch(name, false); btn.classList.remove('active'); };
        btn.addEventListener('pointerdown', down);
        btn.addEventListener('pointerup', up);
        btn.addEventListener('pointercancel', up);
        btn.addEventListener('pointerleave', up);
        btn.addEventListener('contextmenu', (e) => e.preventDefault());
      });
    }
  }

  showScreen(name) {
    for (const [key, el] of Object.entries(this.screens)) {
      if (el) el.classList.toggle('hidden', key !== name);
    }
    this._fromPause = name === 'pause';
  }

  hideAllScreens() { this.showScreen(null); }

  refreshMenu({ hasSave, unlocked }) {
    const cont = $('btn-continue');
    if (cont) cont.disabled = !hasSave;
    this.buildChapterList(unlocked || [1]);
  }

  buildChapterList(unlocked) {
    const list = $('chapter-list');
    if (!list) return;
    list.innerHTML = '';
    for (const ch of CHAPTERS) {
      const li = document.createElement('li');
      const isUnlocked = unlocked.includes(ch.n);
      const playable = ch.status === 'playable';
      li.className = playable && isUnlocked ? 'playable' : playable ? 'locked' : 'locked';
      const status = playable ? (isUnlocked ? 'Play' : 'Locked') : 'In production';
      li.innerHTML = `<span><span class="ch-num">${String(ch.n).padStart(2, '0')}</span>${ch.title}</span><span class="ch-status">${status}</span>`;
      if (playable && isUnlocked) {
        li.title = ch.summary || ch.title;
        li.addEventListener('click', () => {
          if (this.cb.onChapter) this.cb.onChapter(ch.n);
        });
      }
      list.appendChild(li);
    }
  }

  applySettings(settings) {
    if ($('set-quality')) $('set-quality').value = settings.quality || 'auto';
    if ($('set-volume')) $('set-volume').value = Math.round((settings.volume ?? 0.8) * 100);
    if ($('set-mute')) $('set-mute').checked = !(settings.muted);
    this.setMutedIcon(settings.muted);
  }

  setMutedIcon(muted) {
    const el = $('hud-mute');
    if (el) el.textContent = muted ? '✕' : '♪';
  }

  setHudVisible(v) { $('hud')?.classList.toggle('hidden', !v); }
  setTouchVisible(v) { $('touch-controls')?.classList.toggle('hidden', !v); }

  setPages(n, total) {
    const el = $('hud-pages');
    if (!el) return;
    el.classList.toggle('show', n > 0);
    $('hud-pages-count').textContent = `${n} / ${total}`;
  }

  setPrompt(label) {
    const p = $('prompt');
    if (!p) return;
    if (!label) { p.classList.add('hidden'); return; }
    $('prompt-label').textContent = label;
    p.classList.remove('hidden');
  }

  setHint(text, durMs = 4200) {
    const h = $('hint');
    if (!h) return;
    if (!text) { h.classList.add('hidden'); return; }
    h.textContent = text;
    h.classList.remove('hidden');
    clearTimeout(this._hintTimer);
    if (durMs > 0) this._hintTimer = setTimeout(() => h.classList.add('hidden'), durMs);
  }

  showTitleCard(kicker, title, sub, durMs = 3400) {
    const card = $('title-card');
    if (!card) return;
    $('tc-kicker').textContent = kicker || '';
    $('tc-title').textContent = title || '';
    $('tc-sub').textContent = sub || '';
    card.classList.remove('hidden');
    requestAnimationFrame(() => card.classList.add('show'));
    clearTimeout(this._titleTimer);
    this._titleTimer = setTimeout(() => {
      card.classList.remove('show');
      setTimeout(() => card.classList.add('hidden'), 1200);
    }, durMs);
  }

  setDanger(v) {
    const el = $('danger-vignette');
    if (el) el.style.opacity = String(Math.max(0, Math.min(1, v)) * 0.95);
  }

  /** Fade the whole frame. Resolves after the transition. */
  fadeTo(black, ms = 700) {
    const f = $('fade');
    if (!f) return Promise.resolve();
    f.style.transitionDuration = `${ms}ms`;
    f.classList.toggle('solid', black);
    return new Promise((res) => setTimeout(res, ms));
  }

  showError(message) {
    const box = $('error-box');
    if (box) box.classList.remove('hidden');
    if (message && $('error-text')) $('error-text').textContent = message;
    this.showScreen(null);
    if (box) box.classList.remove('hidden');
  }
}
