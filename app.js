function showStage(name) {
  state.stage = name;

  const stages = [
    ['pickStage', 'pick'],
    ['practiceStage', 'practice'],
    ['completeStage', 'complete']
  ];

  stages.forEach(([id, stageName]) => {
    const element = document.getElementById(id);
    const visible = name === stageName;
    element.style.display = visible ? 'block' : 'none';
    element.classList.remove('stage-enter');

    if (visible) {
      void element.offsetWidth;
      element.classList.add('stage-enter');
    }
  });

  const ps = document.getElementById('practiceStats');
  const bb = document.getElementById('btnBack');
  const bu = document.getElementById('btnUndo');
  if (name === 'practice') { ps.classList.add('active'); bb.style.display = 'inline-flex'; bu.style.display = 'inline-flex'; updateUndoBtn(); }
  else { ps.classList.remove('active'); bb.style.display = 'none'; bu.style.display = 'none'; }
}

function toggleFullscreen() {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
  else document.exitFullscreen().catch(() => {});
}
function init() {
  loadErrorStats(); loadSoundPrefs(); loadSelected(); loadThemePreference();
  applyTheme();
  buildGrid(); bindEvents(); updateSoundToggles();
  document.getElementById('volumeRange').value = state.volume * 100;
  document.getElementById('volVal').textContent = Math.round(state.volume * 100) + '%';
}
function bindEvents() {
  const headerControls = document.getElementById('headerControls');
  const mobileMenuButton = document.getElementById('btnMobileMenu');
  const headerMobileActions = document.querySelector('.header-mobile-actions');
  const undoButton = document.getElementById('btnUndo');
  const menuFooterActions = headerControls.querySelector('.menu-footer-actions');
  const githubLink = document.getElementById('btnGithub');
  const repositoryUrl = document.querySelector('meta[name="kana-repository-url"]')?.content.trim() || '';

  if (/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/?$/.test(repositoryUrl)) {
    githubLink.href = repositoryUrl;
    githubLink.removeAttribute('aria-disabled');
    githubLink.title = 'Открыть репозиторий на GitHub';
  } else {
    githubLink.removeAttribute('href');
    githubLink.setAttribute('aria-disabled', 'true');
  }

  function syncUndoButtonLocation() {
    const isPhoneLayout = window.matchMedia('(max-width: 760px)').matches;
    if (isPhoneLayout) {
      if (undoButton.parentElement !== headerControls) {
        headerControls.insertBefore(undoButton, menuFooterActions);
      }
    } else if (undoButton.parentElement !== headerMobileActions) {
      headerMobileActions.insertBefore(undoButton, mobileMenuButton);
    }
  }

  syncUndoButtonLocation();

  function closeMobileMenu() {
    headerControls.classList.remove('is-open');
    mobileMenuButton.setAttribute('aria-expanded', 'false');
    mobileMenuButton.setAttribute('aria-label', 'Открыть меню');
  }

  mobileMenuButton.addEventListener('click', () => {
    const isOpen = headerControls.classList.toggle('is-open');
    mobileMenuButton.setAttribute('aria-expanded', String(isOpen));
    mobileMenuButton.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
  });

  document.addEventListener('pointerdown', (event) => {
    if (!headerControls.contains(event.target) && !mobileMenuButton.contains(event.target)) {
      closeMobileMenu();
    }
  });

  headerControls.addEventListener('click', (event) => {
    if (event.target.closest('.sound-toggles-wrap')) return;
    if (event.target.closest('button, a')) closeMobileMenu();
  });

  window.addEventListener('resize', () => {
    closeMobileMenu();
    syncUndoButtonLocation();
  });

  document.getElementById('btnFaq').addEventListener('click', () => {
    closeMobileMenu();
    document.getElementById('faqModal').classList.add('active');
  });
  document.getElementById('btnCloseFaq').addEventListener('click', () => {
    document.getElementById('faqModal').classList.remove('active');
  });

  const wrap = document.getElementById('soundWrap');
  const slider = document.getElementById('volumeSlider');
  let hideTimer = null;
  let lastX = 0, lastY = 0;

  document.addEventListener('mousemove', (e) => { lastX = e.clientX; lastY = e.clientY; });

  function updateVolumeSliderPlacement() {
    slider.classList.remove('vertical');
    const rect = slider.getBoundingClientRect();
    const overflowsViewport = rect.left < 8 || rect.right > window.innerWidth - 8;
    slider.classList.toggle('vertical', window.innerWidth <= 600 || overflowsViewport);
  }

  function showSlider() {
    clearTimeout(hideTimer);
    updateVolumeSliderPlacement();
    slider.classList.add('visible');
  }
  function scheduleHide() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      const el = document.elementFromPoint(lastX, lastY);
      if (el && (wrap.contains(el) || slider.contains(el))) { scheduleHide(); return; }
      slider.classList.remove('visible');
    }, 1500);
  }
  wrap.addEventListener('mouseenter', showSlider);
  wrap.addEventListener('mouseleave', scheduleHide);
  slider.addEventListener('mouseenter', showSlider);
  slider.addEventListener('mouseleave', scheduleHide);
  wrap.addEventListener('click', (e) => {
    if (e.target.closest('.sound-toggle')) {
      updateVolumeSliderPlacement();
      slider.classList.add('visible'); clearTimeout(hideTimer);
      hideTimer = setTimeout(() => slider.classList.remove('visible'), 3000);
    }
  });

  document.getElementById('volumeRange').addEventListener('input', (e) => {
    state.volume = parseInt(e.target.value) / 100;
    document.getElementById('volVal').textContent = e.target.value + '%';
    saveSoundPrefs();
  });

  document.getElementById('btnStart').addEventListener('click', startPractice);
  document.getElementById('btnBack').addEventListener('click', () => openConfirm('Завершить текущую практику?', finishPractice));
  document.getElementById('btnUndo').addEventListener('click', undoError);
  document.getElementById('btnRestart').addEventListener('click', () => { showStage('pick'); buildGrid(); });
  document.getElementById('btnNextSet').addEventListener('click', () => {
    const cols = new Set(); state.selected.forEach(k => cols.add(parseInt(k.split(':')[2])));
    const max = Math.max(...cols);
    if (max < 15) {
      for (let row = 0; row < 5; row++) { if (COLUMNS[row][max + 1]) { state.selected.add(`hira:${row}:${max + 1}`); state.selected.add(`kata:${row}:${max + 1}`); } }
      saveSelected(); startPractice();
    } else { showStage('pick'); buildGrid(); }
  });

  document.getElementById('btnFullscreen').addEventListener('click', toggleFullscreen);
  document.getElementById('btnKeyboard').addEventListener('click', (e) => {
    const keyboard = document.getElementById('kbWrap');
    const isHidden = keyboard.classList.toggle('hidden');
    e.currentTarget.classList.toggle('is-active', !isHidden);
    e.currentTarget.setAttribute('aria-expanded', String(!isHidden));
  });

  document.getElementById('btnTheme').addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme();
    saveThemePreference();
  });

  const systemTheme = window.matchMedia?.('(prefers-color-scheme: dark)');
  if (systemTheme) {
    systemTheme.addEventListener?.('change', (event) => {
      let savedTheme = null;
      try { savedTheme = localStorage.getItem('kana-theme'); } catch (e) {}
      if (savedTheme !== 'dark' && savedTheme !== 'light') {
        state.theme = event.matches ? 'dark' : 'light';
        applyTheme();
      }
    });
  }

  window.addEventListener('resize', () => {
    if (slider.classList.contains('visible')) updateVolumeSliderPlacement();
  });

  document.getElementById('btnStats').addEventListener('click', openStatsModal);
  document.getElementById('btnCloseStats').addEventListener('click', closeStatsModal);
  document.getElementById('btnCloseStats2').addEventListener('click', closeStatsModal);
  document.getElementById('btnResetStats').addEventListener('click', () => openConfirm('Сбросить всю статистику ошибок?', () => { state.errorStats = {}; saveErrorStats(); closeStatsModal(); buildGrid(); }));

  document.getElementById('soundOnShow').addEventListener('change', (e) => {
    state.soundOnShow = e.target.checked;
    if (state.soundOnShow) state.soundOnCorrect = false;
    updateSoundToggles();
    saveSoundPrefs();
  });
  document.getElementById('soundOnCorrect').addEventListener('change', (e) => {
    state.soundOnCorrect = e.target.checked;
    if (state.soundOnCorrect) state.soundOnShow = false;
    updateSoundToggles();
    saveSoundPrefs();
  });

  document.getElementById('virtualKeyboard').addEventListener('click', (e) => {
    const key = e.target.closest('.key');
    if (!key || state.locked) return;
    const kv = key.dataset.key;
    const input = document.getElementById('answerInput');
    if (kv === 'space') { showHint(); }
    else { input.value += kv; input.dispatchEvent(new Event('input', { bubbles: true })); }
  });

  document.addEventListener('keydown', (e) => {
    if (document.querySelector('.modal-overlay.active')) return;
    if (state.stage === 'practice') {
      const input = document.getElementById('answerInput');
      if ((e.key === ' ' || e.code === 'Space') && document.activeElement !== input) { e.preventDefault(); showHint(); return; }
      if (/^[a-zA-Zа-яА-ЯёЁ]$/.test(e.key) && document.activeElement !== input) {
        e.preventDefault(); input.value += RU_TO_LAT[e.key.toLowerCase()] || e.key.toLowerCase(); input.dispatchEvent(new Event('input', { bubbles: true }));
      }
      if (e.key === 'Backspace' && document.activeElement !== input) { e.preventDefault(); input.value = input.value.slice(0, -1); input.dispatchEvent(new Event('input', { bubbles: true })); }
    }
  });

  const hotbar = document.getElementById('hotbar');
  if (typeof ResizeObserver !== 'undefined') {
    let lastHotbarWidth = hotbar.clientWidth;
    const hotbarObserver = new ResizeObserver(() => {
      const width = hotbar.clientWidth;
      if (width === lastHotbarWidth) return;
      lastHotbarWidth = width;
      if (state.stage === 'practice') renderHotbar();
    });
    hotbarObserver.observe(hotbar);
  } else {
    window.addEventListener('resize', () => {
      if (state.stage === 'practice') renderHotbar();
    });
  }

  const input = document.getElementById('answerInput');
  input.addEventListener('input', handleInput);
  input.addEventListener('keydown', (e) => { if (e.key === ' ' || e.code === 'Space') { e.preventDefault(); showHint(); } });

  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.classList.remove('active'); });
  });
}

document.getElementById('btnConfirmYes').addEventListener('click', () => {
  document.getElementById('confirmModal').classList.remove('active');
  if (confirmCallback) confirmCallback(); confirmCallback = null;
});
document.getElementById('btnConfirmNo').addEventListener('click', () => {
  document.getElementById('confirmModal').classList.remove('active'); confirmCallback = null;
});

init();