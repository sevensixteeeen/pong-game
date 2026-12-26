/* Sudoku game UI */
(function () {
  'use strict';

  const engine = window.SudokuEngine;
  if (!engine) return;

  const CELLS = 81;
  const TOTAL_HINTS = 3;
  const STORAGE_KEY = 'sudoku.quiet.v1';
  const DIFFICULTIES = engine.DIFFICULTIES;

  const el = {
    board: document.getElementById('board'),
    loadingOverlay: document.getElementById('loadingOverlay'),
    pauseOverlay: document.getElementById('pauseOverlay'),
    winOverlay: document.getElementById('winOverlay'),
    confetti: document.getElementById('confetti'),
    timer: document.getElementById('timer'),
    mistakes: document.getElementById('mistakes'),
    mistakesCard: document.getElementById('mistakesCard'),
    hintsLeft: document.getElementById('hintsLeft'),
    hintBadge: document.getElementById('hintBadge'),
    modeChip: document.getElementById('modeChip'),
    pauseBtn: document.getElementById('pauseBtn'),
    resumeBtn: document.getElementById('resumeBtn'),
    undoBtn: document.getElementById('undoBtn'),
    eraseBtn: document.getElementById('eraseBtn'),
    notesBtn: document.getElementById('notesBtn'),
    hintBtn: document.getElementById('hintBtn'),
    newGameBtn: document.getElementById('newGameBtn'),
    winNewGameBtn: document.getElementById('winNewGameBtn'),
    viewBoardBtn: document.getElementById('viewBoardBtn'),
    winTime: document.getElementById('winTime'),
    winMistakes: document.getElementById('winMistakes'),
    winHints: document.getElementById('winHints'),
    winSubtitle: document.getElementById('winSubtitle'),
    numButtons: Array.from(document.querySelectorAll('.num-btn')),
    difficultyButtons: Array.from(document.querySelectorAll('.difficulty button'))
  };

  const cells = new Array(CELLS);
  const peers = new Array(CELLS);

  for (let index = 0; index < CELLS; index++) {
    const row = (index / 9) | 0;
    const col = index % 9;
    const list = [];
    for (let other = 0; other < CELLS; other++) {
      if (other === index) continue;
      const otherRow = (other / 9) | 0;
      const otherCol = other % 9;
      const sameRow = otherRow === row;
      const sameCol = otherCol === col;
      const sameBox = ((otherRow / 3) | 0) === ((row / 3) | 0) &&
        ((otherCol / 3) | 0) === ((col / 3) | 0);
      if (sameRow || sameCol || sameBox) list.push(other);
    }
    peers[index] = list;
  }

  const state = {
    difficulty: 'medium',
    puzzle: new Array(CELLS).fill(0),
    solution: new Array(CELLS).fill(0),
    values: new Array(CELLS).fill(0),
    notes: new Array(CELLS).fill(0),
    selected: -1,
    notesMode: false,
    mistakes: 0,
    hintsLeft: TOTAL_HINTS,
    seconds: 0,
    paused: false,
    finished: false,
    history: []
  };

  let isGenerating = false;
  let lastRenderedValues = new Array(CELLS).fill(0);
  let winTimer = null;
  let confettiTimer = null;
  let lastSavedSecond = 0;
  let lastTimerTick = performance.now();

  /* ---------- Board construction ---------- */

  function buildBoard() {
    const fragment = document.createDocumentFragment();

    for (let boxIndex = 0; boxIndex < 9; boxIndex++) {
      const box = document.createElement('div');
      box.className = 'box';

      for (let slot = 0; slot < 9; slot++) {
        const boxRow = (boxIndex / 3) | 0;
        const boxCol = boxIndex % 3;
        const row = boxRow * 3 + ((slot / 3) | 0);
        const col = boxCol * 3 + (slot % 3);
        const index = row * 9 + col;

        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.dataset.index = String(index);
        cell.setAttribute('role', 'gridcell');
        cell.setAttribute('aria-rowindex', String(row + 1));
        cell.setAttribute('aria-colindex', String(col + 1));
        cell.setAttribute('tabindex', '-1');
        cell.style.setProperty('--d', String((row + col) * 13));

        const value = document.createElement('span');
        value.className = 'val';

        const notes = document.createElement('span');
        notes.className = 'notes';
        notes.setAttribute('aria-hidden', 'true');
        for (let digit = 1; digit <= 9; digit++) {
          notes.appendChild(document.createElement('i'));
        }

        cell.append(value, notes);
        cell.addEventListener('click', function () {
          selectCell(index, true);
        });

        box.appendChild(cell);
        cells[index] = cell;
      }

      fragment.appendChild(box);
    }

    el.board.appendChild(fragment);
  }

  /* ---------- Rendering ---------- */

  function render() {
    const selected = state.selected;
    const selectedValue = selected >= 0 ? state.values[selected] : 0;
    const selectedRow = selected >= 0 ? (selected / 9) | 0 : -1;
    const selectedCol = selected >= 0 ? selected % 9 : -1;
    const selectedBox = selected >= 0
      ? (((selectedRow / 3) | 0) * 3 + ((selectedCol / 3) | 0))
      : -1;
    const reduce = prefersReducedMotion();

    for (let index = 0; index < CELLS; index++) {
      const cell = cells[index];
      if (!cell) continue;

      const row = (index / 9) | 0;
      const col = index % 9;
      const box = ((row / 3) | 0) * 3 + ((col / 3) | 0);
      const value = state.values[index] || 0;
      const noteMask = value ? 0 : (state.notes[index] || 0);
      const isGiven = state.puzzle[index] !== 0;
      const isError = value !== 0 && value !== state.solution[index];
      const changed = value !== lastRenderedValues[index];

      const classes = ['cell'];
      if (isGiven) classes.push('given');
      if (value && !isGiven) classes.push(isError ? 'error' : 'user');

      if (selected >= 0) {
        if (index === selected) {
          classes.push('selected');
        } else if (row === selectedRow || col === selectedCol || box === selectedBox) {
          classes.push('peer');
        }
        if (value && selectedValue && value === selectedValue && index !== selected) {
          classes.push('same');
        }
      }

      cell.className = classes.join(' ');
      cell.tabIndex = index === selected ? 0 : -1;
      cell.setAttribute('aria-selected', index === selected ? 'true' : 'false');

      const valueEl = cell.firstElementChild;
      valueEl.textContent = value ? String(value) : '';

      if (value && changed && !reduce) {
        cell.classList.remove('pop');
        void cell.offsetWidth;
        cell.classList.add('pop');
      }

      if (isError && changed && !reduce) {
        cell.classList.add('shake');
      }

      const notesEl = cell.lastElementChild;
      for (let digit = 1; digit <= 9; digit++) {
        notesEl.children[digit - 1].textContent = noteMask & (1 << digit) ? String(digit) : '';
      }

      const parts = ['Row ' + (row + 1), 'column ' + (col + 1)];
      if (value) {
        parts.push((isGiven ? 'given ' : 'entered ') + value);
      } else {
        parts.push('empty');
      }
      if (isError) parts.push('incorrect');
      if (noteMask) {
        const notesList = [];
        for (let digit = 1; digit <= 9; digit++) {
          if (noteMask & (1 << digit)) notesList.push(digit);
        }
        if (notesList.length) parts.push('notes ' + notesList.join(' '));
      }
      cell.setAttribute('aria-label', parts.join(', '));
    }

    lastRenderedValues = state.values.slice();
    updateHud();
  }

  function updateHud() {
    el.timer.textContent = formatTime(state.seconds);
    el.mistakes.textContent = String(state.mistakes);
    el.mistakesCard.classList.toggle('has-mistakes', state.mistakes > 0);
    el.hintsLeft.textContent = String(state.hintsLeft);
    el.hintBadge.textContent = String(state.hintsLeft);

    el.modeChip.textContent = state.notesMode ? 'Notes on' : 'Notes off';
    el.modeChip.classList.toggle('on', state.notesMode);
    el.notesBtn.classList.toggle('active', state.notesMode);
    el.notesBtn.setAttribute('aria-pressed', state.notesMode ? 'true' : 'false');

    const counts = new Array(10).fill(0);
    for (let i = 0; i < CELLS; i++) {
      const value = state.values[i];
      if (value >= 1 && value <= 9) counts[value]++;
    }

    for (let i = 0; i < el.numButtons.length; i++) {
      const button = el.numButtons[i];
      const digit = Number(button.dataset.num);
      const remaining = 9 - counts[digit];
      const label = remaining > 0 ? remaining + ' left' : '✓';
      const left = button.querySelector('.left');
      if (left.textContent !== label) left.textContent = label;
      button.classList.toggle('done', remaining === 0);
    }

    const blocked = isGenerating || state.paused || state.finished;
    for (let i = 0; i < el.numButtons.length; i++) {
      el.numButtons[i].disabled = blocked;
    }

    el.undoBtn.disabled = blocked || state.history.length === 0;
    el.hintBtn.disabled = blocked || state.hintsLeft <= 0;
    el.eraseBtn.disabled = blocked;
    el.notesBtn.disabled = blocked;
    el.pauseBtn.disabled = isGenerating || state.finished;

    el.pauseBtn.classList.toggle('is-paused', state.paused);
    el.pauseBtn.setAttribute('aria-label', state.paused ? 'Resume game' : 'Pause game');
    el.pauseBtn.title = state.paused ? 'Resume (P)' : 'Pause (P)';

    for (let i = 0; i < el.difficultyButtons.length; i++) {
      el.difficultyButtons[i].disabled = isGenerating;
    }
    el.newGameBtn.disabled = isGenerating;
  }

  function formatTime(totalSeconds) {
    const seconds = Math.max(0, Math.floor(totalSeconds));
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    const mm = String(minutes).padStart(2, '0');
    const ss = String(secs).padStart(2, '0');
    return hours > 0 ? hours + ':' + mm + ':' + ss : mm + ':' + ss;
  }

  function prefersReducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /* ---------- Selection and input ---------- */

  function selectCell(index, focus) {
    if (isGenerating || state.paused) return;
    if (!Number.isInteger(index) || index < 0 || index >= CELLS) return;
    state.selected = index;
    render();
    if (focus && cells[index]) cells[index].focus({ preventScroll: true });
  }

  function moveSelection(deltaRow, deltaCol) {
    if (isGenerating || state.paused) return;
    let index = state.selected;

    if (index < 0) {
      index = 40;
    } else {
      const row = ((index / 9) | 0) + deltaRow;
      const col = (index % 9) + deltaCol;
      if (row < 0 || row > 8 || col < 0 || col > 8) return;
      index = row * 9 + col;
    }

    selectCell(index, true);
  }

  function enterDigit(digit) {
    if (isGenerating || state.paused || state.finished) return;
    if (digit < 1 || digit > 9) return;

    let index = state.selected;
    if (index < 0) {
      index = state.values.findIndex(function (value) { return value === 0; });
      if (index < 0) return;
      state.selected = index;
    }

    if (state.puzzle[index] !== 0) return;

    const current = state.values[index];

    if (state.notesMode) {
      if (current) return;
      pushHistory();
      state.notes[index] ^= 1 << digit;
      render();
      saveGame();
      return;
    }

    if (current === digit) {
      pushHistory();
      state.values[index] = 0;
      state.notes[index] = 0;
      render();
      saveGame();
      return;
    }

    pushHistory();
    const correct = digit === state.solution[index];
    state.values[index] = digit;
    state.notes[index] = 0;

    if (correct) {
      const bit = 1 << digit;
      const related = peers[index];
      for (let i = 0; i < related.length; i++) {
        state.notes[related[i]] &= ~bit;
      }
    } else {
      state.mistakes += 1;
    }

    render();
    saveGame();
    if (correct) checkWin();
  }

  function eraseSelected() {
    if (isGenerating || state.paused || state.finished) return;
    const index = state.selected;
    if (index < 0 || state.puzzle[index] !== 0) return;
    if (!state.values[index] && !state.notes[index]) return;

    pushHistory();
    state.values[index] = 0;
    state.notes[index] = 0;
    render();
    saveGame();
  }

  function toggleNotes() {
    if (isGenerating || state.paused || state.finished) return;
    state.notesMode = !state.notesMode;
    updateHud();
    saveGame();
  }

  function pushHistory() {
    state.history.push({
      values: state.values.slice(),
      notes: state.notes.slice(),
      mistakes: state.mistakes
    });
    if (state.history.length > 200) state.history.shift();
  }

  function undo() {
    if (isGenerating || state.paused || state.finished) return;
    const snapshot = state.history.pop();
    if (!snapshot) return;
    state.values = snapshot.values;
    state.notes = snapshot.notes;
    state.mistakes = snapshot.mistakes;
    render();
    saveGame();
  }

  function useHint() {
    if (isGenerating || state.paused || state.finished || state.hintsLeft <= 0) return;

    let index = state.selected;
    if (index < 0 || state.values[index] !== 0 || state.puzzle[index] !== 0) {
      const empties = [];
      for (let i = 0; i < CELLS; i++) {
        if (state.values[i] === 0) empties.push(i);
      }
      if (!empties.length) return;
      index = empties[Math.floor(Math.random() * empties.length)];
    }

    pushHistory();
    const digit = state.solution[index];
    state.selected = index;
    state.values[index] = digit;
    state.notes[index] = 0;

    const bit = 1 << digit;
    const related = peers[index];
    for (let i = 0; i < related.length; i++) {
      state.notes[related[i]] &= ~bit;
    }

    state.hintsLeft -= 1;
    render();
    saveGame();

    const cell = cells[index];
    if (cell && !prefersReducedMotion()) {
      cell.classList.remove('hint-glow');
      void cell.offsetWidth;
      cell.classList.add('hint-glow');
    }

    checkWin();
  }

  /* ---------- Win ---------- */

  function checkWin() {
    if (state.finished) return;
    for (let i = 0; i < CELLS; i++) {
      if (state.values[i] !== state.solution[i]) return;
    }

    state.finished = true;
    state.notesMode = false;
    updateHud();
    saveGame();

    if (winTimer) clearTimeout(winTimer);
    winTimer = setTimeout(function () {
      winTimer = null;
      showWinOverlay(true, true);
    }, 420);
  }

  function showWinOverlay(celebrate, moveFocus) {
    if (isGenerating) return;

    const label = DIFFICULTIES[state.difficulty].label.toLowerCase();
    el.winTime.textContent = formatTime(state.seconds);
    el.winMistakes.textContent = String(state.mistakes);
    el.winHints.textContent = String(TOTAL_HINTS - state.hintsLeft);
    el.winSubtitle.textContent = state.mistakes === 0 && state.hintsLeft === TOTAL_HINTS
      ? 'A flawless ' + label + ' solve. Quietly brilliant.'
      : 'You finished the ' + label + ' puzzle.';

    setOverlay(el.winOverlay, true);

    if (celebrate && !prefersReducedMotion()) {
      launchConfetti();
    }

    if (moveFocus) {
      setTimeout(function () {
        el.winNewGameBtn.focus({ preventScroll: true });
      }, 80);
    }
  }

  function launchConfetti() {
    if (confettiTimer) clearTimeout(confettiTimer);
    el.confetti.textContent = '';
    const colors = ['#7c7eff', '#a5a7ff', '#4ee0b5', '#ffd27d', '#ff8e98', '#7fe3d0'];
    const count = window.innerWidth < 600 ? 22 : 34;

    for (let i = 0; i < count; i++) {
      const piece = document.createElement('i');
      piece.style.setProperty('--x', (Math.random() * 100).toFixed(2) + '%');
      piece.style.setProperty('--w', (5 + Math.random() * 5).toFixed(1) + 'px');
      piece.style.setProperty('--h', (8 + Math.random() * 7).toFixed(1) + 'px');
      piece.style.setProperty('--c', colors[i % colors.length]);
      piece.style.setProperty('--drift', ((Math.random() - 0.5) * 190).toFixed(0) + 'px');
      piece.style.setProperty('--spin', ((Math.random() * 760) - 380).toFixed(0) + 'deg');
      piece.style.setProperty('--dur', (2.1 + Math.random() * 1.2).toFixed(2) + 's');
      piece.style.setProperty('--delay', (Math.random() * 0.35).toFixed(2) + 's');
      el.confetti.appendChild(piece);
    }

    confettiTimer = setTimeout(function () {
      el.confetti.textContent = '';
      confettiTimer = null;
    }, 3800);
  }

  /* ---------- Pause ---------- */

  function setPaused(paused) {
    if (isGenerating || state.finished) return;
    if (state.paused === paused) return;

    state.paused = paused;
    setOverlay(el.pauseOverlay, paused);
    if (!paused) lastTimerTick = performance.now();
    updateHud();
    saveGame();

    if (paused) {
      setTimeout(function () {
        el.resumeBtn.focus({ preventScroll: true });
      }, 100);
    }
  }

  /* ---------- Overlays ---------- */

  function setOverlay(overlay, show) {
    overlay.classList.toggle('is-hidden', !show);
    overlay.setAttribute('aria-hidden', show ? 'false' : 'true');
  }

  function setLoadingText(title, subtitle) {
    const titleEl = el.loadingOverlay.querySelector('.overlay-title');
    const subtitleEl = el.loadingOverlay.querySelector('.overlay-sub');
    if (titleEl) titleEl.textContent = title;
    if (subtitleEl) subtitleEl.textContent = subtitle;
  }

  function resetLoadingText() {
    setLoadingText('Crafting a fresh puzzle', 'Every board has exactly one solution.');
  }

  /* ---------- New game flow ---------- */

  function syncDifficultyUI() {
    for (let i = 0; i < el.difficultyButtons.length; i++) {
      const button = el.difficultyButtons[i];
      const active = button.dataset.difficulty === state.difficulty;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
  }

  function startNewGame(difficulty) {
    if (isGenerating) return;
    if (!DIFFICULTIES[difficulty]) difficulty = state.difficulty;

    state.difficulty = difficulty;
    syncDifficultyUI();

    if (winTimer) {
      clearTimeout(winTimer);
      winTimer = null;
    }
    if (confettiTimer) {
      clearTimeout(confettiTimer);
      confettiTimer = null;
    }
    el.confetti.textContent = '';

    setOverlay(el.winOverlay, false);
    setOverlay(el.pauseOverlay, false);
    resetLoadingText();
    setOverlay(el.loadingOverlay, true);

    isGenerating = true;
    state.paused = false;
    state.finished = false;
    updateHud();

    /* Let the loading state paint before the generator runs. */
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        setTimeout(function () {
          let generated = null;
          try {
            generated = engine.generatePuzzle(difficulty);
          } catch (error) {
            console.error(error);
            setLoadingText('Could not build a puzzle', 'Please try again with New puzzle.');
          }

          if (generated) {
            applyNewGame(generated);
            setOverlay(el.loadingOverlay, false);
          }

          isGenerating = false;
          updateHud();
          saveGame();
        }, 20);
      });
    });
  }

  function applyNewGame(generated) {
    state.puzzle = generated.puzzle.slice();
    state.solution = generated.solution.slice();
    state.values = generated.puzzle.slice();
    state.notes = new Array(CELLS).fill(0);
    state.selected = state.values.findIndex(function (value) { return value === 0; });
    state.notesMode = false;
    state.mistakes = 0;
    state.hintsLeft = TOTAL_HINTS;
    state.seconds = 0;
    state.paused = false;
    state.finished = false;
    state.history = [];
    lastSavedSecond = 0;
    lastTimerTick = performance.now();
    lastRenderedValues = state.values.slice();

    setOverlay(el.pauseOverlay, false);
    setOverlay(el.winOverlay, false);
    render();

    el.board.classList.remove('deal');
    void el.board.offsetWidth;
    el.board.classList.add('deal');

    saveGame();
  }

  /* ---------- Persistence ---------- */

  function saveGame() {
    if (isGenerating) return;
    if (!state.solution.length || state.values.length !== CELLS) return;

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        version: 1,
        difficulty: state.difficulty,
        puzzle: state.puzzle,
        solution: state.solution,
        values: state.values,
        notes: state.notes,
        selected: state.selected,
        notesMode: state.notesMode,
        mistakes: state.mistakes,
        hintsLeft: state.hintsLeft,
        seconds: state.seconds,
        finished: state.finished
      }));
    } catch (error) {
      /* Storage can be unavailable in private or locked-down contexts. */
    }
  }

  function loadGame() {
    let raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      return null;
    }
    if (!raw) return null;

    let data = null;
    try {
      data = JSON.parse(raw);
    } catch (error) {
      return null;
    }

    if (!data || data.version !== 1 || !DIFFICULTIES[data.difficulty]) return null;

    const keys = ['puzzle', 'solution', 'values', 'notes'];
    for (let k = 0; k < keys.length; k++) {
      if (!Array.isArray(data[keys[k]]) || data[keys[k]].length !== CELLS) return null;
    }

    for (let i = 0; i < CELLS; i++) {
      const solution = data.solution[i];
      const puzzle = data.puzzle[i];
      const value = data.values[i];
      const note = data.notes[i];

      if (!Number.isInteger(solution) || solution < 1 || solution > 9) return null;
      if (!Number.isInteger(puzzle) || puzzle < 0 || puzzle > 9) return null;
      if (!Number.isInteger(value) || value < 0 || value > 9) return null;
      if (!Number.isInteger(note) || note < 0 || note > 1022) return null;
      if (puzzle !== 0 && puzzle !== solution) return null;
      if (puzzle !== 0 && value !== puzzle) return null;
    }

    const seconds = Number(data.seconds);
    const mistakes = Number(data.mistakes);
    const hintsLeft = Number(data.hintsLeft);
    const selected = Number(data.selected);

    if (!Number.isFinite(seconds) || seconds < 0 || seconds > 359999) return null;
    if (!Number.isInteger(mistakes) || mistakes < 0 || mistakes > 999) return null;
    if (!Number.isInteger(hintsLeft) || hintsLeft < 0 || hintsLeft > TOTAL_HINTS) return null;
    if (typeof data.finished !== 'boolean') return null;

    if (data.finished) {
      for (let i = 0; i < CELLS; i++) {
        if (data.values[i] !== data.solution[i]) return null;
      }
    }

    return {
      difficulty: data.difficulty,
      puzzle: data.puzzle,
      solution: data.solution,
      values: data.values,
      notes: data.notes,
      selected: Number.isInteger(selected) && selected >= 0 && selected < CELLS ? selected : -1,
      notesMode: Boolean(data.notesMode),
      mistakes: mistakes,
      hintsLeft: hintsLeft,
      seconds: Math.floor(seconds),
      finished: data.finished
    };
  }

  function restoreGame(data) {
    state.difficulty = data.difficulty;
    state.puzzle = data.puzzle.slice();
    state.solution = data.solution.slice();
    state.values = data.values.slice();
    state.notes = data.notes.slice();
    state.selected = data.selected >= 0
      ? data.selected
      : state.values.findIndex(function (value) { return value === 0; });
    state.notesMode = data.notesMode;
    state.mistakes = data.mistakes;
    state.hintsLeft = data.hintsLeft;
    state.seconds = data.seconds;
    state.paused = false;
    state.finished = data.finished;
    state.history = [];
    lastSavedSecond = state.seconds;
    lastTimerTick = performance.now();
    lastRenderedValues = state.values.slice();

    syncDifficultyUI();
    render();

    el.board.classList.remove('deal');
    void el.board.offsetWidth;
    el.board.classList.add('deal');

    if (state.finished) {
      showWinOverlay(false, false);
    }
  }

  /* ---------- Events ---------- */

  function bindEvents() {
    for (let i = 0; i < el.numButtons.length; i++) {
      el.numButtons[i].addEventListener('click', function () {
        enterDigit(Number(el.numButtons[i].dataset.num));
      });
    }

    for (let i = 0; i < el.difficultyButtons.length; i++) {
      el.difficultyButtons[i].addEventListener('click', function () {
        const difficulty = el.difficultyButtons[i].dataset.difficulty;
        if (isGenerating || difficulty === state.difficulty) return;
        startNewGame(difficulty);
      });
    }

    el.newGameBtn.addEventListener('click', function () {
      startNewGame(state.difficulty);
    });

    el.pauseBtn.addEventListener('click', function () {
      setPaused(!state.paused);
    });

    el.resumeBtn.addEventListener('click', function () {
      setPaused(false);
    });

    el.undoBtn.addEventListener('click', undo);
    el.eraseBtn.addEventListener('click', eraseSelected);
    el.notesBtn.addEventListener('click', toggleNotes);
    el.hintBtn.addEventListener('click', useHint);

    el.winNewGameBtn.addEventListener('click', function () {
      startNewGame(state.difficulty);
    });

    el.viewBoardBtn.addEventListener('click', function () {
      setOverlay(el.winOverlay, false);
    });

    document.addEventListener('keydown', handleKeydown);

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        if (!state.paused && !state.finished && !isGenerating) {
          setPaused(true);
        }
        saveGame();
      }
    });

    window.addEventListener('pagehide', saveGame);
  }

  function handleKeydown(event) {
    if (event.defaultPrevented) return;

    const active = document.activeElement;
    const tag = active ? active.tagName : '';
    const onControl = tag === 'BUTTON' || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

    if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      undo();
      return;
    }

    if (event.ctrlKey || event.metaKey || event.altKey) return;

    if (event.key === 'Escape' || event.key.toLowerCase() === 'p') {
      if (isGenerating || state.finished) return;
      event.preventDefault();
      setPaused(!state.paused);
      return;
    }

    if (isGenerating || state.paused || state.finished) return;

    if (/^[1-9]$/.test(event.key)) {
      event.preventDefault();
      enterDigit(Number(event.key));
      return;
    }

    if (event.key === 'Backspace' || event.key === 'Delete' || event.key === '0') {
      event.preventDefault();
      eraseSelected();
      return;
    }

    if (event.key.toLowerCase() === 'n') {
      event.preventDefault();
      toggleNotes();
      return;
    }

    if (event.key.toLowerCase() === 'h') {
      event.preventDefault();
      useHint();
      return;
    }

    if (event.key.indexOf('Arrow') === 0) {
      if (onControl) return;
      event.preventDefault();
      const deltaRow = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
      const deltaCol = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
      moveSelection(deltaRow, deltaCol);
    }
  }

  function startTimer() {
    setInterval(function () {
      if (isGenerating || state.paused || state.finished) return;

      const now = performance.now();
      if (now - lastTimerTick < 1000) return;

      const elapsed = Math.floor((now - lastTimerTick) / 1000);
      state.seconds += elapsed;
      lastTimerTick += elapsed * 1000;
      el.timer.textContent = formatTime(state.seconds);

      if (state.seconds - lastSavedSecond >= 10) {
        lastSavedSecond = state.seconds;
        saveGame();
      }
    }, 250);
  }

  /* ---------- Init ---------- */

  function init() {
    buildBoard();
    bindEvents();

    setOverlay(el.loadingOverlay, false);
    setOverlay(el.pauseOverlay, false);
    setOverlay(el.winOverlay, false);

    const saved = loadGame();
    if (saved) {
      restoreGame(saved);
    } else {
      startNewGame('medium');
    }

    startTimer();
  }

  init();
})();
