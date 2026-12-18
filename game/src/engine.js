// Lanternfall rules engine: pure logic, no DOM, no timers. The browser shell and the
// headless balance simulator both drive a game through these same functions, so what is
// tested is exactly what is played. All randomness comes from a seeded generator.

import { CARD_BY_ID, DECK_RECIPE } from './cards.js';

export const START_LIFE = 24;
export const BOARD_MAX = 4;
export const HAND_MAX = 8;
export const ENERGY_CAP = 8;

// Small deterministic generator (mulberry32) so a seed always deals the same duel.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(ids, rng) {
  const deck = ids.slice();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

let uidCounter = 1;
function makePlayer(name, rng, openingHand) {
  const deck = shuffled(DECK_RECIPE, rng);
  const hand = deck.splice(0, openingHand);
  return {
    name, life: START_LIFE, maxLife: START_LIFE,
    deck, hand, board: [], graveyard: [],
    energy: 0, maxEnergy: 0, fatigue: 0,
    stats: { played: 0, damageDealt: 0, creaturesLost: 0 },
  };
}

// side 0 is the human (or first duelist), side 1 is the Keeper. The Keeper draws an
// extra opening card; the first duelist holds a Kindle. Balance simulations of this
// pairing land near even, with a small edge to the player who moves first.
export function createGame(seed = 1) {
  const rng = makeRng(seed);
  const players = [makePlayer('You', rng, 4), makePlayer('The Keeper', rng, 5)];
  players[0].hand.push('kindle');
  const game = {
    seed, rng, players, active: 0, turn: 1, winner: null,
    log: ['The lanterns are lit. Your move.'],
  };
  beginTurn(game, 0, true);
  return game;
}

function say(game, line) {
  game.log.push(line);
  if (game.log.length > 40) game.log.splice(0, game.log.length - 40);
}

export function drawCards(game, side, count) {
  const p = game.players[side];
  for (let i = 0; i < count; i++) {
    if (p.deck.length === 0) {
      p.fatigue += 1;
      p.life -= p.fatigue;
      say(game, `${p.name} reached into an empty deck and took ${p.fatigue} fatigue.`);
      continue;
    }
    const card = p.deck.pop();
    if (p.hand.length >= HAND_MAX) {
      p.graveyard.push(card);
      say(game, `${p.name}'s hand was full; a card burned away.`);
    } else {
      p.hand.push(card);
    }
  }
  settle(game);
}

function beginTurn(game, side, first = false) {
  const p = game.players[side];
  game.active = side;
  p.maxEnergy = Math.min(ENERGY_CAP, p.maxEnergy + 1);
  p.energy = p.maxEnergy;
  for (const c of p.board) c.ready = true;
  if (!first) drawCards(game, side, 1);
  if (side === 0) game.turn += first ? 0 : 1;
}

export function endTurn(game) {
  if (game.winner !== null) return false;
  say(game, `${game.players[game.active].name} ended the turn.`);
  beginTurn(game, 1 - game.active);
  return true;
}

// Removes dead creatures, then checks whether either keeper has fallen.
export function settle(game) {
  for (const p of game.players) {
    const dead = p.board.filter((c) => c.hp <= 0);
    for (const c of dead) {
      p.graveyard.push(c.id);
      p.stats.creaturesLost += 1;
      say(game, `${CARD_BY_ID.get(c.id).name} fell.`);
    }
    p.board = p.board.filter((c) => c.hp > 0);
  }
  const [a, b] = game.players;
  if (a.life <= 0 && b.life <= 0) game.winner = a.life >= b.life ? 0 : 1;
  else if (b.life <= 0) game.winner = 0;
  else if (a.life <= 0) game.winner = 1;
  if (game.winner !== null) say(game, `${game.players[game.winner].name} kept the last light burning.`);
}

export function canAfford(game, side, handIndex) {
  const p = game.players[side];
  const card = CARD_BY_ID.get(p.hand[handIndex]);
  return !!card && card.cost <= p.energy;
}

// target: { side, uid } for a creature, { side, face: true } for a keeper, or null.
export function legalTargets(game, side, card) {
  const foe = 1 - side;
  if (card.kind === 'creature') return [null];
  switch (card.effect) {
    case 'burn': {
      const targets = [{ side: foe, face: true }, { side, face: true }];
      for (const s of [side, foe]) for (const c of game.players[s].board) targets.push({ side: s, uid: c.uid });
      return targets;
    }
    case 'bloom':
      return game.players[side].board.map((c) => ({ side, uid: c.uid }));
    default:
      return [null];
  }
}

function findCreature(game, target) {
  if (!target || target.face) return null;
  return game.players[target.side].board.find((c) => c.uid === target.uid) || null;
}

function damageKeeper(game, side, amount, sourceSide) {
  const p = game.players[side];
  p.life -= amount;
  if (sourceSide !== undefined && sourceSide !== side) {
    game.players[sourceSide].stats.damageDealt += amount;
  }
}

export function playCard(game, side, handIndex, target = null) {
  if (game.winner !== null || game.active !== side) return { ok: false, why: 'not your turn' };
  const p = game.players[side];
  const id = p.hand[handIndex];
  const card = CARD_BY_ID.get(id);
  if (!card) return { ok: false, why: 'no such card' };
  if (card.cost > p.energy) return { ok: false, why: 'not enough lanterns' };
  if (card.kind === 'creature' && p.board.length >= BOARD_MAX) return { ok: false, why: 'the table is full' };
  if (card.kind === 'spell' && (card.effect === 'burn' || card.effect === 'bloom')) {
    const legal = legalTargets(game, side, card);
    const match = legal.some((t) => t && t.side === target?.side && t.uid === target?.uid && !!t.face === !!target?.face);
    if (!match) return { ok: false, why: 'choose a target' };
  }

  p.hand.splice(handIndex, 1);
  p.energy -= card.cost;
  p.stats.played += 1;
  const events = [{ type: 'play', side, id }];

  if (card.kind === 'creature') {
    const creature = {
      uid: uidCounter++, id, atk: card.atk, hp: card.hp, maxHp: card.hp,
      keywords: (card.keywords || []).slice(),
      ready: (card.keywords || []).includes('rush'),
      justPlayed: true,
    };
    p.board.push(creature);
    say(game, `${p.name} played ${card.name} (${card.atk}/${card.hp}).`);
    events.push({ type: 'summon', side, uid: creature.uid, id });
  } else {
    p.graveyard.push(id);
    say(game, `${p.name} cast ${card.name}.`);
    events.push(...resolveSpell(game, side, card, target));
  }
  settle(game);
  return { ok: true, events };
}

function resolveSpell(game, side, card, target) {
  const p = game.players[side];
  const foe = game.players[1 - side];
  const events = [{ type: 'spell', side, id: card.id, target }];
  if (card.effect === 'burn') {
    const victim = findCreature(game, target);
    if (victim) { victim.hp -= card.amount; events.push({ type: 'hit', side: target.side, uid: victim.uid, amount: card.amount }); }
    else { damageKeeper(game, target.side, card.amount, side); events.push({ type: 'hit-face', side: target.side, amount: card.amount }); }
  } else if (card.effect === 'mend') {
    p.life = Math.min(p.maxLife, p.life + card.amount);
    events.push({ type: 'heal', side, amount: card.amount });
    drawCards(game, side, 1);
  } else if (card.effect === 'insight') {
    drawCards(game, side, card.amount);
  } else if (card.effect === 'bloom') {
    const friend = findCreature(game, target);
    if (friend) { friend.atk += card.amount; friend.hp += card.amount; friend.maxHp += card.amount; events.push({ type: 'buff', side, uid: friend.uid }); }
  } else if (card.effect === 'squall') {
    for (const c of foe.board) { c.hp -= card.amount; events.push({ type: 'hit', side: 1 - side, uid: c.uid, amount: card.amount }); }
  } else if (card.effect === 'lantern') {
    p.energy += card.amount;
    events.push({ type: 'energy', side, amount: card.amount });
  }
  return events;
}

// Attack targets honour Guard: while a guard stands, nothing behind it can be struck.
export function attackTargets(game, side) {
  const foe = game.players[1 - side];
  const guards = foe.board.filter((c) => c.keywords.includes('guard'));
  if (guards.length > 0) return guards.map((c) => ({ side: 1 - side, uid: c.uid }));
  return [{ side: 1 - side, face: true }, ...foe.board.map((c) => ({ side: 1 - side, uid: c.uid }))];
}

export function attack(game, side, attackerUid, target) {
  if (game.winner !== null || game.active !== side) return { ok: false, why: 'not your turn' };
  const p = game.players[side];
  const attacker = p.board.find((c) => c.uid === attackerUid);
  if (!attacker) return { ok: false, why: 'no such creature' };
  if (!attacker.ready) return { ok: false, why: 'it is still gathering itself' };
  const legal = attackTargets(game, side);
  const match = legal.some((t) => t.side === target?.side && t.uid === target?.uid && !!t.face === !!target?.face);
  if (!match) return { ok: false, why: 'a Guard stands in the way' };

  attacker.ready = false;
  const name = CARD_BY_ID.get(attacker.id).name;
  const events = [{ type: 'attack', side, uid: attackerUid, target }];
  const defender = findCreature(game, target);
  if (defender) {
    defender.hp -= attacker.atk;
    attacker.hp -= defender.atk;
    events.push({ type: 'hit', side: target.side, uid: defender.uid, amount: attacker.atk });
    events.push({ type: 'hit', side, uid: attacker.uid, amount: defender.atk });
    say(game, `${name} struck ${CARD_BY_ID.get(defender.id).name}.`);
    if (attacker.keywords.includes('drain') && attacker.atk > 0) {
      p.life = Math.min(p.maxLife, p.life + attacker.atk);
      events.push({ type: 'heal', side, amount: attacker.atk });
    }
  } else {
    damageKeeper(game, target.side, attacker.atk, side);
    events.push({ type: 'hit-face', side: target.side, amount: attacker.atk });
    say(game, `${name} struck ${game.players[target.side].name} for ${attacker.atk}.`);
    if (attacker.keywords.includes('drain') && attacker.atk > 0) {
      p.life = Math.min(p.maxLife, p.life + attacker.atk);
      events.push({ type: 'heal', side, amount: attacker.atk });
    }
  }
  settle(game);
  return { ok: true, events };
}

// ---------------------------------------------------------------------------
// The Keeper: a heuristic duelist. It looks for lethal, removes threats it can
// kill cleanly, develops its board, and trades only when the trade favours it.
// It returns one action at a time so the shell can animate each step.
// ---------------------------------------------------------------------------

function creatureValue(c) {
  return c.atk * 1.15 + c.hp + (c.keywords.includes('guard') ? 1.2 : 0) + (c.keywords.includes('drain') ? 1 : 0);
}

export function keeperAction(game, side) {
  const me = game.players[side];
  const foe = game.players[1 - side];
  if (game.winner !== null || game.active !== side) return { type: 'end' };

  // 1. Lethal: burn to the face, or a board that can simply walk over.
  const readyAtk = me.board.filter((c) => c.ready).reduce((s, c) => s + c.atk, 0);
  const foeGuard = foe.board.some((c) => c.keywords.includes('guard'));
  for (let i = 0; i < me.hand.length; i++) {
    const card = CARD_BY_ID.get(me.hand[i]);
    if (card.effect === 'burn' && card.cost <= me.energy && foe.life <= card.amount + (foeGuard ? 0 : readyAtk)) {
      return { type: 'play', handIndex: i, target: { side: 1 - side, face: true } };
    }
  }

  // 2. Squall when it clears real value, burn the scariest creature it can kill.
  for (let i = 0; i < me.hand.length; i++) {
    const card = CARD_BY_ID.get(me.hand[i]);
    if (card.cost > me.energy) continue;
    if (card.effect === 'squall') {
      const kills = foe.board.filter((c) => c.hp <= card.amount);
      if (kills.length >= 2 || kills.reduce((s, c) => s + creatureValue(c), 0) >= 6) {
        return { type: 'play', handIndex: i, target: null };
      }
    }
    if (card.effect === 'burn') {
      const prey = foe.board.filter((c) => c.hp <= card.amount && creatureValue(c) >= 5.5)
        .sort((a, b) => creatureValue(b) - creatureValue(a))[0];
      if (prey) return { type: 'play', handIndex: i, target: { side: 1 - side, uid: prey.uid } };
    }
  }

  // 3. Develop: play the most expensive affordable creature, then useful spells.
  let bestIndex = -1; let bestScore = -1;
  for (let i = 0; i < me.hand.length; i++) {
    const card = CARD_BY_ID.get(me.hand[i]);
    if (card.cost > me.energy) continue;
    let score = -1;
    if (card.kind === 'creature' && me.board.length < BOARD_MAX) score = card.cost * 2 + creatureValue({ atk: card.atk, hp: card.hp, keywords: card.keywords || [] });
    else if (card.effect === 'insight') score = 3;
    else if (card.effect === 'mend' && me.life <= me.maxLife - 4) score = 4;
    else if (card.effect === 'lantern' && me.hand.some((id) => CARD_BY_ID.get(id).cost === me.energy + 1)) score = 5;
    else if (card.effect === 'bloom' && me.board.length > 0) score = 2.5;
    if (score > bestScore) { bestScore = score; bestIndex = i; }
  }
  if (bestIndex >= 0) {
    const card = CARD_BY_ID.get(me.hand[bestIndex]);
    let target = null;
    if (card.effect === 'bloom') {
      const friend = me.board.slice().sort((a, b) => creatureValue(b) - creatureValue(a))[0];
      target = { side, uid: friend.uid };
    }
    return { type: 'play', handIndex: bestIndex, target };
  }

  // 4. Attack: favourable trades first, otherwise go for the keeper's life.
  const attackers = me.board.filter((c) => c.ready && c.atk > 0)
    .sort((a, b) => a.atk - b.atk);
  for (const attacker of attackers) {
    const targets = attackTargets(game, side);
    let chosen = null; let chosenScore = 0;
    for (const t of targets) {
      if (t.face) {
        const score = attacker.atk * 1.05 + (foe.life <= 10 ? 2 : 0);
        if (score > chosenScore) { chosenScore = score; chosen = t; }
      } else {
        const defender = foe.board.find((c) => c.uid === t.uid);
        const kills = defender.hp <= attacker.atk;
        const survives = attacker.hp > defender.atk;
        let score = 0;
        if (kills && survives) score = creatureValue(defender) + 2;
        else if (kills && creatureValue(defender) > creatureValue(attacker)) score = creatureValue(defender);
        else if (defender.keywords.includes('guard') && kills) score = creatureValue(defender) + 1;
        if (score > chosenScore) { chosenScore = score; chosen = t; }
      }
    }
    if (chosen) return { type: 'attack', uid: attacker.uid, target: chosen };
    // A guard blocks the face and this attacker cannot profitably fight it:
    // send the biggest attacker in anyway if the guard would otherwise stall us.
    const guards = foe.board.filter((c) => c.keywords.includes('guard'));
    if (guards.length > 0 && attacker === attackers[attackers.length - 1]) {
      const weakest = guards.slice().sort((a, b) => a.hp - b.hp)[0];
      return { type: 'attack', uid: attacker.uid, target: { side: 1 - side, uid: weakest.uid } };
    }
  }

  return { type: 'end' };
}

// Plays a whole turn for `side` through keeperAction; used by the simulator.
export function playKeeperTurn(game, side, maxSteps = 60) {
  const allEvents = [];
  for (let step = 0; step < maxSteps && game.winner === null; step++) {
    const action = keeperAction(game, side);
    if (action.type === 'end') break;
    const result = action.type === 'play'
      ? playCard(game, side, action.handIndex, action.target)
      : attack(game, side, action.uid, action.target);
    if (!result.ok) break;
    allEvents.push(...result.events);
  }
  if (game.winner === null) endTurn(game);
  return allEvents;
}
