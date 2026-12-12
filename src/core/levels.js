/**
 * Level data for game 1.
 *
 * Each level holds the animal word, the letters shown on the falling
 * leaves (the word's letters plus four or five extra ones), and the exact
 * box of every letter of the word on the signboard, right to left. The
 * boxes drive the progress highlight.
 */

export const LEVELS = [
  {
    id: 1,
    word: 'غزال',
    letters: ['غ', 'ز', 'ا', 'ل', 'م', 'س', 'ن', 'و', 'ك'],
    letterBoxes: [
      [231.5, 564, 273.9, 706.9],
      [200.6, 564, 231.5, 706.9],
      [181, 564, 200.6, 706.9],
      [131.9, 564, 181, 706.9],
    ],
  },
  {
    id: 2,
    word: 'قرد',
    letters: ['ق', 'ر', 'د', 'م', 'س', 'ن', 'و', 'ك'],
    letterBoxes: [
      [1296.6, 593.6, 1340.7, 736.5],
      [1265.8, 593.6, 1296.6, 736.5],
      [1228.3, 593.6, 1265.8, 736.5],
    ],
  },
  {
    id: 3,
    word: 'كلب',
    letters: ['ك', 'ل', 'ب', 'م', 'س', 'ن', 'و', 'ز'],
    letterBoxes: [
      [1306.3, 593.6, 1351, 736.5],
      [1281.4, 593.6, 1306.3, 736.5],
      [1218, 593.6, 1281.4, 736.5],
    ],
  },
];
