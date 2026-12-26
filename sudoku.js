/* Sudoku puzzle engine: full-grid generation and unique-solution carving. */
(function (global) {
  'use strict';

  const CELLS = 81;

  const BIT_COUNT = new Uint8Array(1024);
  for (let mask = 1; mask < 1024; mask++) {
    BIT_COUNT[mask] = BIT_COUNT[mask >> 1] + (mask & 1);
  }

  const DIFFICULTIES = Object.freeze({
    easy: { label: 'Easy', targetClues: 44, budgetMs: 1200 },
    medium: { label: 'Medium', targetClues: 36, budgetMs: 1600 },
    hard: { label: 'Hard', targetClues: 31, budgetMs: 2200 },
    expert: { label: 'Expert', targetClues: 27, budgetMs: 3000 }
  });

  const clock = typeof performance !== 'undefined'
    ? () => performance.now()
    : () => Date.now();

  function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const value = array[i];
      array[i] = array[j];
      array[j] = value;
    }
    return array;
  }

  function generateSolution() {
    const grid = new Uint8Array(CELLS);
    const rows = new Uint16Array(9);
    const cols = new Uint16Array(9);
    const boxes = new Uint16Array(9);

    function search() {
      let best = -1;
      let bestMask = 0;
      let bestCount = 10;

      for (let i = 0; i < CELLS; i++) {
        if (grid[i]) continue;
        const r = (i / 9) | 0;
        const c = i % 9;
        const b = ((r / 3) | 0) * 3 + ((c / 3) | 0);
        const free = ~(rows[r] | cols[c] | boxes[b]) & 0x3fe;
        const count = BIT_COUNT[free];
        if (count === 0) return false;
        if (count < bestCount) {
          bestCount = count;
          best = i;
          bestMask = free;
          if (count === 1) break;
        }
      }

      if (best === -1) return true;

      const r = (best / 9) | 0;
      const c = best % 9;
      const b = ((r / 3) | 0) * 3 + ((c / 3) | 0);
      const digits = [];
      for (let d = 1; d <= 9; d++) {
        if (bestMask & (1 << d)) digits.push(d);
      }
      shuffle(digits);

      for (let k = 0; k < digits.length; k++) {
        const d = digits[k];
        const bit = 1 << d;
        grid[best] = d;
        rows[r] |= bit;
        cols[c] |= bit;
        boxes[b] |= bit;
        if (search()) return true;
        grid[best] = 0;
        rows[r] ^= bit;
        cols[c] ^= bit;
        boxes[b] ^= bit;
      }
      return false;
    }

    if (!search()) throw new Error('Could not generate a solved grid.');
    return Array.from(grid);
  }

  function countSolutions(puzzle, limit) {
    const max = limit || 2;
    const grid = Uint8Array.from(puzzle);
    const rows = new Uint16Array(9);
    const cols = new Uint16Array(9);
    const boxes = new Uint16Array(9);

    for (let i = 0; i < CELLS; i++) {
      const value = grid[i];
      if (!value) continue;
      const r = (i / 9) | 0;
      const c = i % 9;
      const b = ((r / 3) | 0) * 3 + ((c / 3) | 0);
      const bit = 1 << value;
      if ((rows[r] | cols[c] | boxes[b]) & bit) return 0;
      rows[r] |= bit;
      cols[c] |= bit;
      boxes[b] |= bit;
    }

    let solutions = 0;

    function search() {
      let best = -1;
      let bestMask = 0;
      let bestCount = 10;

      for (let i = 0; i < CELLS; i++) {
        if (grid[i]) continue;
        const r = (i / 9) | 0;
        const c = i % 9;
        const b = ((r / 3) | 0) * 3 + ((c / 3) | 0);
        const free = ~(rows[r] | cols[c] | boxes[b]) & 0x3fe;
        const count = BIT_COUNT[free];
        if (count === 0) return;
        if (count < bestCount) {
          bestCount = count;
          best = i;
          bestMask = free;
          if (count === 1) break;
        }
      }

      if (best === -1) {
        solutions++;
        return;
      }

      const r = (best / 9) | 0;
      const c = best % 9;
      const b = ((r / 3) | 0) * 3 + ((c / 3) | 0);
      let mask = bestMask;

      while (mask) {
        const bit = mask & -mask;
        mask ^= bit;
        const digit = 31 - Math.clz32(bit);
        grid[best] = digit;
        rows[r] |= bit;
        cols[c] |= bit;
        boxes[b] |= bit;
        search();
        grid[best] = 0;
        rows[r] ^= bit;
        cols[c] ^= bit;
        boxes[b] ^= bit;
        if (solutions >= max) return;
      }
    }

    search();
    return solutions;
  }

  function generatePuzzle(difficulty, options) {
    const key = DIFFICULTIES[difficulty] ? difficulty : 'medium';
    const config = DIFFICULTIES[key];
    const started = clock();
    const budget = (options && options.budgetMs) || config.budgetMs;
    const deadline = started + budget;

    const solution = generateSolution();
    const puzzle = Uint8Array.from(solution);
    const pairs = [];
    for (let i = 0; i <= 40; i++) pairs.push(i);
    shuffle(pairs);

    let clues = CELLS;

    for (let k = 0; k < pairs.length; k++) {
      if (clues <= config.targetClues || clock() > deadline) break;

      const p = pairs[k];
      const q = 80 - p;
      if (puzzle[p] === 0 && puzzle[q] === 0) continue;

      const pValue = puzzle[p];
      const qValue = puzzle[q];
      const removed = (pValue ? 1 : 0) + (q !== p && qValue ? 1 : 0);

      puzzle[p] = 0;
      if (q !== p) puzzle[q] = 0;

      if (countSolutions(puzzle, 2) === 1) {
        clues -= removed;
      } else {
        puzzle[p] = pValue;
        if (q !== p) puzzle[q] = qValue;
      }
    }

    let finalClues = 0;
    for (let i = 0; i < CELLS; i++) {
      if (puzzle[i]) finalClues++;
    }

    return {
      difficulty: key,
      puzzle: Array.from(puzzle),
      solution: solution,
      clues: finalClues,
      elapsedMs: Math.round(clock() - started)
    };
  }

  const api = {
    generatePuzzle: generatePuzzle,
    generateSolution: generateSolution,
    countSolutions: countSolutions,
    DIFFICULTIES: DIFFICULTIES
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  global.SudokuEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
