// Lanternfall shell: input, animation, the Keeper's animated turn, and the staged
// scenes used for screenshots (?shot=title|play|win|loss&seed=N). Rules live in
// engine.js; painting lives in render.js; this file only conducts.

import { CARD_BY_ID } from './cards.js';
import {
  createGame, playCard, attack, endTurn, attackTargets, legalTargets, keeperAction,
} from './engine.js';
import { W, H, computeLayout, drawPlay, drawTitle, drawEnd } from './render.js';
import { sfx, startPad, toggleMute, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let seed = Number(params.get('seed')) || (Date.now() % 1000000000);

let screen = 'title';
let game = createGame(seed);
let selectedHand = -1;
let selectedAttacker = null;
let targeting = null; // { kind: 'spell'|'attack', targets: [...] }
let targetCursor = 0;
let hoverHand = -1;
let floats = [];
let particles = [];
let aiTimer = 0;
let endSoundPlayed = false;
let lastTime = performance.now();

function targetKeys() {
  const keys = new Set();
  if (targeting) {
    for (const t of targeting.targets) keys.add(t.face ? `${t.side}:face` : `${t.side}:${t.uid}`);
  }
  return keys;
}

function prompt() {
  if (game.winner !== null) return game.winner === 0 ? 'Victory — the harbour is lit!' : 'Defeat — the light is gone.';
  if (game.active === 1) return 'The Keeper is thinking…';
  if (targeting?.kind === 'attack') {
    const attacker = game.players[0].board.find((c) => c.uid === selectedAttacker);
    const name = attacker ? CARD_BY_ID.get(attacker.id).name : 'Creature';
    return `${name} ready — click a red-ringed target!`;
  }
  if (targeting?.kind === 'spell') {
    const card = CARD_BY_ID.get(game.players[0].hand[selectedHand]);
    return `${card ? card.name : 'Spell'} — choose a red-ringed target.`;
  }
  if (selectedHand >= 0) {
    const card = CARD_BY_ID.get(game.players[0].hand[selectedHand]);
    if (card) return `${card.name} selected — click again (or Enter) to play it.`;
  }
  const ready = game.players[0].board.some((c) => c.ready && c.atk > 0);
  return ready
    ? 'Your turn — play cards, then attack with green-ringed creatures.'
    : 'Your turn — click a card in your hand to play it.';
}

function view(time) {
  return {
    time, hoverHand, selectedHand, selectedAttacker,
    targetKeys: targetKeys(), prompt: prompt(),
    floats, particles, muted: isMuted(),
  };
}

function sayStatus() {
  const me = game.players[0], foe = game.players[1];
  statusEl.textContent = `${prompt()} You have ${me.life} life and ${me.energy} lanterns. The Keeper has ${foe.life} life.`;
}

function burst(x, y, color, n = 16) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const speed = 0.04 + Math.random() * 0.16;
    particles.push({
      x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 0.05,
      r: 1.6 + Math.random() * 2.6, age: 0, life: 480 + Math.random() * 420, color,
    });
  }
}

function floatAt(x, y, str, color, size = 30) {
  floats.push({ x, y, str, color, size, age: 0 });
}

// Turn engine events into floating numbers, sparks and sound.
function present(events) {
  const L = computeLayout(game, view(0));
  const creaturePos = (side, uid) => {
    const rects = side === 0 ? L.myBoard : L.foeBoard;
    const board = game.players[side].board;
    const i = board.findIndex((c) => c.uid === uid);
    if (i >= 0 && rects[i]) return { x: rects[i].x + rects[i].w / 2, y: rects[i].y + rects[i].h / 2 };
    return { x: 640, y: side === 0 ? 416 : 216 };
  };
  for (const e of events) {
    if (e.type === 'hit') {
      const p = creaturePos(e.side, e.uid);
      floatAt(p.x, p.y - 30, `-${e.amount}`, '#ff7a6e', 34);
      burst(p.x, p.y, '#ffb84d', 14);
      sfx.hit();
    } else if (e.type === 'hit-face') {
      const p = e.side === 0 ? { x: 113, y: 590 } : { x: 113, y: 52 };
      floatAt(p.x + 60, p.y, `-${e.amount} ♥`, '#ff5a6e', 38);
      burst(p.x, p.y + 20, '#ff8a9a', 20);
      sfx.face();
    } else if (e.type === 'heal') {
      const p = e.side === 0 ? { x: 173, y: 590 } : { x: 173, y: 52 };
      floatAt(p.x, p.y, `+${e.amount} ♥`, '#8affb0', 30);
      burst(p.x - 60, p.y + 20, '#8affb0', 12);
      sfx.heal();
    } else if (e.type === 'summon') {
      const p = creaturePos(e.side, e.uid);
      burst(p.x, p.y, '#ffd678', 18);
      sfx.play();
    } else if (e.type === 'spell') {
      sfx.spell();
    } else if (e.type === 'buff') {
      const p = creaturePos(e.side, e.uid);
      floatAt(p.x, p.y - 34, '+2/+2', '#b6ff9e', 30);
      burst(p.x, p.y, '#8aff6a', 16);
    } else if (e.type === 'energy') {
      floatAt(220, 640, '+1 lantern', '#ffd678', 24);
    }
  }
  if (game.winner !== null && !endSoundPlayed) {
    endSoundPlayed = true;
    screen = game.winner === 0 ? 'win' : 'loss';
    if (game.winner === 0) { sfx.win(); burst(640, 300, '#ffd678', 60); } else sfx.lose();
  }
  sayStatus();
}

function clearSelection() {
  selectedHand = -1;
  selectedAttacker = null;
  targeting = null;
  targetCursor = 0;
}

function newDuel(nextSeed) {
  seed = nextSeed;
  game = createGame(seed);
  clearSelection();
  floats = [];
  particles = [];
  aiTimer = 0;
  endSoundPlayed = false;
  screen = 'play';
  startPad();
  sfx.turn();
  sayStatus();
}

function tryPlaySelected() {
  const me = game.players[0];
  const card = CARD_BY_ID.get(me.hand[selectedHand]);
  if (!card) return;
  if (card.cost > me.energy) { sfx.error(); floatAt(640, 500, 'Not enough lanterns!', '#ff9a8a', 26); return; }
  if (card.kind === 'spell' && (card.effect === 'burn' || card.effect === 'bloom')) {
    const targets = legalTargets(game, 0, card);
    if (targets.length === 0) { sfx.error(); floatAt(640, 500, 'No legal target!', '#ff9a8a', 26); return; }
    targeting = { kind: 'spell', targets };
    targetCursor = 0;
    sfx.select();
    return;
  }
  const result = playCard(game, 0, selectedHand, null);
  if (!result.ok) { sfx.error(); floatAt(640, 500, result.why, '#ff9a8a', 24); return; }
  clearSelection();
  present(result.events);
}

function resolveTarget(target) {
  if (!targeting) return;
  if (targeting.kind === 'spell') {
    const result = playCard(game, 0, selectedHand, target);
    clearSelection();
    if (result.ok) present(result.events); else sfx.error();
  } else {
    const result = attack(game, 0, selectedAttacker, target);
    clearSelection();
    if (result.ok) present(result.events); else sfx.error();
  }
}

function keeperStep() {
  const action = keeperAction(game, 1);
  if (action.type === 'end') {
    endTurn(game);
    aiTimer = 0;
    sfx.turn();
    sayStatus();
    return;
  }
  const result = action.type === 'play'
    ? playCard(game, 1, action.handIndex, action.target)
    : attack(game, 1, action.uid, action.target);
  if (result.ok) present(result.events);
  else { endTurn(game); sayStatus(); }
}

// ------------------------------------------------------------------- input

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}
const inside = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

canvas.addEventListener('pointermove', (event) => {
  const p = toGameCoords(event);
  const L = computeLayout(game, view(0));
  hoverHand = -1;
  for (let i = L.hand.length - 1; i >= 0; i--) {
    if (inside(p, L.hand[i])) { hoverHand = i; break; }
  }
  canvas.style.cursor = hoverHand >= 0 || inside(p, L.endTurn) ? 'pointer' : 'default';
});

canvas.addEventListener('pointerdown', (event) => {
  const p = toGameCoords(event);
  const L = computeLayout(game, view(0));
  startPad();
  if (screen === 'title') {
    if (inside(p, L.playButton)) newDuel(seed);
    return;
  }
  if (screen === 'win' || screen === 'loss') {
    if (inside(p, L.againButton)) newDuel(seed + 1);
    return;
  }
  if (game.active !== 0 || game.winner !== null) return;

  // Targeting first: a click on a red-ringed creature or portrait resolves it.
  if (targeting) {
    for (const t of targeting.targets) {
      const rect = t.face
        ? (t.side === 0 ? L.myFace : L.foeFace)
        : (t.side === 0 ? L.myBoard : L.foeBoard)[
            game.players[t.side].board.findIndex((c) => c.uid === t.uid)];
      if (rect && inside(p, rect)) { resolveTarget(t); return; }
    }
    clearSelection();
    sfx.select();
    return;
  }

  if (inside(p, L.endTurn)) {
    clearSelection();
    endTurn(game);
    aiTimer = 0;
    sfx.turn();
    sayStatus();
    return;
  }

  // Hand cards (topmost first).
  for (let i = L.hand.length - 1; i >= 0; i--) {
    if (inside(p, L.hand[i])) {
      if (selectedHand === i) tryPlaySelected();
      else { clearSelection(); selectedHand = i; sfx.select(); sayStatus(); }
      return;
    }
  }

  // Your ready creatures start an attack.
  for (let i = 0; i < L.myBoard.length; i++) {
    if (inside(p, L.myBoard[i])) {
      const creature = game.players[0].board[i];
      if (creature.ready && creature.atk > 0) {
        clearSelection();
        selectedAttacker = creature.uid;
        targeting = { kind: 'attack', targets: attackTargets(game, 0) };
        targetCursor = 0;
        sfx.select();
        sayStatus();
      } else {
        sfx.error();
        floatAt(L.myBoard[i].x + 61, L.myBoard[i].y, creature.atk === 0 ? 'It cannot attack' : 'Still gathering itself…', '#cdd8ff', 20);
      }
      return;
    }
  }
  clearSelection();
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') { toggleMute(); if (!isMuted()) startPad(); return; }
  if (screen === 'title') {
    if (key === 'enter' || key === ' ') { event.preventDefault(); newDuel(seed); }
    return;
  }
  if (screen === 'win' || screen === 'loss') {
    if (key === 'enter' || key === 'r') newDuel(seed + 1);
    return;
  }
  if (key === 'r') { newDuel(seed + 1); return; }
  if (game.active !== 0 || game.winner !== null) return;
  if (key === 'escape') { clearSelection(); return; }
  if (key === ' ' || key === 'e') {
    event.preventDefault();
    clearSelection();
    endTurn(game);
    aiTimer = 0;
    sfx.turn();
    sayStatus();
    return;
  }
  if (/^[1-8]$/.test(key)) {
    const index = Number(key) - 1;
    if (index < game.players[0].hand.length) {
      if (selectedHand === index) tryPlaySelected();
      else { clearSelection(); selectedHand = index; sfx.select(); sayStatus(); }
    }
    return;
  }
  if (targeting && (key === 'tab' || key === 'arrowright' || key === 'arrowleft')) {
    event.preventDefault();
    const dir = key === 'arrowleft' ? -1 : 1;
    targetCursor = (targetCursor + dir + targeting.targets.length) % targeting.targets.length;
    const t = targeting.targets[targetCursor];
    const name = t.face
      ? game.players[t.side].name
      : CARD_BY_ID.get(game.players[t.side].board.find((c) => c.uid === t.uid).id).name;
    floatAt(640, 470, `Target: ${name} (Enter)`, '#ffe9a8', 24);
    return;
  }
  if (key === 'enter') {
    if (targeting) resolveTarget(targeting.targets[targetCursor]);
    else if (selectedHand >= 0) tryPlaySelected();
  }
});

// ------------------------------------------------------- staged shot scenes
// Real game states, arranged mid-duel so screenshots show the actual table, hands,
// life totals and both endings. Nothing here is reachable in normal play.

function stagedCreature(id, hpDelta = 0, ready = true) {
  const card = CARD_BY_ID.get(id);
  return {
    uid: 9000 + Math.floor(Math.random() * 0) + stagedCreature.n++,
    id, atk: card.atk, hp: card.hp + hpDelta, maxHp: card.hp,
    keywords: (card.keywords || []).slice(), ready, justPlayed: !ready,
  };
}
stagedCreature.n = 1;

function stageShot(name) {
  game = createGame(seed || 7);
  const me = game.players[0], foe = game.players[1];
  me.board = [stagedCreature('moss-pup'), stagedCreature('briar-knight'), stagedCreature('ember-fox')];
  foe.board = [stagedCreature('reef-warden'), stagedCreature('kelp-serpent', -1), stagedCreature('gloam-bat')];
  me.hand = ['spark-bolt', 'storm-drake', 'second-wind', 'comet-moth', 'wild-bloom'];
  foe.hand = ['ash-golem', 'star-chart', 'thornback', 'kindle'];
  me.life = 18; foe.life = 14;
  me.energy = 5; me.maxEnergy = 5;
  foe.energy = 4; foe.maxEnergy = 5;
  me.deck = me.deck.slice(0, 17);
  foe.deck = foe.deck.slice(0, 15);
  game.turn = 6;
  game.active = 0;
  game.log = [
    'The Keeper played Kelp Serpent (4/3).',
    'Briar Knight struck Kelp Serpent.',
    'Gloam Bat struck you for 2.',
    'You played Ember Fox (3/2).',
    'Your move — the lanterns are lit.',
  ];
  me.stats = { played: 9, damageDealt: 13, creaturesLost: 3 };
  if (name === 'play') {
    screen = 'play';
    const knight = me.board[1];
    selectedAttacker = knight.uid;
    targeting = { kind: 'attack', targets: attackTargets(game, 0) };
  } else if (name === 'win') {
    foe.life = 0; me.life = 11; game.winner = 0; screen = 'win';
    me.stats = { played: 16, damageDealt: 27, creaturesLost: 5 };
    game.turn = 11;
  } else if (name === 'loss') {
    me.life = 0; foe.life = 9; game.winner = 1; screen = 'loss';
    me.stats = { played: 14, damageDealt: 18, creaturesLost: 8 };
    game.turn = 12;
  } else {
    screen = 'title';
  }
  endSoundPlayed = true;
}

if (shot) stageShot(shot);

// ------------------------------------------------------------------- loop

function frame(now) {
  const dt = Math.min(50, now - lastTime);
  lastTime = now;
  const time = shot ? 1400 : now;

  if (!shot && screen === 'play' && game.active === 1 && game.winner === null) {
    aiTimer += dt;
    if (aiTimer > 780) { aiTimer = 0; keeperStep(); }
  }
  for (const f of floats) f.age += dt;
  floats = floats.filter((f) => f.age < 1150);
  for (const p of particles) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 0.00022 * dt; }
  particles = particles.filter((p) => p.age < p.life);

  const v = view(time);
  const L = computeLayout(game, v);
  if (screen === 'title') drawTitle(ctx, v, L);
  else if (screen === 'win') drawEnd(ctx, game, v, L, true);
  else if (screen === 'loss') drawEnd(ctx, game, v, L, false);
  else drawPlay(ctx, game, v, L);

  requestAnimationFrame(frame);
}
sayStatus();
requestAnimationFrame(frame);
