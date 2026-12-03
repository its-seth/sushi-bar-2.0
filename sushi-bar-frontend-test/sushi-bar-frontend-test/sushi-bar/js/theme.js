/*
 * theme.js
 * Day mode or night mode ("Night Market").
 *
 *   Auto  -> asks the Open-Meteo API (through api/daylight.php) if the sun is up
 *            where the player is, and picks day or night from that.
 *   Day   -> always the day look (the player chose it with the button).
 *   Night -> always the night look.
 *
 * The button (id="theme-btn") goes Auto -> Day -> Night -> Auto.
 * Night mode = the class "night" on <html>; css/night.css does the rest.
 * This file is loaded on every page on its own, so the game does not depend on it.
 *
 * Source: generated with Claude (Anthropic), December 2026.
 * Reviewed and adapted by: <your name>
 */

import * as api from './api.js';
import { EventBus } from './eventBus.js';

const bus = new EventBus();
const MODES = ['auto', 'day', 'night'];       // the order the button goes through
const CHECK_EVERY_MS = 10 * 60 * 1000;        // in Auto, check again every 10 minutes (the sun may set mid-game)

// The player's choice is remembered in this browser (localStorage).
let mode = readSaved('theme-mode');
if (!MODES.includes(mode)) mode = 'auto';

// Until the API answers, assume whatever we showed last time (so the page doesn't flash).
let sunIsUp = readSaved('theme-now') !== 'night';
let reason = 'Checking where the sun is…';

// ---------- Saving in this browser (can fail in a private window, so try/catch) ----------
function readSaved(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function save(key, value) {
  try { localStorage.setItem(key, value); } catch { /* not saved, that's fine */ }
}

// ---------- Is the sun up? ----------

// Ask the browser where the player is. The browser asks the player for permission first.
function getLocation() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (position) => resolve(position.coords),
      () => resolve(null),                                 // the player said no, or it failed
      { timeout: 8000, maximumAge: 60 * 60 * 1000 }        // a location up to 1 hour old is fine
    );
  });
}

async function checkSun() {
  const where = await getLocation();
  if (where) {
    const answer = await api.getDaylight(where.latitude, where.longitude);
    if (answer.ok) {
      sunIsUp = answer.isDay;
      reason = `Sunrise ${answer.sunrise}, sunset ${answer.sunset} where you are (Open-Meteo)`;
      decide();
      return;
    }
  }
  // Backup: no location, or the API failed -> use the computer's clock (day = 6 am to 6 pm).
  const hour = new Date().getHours();
  sunIsUp = hour >= 6 && hour < 18;
  reason = 'Using your computer’s clock (day is 6 am to 6 pm)';
  decide();
}

// ---------- Picking the theme ----------

function decide() {
  let theme = mode;
  if (mode === 'auto') theme = sunIsUp ? 'day' : 'night';
  bus.emit('theme:changed', theme); // publish: listeners below update the page and the button
}

// Listener 1: switch the page's look.
bus.on('theme:changed', (theme) => {
  document.documentElement.classList.toggle('night', theme === 'night');
  save('theme-now', theme); // the small script in each page's <head> uses this on the next page load
});

// Listener 2: update the button's text.
bus.on('theme:changed', (theme) => {
  const button = document.getElementById('theme-btn');
  if (!button) return;
  const icon = theme === 'night' ? '🌙' : '☀️';
  const names = { auto: 'Auto', day: 'Day', night: 'Night' };
  const next = MODES[(MODES.indexOf(mode) + 1) % MODES.length];
  button.innerHTML = `<span aria-hidden="true">${icon}</span><span class="theme-btn-text">${names[mode]}</span>`;
  button.title = (mode === 'auto' ? reason : 'You chose this') + `. Click for ${names[next]}.`;
  button.setAttribute('aria-label', `Theme: ${names[mode]}, showing ${theme} mode. Click for ${names[next]}.`);
});

// ---------- The button ----------
const button = document.getElementById('theme-btn');
if (button) {
  button.addEventListener('click', () => {
    mode = MODES[(MODES.indexOf(mode) + 1) % MODES.length];
    save('theme-mode', mode);
    if (mode === 'auto') checkSun();
    else decide();
  });
}

// ---------- Start ----------
decide();
if (mode === 'auto') checkSun();
setInterval(() => {
  if (mode === 'auto') checkSun();
}, CHECK_EVERY_MS);
