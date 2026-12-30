// SaveSystem — automatic saving to browser localStorage.
// Saves: current chapter, checkpoint, player position, progression flags,
// collected story pages, unlocked chapters and playtime. (Design doc, Phase 8.)

export const SAVE_KEY = 'vanessa.save.v1';
export const SETTINGS_KEY = 'vanessa.settings.v1';

export function defaultSaveState() {
  return {
    version: 1,
    chapter: 1,
    checkpoint: 'house-start',
    pos: { x: -33.4, y: 0 },
    facing: 1,
    flags: {},
    pages: [],
    unlocked: [1],
    playtime: 0,
    updatedAt: 0,
  };
}

export function defaultSettings() {
  return { quality: 'auto', volume: 0.8, muted: false };
}

export class SaveSystem {
  /** @param storage object with getItem/setItem/removeItem (defaults to localStorage).
      Pass an in-memory store in tests. */
  constructor(storage) {
    this.storage = storage || null;
    if (!this.storage) {
      try { this.storage = window.localStorage; } catch { this.storage = null; }
    }
    this.state = this._load();
  }

  _load() {
    const fallback = defaultSaveState();
    if (!this.storage) return fallback;
    try {
      const raw = this.storage.getItem(SAVE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || parsed.version !== 1) return fallback;
      return { ...fallback, ...parsed, flags: { ...(parsed.flags || {}) }, pages: Array.isArray(parsed.pages) ? parsed.pages : [], unlocked: Array.isArray(parsed.unlocked) && parsed.unlocked.length ? parsed.unlocked : [1] };
    } catch { return fallback; }
  }

  hasSave() {
    if (!this.storage) return this.state.playtime > 0;
    try { return !!this.storage.getItem(SAVE_KEY); } catch { return false; }
  }

  /** Merge a patch into the save and persist immediately (autosave). */
  write(patch = {}) {
    this.state = { ...this.state, ...patch, flags: { ...this.state.flags, ...(patch.flags || {}) } };
    if (patch.checkpoint !== undefined || patch.pos !== undefined) this.state.checkpoint = patch.checkpoint ?? this.state.checkpoint;
    this.state.updatedAt = Date.now();
    if (this.storage) {
      try { this.storage.setItem(SAVE_KEY, JSON.stringify(this.state)); } catch { /* private mode: keep in-memory */ }
    }
    return this.state;
  }

  unlockChapter(n) {
    if (!this.state.unlocked.includes(n)) this.state.unlocked.push(n);
    this.state.unlocked.sort((a, b) => a - b);
    return this.write({});
  }

  addPage(id) {
    if (!this.state.pages.includes(id)) this.state.pages.push(id);
    return this.write({});
  }

  clear() {
    this.state = defaultSaveState();
    if (this.storage) { try { this.storage.removeItem(SAVE_KEY); } catch { /* noop */ } }
  }

  loadSettings() {
    if (!this.storage) return defaultSettings();
    try {
      const raw = this.storage.getItem(SETTINGS_KEY);
      if (!raw) return defaultSettings();
      return { ...defaultSettings(), ...JSON.parse(raw) };
    } catch { return defaultSettings(); }
  }

  saveSettings(settings) {
    if (this.storage) {
      try { this.storage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* noop */ }
    }
  }
}
