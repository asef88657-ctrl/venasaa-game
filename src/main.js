// VANESSA — entry point.
// Directed and Created by Asef Elahiyari Tabrizi.
// Cinematic 2.5D atmospheric adventure (Part I — The Escape, Chapters 01–03
// playable slice; see docs/GDD.md for the full 30-chapter plan).
import { Game } from './game/Game.js';

function showFatal(message) {
  const box = document.getElementById('error-box');
  const menu = document.getElementById('menu');
  if (menu) menu.classList.add('hidden');
  if (box) box.classList.remove('hidden');
  const text = document.getElementById('error-text');
  if (text && message) text.textContent = message;
}

try {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) throw new Error('Game canvas is missing.');
  // Confirm WebGL exists before constructing the whole world.
  const probe = canvas.getContext('webgl2') || canvas.getContext('webgl');
  if (!probe) throw new Error('WebGL is not available in this browser.');
  window.__vanessaGame = new Game(canvas);
} catch (err) {
  console.error('[VANESSA] Failed to start:', err);
  showFatal(err && err.message ? `VANESSA could not start here: ${err.message}` : undefined);
}
