/*
 * dashboard-page.js
 * The player's home page after logging in. Shows their saved coins, best day,
 * leaderboard rank and the top 3 chefs, with a button to start playing.
 *
 * Source: generated with Claude (Anthropic), November 2026, then simplified with Claude.
 * Reviewed and adapted by: <your name>
 */

import * as api from './api.js';

const $ = (id) => document.getElementById(id);

async function start() {
  // 1) Who is logged in? (The server knows from the session cookie.)
  const me = await api.whoAmI();
  if (!me.ok) {
    // Not logged in -> back to the login page. A server error -> show it instead of looping.
    if (me.error && me.error !== 'Please log in first.') alert(me.error);
    else location.href = 'index.html';
    return;
  }

  $('username').textContent = me.username;
  $('welcome-name').textContent = me.username;
  $('dash-coins').textContent = me.coins;
  $('dash-best-day').textContent = me.bestDay > 0 ? 'Day ' + me.bestDay : 'Not yet';

  $('logout-btn').addEventListener('click', async () => {
    await api.logout();
    location.href = 'index.html';
  });

  // 2) The leaderboard: find my rank and show the top 3.
  const board = await api.getLeaderboard();
  if (!board.ok) {
    $('dash-rank').textContent = '–';
    $('dash-top-status').textContent = 'The leaderboard can’t be loaded.';
    return;
  }

  // My rank = my position in the top 10 (+1, because positions start at 0).
  const myPosition = board.rows.findIndex((row) => row.username === me.username);
  if (myPosition !== -1) $('dash-rank').textContent = '#' + (myPosition + 1);
  else if (me.bestDay === 0) $('dash-rank').textContent = 'Finish a day';
  else $('dash-rank').textContent = 'Not in top 10';

  if (board.rows.length === 0) {
    $('dash-top-status').textContent = 'Nobody on the board yet. Be the first!';
    return;
  }
  $('dash-top-status').hidden = true;

  for (const row of board.rows.slice(0, 3)) {
    const item = document.createElement('li');
    if (row.username === me.username) item.className = 'is-me';
    const name = document.createElement('span');
    name.textContent = row.username; // textContent, not innerHTML: a username can't inject HTML
    const coins = document.createElement('b');
    coins.textContent = row.coins + ' coins';
    item.append(name, coins);
    $('dash-top').appendChild(item);
  }
}

start();
