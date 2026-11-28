function buildGrid() {
  const grid = document.getElementById('kanaGrid');
  grid.innerHTML = '';
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 16; col++) {
      const cell = COLUMNS[row][col];
      if (!cell) { grid.appendChild(mkEl('div', 'kana-cell empty hira-cell')); continue; }
      const el = mkEl('div', 'kana-cell jp hira-cell');
      const key = `hira:${row}:${col}`;
      if (state.selected.has(key)) el.classList.add('selected');
      if (state.animateCellKey === key) el.classList.add(`cell-change-${state.animateCellState}`);
      el.innerHTML = `<div class="kana">${cell[0]}</div><div class="roma">${cell[2]}</div>`;
      const stats = state.errorStats[`hira:${cell[2]}`];
      if (stats && stats.errorScore > 0) {
        const badge = document.createElement('div');
        badge.className = 'error-badge'; badge.textContent = stats.errorScore;
        el.appendChild(badge);
      }
      el.addEventListener('click', () => toggleCell('hira', row, col));
      grid.appendChild(el);
    }
  }
  for (let col = 0; col < 16; col++) grid.appendChild(buildColBtn(col, 'hira'));
  for (let col = 0; col < 16; col++) grid.appendChild(buildColBtn(col, 'both'));
  for (let col = 0; col < 16; col++) grid.appendChild(buildColBtn(col, 'kata'));
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 16; col++) {
      const cell = COLUMNS[row][col];
      if (!cell) { grid.appendChild(mkEl('div', `kana-cell empty kata-cell${row === 0 ? ' kata-first-row' : ''}`)); continue; }
      const el = mkEl('div', `kana-cell jp kata-cell${row === 0 ? ' kata-first-row' : ''}`);
      const key = `kata:${row}:${col}`;
      if (state.selected.has(key)) el.classList.add('selected');
      if (state.animateCellKey === key) el.classList.add(`cell-change-${state.animateCellState}`);
      el.innerHTML = `<div class="kana">${cell[1]}</div><div class="roma">${cell[2]}</div>`;
      const stats = state.errorStats[`kata:${cell[2]}`];
      if (stats && stats.errorScore > 0) {
        const badge = document.createElement('div');
        badge.className = 'error-badge'; badge.textContent = stats.errorScore;
        el.appendChild(badge);
      }
      el.addEventListener('click', () => toggleCell('kata', row, col));
      grid.appendChild(el);
    }
  }
  updateStartButton();
}

function buildColBtn(col, type) {
  const el = document.createElement('button');
  el.type = 'button';
  const cell = COLUMNS[0][col];
  const label = cell ? cell[2] : `столбец ${col + 1}`;
  let accuracy = 0;
  let total = 0;

  if (type === 'hira') {
    el.className = 'col-btn hira-btn';
    const stats = getColumnStats(col, 'hira');
    accuracy = stats.accuracy;
    total = stats.total;
    const selected = isColumnFullySelected(col, 'hira');
    if (selected) el.classList.add('selected');
    el.setAttribute('aria-label', `Выбрать хирагану, столбец ${label}${selected ? ', выбран' : ''}`);
    el.addEventListener('click', () => toggleColumn('hira', col));
  } else if (type === 'kata') {
    el.className = 'col-btn kata-btn';
    const stats = getColumnStats(col, 'kata');
    accuracy = stats.accuracy;
    total = stats.total;
    const selected = isColumnFullySelected(col, 'kata');
    if (selected) el.classList.add('selected');
    el.setAttribute('aria-label', `Выбрать катакану, столбец ${label}${selected ? ', выбран' : ''}`);
    el.addEventListener('click', () => toggleColumn('kata', col));
  } else {
    el.className = 'col-btn both-btn';
    const statsH = getColumnStats(col, 'hira');
    const statsK = getColumnStats(col, 'kata');
    total = statsH.total + statsK.total;
    accuracy = total > 0
      ? Math.round(((statsH.total - statsH.errors + statsK.total - statsK.errors) / total) * 100)
      : 0;
    const selected = isColumnFullySelected(col, 'hira') && isColumnFullySelected(col, 'kata');
    if (selected) el.classList.add('selected');
    el.setAttribute('aria-label', `Выбрать оба алфавита, столбец ${label}${selected ? ', выбран' : ''}`);
    el.addEventListener('click', () => toggleColumnBoth(col));
  }

  const percentage = `${accuracy}`;
  el.innerHTML = `<div class="col-pct" aria-hidden="true">${percentage}</div><div class="col-bar" aria-hidden="true"><div class="col-bar-fill" style="width:${accuracy}%"></div></div>`;
  el.setAttribute('aria-pressed', String(el.classList.contains('selected')));
  return el;
}

function getColumnStats(col, syllabary) {
  let total = 0, errors = 0;
  for (let row = 0; row < 5; row++) {
    const cell = COLUMNS[row][col];
    if (!cell) continue;
    const s = state.errorStats[`${syllabary}:${cell[2]}`];
    if (s) { total += s.total; errors += s.errorScore; }
  }
  return { total, errors, accuracy: total > 0 ? Math.round(((total - errors) / total) * 100) : 0 };
}
function isColumnFullySelected(col, syllabary) {
  for (let row = 0; row < 5; row++) {
    if (COLUMNS[row][col] && !state.selected.has(`${syllabary}:${row}:${col}`)) return false;
  }
  return true;
}
function toggleCell(syllabary, row, col) {
  const key = `${syllabary}:${row}:${col}`;
  const wasSelected = state.selected.has(key);
  state.animateCellKey = key;
  state.animateCellState = wasSelected ? 'off' : 'on';
  if (wasSelected) state.selected.delete(key); else state.selected.add(key);
  saveSelected(); buildGrid();
  state.animateCellKey = null;
  state.animateCellState = null;
}
function toggleColumn(syllabary, col) {
  const full = isColumnFullySelected(col, syllabary);
  for (let row = 0; row < 5; row++) {
    if (COLUMNS[row][col]) {
      const key = `${syllabary}:${row}:${col}`;
      if (full) state.selected.delete(key); else state.selected.add(key);
    }
  }
  saveSelected(); buildGrid();
}
function toggleColumnBoth(col) {
  const bothFull = isColumnFullySelected(col, 'hira') && isColumnFullySelected(col, 'kata');
  for (let row = 0; row < 5; row++) {
    if (COLUMNS[row][col]) {
      if (bothFull) { state.selected.delete(`hira:${row}:${col}`); state.selected.delete(`kata:${row}:${col}`); }
      else { state.selected.add(`hira:${row}:${col}`); state.selected.add(`kata:${row}:${col}`); }
    }
  }
  saveSelected(); buildGrid();
}

function updateStartButton() {
  const btn = document.getElementById('btnStart');
  const count = getAvailableQuestions().length;
  btn.disabled = count < 2;
  btn.textContent = 'Начать изучение выбранных';
  btn.title = count >= 2 ? 'Начать практику с выбранными символами' : 'Выберите минимум 2 символа';
}

function getAvailableQuestions() {
  const questions = [];
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 16; col++) {
      const cell = COLUMNS[row][col];
      if (!cell) continue;
      if (state.selected.has(`hira:${row}:${col}`)) questions.push({ hira: cell[0], kata: cell[1], roma: cell[2], syllabary: 'hira' });
      if (state.selected.has(`kata:${row}:${col}`)) questions.push({ hira: cell[0], kata: cell[1], roma: cell[2], syllabary: 'kata' });
    }
  }
  return questions;
}
function startPractice() {
  state.history = []; state.tracker = {};
  state.streak = 0; state.correct = 0; state.errors = 0;
  state.locked = false; state.hintVisible = false; state.undosLeft = 2;
  getAvailableQuestions().forEach(q => { state.tracker[`${q.syllabary}:${q.roma}`] = { streak: 0, best: 0 }; });
  showStage('practice');
  nextQuestion();
  renderProgressGrid();
  updateStats();
}
function finishPractice() {
  if (checkCompletion()) {
    showStage('complete');
    document.getElementById('completeSummary').textContent = `Все ${Object.keys(state.tracker).length} символов распознаны верно ${state.targetStreak} раза подряд. Ошибок: ${state.errors}.`;
  } else { showStage('pick'); buildGrid(); }
}
function nextQuestion() {
  const available = getAvailableQuestions();
  let pool = available;
  if (state.current) {
    const filtered = available.filter(q => !(q.roma === state.current.roma && q.syllabary === state.current.syllabary));
    if (filtered.length > 0) pool = filtered;
  }
  state.current = pool[Math.floor(Math.random() * pool.length)];
  const display = document.getElementById('kanaDisplay');
  display.textContent = state.current.syllabary === 'kata' ? state.current.kata : state.current.hira;
  display.classList.remove('error', 'success', 'question-enter');
  void display.offsetWidth;
  display.classList.add('question-enter');
  display.addEventListener('animationend', (event) => {
    if (event.animationName === 'questionEnter') {
      display.classList.remove('question-enter');
    }
  }, { once: true });
  const fake = document.getElementById('fakePlaceholder');
  fake.querySelector('.placeholder-text').textContent = 'romaji';
  fake.classList.remove('hint-on'); fake.classList.add('visible');
  const input = document.getElementById('answerInput');
  input.value = ''; input.classList.remove('error', 'success'); input.disabled = false;
  state.locked = false; state.hintVisible = false;
  renderHotbar();
  if (state.soundOnShow) speakKana(state.current.syllabary === 'kata' ? state.current.kata : state.current.hira);
}
function checkCompletion() { return Object.values(state.tracker).every(t => t.streak >= state.targetStreak); }

function handleInput(e) {
  if (state.locked) { e.target.value = ''; return; }
  let raw = e.target.value.toLowerCase();
  let converted = '';
  for (const ch of raw) converted += RU_TO_LAT[ch] || ch;
  converted = converted.replace(/\s/g, '');
  e.target.value = converted;
  const fake = document.getElementById('fakePlaceholder');
  if (converted.length > 0) {
    fake.classList.remove('visible');
    if (state.hintVisible) { state.hintVisible = false; fake.classList.remove('hint-on'); }
  } else {
    fake.classList.add('visible');
    fake.querySelector('.placeholder-text').textContent = 'romaji';
    fake.classList.remove('hint-on'); state.hintVisible = false;
  }
  if (!state.current.roma.startsWith(converted)) { handleIncorrectInput(); return; }
  e.target.classList.remove('error'); e.target.classList.add('success');
  if (converted === state.current.roma) handleCorrect();
}

function handleIncorrectInput() {
  state.locked = true;
  const input = document.getElementById('answerInput');
  input.classList.add('error'); input.classList.remove('success');
  document.getElementById('kanaDisplay').classList.add('error');
  const key = `${state.current.syllabary}:${state.current.roma}`;
  const snap = {
    key, trackerStreak: state.tracker[key].streak, globalStreak: state.streak,
    errScore: state.errorStats[key]?.errorScore || 0,
    cStreak: state.errorStats[key]?.correctStreak || 0,
    total: state.errorStats[key]?.total || 0,
  };
  if (!state.errorStats[key]) state.errorStats[key] = { errorScore: 0, correctStreak: 0, total: 0 };
  state.errorStats[key].errorScore++; state.errorStats[key].correctStreak = 0; state.errorStats[key].total++;
  saveErrorStats();
  addHistoryItem({
    key,
    char: state.current.syllabary === 'kata' ? state.current.kata : state.current.hira,
    correct: false,
    snap
  });
  state.errors++; state.streak = 0; state.tracker[key].streak = 0;
  updateStats(); renderHotbar(); renderProgressGrid(); updateUndoBtn();
  setTimeout(() => {
    input.value = ''; input.classList.remove('error');
    document.getElementById('kanaDisplay').classList.remove('error');
    state.locked = false;
    const fake = document.getElementById('fakePlaceholder');
    fake.classList.add('visible');
    fake.querySelector('.placeholder-text').textContent = 'romaji';
    updateUndoBtn();
  }, 600);
}

function undoError() {
  if (state.undosLeft <= 0 || state.locked) return;
  const last = state.history[state.history.length - 1];
  if (!last || last.correct) return;
  const s = last.snap;
  if (state.errorStats[s.key]) {
    state.errorStats[s.key].errorScore = s.errScore;
    state.errorStats[s.key].correctStreak = s.cStreak;
    state.errorStats[s.key].total = s.total;
  }
  state.tracker[s.key].streak = s.trackerStreak;
  state.streak = s.globalStreak;
  state.errors--; state.history.pop(); state.undosLeft--;
  saveErrorStats();
  updateStats(); renderHotbar(); renderProgressGrid(); updateUndoBtn();
  const input = document.getElementById('answerInput');
  input.value = ''; input.classList.remove('error', 'success');
  document.getElementById('kanaDisplay').classList.remove('error');
  state.locked = false;
  const fake = document.getElementById('fakePlaceholder');
  fake.classList.add('visible');
  fake.querySelector('.placeholder-text').textContent = 'romaji';
  fake.classList.remove('hint-on');
}

function updateUndoBtn() {
  const btn = document.getElementById('btnUndo');
  const cnt = document.getElementById('undoCount');
  cnt.textContent = `${state.undosLeft}/2`;
  const last = state.history[state.history.length - 1];
  btn.disabled = state.locked || state.undosLeft <= 0 || !last || last.correct;
}

function handleCorrect() {
  state.locked = true; state.correct++; state.streak++;
  const key = `${state.current.syllabary}:${state.current.roma}`;
  state.tracker[key].streak++;
  state.tracker[key].best = Math.max(state.tracker[key].best, state.tracker[key].streak);
  if (!state.errorStats[key]) state.errorStats[key] = { errorScore: 0, correctStreak: 0, total: 0 };
  state.errorStats[key].correctStreak++; state.errorStats[key].total++;
  if (state.errorStats[key].correctStreak >= 3 && state.errorStats[key].errorScore > 0) {
    state.errorStats[key].errorScore--; state.errorStats[key].correctStreak = 0;
  }
  saveErrorStats();
  addHistoryItem({
    key,
    char: state.current.syllabary === 'kata' ? state.current.kata : state.current.hira,
    correct: true
  });
  document.getElementById('kanaDisplay').classList.add('success');
  updateStats(); renderHotbar(); renderProgressGrid(); updateUndoBtn();
  if (checkCompletion()) {
    if (state.soundOnCorrect) speakKana(state.current.syllabary === 'kata' ? state.current.kata : state.current.hira);
    setTimeout(() => {
      showStage('complete');
      document.getElementById('completeSummary').textContent = `Все ${Object.keys(state.tracker).length} символов распознаны верно ${state.targetStreak} раза подряд. Ошибок: ${state.errors}.`;
    }, state.soundOnCorrect ? 700 : 400);
    return;
  }
  const delay = state.soundOnCorrect ? 500 : 250;
  if (state.soundOnCorrect) speakKana(state.current.syllabary === 'kata' ? state.current.kata : state.current.hira);
  setTimeout(nextQuestion, delay);
}

function showHint() {
  if (state.locked) return;
  const input = document.getElementById('answerInput');
  if (input.value.length > 0) return;
  const fake = document.getElementById('fakePlaceholder');
  fake.querySelector('.placeholder-text').textContent = state.current.roma;
  fake.classList.add('hint-on'); fake.classList.add('visible');
  state.hintVisible = true;
}

function updateStats() {
  document.getElementById('statCorrect').textContent = state.correct;
  document.getElementById('statErrors').textContent = state.errors;
  document.getElementById('statStreak').textContent = state.streak;
  const streakWrap = document.getElementById('streakWrap');
  if (state.streak === 0) streakWrap.classList.add('zero');
  else streakWrap.classList.remove('zero');
}
function renderHotbar() {
  const bar = document.getElementById('hotbar');
  const ITEM_WIDTH = 32;
  const GAP = 4;
  const MIN_SIDE_PADDING = 16;
  const availableWidth = bar.clientWidth;

  const maxItems = Math.max(
    0,
    Math.floor(
      (availableWidth - 2 * MIN_SIDE_PADDING + GAP) /
      (ITEM_WIDTH + GAP)
    )
  );

  const allItems = state.history.map(item => ({
    ...item,
    current: false
  }));

  if (state.current) {
    const currentKey = `${state.current.syllabary}:${state.current.roma}`;
    const currentChar = state.current.syllabary === 'kata'
      ? state.current.kata
      : state.current.hira;
    const lastItem = allItems[allItems.length - 1];
    const currentAlreadyAnswered = lastItem?.correct === true && lastItem.key === currentKey;

    if (!currentAlreadyAnswered) {
      allItems.push({
        key: currentKey,
        char: currentChar,
        correct: null,
        current: true
      });
    }
  }

  const visibleItems = maxItems > 0
    ? allItems.slice(-Math.min(maxItems, 35))
    : [];

  bar.innerHTML = '';

  visibleItems.forEach(item => {
    const el = document.createElement('div');
    el.className = 'hotbar-item jp ' +
      (item.current ? 'current' : item.correct ? 'correct' : 'incorrect');
    el.textContent = item.char;
    bar.appendChild(el);
  });

  const maxItemsWidth =
    maxItems * ITEM_WIDTH +
    Math.max(0, maxItems - 1) * GAP;

  const sidePadding = Math.max(
    MIN_SIDE_PADDING,
    (availableWidth - maxItemsWidth) / 2
  );

  bar.style.paddingLeft = `${sidePadding}px`;
  bar.style.paddingRight = `${sidePadding}px`;
}

function renderProgressGrid() {
  const grid = document.getElementById('progressGrid');
  grid.innerHTML = '';
  Object.entries(state.tracker).forEach(([key, t]) => {
    const [syllabary, roma] = key.split(':');
    let kana = '';
    for (const row of COLUMNS) {
      for (const cell of row) {
        if (cell && cell[2] === roma) { kana = syllabary === 'kata' ? cell[1] : cell[0]; break; }
      }
      if (kana) break;
    }
    const el = document.createElement('div');
    el.className = 'progress-item';
    const s = Math.min(t.streak, state.targetStreak);
    if (s >= 1) el.classList.add('streak-' + Math.min(s, 3));
    let pips = '';
    for (let i = 0; i < state.targetStreak; i++) pips += `<div class="pip ${i < t.streak ? 'filled' : ''}"></div>`;
    el.innerHTML = `<div class="kana jp">${kana}</div><div class="pips">${pips}</div>`;
    grid.appendChild(el);
  });
}
function openStatsModal() {
  const modal = document.getElementById('statsModal');
  const content = document.getElementById('statsContent');
  const entries = Object.entries(state.errorStats).filter(([_, v]) => v.total > 0 || v.errorScore > 0);
  if (entries.length === 0) { content.innerHTML = '<div class="stats-empty">Пока нет данных. Пройдите хотя бы одну сессию.</div>'; }
  else {
    entries.sort((a, b) => (b[1].errorScore / Math.max(b[1].total, 1)) - (a[1].errorScore / Math.max(a[1].total, 1)));
    let html = '<table class="stats-table"><thead><tr><th class="kana-col"></th><th>Алфавит</th><th>Слог</th><th>Ошибок</th><th>Всего</th><th>Точность</th></tr></thead><tbody>';
    entries.forEach(([key, data]) => {
      const [syllabary, roma] = key.split(':');
      const accuracy = data.total > 0 ? Math.round(((data.total - data.errorScore) / data.total) * 100) : 100;
      const rateClass = accuracy < 50 ? 'error-high' : accuracy < 75 ? 'error-med' : 'error-low';
      let kana = '';
      for (const row of COLUMNS) { for (const cell of row) { if (cell && cell[2] === roma) { kana = syllabary === 'kata' ? cell[1] : cell[0]; break; } } if (kana) break; }
      html += `<tr><td class="kana-col jp">${kana}</td><td>${syllabary === 'hira' ? 'хирагана' : 'катакана'}</td><td>${roma}</td><td>${data.errorScore}</td><td>${data.total}</td><td class="${rateClass}">${accuracy}%</td></tr>`;
    });
    html += '</tbody></table>'; content.innerHTML = html;
  }
  modal.classList.add('active');
}
function closeStatsModal() { document.getElementById('statsModal').classList.remove('active'); }

let confirmCallback = null;
function openConfirm(text, onConfirm) {
  document.getElementById('confirmText').textContent = text;
  confirmCallback = onConfirm;
  document.getElementById('confirmModal').classList.add('active');
}
