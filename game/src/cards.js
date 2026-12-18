// Lanternfall card pool. Every name, creature and spell here is original to this game.
// Four suits (elements): Ember, Tide, Thorn and Star. A card is either a creature that
// stands on the table and fights, or a spell that resolves once and is gone.
// Keywords: guard (enemies must attack it first), rush (may attack the turn it arrives),
// drain (damage it deals also heals its keeper).

export const SUITS = {
  ember: { label: 'Ember', glyph: '◆', deep: '#7a2410', bright: '#ff7a3c', pale: '#ffd9c2' },
  tide:  { label: 'Tide',  glyph: '≈', deep: '#0d3a5c', bright: '#3fa7e0', pale: '#cfeaff' },
  thorn: { label: 'Thorn', glyph: '♣', deep: '#1d4a22', bright: '#5fbf6a', pale: '#d8f3d2' },
  star:  { label: 'Star',  glyph: '★', deep: '#4a2a6e', bright: '#b98cff', pale: '#ecddff' },
};

// kind: 'creature' | 'spell'
// spell effect: burn (damage any target), mend (heal self + draw), insight (draw),
//               bloom (buff a friendly creature), squall (damage every enemy creature),
//               lantern (gain energy this turn)
export const CARDS = [
  { id: 'cinder-imp',     name: 'Cinder Imp',      suit: 'ember', kind: 'creature', cost: 1, atk: 2, hp: 1, text: 'A spark with opinions.', art: 'imp' },
  { id: 'tide-sprite',    name: 'Tide Sprite',     suit: 'tide',  kind: 'creature', cost: 1, atk: 1, hp: 2, text: 'It giggles in ripples.', art: 'sprite' },
  { id: 'moss-pup',       name: 'Moss Pup',        suit: 'thorn', kind: 'creature', cost: 1, atk: 1, hp: 3, text: 'Loyal to the last leaf.', keywords: ['guard'], art: 'pup' },
  { id: 'comet-moth',     name: 'Comet Moth',      suit: 'star',  kind: 'creature', cost: 2, atk: 3, hp: 1, text: 'Arrives already leaving.', keywords: ['rush'], art: 'moth' },
  { id: 'reef-warden',    name: 'Reef Warden',     suit: 'tide',  kind: 'creature', cost: 2, atk: 1, hp: 5, text: 'A harbour wall that breathes.', keywords: ['guard'], art: 'warden' },
  { id: 'ember-fox',      name: 'Ember Fox',       suit: 'ember', kind: 'creature', cost: 2, atk: 3, hp: 2, text: 'Nine tails, all of them lit.', art: 'fox' },
  { id: 'briar-knight',   name: 'Briar Knight',    suit: 'thorn', kind: 'creature', cost: 3, atk: 3, hp: 4, text: 'A hedge with a grudge.', art: 'knight' },
  { id: 'gloam-bat',      name: 'Gloam Bat',       suit: 'star',  kind: 'creature', cost: 3, atk: 2, hp: 3, text: 'It drinks the dusk.', keywords: ['drain'], art: 'bat' },
  { id: 'kelp-serpent',   name: 'Kelp Serpent',    suit: 'tide',  kind: 'creature', cost: 3, atk: 4, hp: 3, text: 'The tide keeps one long secret.', art: 'serpent' },
  { id: 'ash-golem',      name: 'Ash Golem',       suit: 'ember', kind: 'creature', cost: 4, atk: 4, hp: 6, text: 'Built from a burnt lighthouse.', keywords: ['guard'], art: 'golem' },
  { id: 'thornback',      name: 'Thornback Boar',  suit: 'thorn', kind: 'creature', cost: 4, atk: 5, hp: 4, text: 'It charges through fences for fun.', art: 'boar' },
  { id: 'moon-heron',     name: 'Moon Heron',      suit: 'star',  kind: 'creature', cost: 4, atk: 3, hp: 5, text: 'It fishes for reflections.', keywords: ['drain'], art: 'heron' },
  { id: 'storm-drake',    name: 'Storm Drake',     suit: 'tide',  kind: 'creature', cost: 5, atk: 6, hp: 5, text: 'Weather with wings.', keywords: ['rush'], art: 'drake' },
  { id: 'old-lantern',    name: 'The Old Lantern', suit: 'star',  kind: 'creature', cost: 6, atk: 5, hp: 8, text: 'It guides every ship home.', keywords: ['guard', 'drain'], art: 'lantern' },
  { id: 'pyre-titan',     name: 'Pyre Titan',      suit: 'ember', kind: 'creature', cost: 7, atk: 8, hp: 7, text: 'A bonfire that learned to walk.', art: 'titan' },
  { id: 'spark-bolt',     name: 'Spark Bolt',      suit: 'ember', kind: 'spell', cost: 2, effect: 'burn', amount: 3, text: 'Deal 3 damage to any target.', art: 'bolt' },
  { id: 'second-wind',    name: 'Second Wind',     suit: 'tide',  kind: 'spell', cost: 2, effect: 'mend', amount: 5, text: 'Restore 5 life. Draw a card.', art: 'wind' },
  { id: 'star-chart',     name: 'Star Chart',      suit: 'star',  kind: 'spell', cost: 2, effect: 'insight', amount: 2, text: 'Draw 2 cards.', art: 'chart' },
  { id: 'wild-bloom',     name: 'Wild Bloom',      suit: 'thorn', kind: 'spell', cost: 2, effect: 'bloom', amount: 2, text: 'Give a friendly creature +2/+2.', art: 'bloom' },
  { id: 'harbour-squall', name: 'Harbour Squall',  suit: 'tide',  kind: 'spell', cost: 3, effect: 'squall', amount: 2, text: 'Deal 2 damage to every enemy creature.', art: 'squall' },
  { id: 'kindle',         name: 'Kindle',          suit: 'ember', kind: 'spell', cost: 0, effect: 'lantern', amount: 1, text: 'Gain 1 lantern this turn.', art: 'kindle' },
];

export const CARD_BY_ID = new Map(CARDS.map((c) => [c.id, c]));

// One shared 34-card recipe for both duelists: two copies of the commons, one of the giants.
// A mirrored deck keeps the duel about decisions, not about who drew the better list.
export const DECK_RECIPE = [
  'cinder-imp', 'cinder-imp', 'tide-sprite', 'tide-sprite', 'moss-pup', 'moss-pup',
  'comet-moth', 'comet-moth', 'reef-warden', 'reef-warden', 'ember-fox', 'ember-fox',
  'briar-knight', 'briar-knight', 'gloam-bat', 'gloam-bat', 'kelp-serpent', 'kelp-serpent',
  'ash-golem', 'thornback', 'thornback', 'moon-heron', 'storm-drake',
  'spark-bolt', 'spark-bolt', 'second-wind', 'star-chart', 'star-chart',
  'wild-bloom', 'wild-bloom', 'harbour-squall', 'kindle', 'old-lantern', 'pyre-titan',
];
