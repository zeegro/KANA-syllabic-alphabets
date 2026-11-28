const state = {
  selected: new Set(),
  stage: 'pick',
  current: null,
  history: [],
  tracker: {},
  streak: 0, correct: 0, errors: 0,
  targetStreak: 3,
  locked: false,
  hintVisible: false,
  soundOnShow: false,
  soundOnCorrect: false,
  volume: 1,
  errorStats: {},
  undosLeft: 2,
  theme: 'light',
  animateCellKey: null,
  animateCellState: null,
};

function mkEl(tag, cls) { const e = document.createElement(tag); e.className = cls; return e; }

function addHistoryItem(item) {
  state.history.push(item);
  const HISTORY_LIMIT = 35;
  if (state.history.length > HISTORY_LIMIT) {
    state.history.splice(0, state.history.length - HISTORY_LIMIT);
  }
}

function readStored(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

function loadSelected() {
  const saved = readStored('kana-selected-v4');
  if (Array.isArray(saved)) {
    const parsed = new Set(saved.filter(
      key => typeof key === 'string' && /^(hira|kata):\d+:\d+$/.test(key)
    ));

    const previousDefault = new Set();
    BASIC_COLS.forEach(col => {
      for (let row = 0; row < 5; row++) {
        if (COLUMNS[row][col]) {
          previousDefault.add(`hira:${row}:${col}`);
          previousDefault.add(`kata:${row}:${col}`);
        }
      }
    });
    const wasPreviousDefault = parsed.size === previousDefault.size &&
      [...parsed].every(key => previousDefault.has(key));

    if (parsed.size > 0 && !wasPreviousDefault) {
      state.selected = parsed;
      return;
    }
  }

  state.selected.clear();
  for (let row = 0; row < 5; row++) {
    if (COLUMNS[row][0]) {
      state.selected.add(`hira:${row}:0`);
      state.selected.add(`kata:${row}:0`);
    }
  }
  saveSelected();
}

function saveSelected() {
  try {
    localStorage.setItem('kana-selected-v4', JSON.stringify([...state.selected]));
  } catch (e) {}
}

function saveErrorStats() {
  try {
    localStorage.setItem('kana-error-stats-v3', JSON.stringify(state.errorStats));
  } catch (e) {}
}

function loadErrorStats() {
  const saved = readStored('kana-error-stats-v3');
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) {
    state.errorStats = {};
    return;
  }

  const valid = {};
  for (const [key, value] of Object.entries(saved)) {
    if (
      /^(hira|kata):[a-z]+$/.test(key) &&
      value && typeof value === 'object' &&
      Number.isFinite(value.errorScore) &&
      Number.isFinite(value.correctStreak) &&
      Number.isFinite(value.total)
    ) {
      valid[key] = {
        errorScore: Math.max(0, value.errorScore),
        correctStreak: Math.max(0, value.correctStreak),
        total: Math.max(0, value.total)
      };
    }
  }
  state.errorStats = valid;
}

function saveSoundPrefs() {
  try {
    localStorage.setItem('kana-sound-prefs', JSON.stringify({
      onShow: state.soundOnShow,
      onCorrect: state.soundOnCorrect,
      volume: state.volume
    }));
  } catch (e) {}
}

function loadSoundPrefs() {
  const prefs = readStored('kana-sound-prefs');
  if (!prefs || typeof prefs !== 'object' || Array.isArray(prefs)) return;

  state.soundOnShow = prefs.onShow === true;
  state.soundOnCorrect = prefs.onCorrect === true;
  state.volume = Number.isFinite(prefs.volume)
    ? Math.min(1, Math.max(0, prefs.volume))
    : 1;
}
function updateSoundToggles() {
  document.getElementById('soundOnShow').checked = state.soundOnShow;
  document.getElementById('soundOnCorrect').checked = state.soundOnCorrect;
}

function loadThemePreference() {
  let saved = null;
  try { saved = localStorage.getItem('kana-theme'); } catch (e) {}
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  state.theme = saved === 'dark' || saved === 'light'
    ? saved
    : (prefersDark ? 'dark' : 'light');
}

function saveThemePreference() {
  try { localStorage.setItem('kana-theme', state.theme); } catch (e) {}
}

function applyTheme() {
  document.documentElement.dataset.theme = state.theme;
  document.documentElement.style.backgroundColor = state.theme === 'dark' ? '#15140f' : '#f3ecdf';
  const themeMeta = document.getElementById('themeColorMeta');
  if (themeMeta) themeMeta.setAttribute('content', state.theme === 'dark' ? '#15140f' : '#f3ecdf');
  const button = document.getElementById('btnTheme');
  if (button) {
    const label = state.theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему';
    button.title = label;
    button.setAttribute('aria-label', label);
  }
}
