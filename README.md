# Lanternfall

**A card duel for the last light in the harbour.**

You are the apprentice keeper. Across the table sits the Keeper, patient as the tide.
Each of you guards **24 life** and a deck of ember, tide, thorn and star cards. Light
lanterns to pay for creatures and spells, strike past Guards, drain life back with
moonlit wings, and bring the Keeper to zero before your own light goes out.

Everything is original: the names, the creatures, the painted card art (drawn with
canvas paths at run time), the synthesised sound, and the rules.

## Play

Open `game/index.html` in a desktop browser — it plays offline from static files,
with no network requests and no build step. Or serve it:

```
node serve.ts        # then open http://localhost:8080
```

### Controls (mouse + keyboard)

- **Click a card in your hand** to select it; click again (or press **Enter**) to play
  it, paying its lantern cost (the gold orb). Spells that need a target ring every
  legal target in red — click one.
- **Green-ringed creatures** are ready to attack. Click one, then click a red-ringed
  target: an enemy creature, or the Keeper themself.
- **End Turn** button, or **Space**. Keys **1–8** select hand cards, **Tab / ← / →**
  cycle targets, **Esc** cancels, **M** mutes, **R** starts a fresh duel.

## Rules

- Both duelists start at 24 life with the same 34-card recipe, shuffled. The Keeper
  draws an extra opening card; you hold a Kindle.
- Each turn your lanterns grow by one (up to 8) and refill, and you draw a card.
  An empty deck bites back: fatigue grows 1, 2, 3…
- The table holds at most **4 creatures** per side. A creature waits a turn before
  attacking unless it has **Rush**.
- **Guard** creatures must be attacked before anything behind them. **Drain**
  creatures heal their keeper for the damage they deal. Attackers take the
  defender's attack back.
- Spells burn, mend, draw, buff, squall the enemy board, or kindle extra lanterns.
- Reduce the Keeper to 0 life to win; fall to 0 and the harbour goes dark.

The Keeper is a heuristic duelist: it hunts lethal, removes threats it can kill
cleanly, develops its board, and trades only when the trade favours it. In 2,000
simulated mirror duels the first player won about 53% — a real contest, tilted
slightly toward you.

## Layout

- `game/index.html` — the page; loads the modules below, nothing else.
- `game/src/cards.js` — the original card pool and deck recipe.
- `game/src/engine.js` — pure rules engine + the Keeper AI (no DOM; the balance
  simulator drives these exact functions).
- `game/src/render.js` — all painting: harbour, table, cards, portraits, screens.
- `game/src/audio.js` — WebAudio synth: plucks, thumps, chimes, a harbour pad.
- `game/src/main.js` — input, animation, the Keeper's animated turn, staged
  screenshot scenes (`?shot=title|play|win|loss&seed=7`).
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to `/output`
  (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` via `vendor/makefun-game.ts`.
- `screenshots/` — four real renders of the game: title, mid-duel table, win, loss.

## Hand in

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Output is deterministic: two runs produce byte-identical files.
