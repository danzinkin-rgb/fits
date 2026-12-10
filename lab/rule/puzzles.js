/* The Rule: puzzles. Each puzzle has four candidate rules (one true) and six clues that arrive one at a time.
   Clues are ordered so each one rules out at most one wrong rule; the true rule is certain by clue 4.
   out: the clue that rules each wrong rule out, shown at the end. note: a fact shown at the end.
   Football figures are league appearances, checked against Wikipedia, 11v11 and Sporting Heroes (Dec 2026).
   Ginola's Newcastle total (about 54) is the closest to the line: re-check before launch. */
window.RULE_PUZZLES = [
  {
    icon: '⚽', theme: 'Football', title: 'Spurs and Newcastle',
    rules: [
      { text: 'Played for both Spurs and Newcastle', out: 'Sol Campbell played for both, but does not fit.' },
      { text: 'England internationals who played for Newcastle', out: 'David Ginola fits, and played for France.' },
      { text: 'Played 50+ league games for both Spurs and Newcastle' },
      { text: 'Attacking players who played for Spurs', out: 'Kieran Trippier fits, and is a defender.' },
    ],
    answer: 2,
    clues: [
      { name: 'Paul Gascoigne', fits: true, note: '92 league games for Newcastle, 92 for Spurs.' },
      { name: 'David Ginola', fits: true, note: 'About 54 league games for Newcastle, 100 for Spurs.' },
      { name: 'Sol Campbell', fits: false, note: 'Over 250 for Spurs, but only 7 for Newcastle.' },
      { name: 'Kieran Trippier', fits: true, note: 'About 69 for Spurs, over 100 for Newcastle.' },
      { name: 'Les Ferdinand', fits: true, note: '68 for Newcastle, 118 for Spurs.' },
      { name: 'Sébastien Bassong', fits: false, note: 'About 30 for Newcastle and 45 for Spurs.' },
    ],
  },
  {
    icon: '🔤', theme: 'Words', title: 'Word play',
    rules: [
      { text: 'Five letters long', out: 'Apple has five letters, but does not fit.' },
      { text: 'Still a word if you drop the first letter' },
      { text: 'Starts with two consonants', out: 'Pirate fits, and starts with P then a vowel.' },
      { text: 'Contains the letter T', out: 'Brain fits, and has no T.' },
    ],
    answer: 1,
    clues: [
      { name: 'Stone', fits: true, note: 'Stone → tone.' },
      { name: 'Apple', fits: false, note: 'Apple → pple.' },
      { name: 'Pirate', fits: true, note: 'Pirate → irate.' },
      { name: 'Brain', fits: true, note: 'Brain → rain.' },
      { name: 'Ghost', fits: true, note: 'Ghost → host.' },
      { name: 'Water', fits: false, note: 'Water → ater.' },
    ],
  },
  {
    icon: '🌍', theme: 'Geography', title: 'Countries',
    rules: [
      { text: 'Have hosted the Summer Olympics', out: 'Japan has hosted twice, but does not fit.' },
      { text: 'Federal countries', out: 'Turkey fits, and is not a federation.' },
      { text: 'Bigger than 700,000 km²', out: 'Switzerland fits, and is about 41,000 km².' },
      { text: 'The capital is not the biggest city' },
    ],
    answer: 3,
    clues: [
      { name: 'Australia', fits: true, note: 'Canberra is the capital; Sydney is bigger.' },
      { name: 'Japan', fits: false, note: 'Tokyo is the capital and the biggest city.' },
      { name: 'Turkey', fits: true, note: 'Ankara is the capital; Istanbul is bigger.' },
      { name: 'Switzerland', fits: true, note: 'Bern is the capital; Zurich is bigger.' },
      { name: 'Brazil', fits: true, note: 'Brasília is the capital; São Paulo is bigger.' },
      { name: 'France', fits: false, note: 'Paris is the capital and the biggest city.' },
    ],
  },
  {
    icon: '🔢', theme: 'Numbers', title: 'Numbers',
    rules: [
      { text: 'Odd numbers', out: '21 is odd, but does not fit.' },
      { text: 'Numbers under 20', out: '31 fits.' },
      { text: 'Prime numbers' },
      { text: 'Numbers ending in 3 or 7', out: '2 fits.' },
    ],
    answer: 2,
    clues: [
      { name: '7', fits: true, note: '7 is prime.' },
      { name: '21', fits: false, note: '21 = 3 × 7.' },
      { name: '2', fits: true, note: '2 is the only even prime.' },
      { name: '31', fits: true, note: '31 is prime.' },
      { name: '13', fits: true, note: '13 is prime.' },
      { name: '91', fits: false, note: '91 = 7 × 13. It looks prime, but is not.' },
    ],
  },
  {
    icon: '🔡', theme: 'Letters', title: 'Spelling',
    rules: [
      { text: 'Starts with a letter from A to M', out: 'Nosy fits, and starts with N.' },
      { text: 'Five letters long', out: 'Yummy has five letters, but does not fit.' },
      { text: 'Contains the letter I', out: 'Almost fits, and has no I.' },
      { text: 'Its letters are in alphabetical order' },
    ],
    answer: 3,
    clues: [
      { name: 'Begin', fits: true, note: 'B, E, G, I, N.' },
      { name: 'Yummy', fits: false, note: 'Y then U: the order breaks straight away.' },
      { name: 'Almost', fits: true, note: 'A, L, M, O, S, T.' },
      { name: 'Nosy', fits: true, note: 'N, O, S, Y.' },
      { name: 'Chimp', fits: true, note: 'C, H, I, M, P.' },
      { name: 'Hello', fits: false, note: 'E comes before H.' },
    ],
  },
];
