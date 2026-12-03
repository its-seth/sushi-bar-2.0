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

  // Best day, and a goal for the next game.
  if (me.bestDay > 0) {
    $('dash-subtitle').textContent = `The sea creatures are getting hungry. Your best is Day ${me.bestDay}. Can you make it to Day ${me.bestDay + 1}?`;
    $('dash-best-day').textContent = 'Day ' + me.bestDay;
    $('dash-best-note').textContent = 'Next goal: Day ' + (me.bestDay + 1);
  } else {
    $('dash-subtitle').textContent = 'The sea creatures are getting hungry. Ready for your first day?';
    $('dash-best-day').textContent = 'Not yet';
    $('dash-best-note').textContent = 'Finish a day to set one';
  }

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
  const rows = board.rows;

  // My rank = my position in the top 10 (+1, because positions start at 0).
  const myPosition = rows.findIndex((row) => row.username === me.username);
  if (myPosition === 0) {
    $('dash-rank').textContent = '#1';
    $('dash-rank-note').textContent = 'You’re the top chef!';
  } else if (myPosition > 0) {
    $('dash-rank').textContent = '#' + (myPosition + 1);
    $('dash-rank-note').textContent = (rows[0].coins - me.coins) + ' coins behind #1';
  } else if (me.bestDay === 0) {
    $('dash-rank').textContent = '–';
    $('dash-rank-note').textContent = 'Finish a day to get ranked';
  } else {
    $('dash-rank').textContent = '10+';
    $('dash-rank-note').textContent = 'Not in the top 10 yet';
  }

  if (rows.length === 0) {
    $('dash-top-status').textContent = 'Nobody on the board yet. Be the first!';
    return;
  }
  $('dash-top-status').hidden = true;

  // Top 3, with a gold, silver or bronze medal.
  rows.slice(0, 3).forEach((row, index) => {
    const item = document.createElement('li');
    if (row.username === me.username) item.className = 'is-me';

    const medal = document.createElement('span');
    medal.className = 'dash-medal is-' + (index + 1);
    medal.textContent = index + 1;

    const name = document.createElement('span');
    name.textContent = row.username; // textContent, not innerHTML: a username can't inject HTML
    if (row.username === me.username) {
      const you = document.createElement('span');
      you.className = 'dash-you';
      you.textContent = ' (you)';
      name.appendChild(you);
    }

    const coins = document.createElement('b');
    coins.textContent = row.coins + ' coins';

    item.append(medal, name, coins);
    $('dash-top').appendChild(item);
  });
}

start();
