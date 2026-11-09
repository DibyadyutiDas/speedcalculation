/**
 * SpeedBanker Application Controller
 * Handles user interactions, timer loops, drill sessions, mock simulator, and UI rendering.
 */

document.addEventListener('DOMContentLoaded', () => {
  // ==========================================
  // 1. STATE & REFERENCES
  // ==========================================
  const state = {
    currentTab: 'shortcuts',
    theme: localStorage.getItem('speedbanker_theme') || 'light',

    // Arena State
    arenaActive: false,
    arenaTimer: null,
    arenaTimeLeft: 60,
    arenaTotalTime: 60,
    currentQuestion: null,
    questionStartTime: 0,
    totalSolved: 0,
    totalCorrect: 0,
    currentStreak: 0,
    maxStreak: 0,
    mistakes: [],
    mode: 'time-60',
    targetCategory: 'multiplication',
    difficulty: 'po',

    // Flash Addition State
    flashActive: false,
    flashNumbers: [],
    flashIndex: 0,
    flashInterval: null,
    flashTimeoutOff: null,
    flashTimeoutNext: null,
    flashSpeed: 800,
    flashCorrectSum: 0,

    // Exam Mock State
    examType: 'rrb_po', // 'rrb_po' (40 Qs, 22 mins, composite) or 'sbi_po' (15 Qs, 10 mins)
    examActive: false,
    examTimer: null,
    examTimeLeft: 1320, // 22 minutes (1320s) for 40-Q RRB PO simulator
    examTotalTime: 1320,
    examQuestions: [],
    examCurrentIndex: 0,
    examAnswers: {}, // index -> { selectedOpt, status: 'answered' | 'marked' | 'unanswered' }
    examCurrentSection: 'quant', // 'quant' or 'reasoning'
    quantTimeSec: 0,
    reasoningTimeSec: 0,

    // Reasoning State
    reasoningTopic: 'all',
    reasoningLevel: 'all', // 'all', 'easy', 'moderate', 'hard'
    reasoningMode: 'drill', // 'drill' or 'rules'
    reasoningCurrentQ: null,
    reasoningStartTime: 0,
    reasoningTimerInterval: null,
    reasoningSolved: 0,
    reasoningCorrect: 0,
    reasoningStreak: 0,
    reasoningMaxStreak: 0,
    reasoningTotalTimeSec: 0,
    reasoningAnswered: false,
    reasoningSessionHistory: [], // records questions in active drill session
  };

  // DOM Elements
  const dom = {
    // Nav & Controls
    navTabs: document.querySelectorAll('.nav-tab'),
    tabPanes: document.querySelectorAll('.tab-pane'),
    themeToggleBtn: document.getElementById('theme-toggle-btn'),
    hotkeysBtn: document.getElementById('hotkeys-btn'),
    hotkeysModal: document.getElementById('hotkeys-modal'),
    modalCloseBtn: document.getElementById('modal-close-btn'),
    toastContainer: document.getElementById('toast-container'),

    // Arena DOM
    moduleSelect: document.getElementById('module-select'),
    difficultySelect: document.getElementById('difficulty-select'),
    modeSelect: document.getElementById('mode-select'),
    startArenaBtn: document.getElementById('start-arena-btn'),
    resetArenaBtn: document.getElementById('reset-arena-btn'),
    arenaSplash: document.getElementById('arena-splash'),
    splashStartBtn: document.getElementById('splash-start-btn'),
    presetChips: document.querySelectorAll('.preset-chip'),
    questionCard: document.getElementById('question-card'),
    sessionSummaryCard: document.getElementById('session-summary-card'),

    // Arena HUD
    hudTimer: document.getElementById('hud-timer'),
    timerBarFill: document.getElementById('timer-bar-fill'),
    hudSolved: document.getElementById('hud-solved'),
    hudTargetDenom: document.getElementById('hud-target-denom'),
    hudCpm: document.getElementById('hud-cpm'),
    hudAcc: document.getElementById('hud-acc'),
    hudStreak: document.getElementById('hud-streak'),

    // Question Card
    qCategoryTag: document.getElementById('q-category-tag'),
    qDifficultyTag: document.getElementById('q-difficulty-tag'),
    qHintBtn: document.getElementById('q-hint-btn'),
    shortcutTipBox: document.getElementById('shortcut-tip-box'),
    shortcutTipContent: document.getElementById('shortcut-tip-content'),
    tipCloseBtn: document.getElementById('tip-close-btn'),
    qExpression: document.getElementById('q-expression'),
    answerInputWrapper: document.getElementById('answer-input-wrapper'),
    answerInput: document.getElementById('answer-input'),
    submitAnswerBtn: document.getElementById('submit-answer-btn'),
    mcqOptionsGrid: document.getElementById('mcq-options-grid'),
    feedbackBanner: document.getElementById('feedback-banner'),
    virtualKeypad: document.getElementById('virtual-keypad'),

    // Summary Card
    summaryGradeBadge: document.getElementById('summary-grade-badge'),
    summarySubtitle: document.getElementById('summary-subtitle'),
    sumCpm: document.getElementById('sum-cpm'),
    sumAcc: document.getElementById('sum-acc'),
    sumTimeAvg: document.getElementById('sum-time-avg'),
    sumMaxStreak: document.getElementById('sum-max-streak'),
    benchmarkFill: document.getElementById('benchmark-fill'),
    benchmarkFeedback: document.getElementById('benchmark-feedback'),
    mistakeCount: document.getElementById('mistake-count'),
    mistakesList: document.getElementById('mistakes-list'),
    summaryRetryBtn: document.getElementById('summary-retry-btn'),
    summaryReviewTricksBtn: document.getElementById('summary-review-tricks-btn'),

    // Flash DOM
    flashRowsSelect: document.getElementById('flash-rows-select'),
    flashDigitsSelect: document.getElementById('flash-digits-select'),
    flashSpeedSelect: document.getElementById('flash-speed-select'),
    flashDupSelect: document.getElementById('flash-dup-select'),
    startFlashBtn: document.getElementById('start-flash-btn'),
    flashDisplayBox: document.getElementById('flash-display-box'),
    flashCountIndicator: document.getElementById('flash-count-indicator'),
    flashNumber: document.getElementById('flash-number'),
    flashProgressDots: document.getElementById('flash-progress-dots'),
    flashInputBox: document.getElementById('flash-input-box'),
    flashAnswerInput: document.getElementById('flash-answer-input'),
    flashSubmitBtn: document.getElementById('flash-submit-btn'),
    flashSolutionBreakdown: document.getElementById('flash-solution-breakdown'),

    // Exam Mock DOM
    examWelcome: document.getElementById('exam-welcome'),
    startExamBtn: document.getElementById('start-exam-btn'),
    examInterface: document.getElementById('exam-interface'),
    examClock: document.getElementById('exam-clock'),
    examSubmitFinalBtn: document.getElementById('exam-submit-final-btn'),
    examQNum: document.getElementById('exam-q-num'),
    examQContent: document.getElementById('exam-q-content'),
    examOptionsContainer: document.getElementById('exam-options-container'),
    examPaletteGrid: document.getElementById('exam-palette-grid'),
    examSaveNextBtn: document.getElementById('exam-save-next-btn'),
    examPrevBtn: document.getElementById('exam-prev-btn'),
    examMarkBtn: document.getElementById('exam-mark-btn'),
    examClearBtn: document.getElementById('exam-clear-btn'),
    examResultReport: document.getElementById('exam-result-report'),
    examSectionNav: document.getElementById('exam-section-nav'),
    examSecQuantBtn: document.getElementById('exam-sec-quant-btn'),
    examSecReasoningBtn: document.getElementById('exam-sec-reasoning-btn'),
    modeRrbPoBtn: document.getElementById('mode-rrb-po-btn'),
    modeSbiPoBtn: document.getElementById('mode-sbi-po-btn'),
    examWelcomeDetails: document.getElementById('exam-welcome-details'),
    examMainTitle: document.getElementById('exam-main-title'),
    examSubTitle: document.getElementById('exam-sub-title'),
    examLogoIcon: document.getElementById('exam-logo-icon'),

    // Shortcuts & Charts & Analytics DOM
    shortcutsGrid: document.getElementById('shortcuts-grid'),
    chartTabBtns: document.querySelectorAll('.chart-tab-btn'),
    chartContentArea: document.getElementById('chart-content-area'),
    exportStatsBtn: document.getElementById('export-stats-btn'),
    clearStatsBtn: document.getElementById('clear-stats-btn'),

    // Reasoning DOM
    reasoningModeDrillBtn: document.getElementById('reasoning-mode-drill-btn'),
    reasoningModeVennBtn: document.getElementById('reasoning-mode-venn-btn'),
    reasoningModeRulesBtn: document.getElementById('reasoning-mode-rules-btn'),
    reasoningDrillView: document.getElementById('reasoning-drill-view'),
    reasoningVennView: document.getElementById('reasoning-venn-view'),
    reasoningRulesView: document.getElementById('reasoning-rules-view'),
    reasoningTopicChips: document.querySelectorAll('.reasoning-chip'),
    reasoningLevelChips: document.querySelectorAll('.reasoning-level-chip'),
    reasoningHudSolved: document.getElementById('reasoning-hud-solved'),
    reasoningHudAcc: document.getElementById('reasoning-hud-acc'),
    reasoningHudStreak: document.getElementById('reasoning-hud-streak'),
    reasoningHudPace: document.getElementById('reasoning-hud-pace'),
    reasoningFinishSessionBtn: document.getElementById('reasoning-finish-session-btn'),
    reasoningNextBtn: document.getElementById('reasoning-next-btn'),
    rqCategoryTag: document.getElementById('rq-category-tag'),
    rqSubTag: document.getElementById('rq-sub-tag'),
    rqTimer: document.getElementById('rq-timer'),
    rqStatementText: document.getElementById('rq-statement-text'),
    rqConclusionsCard: document.getElementById('rq-conclusions-card'),
    rqConclusionsList: document.getElementById('rq-conclusions-list'),
    rqOptionsGrid: document.getElementById('rq-options-grid'),
    rqExplanationCard: document.getElementById('rq-explanation-card'),
    rqExpHeader: document.getElementById('rq-exp-header'),
    rqExpStatusIcon: document.getElementById('rq-exp-status-icon'),
    rqExpStatusText: document.getElementById('rq-exp-status-text'),
    rqExpContent: document.getElementById('rq-exp-content'),
    reasoningRulesGrid: document.getElementById('reasoning-rules-grid')
  };

  // ==========================================
  // 2. THEME & AUDIO SETUP
  // ==========================================
  function applyTheme(theme) {
    if (theme === 'light') {
      document.body.classList.remove('theme-dark');
      document.body.classList.add('theme-light');
      dom.themeToggleBtn.textContent = '🌙';
    } else {
      document.body.classList.remove('theme-light');
      document.body.classList.add('theme-dark');
      dom.themeToggleBtn.textContent = '☀️';
    }
    localStorage.setItem('speedbanker_theme', theme);
    state.theme = theme;
  }

  applyTheme(state.theme);

  dom.themeToggleBtn.addEventListener('click', () => {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
  });


  // Toast Helper
  function showToast(msg) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = msg;
    dom.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 300);
    }, 2200);
  }

  // ==========================================
  // 3. TAB NAVIGATION
  // ==========================================
  function switchTab(tabId) {
    dom.navTabs.forEach(t => {
      const isActive = t.dataset.tab === tabId;
      t.classList.toggle('active', isActive);
      t.setAttribute('aria-selected', isActive ? 'true' : 'false');
      if (isActive) {
        const navContainer = t.closest('.nav-tabs') || t.parentElement;
        if (navContainer && navContainer.scrollWidth > navContainer.clientWidth) {
          const targetScrollLeft = t.offsetLeft - (navContainer.clientWidth / 2) + (t.offsetWidth / 2);
          navContainer.scrollTo({ left: targetScrollLeft, behavior: 'smooth' });
        }
      }
    });
    dom.tabPanes.forEach(p => p.classList.toggle('active', p.id === `tab-${tabId}`));
    
    // If switching away from active flash drill, gracefully stop it
    if (state.currentTab === 'flash' && tabId !== 'flash' && state.flashActive) {
      clearFlashTimers();
      state.flashActive = false;
      if (dom.startFlashBtn) dom.startFlashBtn.disabled = false;
      if (dom.flashNumber) dom.flashNumber.textContent = 'READY?';
      if (dom.flashCountIndicator) dom.flashCountIndicator.textContent = 'Ready';
      if (dom.flashDisplayBox) dom.flashDisplayBox.classList.remove('flashing', 'flash-repeat', 'flash-blank');
    }

    // If switching away from reasoning tab, auto-save any answered questions
    if (state.currentTab === 'reasoning' && tabId !== 'reasoning') {
      if (state.reasoningSessionHistory && state.reasoningSessionHistory.length >= 1) {
        saveReasoningSession(false);
      }
    }

    state.currentTab = tabId;

    // Reset window scroll to top and left on tab switch
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });

    if (tabId === 'analytics') {
      window.analyticsManager.renderDashboard();
    } else if (tabId === 'shortcuts') {
      renderShortcutsTab();
    } else if (tabId === 'tables') {
      renderChartsTab('fraction-pct');
    } else if (tabId === 'reasoning') {
      if (!state.reasoningCurrentQ) {
        loadNextReasoningQuestion();
      }
      renderReasoningRules();
    }
  }

  window.switchTab = switchTab;

  dom.navTabs.forEach(tab => {
    tab.addEventListener('click', () => switchTab(tab.dataset.tab));
  });

  // Enable mouse wheel horizontal scrolling on the navigation tabs bar
  const navTabsEl = document.querySelector('.nav-tabs');
  if (navTabsEl) {
    navTabsEl.addEventListener('wheel', (e) => {
      if (e.deltaY !== 0 && navTabsEl.scrollWidth > navTabsEl.clientWidth) {
        e.preventDefault();
        navTabsEl.scrollLeft += e.deltaY;
      }
    }, { passive: false });
  }

  // Modal handlers
  dom.hotkeysBtn.addEventListener('click', () => { dom.hotkeysModal.style.display = 'flex'; });
  dom.modalCloseBtn.addEventListener('click', () => { dom.hotkeysModal.style.display = 'none'; });
  window.addEventListener('click', (e) => {
    if (e.target === dom.hotkeysModal) dom.hotkeysModal.style.display = 'none';
  });

  // ==========================================
  // PREFERENCES PERSISTENCE MANAGER
  // ==========================================
  const SETTINGS_KEY = 'speedbanker_user_preferences_v1';

  function loadSavedPreferences() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {
      console.warn('Could not load user preferences:', e);
    }
    return {
      difficulty: 'po',
      module: 'multiplication',
      mode: 'time-60',
      flashRows: '6',
      flashDigits: '2',
      flashSpeed: '800',
      flashDup: 'no-dup'
    };
  }

  function savePreference(key, value) {
    try {
      const current = loadSavedPreferences();
      current[key] = value;
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(current));
      flashSavedIndicator();
    } catch (e) {
      console.warn('Could not save user preference:', e);
    }
  }

  function flashSavedIndicator() {
    const ind = document.getElementById('level-saved-indicator');
    if (!ind) return;
    ind.style.transform = 'scale(1.08)';
    ind.style.borderColor = 'rgba(30, 142, 62, 0.6)';
    setTimeout(() => {
      ind.style.transform = 'scale(1)';
      ind.style.borderColor = '';
    }, 400);
  }

  // Modern Config Studio Interactive Controllers
  const diffSegmentedBtns = document.querySelectorAll('#difficulty-segmented .segmented-btn');
  const diffBadgeIndicator = document.getElementById('diff-badge-indicator');
  const modeChipBtns = document.querySelectorAll('#mode-chips .mode-chip-btn');
  const modeBadgeIndicator = document.getElementById('mode-badge-indicator');
  const categoryBadgeHint = document.getElementById('category-badge-hint');

  function updateCategoryBadge() {
    if (!dom.moduleSelect || !categoryBadgeHint) return;
    const selectedOpt = dom.moduleSelect.options[dom.moduleSelect.selectedIndex];
    const optGroup = selectedOpt?.parentElement?.label || 'Bank Exam';
    if (optGroup.includes('Foundations')) categoryBadgeHint.textContent = 'Foundations';
    else if (optGroup.includes('Powers')) categoryBadgeHint.textContent = 'Powers & Roots';
    else categoryBadgeHint.textContent = 'Real Exam Drill';
  }

  function syncDifficultyUI(val, shouldSave = true) {
    if (dom.difficultySelect) dom.difficultySelect.value = val;
    diffSegmentedBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.value === val);
    });
    if (diffBadgeIndicator) {
      if (val === 'clerk') diffBadgeIndicator.textContent = 'Clerk Prelims Level';
      else if (val === 'po') diffBadgeIndicator.textContent = 'PO Prelims Level';
      else if (val === 'mains') diffBadgeIndicator.textContent = 'Mains & RBI Level';
    }
    if (shouldSave) {
      savePreference('difficulty', val);
    }
  }

  function syncModeUI(val, shouldSave = true) {
    if (dom.modeSelect) dom.modeSelect.value = val;
    modeChipBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.value === val);
    });
    if (modeBadgeIndicator) {
      const modeTitles = {
        'time-60': '60s Sprint',
        'time-120': '2m Blitz',
        'time-300': '5m Marathon',
        'streak': '1-Life Sudden Death',
        'target-25': '25 Questions Target',
        'zen': 'Zen (No Timer)'
      };
      modeBadgeIndicator.textContent = modeTitles[val] || 'Sprint';
    }
    if (shouldSave) {
      savePreference('mode', val);
    }
  }

  diffSegmentedBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      syncDifficultyUI(btn.dataset.value, true);
      window.soundEngine.playTick();
    });
  });

  modeChipBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      syncModeUI(btn.dataset.value, true);
      window.soundEngine.playTick();
    });
  });

  if (dom.moduleSelect) {
    dom.moduleSelect.addEventListener('change', () => {
      updateCategoryBadge();
      savePreference('module', dom.moduleSelect.value);
    });
  }

  if (dom.flashRowsSelect) {
    dom.flashRowsSelect.addEventListener('change', () => {
      savePreference('flashRows', dom.flashRowsSelect.value);
    });
  }
  if (dom.flashDigitsSelect) {
    dom.flashDigitsSelect.addEventListener('change', () => {
      savePreference('flashDigits', dom.flashDigitsSelect.value);
    });
  }
  if (dom.flashSpeedSelect) {
    dom.flashSpeedSelect.addEventListener('change', () => {
      savePreference('flashSpeed', dom.flashSpeedSelect.value);
    });
  }
  if (dom.flashDupSelect) {
    dom.flashDupSelect.addEventListener('change', () => {
      savePreference('flashDup', dom.flashDupSelect.value);
    });
  }

  // Preset Chips
  dom.presetChips.forEach(chip => {
    chip.addEventListener('click', () => {
      dom.moduleSelect.value = chip.dataset.module;
      updateCategoryBadge();
      syncDifficultyUI(chip.dataset.diff, true);
      savePreference('module', chip.dataset.module);
      startArena();
    });
  });

  // Restore saved preferences on startup
  const savedUserPrefs = loadSavedPreferences();
  if (savedUserPrefs.difficulty) {
    syncDifficultyUI(savedUserPrefs.difficulty, false);
  }
  if (savedUserPrefs.module && dom.moduleSelect) {
    dom.moduleSelect.value = savedUserPrefs.module;
    updateCategoryBadge();
  }
  if (savedUserPrefs.mode) {
    syncModeUI(savedUserPrefs.mode, false);
  }
  if (savedUserPrefs.flashRows && dom.flashRowsSelect) {
    dom.flashRowsSelect.value = savedUserPrefs.flashRows;
  }
  if (savedUserPrefs.flashDigits && dom.flashDigitsSelect) {
    dom.flashDigitsSelect.value = savedUserPrefs.flashDigits;
  }
  if (savedUserPrefs.flashSpeed && dom.flashSpeedSelect) {
    dom.flashSpeedSelect.value = savedUserPrefs.flashSpeed;
  }
  if (savedUserPrefs.flashDup && dom.flashDupSelect) {
    dom.flashDupSelect.value = savedUserPrefs.flashDup;
  }

  // ==========================================
  // 4. SPEED ARENA LOGIC
  // ==========================================
  function startArena() {
    state.arenaActive = true;
    state.totalSolved = 0;
    state.totalCorrect = 0;
    state.currentStreak = 0;
    state.maxStreak = 0;
    state.mistakes = [];
    state.questionTimes = [];

    state.targetCategory = dom.moduleSelect.value;
    state.difficulty = dom.difficultySelect.value;
    state.mode = dom.modeSelect.value;

    // Reset HUD
    dom.hudSolved.textContent = '0';
    dom.hudCpm.textContent = '0';
    dom.hudAcc.textContent = '100';
    dom.hudStreak.textContent = '0';

    // Parse Mode Timer
    if (state.mode.startsWith('time-')) {
      const seconds = parseInt(state.mode.replace('time-', ''));
      state.arenaTotalTime = seconds;
      state.arenaTimeLeft = seconds;
      dom.hudTargetDenom.textContent = '';
      dom.hudTimer.innerHTML = `${seconds}.0<span class="hud-unit">s</span>`;
    } else if (state.mode === 'target-25') {
      state.arenaTotalTime = 0;
      state.arenaTimeLeft = 0;
      dom.hudTargetDenom.textContent = ' / 25';
      dom.hudTimer.innerHTML = `0.0<span class="hud-unit">s</span>`;
    } else if (state.mode === 'streak') {
      state.arenaTotalTime = 0;
      state.arenaTimeLeft = 0;
      dom.hudTargetDenom.textContent = ' (1 Life)';
      dom.hudTimer.innerHTML = `0.0<span class="hud-unit">s</span>`;
    } else {
      // Zen
      state.arenaTotalTime = 0;
      state.arenaTimeLeft = 0;
      dom.hudTargetDenom.textContent = '';
      dom.hudTimer.innerHTML = `Zen<span class="hud-unit"></span>`;
    }

    // Toggle UI views
    dom.arenaSplash.style.display = 'none';
    dom.sessionSummaryCard.style.display = 'none';
    dom.questionCard.style.display = 'flex';
    dom.startArenaBtn.style.display = 'none';
    dom.resetArenaBtn.style.display = 'inline-flex';

    nextQuestion();
    startArenaTimer();
  }

  function startArenaTimer() {
    if (state.arenaTimer) clearInterval(state.arenaTimer);
    const startTimestamp = performance.now();

    state.arenaTimer = setInterval(() => {
      if (!state.arenaActive) return;

      if (state.mode.startsWith('time-')) {
        state.arenaTimeLeft = Math.max(0, state.arenaTimeLeft - 0.1);
        dom.hudTimer.innerHTML = `${state.arenaTimeLeft.toFixed(1)}<span class="hud-unit">s</span>`;
        const pct = (state.arenaTimeLeft / state.arenaTotalTime) * 100;
        dom.timerBarFill.style.width = `${pct}%`;

        if (state.arenaTimeLeft <= 5 && state.arenaTimeLeft > 0) {
          window.soundEngine.playTick();
        }

        if (state.arenaTimeLeft <= 0) {
          endArenaSession('time_up');
        }
      } else if (state.mode === 'target-25' || state.mode === 'streak') {
        // Count up
        const elapsed = (performance.now() - startTimestamp) / 1000;
        dom.hudTimer.innerHTML = `${elapsed.toFixed(1)}<span class="hud-unit">s</span>`;
      }

      // Update real-time CPM
      const totalElapsedMin = Math.max(0.05, (state.arenaTotalTime - state.arenaTimeLeft) / 60);
      const cpm = Math.round(state.totalCorrect / totalElapsedMin);
      dom.hudCpm.textContent = isFinite(cpm) ? cpm : 0;
    }, 100);
  }

  function nextQuestion() {
    dom.feedbackBanner.className = 'feedback-banner';
    dom.feedbackBanner.textContent = '';
    dom.shortcutTipBox.style.display = 'none';

    state.currentQuestion = window.mathEngine.generate(state.targetCategory, state.difficulty);
    state.questionStartTime = performance.now();

    dom.qCategoryTag.textContent = state.currentQuestion.category;
    dom.qDifficultyTag.textContent = `${state.currentQuestion.difficulty} Level`;
    dom.qExpression.textContent = state.currentQuestion.expression;

    // Hint content
    dom.shortcutTipContent.innerHTML = state.currentQuestion.hint || 'No specific shortcut available.';

    // Mode: MCQ or Input
    if (state.currentQuestion.type === 'mcq' && state.currentQuestion.options) {
      dom.answerInputWrapper.style.display = 'none';
      dom.mcqOptionsGrid.style.display = 'grid';
      dom.virtualKeypad.style.display = 'none';

      dom.mcqOptionsGrid.innerHTML = '';
      const letters = ['A', 'B', 'C', 'D', 'E'];
      state.currentQuestion.options.forEach((opt, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mcq-btn';
        btn.innerHTML = `<span class="opt-badge">${letters[idx]}</span> ${opt}`;
        btn.addEventListener('click', () => handleAnswerSubmission(opt, btn));
        dom.mcqOptionsGrid.appendChild(btn);
      });
    } else {
      dom.answerInputWrapper.style.display = 'flex';
      dom.mcqOptionsGrid.style.display = 'none';
      dom.virtualKeypad.style.display = 'grid';
      dom.answerInput.value = '';
      dom.answerInput.focus();
    }
  }

  function handleAnswerSubmission(userVal, mcqBtn = null) {
    if (!state.arenaActive || !state.currentQuestion) return;

    const q = state.currentQuestion;
    const cleanUser = userVal.toString().trim().toLowerCase().replace('%', '');
    const cleanTarget = q.answer.toString().trim().toLowerCase().replace('%', '');

    // Check alternate answers
    let isCorrect = cleanUser === cleanTarget;
    if (!isCorrect && q.altAnswers) {
      isCorrect = q.altAnswers.some(alt => alt.toLowerCase().replace('%', '') === cleanUser);
    }

    state.totalSolved++;
    const questionDuration = (performance.now() - state.questionStartTime) / 1000;
    if (!state.questionTimes) state.questionTimes = [];
    state.questionTimes.push(questionDuration);

    if (isCorrect) {
      state.totalCorrect++;
      state.currentStreak++;
      if (state.currentStreak > state.maxStreak) {
        state.maxStreak = state.currentStreak;
      }

      window.soundEngine.playCorrect();
      if (state.currentStreak % 5 === 0) {
        window.soundEngine.playStreak(state.currentStreak);
      }

      dom.feedbackBanner.className = 'feedback-banner show-correct';
      dom.feedbackBanner.textContent = `✓ Correct! (${questionDuration.toFixed(1)}s)`;

      if (mcqBtn) {
        mcqBtn.classList.add('correct-pulse');
      }
    } else {
      state.currentStreak = 0;
      window.soundEngine.playWrong();

      state.mistakes.push({
        expression: q.expression,
        userAnswer: userVal || 'Blank',
        correctAnswer: q.answer,
        hint: q.hint
      });

      dom.feedbackBanner.className = 'feedback-banner show-wrong';
      dom.feedbackBanner.textContent = `✗ Wrong! Correct answer: ${q.answer}`;

      if (mcqBtn) {
        mcqBtn.classList.add('wrong-pulse');
      }

      if (state.mode === 'streak') {
        setTimeout(() => endArenaSession('streak_failed'), 500);
        return;
      }
    }

    // Update HUD stats
    dom.hudSolved.textContent = state.totalSolved;
    const acc = Math.round((state.totalCorrect / state.totalSolved) * 100);
    dom.hudAcc.textContent = acc;
    dom.hudStreak.textContent = state.currentStreak;

    // Check target 25 completion
    if (state.mode === 'target-25' && state.totalSolved >= 25) {
      setTimeout(() => endArenaSession('target_reached'), 400);
      return;
    }

    // Advance to next question after quick visual feedback
    const delay = isCorrect ? 250 : 750;
    setTimeout(() => {
      if (state.arenaActive) nextQuestion();
    }, delay);
  }

  function endArenaSession(reason) {
    state.arenaActive = false;
    if (state.arenaTimer) clearInterval(state.arenaTimer);
    window.soundEngine.playFanfare();

    dom.questionCard.style.display = 'none';
    dom.sessionSummaryCard.style.display = 'flex';
    dom.startArenaBtn.style.display = 'inline-flex';
    dom.resetArenaBtn.style.display = 'none';

    // Compute Session Stats
    const sessionDuration = state.mode.startsWith('time-')
      ? (state.arenaTotalTime - state.arenaTimeLeft)
      : Math.max(1, state.totalSolved * 2.2);

    const cpm = Math.round((state.totalCorrect / Math.max(0.1, sessionDuration / 60)));
    const acc = Math.round((state.totalCorrect / Math.max(1, state.totalSolved)) * 100);
    const avgTime = (sessionDuration / Math.max(1, state.totalSolved)).toFixed(1);

    dom.sumCpm.textContent = cpm;
    dom.sumAcc.textContent = `${acc}%`;
    dom.sumTimeAvg.textContent = `${avgTime}s`;
    dom.sumMaxStreak.textContent = state.maxStreak;

    // Benchmark comparison
    const grade = window.analyticsManager.getGrade(cpm, acc);
    dom.summaryGradeBadge.textContent = grade;

    let fillWidth = Math.min(100, Math.max(10, (cpm / 55) * 100));
    dom.benchmarkFill.style.width = `${fillWidth}%`;

    if (cpm >= 45 && acc >= 88) {
      dom.benchmarkFeedback.textContent = '🔥 Outstanding! Your calculation speed is in the top 1% of SBI PO aspirants.';
      dom.benchmarkFeedback.style.color = 'var(--accent-green)';
    } else if (cpm >= 30 && acc >= 80) {
      dom.benchmarkFeedback.textContent = '⚡ Solid speed! You have cleared typical Bank PO prelims speed thresholds.';
      dom.benchmarkFeedback.style.color = 'var(--accent-cyan)';
    } else {
      dom.benchmarkFeedback.textContent = '💡 Keep training daily! Aim for 35+ CPM by learning the Vedic shortcuts in Tab 4.';
      dom.benchmarkFeedback.style.color = 'var(--accent-gold)';
    }

    // Populate Mistakes Notebook
    dom.mistakeCount.textContent = state.mistakes.length;
    if (state.mistakes.length === 0) {
      dom.mistakesList.innerHTML = '<div style="color: var(--accent-green); padding: 0.5rem 0;">🎉 Flawless round! Zero mistakes.</div>';
    } else {
      dom.mistakesList.innerHTML = state.mistakes.map(m => `
        <div class="mistake-item">
          <div>
            <div class="mistake-q">${m.expression}</div>
            <div style="font-size: 0.78rem; color: var(--text-muted); margin-top: 0.2rem;">💡 ${m.hint}</div>
          </div>
          <div class="mistake-answers">
            <span class="mistake-your">${m.userAnswer}</span>
            <span class="mistake-correct">${m.correctAnswer}</span>
          </div>
        </div>
      `).join('');
    }

    // Record in Analytics Manager with Score Diagnostics
    const fastestTime = (state.questionTimes && state.questionTimes.length > 0) ? Math.min(...state.questionTimes) : 1.0;
    const slowestTime = (state.questionTimes && state.questionTimes.length > 0) ? Math.max(...state.questionTimes) : 2.5;

    window.analyticsManager.recordSession({
      category: dom.moduleSelect.options[dom.moduleSelect.selectedIndex].text.split('(')[0].trim(),
      mode: dom.modeSelect.options[dom.modeSelect.selectedIndex].text.split(' ')[1] || 'Drill',
      difficulty: state.difficulty.toUpperCase(),
      total: state.totalSolved,
      correct: state.totalCorrect,
      durationSec: sessionDuration,
      cpm,
      maxStreak: state.maxStreak,
      mistakes: state.mistakes,
      fastestTime,
      slowestTime
    });
  }

  // Arena Listeners
  dom.startArenaBtn.addEventListener('click', startArena);
  dom.splashStartBtn.addEventListener('click', startArena);
  dom.resetArenaBtn.addEventListener('click', () => endArenaSession('user_stopped'));
  dom.summaryRetryBtn.addEventListener('click', startArena);
  dom.summaryReviewTricksBtn.addEventListener('click', () => switchTab('shortcuts'));

  // Hint Toggle
  dom.qHintBtn.addEventListener('click', () => {
    const isVisible = dom.shortcutTipBox.style.display !== 'none';
    dom.shortcutTipBox.style.display = isVisible ? 'none' : 'block';
  });
  dom.tipCloseBtn.addEventListener('click', () => {
    dom.shortcutTipBox.style.display = 'none';
  });

  // Submit Answer via Form
  dom.submitAnswerBtn.addEventListener('click', () => {
    handleAnswerSubmission(dom.answerInput.value);
  });

  // Virtual Keypad Click Handler
  dom.virtualKeypad.addEventListener('click', (e) => {
    const keyBtn = e.target.closest('.key-btn');
    if (!keyBtn) return;
    const key = keyBtn.dataset.key;

    if (key === 'enter') {
      handleAnswerSubmission(dom.answerInput.value);
    } else if (key === 'backspace') {
      dom.answerInput.value = dom.answerInput.value.slice(0, -1);
    } else if (key === 'clear') {
      dom.answerInput.value = '';
    } else {
      dom.answerInput.value += key;
    }
    dom.answerInput.focus();
  });

  // ==========================================
  // 5. FLASH CALCULATION (Mental Addition)
  // ==========================================
  function clearFlashTimers() {
    if (state.flashInterval) {
      clearInterval(state.flashInterval);
      state.flashInterval = null;
    }
    if (state.flashTimeoutOff) {
      clearTimeout(state.flashTimeoutOff);
      state.flashTimeoutOff = null;
    }
    if (state.flashTimeoutNext) {
      clearTimeout(state.flashTimeoutNext);
      state.flashTimeoutNext = null;
    }
  }

  function renderFlashDots(total) {
    if (!dom.flashProgressDots) return;
    dom.flashProgressDots.innerHTML = '';
    for (let i = 0; i < total; i++) {
      const dot = document.createElement('div');
      dot.className = 'flash-dot';
      dot.id = `flash-dot-${i}`;
      dom.flashProgressDots.appendChild(dot);
    }
  }

  function updateFlashDots(currentIndex, total) {
    for (let i = 0; i < total; i++) {
      const dot = document.getElementById(`flash-dot-${i}`);
      if (!dot) continue;
      if (i < currentIndex) {
        dot.className = 'flash-dot completed';
      } else if (i === currentIndex) {
        dot.className = 'flash-dot active';
      } else {
        dot.className = 'flash-dot';
      }
    }
  }

  function markFlashDotCompleted(index) {
    const dot = document.getElementById(`flash-dot-${index}`);
    if (dot) dot.className = 'flash-dot completed';
  }

  function startFlashCalculation() {
    clearFlashTimers();

    const rowCount = parseInt(dom.flashRowsSelect.value);
    const digits = parseInt(dom.flashDigitsSelect.value);
    state.flashSpeed = parseInt(dom.flashSpeedSelect.value);
    const allowDup = dom.flashDupSelect ? dom.flashDupSelect.value === 'allow-dup' : false;

    // Generate random numbers ensuring no consecutive duplicate unless explicitly allowed
    state.flashNumbers = [];
    const minVal = digits === 1 ? 1 : Math.pow(10, digits - 1);
    const maxVal = Math.pow(10, digits) - 1;

    for (let i = 0; i < rowCount; i++) {
      let num;
      let attempts = 0;
      do {
        num = window.mathEngine.randomInt(minVal, maxVal);
        attempts++;
      } while (
        !allowDup &&
        attempts < 50 &&
        maxVal > minVal &&
        state.flashNumbers.length > 0 &&
        num === state.flashNumbers[state.flashNumbers.length - 1]
      );
      state.flashNumbers.push(num);
    }
    state.flashCorrectSum = state.flashNumbers.reduce((a, b) => a + b, 0);

    state.flashActive = true;
    dom.flashInputBox.style.display = 'none';
    dom.startFlashBtn.disabled = true;
    if (dom.flashDisplayBox) {
      dom.flashDisplayBox.classList.remove('flashing', 'flash-repeat', 'flash-blank');
    }
    renderFlashDots(rowCount);
    dom.flashCountIndicator.textContent = 'Get ready!';
    dom.flashNumber.innerHTML = '<span class="flash-num-text">3...</span>';

    // Countdown 3, 2, 1
    let prepCount = 3;
    state.flashInterval = setInterval(() => {
      prepCount--;
      if (prepCount > 0) {
        dom.flashNumber.innerHTML = `<span class="flash-num-text">${prepCount}...</span>`;
        window.soundEngine.playTick();
      } else {
        clearInterval(state.flashInterval);
        state.flashInterval = null;
        dom.flashNumber.innerHTML = '<span class="flash-num-text">GO!</span>';
        state.flashTimeoutNext = setTimeout(runFlashSequence, 400);
      }
    }, 800);
  }

  function runFlashSequence() {
    clearFlashTimers();
    state.flashIndex = 0;
    const total = state.flashNumbers.length;
    const speed = state.flashSpeed;
    // Standard Flash Anzan timing: ~75% visible, ~25% blank separation gap
    const onDuration = Math.max(180, Math.round(speed * 0.75));
    const offDuration = Math.max(70, speed - onDuration);

    function showStep(index) {
      if (!state.flashActive) return;

      if (index >= total) {
        state.flashActive = false;
        clearFlashTimers();
        dom.flashCountIndicator.textContent = 'Sequence Finished';
        dom.flashNumber.innerHTML = '<span class="flash-num-text">?</span>';
        if (dom.flashDisplayBox) {
          dom.flashDisplayBox.classList.remove('flashing', 'flash-repeat', 'flash-blank');
        }
        dom.flashInputBox.style.display = 'flex';
        dom.flashAnswerInput.value = '';
        dom.flashSolutionBreakdown.innerHTML = '';
        dom.flashAnswerInput.focus();
        dom.startFlashBtn.disabled = false;
        return;
      }

      state.flashIndex = index;
      const currentNum = state.flashNumbers[index];
      const prevNum = index > 0 ? state.flashNumbers[index - 1] : null;
      const isRepeat = prevNum !== null && currentNum === prevNum;

      // Update progress dots
      updateFlashDots(index, total);

      // On phase: display number
      dom.flashCountIndicator.textContent = `Number ${index + 1} of ${total}`;
      if (dom.flashDisplayBox) {
        dom.flashDisplayBox.classList.remove('flash-blank');
        if (isRepeat) {
          dom.flashDisplayBox.classList.add('flash-repeat');
          dom.flashDisplayBox.classList.remove('flashing');
        } else {
          dom.flashDisplayBox.classList.add('flashing');
          dom.flashDisplayBox.classList.remove('flash-repeat');
        }
      }

      let html = '';
      if (isRepeat) {
        html = `
          <div class="flash-repeat-badge">⚡ SAME NUMBER (+${currentNum})</div>
          <div class="flash-num-text repeat">${currentNum}</div>
        `;
      } else {
        html = `<div class="flash-num-text">${currentNum}</div>`;
      }
      dom.flashNumber.innerHTML = html;
      dom.flashNumber.style.animation = 'none';
      void dom.flashNumber.offsetWidth; // Force reflow
      dom.flashNumber.style.animation = 'popIn 0.15s cubic-bezier(0.16, 1, 0.3, 1)';
      window.soundEngine.playTick();

      // Off phase timeout: crisp visual blank/clear before next number
      state.flashTimeoutOff = setTimeout(() => {
        if (!state.flashActive) return;

        if (dom.flashDisplayBox) {
          dom.flashDisplayBox.classList.remove('flashing', 'flash-repeat');
          dom.flashDisplayBox.classList.add('flash-blank');
        }
        dom.flashNumber.innerHTML = '<span class="flash-blank-dot">·</span>';
        markFlashDotCompleted(index);

        // Transition to next number
        state.flashTimeoutNext = setTimeout(() => {
          showStep(index + 1);
        }, offDuration);
      }, onDuration);
    }

    showStep(0);
  }

  dom.startFlashBtn.addEventListener('click', startFlashCalculation);

  if (dom.flashAnswerInput) {
    dom.flashAnswerInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        dom.flashSubmitBtn.click();
      }
    });
  }

  dom.flashSubmitBtn.addEventListener('click', () => {
    const userVal = parseInt(dom.flashAnswerInput.value);
    const correct = state.flashCorrectSum;

    if (userVal === correct) {
      window.soundEngine.playCorrect();
      dom.flashSolutionBreakdown.innerHTML = `
        <div style="color: var(--accent-green); font-weight: 700; font-size: 1.15rem;">✓ Brilliant! Correct Sum: ${correct}</div>
        <div style="margin-top: 0.5rem; color: var(--text-secondary);">Sequence: ${state.flashNumbers.join(' + ')} = ${correct}</div>
      `;
    } else {
      window.soundEngine.playWrong();
      dom.flashSolutionBreakdown.innerHTML = `
        <div style="color: var(--accent-red); font-weight: 700; font-size: 1.15rem;">✗ Not quite! Your answer: ${userVal || 0} | Correct Sum: ${correct}</div>
        <div style="margin-top: 0.5rem; color: var(--text-secondary);">Sequence: ${state.flashNumbers.join(' + ')} = ${correct}</div>
      `;
    }
  });

  // ==========================================
  // 6. BANK EXAM MOCK SIMULATOR (RRB PO & SBI PO)
  // ==========================================
  // Mode selection listeners
  if (dom.modeRrbPoBtn && dom.modeSbiPoBtn) {
    dom.modeRrbPoBtn.addEventListener('click', () => {
      state.examType = 'rrb_po';
      dom.modeRrbPoBtn.classList.add('active');
      dom.modeSbiPoBtn.classList.remove('active');
      if (dom.examMainTitle) dom.examMainTitle.textContent = 'RRB PO PRELIMS SPEED SIMULATOR';
      if (dom.examSubTitle) dom.examSubTitle.textContent = 'Quantitative Aptitude & Reasoning Speed Assessment';
      if (dom.examLogoIcon) dom.examLogoIcon.textContent = '🌾';
      if (dom.examClock) dom.examClock.textContent = '22:00';
      if (dom.examWelcomeDetails) {
        dom.examWelcomeDetails.innerHTML = `
          <h3>🌾 RRB PO (Officer Scale 1) Authentic Prelims Simulator</h3>
          <ul>
            <li><strong>Composite Time Flow</strong>: 40 questions total (20 Quant + 20 Reasoning) with real-time section switching.</li>
            <li><strong>Target High-Yield Quant</strong>: Quadratic Equations (x vs y), Wrong &amp; Missing Series, Approximations, BODMAS.</li>
            <li><strong>Target Speed Reasoning</strong>: Syllogisms ("Only a Few"), Inequalities (King-Queen), Directions, Family Trees, Order &amp; Ranking.</li>
            <li><strong>Marking Scheme</strong>: +1.0 for Correct, -0.25 for Incorrect. Benchmarked against real <strong>RRB PO State Cutoffs (54–62 / 80)</strong>.</li>
          </ul>
        `;
      }
    });

    dom.modeSbiPoBtn.addEventListener('click', () => {
      state.examType = 'sbi_po';
      dom.modeSbiPoBtn.classList.add('active');
      dom.modeRrbPoBtn.classList.remove('active');
      if (dom.examMainTitle) dom.examMainTitle.textContent = 'SBI / IBPS PO PRELIMS QUANT SPEED ROUND';
      if (dom.examSubTitle) dom.examSubTitle.textContent = 'Simplification, Approximation, Quadratics & Number Series';
      if (dom.examLogoIcon) dom.examLogoIcon.textContent = '🏛️';
      if (dom.examClock) dom.examClock.textContent = '10:00';
      if (dom.examWelcomeDetails) {
        dom.examWelcomeDetails.innerHTML = `
          <h3>🏛️ SBI / IBPS PO 15-Question Quant Speed Round</h3>
          <ul>
            <li><strong>Questions</strong>: 15 High-Yield Quantitative questions (Approximations, Simplifications, Quadratics, Series).</li>
            <li><strong>Time Limit</strong>: 10:00 Minutes strict sectional countdown.</li>
            <li><strong>Marking Scheme</strong>: +1.0 for Correct, -0.25 for Incorrect. Benchmarked against SBI PO Quant Prelims standard cutoff (8.5–10 marks).</li>
          </ul>
        `;
      }
    });
  }

  function startBankExam() {
    state.examActive = true;
    state.examAnswers = {};
    state.quantTimeSec = 0;
    state.reasoningTimeSec = 0;

    if (state.examType === 'rrb_po') {
      state.examTotalTime = 1320; // 22 minutes (1320 seconds)
      state.examTimeLeft = 1320;
      state.examCurrentIndex = 0;
      state.examCurrentSection = 'quant';

      // Generate 20 Quant questions
      const quantQs = [];
      for (let i = 0; i < 5; i++) quantQs.push(window.mathEngine.generate('quadratic', 'po')); // 5 Quadratics
      for (let i = 0; i < 5; i++) quantQs.push(window.mathEngine.generate('approximation', 'po')); // 5 Approximations
      for (let i = 0; i < 3; i++) quantQs.push(window.mathEngine.generate('wrong_series', 'po')); // 3 Wrong Series
      for (let i = 0; i < 3; i++) quantQs.push(window.mathEngine.generate('series', 'po')); // 3 Missing Series
      for (let i = 0; i < 4; i++) quantQs.push(window.mathEngine.generate('simplification', 'po')); // 4 Simplifications
      quantQs.forEach(q => q.section = 'quant');

      // Generate 20 Reasoning questions
      const reasoningQs = [];
      const topics = ['inequalities', 'syllogisms', 'puzzle_basics', 'direction', 'blood_relations', 'alphabet'];
      for (let i = 0; i < 20; i++) {
        const top = topics[i % topics.length];
        const rq = window.reasoningEngine.generateQuestion(top, 'moderate');
        // Map reasoning format into exam format
        reasoningQs.push({
          type: 'mcq',
          section: 'reasoning',
          category: rq.topicLabel || 'Reasoning',
          difficulty: 'PO',
          expression: rq.statement + (rq.conclusions && rq.conclusions.length ? '\n' + rq.conclusions.join('\n') : ''),
          answer: rq.correctAnswer,
          options: rq.options,
          hint: rq.explanation
        });
      }

      state.examQuestions = [...quantQs, ...reasoningQs];

      if (dom.examSectionNav) dom.examSectionNav.style.display = 'flex';
      setupSectionSwitchers();
    } else {
      // SBI PO 15 Quant questions
      state.examTotalTime = 600; // 10 minutes
      state.examTimeLeft = 600;
      state.examCurrentIndex = 0;
      state.examCurrentSection = 'quant';

      state.examQuestions = [];
      for (let i = 0; i < 4; i++) state.examQuestions.push(window.mathEngine.generate('simplification', 'po'));
      for (let i = 0; i < 4; i++) state.examQuestions.push(window.mathEngine.generate('approximation', 'po'));
      for (let i = 0; i < 4; i++) state.examQuestions.push(window.mathEngine.generate('quadratic', 'po'));
      for (let i = 0; i < 3; i++) state.examQuestions.push(window.mathEngine.generate('wrong_series', 'po'));
      state.examQuestions.forEach(q => q.section = 'quant');

      if (dom.examSectionNav) dom.examSectionNav.style.display = 'none';
    }

    // Ensure all questions have 5 options
    state.examQuestions.forEach(q => {
      if (!q.options || q.options.length === 0) {
        const correct = parseInt(q.answer) || 45;
        const diffs = [-8, -4, 0, 5, 12].sort(() => Math.random() - 0.5);
        let opts = diffs.map(d => (correct + d).toString());
        opts = Array.from(new Set(opts));
        while (opts.length < 5) opts.push((correct + opts.length * 3).toString());
        opts.sort((a, b) => parseInt(a) - parseInt(b));
        q.options = opts;
      }
    });

    dom.examWelcome.style.display = 'none';
    dom.examResultReport.style.display = 'none';
    dom.examInterface.style.display = 'grid';
    dom.examSubmitFinalBtn.style.display = 'inline-flex';

    buildExamPalette();
    loadExamQuestion(0);
    startExamTimer();
  }

  function setupSectionSwitchers() {
    if (!dom.examSecQuantBtn || !dom.examSecReasoningBtn) return;
    dom.examSecQuantBtn.addEventListener('click', () => {
      saveCurrentExamAnswer(state.examAnswers[state.examCurrentIndex]?.status || 'not-answered');
      state.examCurrentSection = 'quant';
      dom.examSecQuantBtn.classList.add('active');
      dom.examSecReasoningBtn.classList.remove('active');
      // Jump to first quant question
      loadExamQuestion(0);
    });

    dom.examSecReasoningBtn.addEventListener('click', () => {
      saveCurrentExamAnswer(state.examAnswers[state.examCurrentIndex]?.status || 'not-answered');
      state.examCurrentSection = 'reasoning';
      dom.examSecReasoningBtn.classList.add('active');
      dom.examSecQuantBtn.classList.remove('active');
      // Jump to first reasoning question (Index 20 in 40-Q mock)
      const firstReasoningIdx = state.examQuestions.findIndex(q => q.section === 'reasoning');
      if (firstReasoningIdx !== -1) {
        loadExamQuestion(firstReasoningIdx);
      }
    });
  }

  function startExamTimer() {
    if (state.examTimer) clearInterval(state.examTimer);

    state.examTimer = setInterval(() => {
      if (!state.examActive) return;

      state.examTimeLeft--;

      // Track section time allocation
      const currentQ = state.examQuestions[state.examCurrentIndex];
      if (currentQ && currentQ.section === 'reasoning') {
        state.reasoningTimeSec++;
      } else {
        state.quantTimeSec++;
      }

      const mins = Math.floor(state.examTimeLeft / 60);
      const secs = state.examTimeLeft % 60;
      dom.examClock.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

      if (state.examTimeLeft <= 60) {
        dom.examClock.style.color = 'var(--accent-red)';
      }

      if (state.examTimeLeft <= 0) {
        finishExam();
      }
    }, 1000);
  }

  function buildExamPalette() {
    dom.examPaletteGrid.innerHTML = '';
    state.examQuestions.forEach((q, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `pal-btn not-visited sec-${q.section || 'quant'}`;
      btn.textContent = idx + 1;
      btn.title = `Q${idx + 1}: ${q.category} (${q.section === 'reasoning' ? 'Reasoning' : 'Quant'})`;
      btn.addEventListener('click', () => {
        saveCurrentExamAnswer(state.examAnswers[state.examCurrentIndex]?.status || 'not-answered');
        loadExamQuestion(idx);
      });
      dom.examPaletteGrid.appendChild(btn);
    });
  }

  function updatePaletteStatus(index, status) {
    const btn = dom.examPaletteGrid.children[index];
    if (!btn) return;
    const q = state.examQuestions[index];
    btn.className = `pal-btn ${status} sec-${q?.section || 'quant'}`;
    if (index === state.examCurrentIndex) {
      btn.classList.add('current');
    }
  }

  function loadExamQuestion(index) {
    state.examCurrentIndex = index;
    const q = state.examQuestions[index];

    // Sync section button state if section changes
    if (state.examType === 'rrb_po' && dom.examSecQuantBtn && dom.examSecReasoningBtn) {
      if (q.section === 'reasoning') {
        dom.examSecReasoningBtn.classList.add('active');
        dom.examSecQuantBtn.classList.remove('active');
        state.examCurrentSection = 'reasoning';
      } else {
        dom.examSecQuantBtn.classList.add('active');
        dom.examSecReasoningBtn.classList.remove('active');
        state.examCurrentSection = 'quant';
      }
    }

    // Update Palette active indicator
    Array.from(dom.examPaletteGrid.children).forEach((b, i) => {
      b.classList.toggle('current', i === index);
    });

    const secLabel = q.section === 'reasoning' ? '🧠 REASONING SECTION' : '⚡ QUANTITATIVE APTITUDE';
    dom.examQNum.innerHTML = `<span style="color: ${q.section === 'reasoning' ? '#9c27b0' : 'var(--primary)'}; font-weight:700; margin-right: 0.5rem;">[${secLabel}]</span> Question No. ${index + 1} of ${state.examQuestions.length}`;
    dom.examQContent.textContent = q.expression;

    // Render Options
    dom.examOptionsContainer.innerHTML = '';
    const letters = ['A', 'B', 'C', 'D', 'E'];
    const currentSaved = state.examAnswers[index]?.selectedOpt;

    q.options.forEach((opt, optIdx) => {
      const row = document.createElement('label');
      row.className = `exam-opt-row ${currentSaved === opt ? 'selected' : ''}`;
      row.innerHTML = `
        <input type="radio" name="exam-opt" class="exam-opt-radio" value="${opt}" ${currentSaved === opt ? 'checked' : ''}>
        <span class="exam-opt-label"><strong>(${letters[optIdx]})</strong> ${opt}</span>
      `;
      row.addEventListener('click', () => {
        document.querySelectorAll('.exam-opt-row').forEach(r => r.classList.remove('selected'));
        row.classList.add('selected');
        row.querySelector('input').checked = true;
      });
      dom.examOptionsContainer.appendChild(row);
    });

    if (dom.examPrevBtn) {
      dom.examPrevBtn.disabled = (index === 0);
    }
    if (dom.examSaveNextBtn) {
      dom.examSaveNextBtn.textContent = (index === state.examQuestions.length - 1) ? 'Save & Review' : 'Save & Next →';
    }
  }

  function saveCurrentExamAnswer(status = 'answered') {
    const selectedRadio = document.querySelector('input[name="exam-opt"]:checked');
    if (selectedRadio) {
      state.examAnswers[state.examCurrentIndex] = {
        selectedOpt: selectedRadio.value,
        status: status
      };
      updatePaletteStatus(state.examCurrentIndex, status);
    } else {
      if (status === 'marked') {
        state.examAnswers[state.examCurrentIndex] = { selectedOpt: null, status: 'marked' };
        updatePaletteStatus(state.examCurrentIndex, 'marked');
      } else {
        updatePaletteStatus(state.examCurrentIndex, 'not-answered');
      }
    }
  }

  if (dom.examPrevBtn) {
    dom.examPrevBtn.addEventListener('click', () => {
      saveCurrentExamAnswer(state.examAnswers[state.examCurrentIndex]?.status || 'not-answered');
      if (state.examCurrentIndex > 0) {
        loadExamQuestion(state.examCurrentIndex - 1);
      }
    });
  }

  dom.examSaveNextBtn.addEventListener('click', () => {
    saveCurrentExamAnswer('answered');
    if (state.examCurrentIndex < state.examQuestions.length - 1) {
      loadExamQuestion(state.examCurrentIndex + 1);
    } else {
      showToast('You are on the last question. Click "Submit Test" when ready!');
    }
  });

  dom.examMarkBtn.addEventListener('click', () => {
    saveCurrentExamAnswer('marked');
    if (state.examCurrentIndex < state.examQuestions.length - 1) {
      loadExamQuestion(state.examCurrentIndex + 1);
    }
  });

  dom.examClearBtn.addEventListener('click', () => {
    delete state.examAnswers[state.examCurrentIndex];
    document.querySelectorAll('.exam-opt-row').forEach(r => r.classList.remove('selected'));
    document.querySelectorAll('input[name="exam-opt"]').forEach(inp => inp.checked = false);
    updatePaletteStatus(state.examCurrentIndex, 'not-answered');
  });

  function finishExam() {
    state.examActive = false;
    if (state.examTimer) clearInterval(state.examTimer);
    window.soundEngine.playFanfare();

    dom.examInterface.style.display = 'none';
    dom.examSubmitFinalBtn.style.display = 'none';
    dom.examResultReport.style.display = 'flex';

    // Calculate score: +1 for correct, -0.25 for incorrect
    let quantCorrect = 0, quantWrong = 0, quantUnattempted = 0;
    let reasoningCorrect = 0, reasoningWrong = 0, reasoningUnattempted = 0;

    state.examQuestions.forEach((q, idx) => {
      const isReasoning = (q.section === 'reasoning');
      const ansObj = state.examAnswers[idx];

      if (ansObj && ansObj.selectedOpt) {
        if (ansObj.selectedOpt === q.answer) {
          if (isReasoning) reasoningCorrect++;
          else quantCorrect++;
        } else {
          if (isReasoning) reasoningWrong++;
          else quantWrong++;
        }
      } else {
        if (isReasoning) reasoningUnattempted++;
        else quantUnattempted++;
      }
    });

    const totalCorrect = quantCorrect + reasoningCorrect;
    const totalWrong = quantWrong + reasoningWrong;
    const totalUnattempted = quantUnattempted + reasoningUnattempted;

    const quantNet = Math.max(0, +(quantCorrect * 1.0 - quantWrong * 0.25).toFixed(2));
    const reasoningNet = Math.max(0, +(reasoningCorrect * 1.0 - reasoningWrong * 0.25).toFixed(2));
    const totalNet = +(quantNet + reasoningNet).toFixed(2);
    const maxMarks = state.examQuestions.length;

    const timeSpentSec = state.examTotalTime - state.examTimeLeft;
    const mins = Math.floor(timeSpentSec / 60);
    const secs = timeSpentSec % 60;

    const quantMins = Math.floor(state.quantTimeSec / 60);
    const quantSecs = state.quantTimeSec % 60;
    const reasMins = Math.floor(state.reasoningTimeSec / 60);
    const reasSecs = state.reasoningTimeSec % 60;

    // Projected to 80 marks if 40-Q mock
    const projected80 = state.examType === 'rrb_po' ? (totalNet * 2.0).toFixed(2) : (totalNet * (80 / 15)).toFixed(2);

    dom.examResultReport.innerHTML = `
      <div class="glass-panel" style="max-width: 780px; width: 100%; padding: 2.5rem 2rem;">
        <div class="badge-ribbon">${state.examType === 'rrb_po' ? '🌾 RRB PO (SCALE 1) OFFICIAL SCORECARD' : '🏛️ SBI / IBPS PO PRELIMS SCORECARD'}</div>
        <h2 style="font-size: 2.2rem; font-weight: 800; margin: 0.5rem 0;">
          Net Score: <span style="color: var(--accent-cyan);">${totalNet} / ${maxMarks}.00</span>
          ${state.examType === 'rrb_po' ? `<span style="font-size: 1.1rem; color: var(--text-secondary); margin-left: 0.75rem;">(Projected on 80M: <strong style="color: var(--accent-green);">${projected80}/80</strong>)</span>` : ''}
        </h2>
        <p style="color: var(--text-secondary); margin-bottom: 1.5rem;">
          Total Time: <strong>${mins}m ${secs}s</strong> • Quant Time: <strong>${quantMins}m ${quantSecs}s</strong> • Reasoning Time: <strong>${reasMins}m ${reasSecs}s</strong>
        </p>

        <!-- Sectional Breakdown Grid -->
        <div class="summary-stats-grid" style="grid-template-columns: repeat(2, 1fr); gap: 1rem; margin-bottom: 1.5rem;">
          <div class="summary-stat-box" style="text-align: left; padding: 1rem 1.25rem;">
            <div style="font-size: 0.8rem; font-weight: 700; color: var(--primary); text-transform: uppercase;">⚡ Quantitative Aptitude</div>
            <div style="font-size: 1.5rem; font-weight: 800; font-family: var(--font-mono); margin: 0.2rem 0;">${quantNet} Marks</div>
            <div style="font-size: 0.75rem; color: var(--text-secondary);">+${quantCorrect} Correct | -${(quantWrong * 0.25).toFixed(2)} (${quantWrong} Wrong) | ${quantUnattempted} Skipped</div>
          </div>
          <div class="summary-stat-box" style="text-align: left; padding: 1rem 1.25rem;">
            <div style="font-size: 0.8rem; font-weight: 700; color: #9c27b0; text-transform: uppercase;">🧠 Reasoning Ability</div>
            <div style="font-size: 1.5rem; font-weight: 800; font-family: var(--font-mono); margin: 0.2rem 0;">${reasoningNet} Marks</div>
            <div style="font-size: 0.75rem; color: var(--text-secondary);">+${reasoningCorrect} Correct | -${(reasoningWrong * 0.25).toFixed(2)} (${reasoningWrong} Wrong) | ${reasoningUnattempted} Skipped</div>
          </div>
        </div>

        <div class="bank-benchmark-box" style="margin-bottom: 2rem; border-left: 4px solid ${projected80 >= 56 ? 'var(--accent-green)' : (projected80 >= 48 ? 'var(--accent-cyan)' : 'var(--accent-gold)')}; padding-left: 1rem;">
          <div class="benchmark-title">${state.examType === 'rrb_po' ? '🌾 RRB PO State Cutoff Diagnostics (National Avg: 56.5 / 80):' : 'SBI PO Prelims Quant Speed Analysis:'}</div>
          <p style="color: ${projected80 >= 56 ? 'var(--accent-green)' : (projected80 >= 48 ? 'var(--accent-cyan)' : 'var(--accent-gold)')}; font-weight: 700; margin-top: 0.35rem;">
            ${projected80 >= 56 
              ? `🏆 OUTSTANDING! Projected Score (${projected80}/80) clears cutoffs for almost ALL major states (UP: 62.5, Raj: 60.25, Bihar: 56.75, MP: 55.25).`
              : (projected80 >= 48 
                ? `⚡ BORDERLINE ZONE (${projected80}/80). You clear lower-cutoff states (Maharashtra: 51.5, Gujarat: 50.0). Focus on cutting negative marks in Quadratics and Syllogisms to reach 58+ safe tier!`
                : `⚠️ NEED ACCELERATION (${projected80}/80). Standard RRB PO cutoff requires at least 55+ marks. Drill high-speed Quadratic comparisons and Vedic tables to increase attempts.`)}
          </p>
        </div>

        <button id="exam-retry-btn" class="btn btn-primary btn-large">Take Another Mock Test</button>
      </div>
    `;

    document.getElementById('exam-retry-btn').addEventListener('click', startBankExam);

    // Also register session into analytics
    const cpm = Math.round((totalCorrect / Math.max(0.1, timeSpentSec / 60)));
    const acc = Math.round((totalCorrect / Math.max(1, totalCorrect + totalWrong)) * 100);
    window.analyticsManager.recordSession({
      category: state.examType === 'rrb_po' ? 'RRB PO 40-Q Mock' : 'Bank Mock Quant',
      mode: state.examType === 'rrb_po' ? 'RRB PO Composite' : 'SBI Speed Mock',
      difficulty: 'PO PRELIMS',
      level: 'PO',
      total: totalCorrect + totalWrong,
      correct: totalCorrect,
      durationSec: timeSpentSec,
      cpm: cpm,
      maxStreak: 6,
      mistakes: [],
      fastestTime: 1.2,
      slowestTime: 4.8,
      section: state.examType === 'rrb_po' ? 'all' : 'Quant'
    });
  }

  dom.startExamBtn.addEventListener('click', startBankExam);
  dom.examSubmitFinalBtn.addEventListener('click', () => {
    if (confirm('Are you sure you want to submit your Speed Mock Test?')) {
      finishExam();
    }
  });

  // ==========================================
  // 6.5. REASONING SPEED ENGINE & CHEAT CODES CONTROLLER
  // ==========================================
  function initReasoningModule() {
    if (!dom.reasoningModeDrillBtn || !dom.reasoningModeRulesBtn) return;

    function setReasoningMode(mode) {
      state.reasoningMode = mode;

      if (dom.reasoningModeDrillBtn) dom.reasoningModeDrillBtn.classList.toggle('active', mode === 'drill');
      if (dom.reasoningModeVennBtn) dom.reasoningModeVennBtn.classList.toggle('active', mode === 'venn');
      if (dom.reasoningModeRulesBtn) dom.reasoningModeRulesBtn.classList.toggle('active', mode === 'rules');

      if (dom.reasoningDrillView) dom.reasoningDrillView.style.display = mode === 'drill' ? 'block' : 'none';
      if (dom.reasoningVennView) dom.reasoningVennView.style.display = mode === 'venn' ? 'block' : 'none';
      if (dom.reasoningRulesView) dom.reasoningRulesView.style.display = mode === 'rules' ? 'block' : 'none';

      if (mode === 'drill') {
        if (!state.reasoningCurrentQ) loadNextReasoningQuestion();
      } else if (mode === 'venn') {
        if (window.syllogismVisualizer) {
          window.syllogismVisualizer.init();
        }
      } else if (mode === 'rules') {
        renderReasoningRules();
      }
    }

    // Mode Toggle (Live Drill vs Venn Visualizer vs Rules)
    dom.reasoningModeDrillBtn.addEventListener('click', () => setReasoningMode('drill'));
    if (dom.reasoningModeVennBtn) {
      dom.reasoningModeVennBtn.addEventListener('click', () => setReasoningMode('venn'));
    }
    dom.reasoningModeRulesBtn.addEventListener('click', () => setReasoningMode('rules'));

    window.setReasoningMode = setReasoningMode;

    // Topic Filter Chips
    dom.reasoningTopicChips.forEach(chip => {
      chip.addEventListener('click', () => {
        if (state.reasoningSessionHistory && state.reasoningSessionHistory.length >= 2) {
          saveReasoningSession(false);
        }
        dom.reasoningTopicChips.forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        state.reasoningTopic = chip.dataset.topic;
        loadNextReasoningQuestion();
      });
    });

    // Level / Difficulty Filter Chips
    if (dom.reasoningLevelChips) {
      dom.reasoningLevelChips.forEach(chip => {
        chip.addEventListener('click', () => {
          if (state.reasoningSessionHistory && state.reasoningSessionHistory.length >= 2) {
            saveReasoningSession(false);
          }
          dom.reasoningLevelChips.forEach(c => c.classList.remove('active'));
          chip.classList.add('active');
          state.reasoningLevel = chip.dataset.level || 'all';
          loadNextReasoningQuestion();
        });
      });
    }

    // Finish & Log Session Button
    if (dom.reasoningFinishSessionBtn) {
      dom.reasoningFinishSessionBtn.addEventListener('click', () => {
        saveReasoningSession(true);
      });
    }

    // Next Question Button
    if (dom.reasoningNextBtn) {
      dom.reasoningNextBtn.addEventListener('click', () => {
        loadNextReasoningQuestion();
      });
    }
  }

  function loadNextReasoningQuestion() {
    if (!window.reasoningEngine) return;

    let targetTopic = state.reasoningTopic;
    let targetLevel = state.reasoningLevel;

    const q = window.reasoningEngine.generateQuestion(targetTopic, targetLevel);
    state.reasoningCurrentQ = q;
    state.reasoningAnswered = false;
    state.reasoningStartTime = Date.now();

    // Reset & Start question timer display
    if (state.reasoningTimerInterval) clearInterval(state.reasoningTimerInterval);
    state.reasoningTimerInterval = setInterval(() => {
      if (!state.reasoningAnswered && dom.rqTimer) {
        const sec = ((Date.now() - state.reasoningStartTime) / 1000).toFixed(1);
        dom.rqTimer.textContent = `⏱️ ${sec}s`;
      }
    }, 100);

    // Populate UI elements
    const topicLabels = {
      puzzle_basics: 'Puzzle Clue Basics',
      phrasing_traps: 'Exam Phrasing Traps',
      inequalities: 'Inequalities',
      syllogisms: 'Syllogisms',
      alphabet: 'Alphabet & EJOTY',
      direction: 'Direction Sense',
      blood_relations: 'Blood Relations'
    };
    if (dom.rqCategoryTag) dom.rqCategoryTag.textContent = q.topicLabel || topicLabels[q.type] || q.type;
    if (dom.rqSubTag) {
      dom.rqSubTag.textContent = q.levelLabel || q.title || 'Bank Exam Drill';
      dom.rqSubTag.className = `tag-difficulty ${q.level || 'moderate'}`;
    }
    if (dom.rqStatementText) dom.rqStatementText.textContent = q.statement;

    // Conclusions
    if (dom.rqConclusionsCard && dom.rqConclusionsList) {
      if (q.conclusions && q.conclusions.length > 0) {
        dom.rqConclusionsCard.style.display = 'block';
        dom.rqConclusionsList.innerHTML = q.conclusions.map(c => `
          <div class="rq-conclusion-item">${c}</div>
        `).join('');
      } else {
        dom.rqConclusionsCard.style.display = 'none';
      }
    }

    // Options
    const optLetters = ['A', 'B', 'C', 'D', 'E'];
    if (dom.rqOptionsGrid) {
      dom.rqOptionsGrid.innerHTML = q.options.map((opt, i) => `
        <button class="reasoning-opt-btn" data-index="${i}">
          <span class="opt-badge">${optLetters[i]}</span>
          <span class="opt-text">${opt}</span>
          <span class="opt-key-hint">[${i + 1}]</span>
        </button>
      `).join('');

      dom.rqOptionsGrid.querySelectorAll('.reasoning-opt-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          handleReasoningOption(parseInt(btn.dataset.index));
        });
      });
    }

    // Hide explanation card
    if (dom.rqExplanationCard) dom.rqExplanationCard.style.display = 'none';
  }

  function handleReasoningOption(chosenIndex) {
    if (state.reasoningAnswered || !state.reasoningCurrentQ) return;
    state.reasoningAnswered = true;

    if (state.reasoningTimerInterval) clearInterval(state.reasoningTimerInterval);

    const elapsed = Math.max(0.5, (Date.now() - state.reasoningStartTime) / 1000);
    state.reasoningTotalTimeSec += elapsed;
    state.reasoningSolved++;

    const isCorrect = (chosenIndex === state.reasoningCurrentQ.correctIndex);
    if (isCorrect) {
      state.reasoningCorrect++;
      state.reasoningStreak++;
      if (state.reasoningStreak > state.reasoningMaxStreak) state.reasoningMaxStreak = state.reasoningStreak;
      window.soundEngine.playCorrect();
    } else {
      state.reasoningStreak = 0;
      window.soundEngine.playWrong();
    }

    // Log to active session history
    state.reasoningSessionHistory.push({
      elapsed,
      isCorrect,
      topic: state.reasoningCurrentQ.type,
      topicLabel: state.reasoningCurrentQ.topicLabel,
      level: state.reasoningCurrentQ.level
    });

    // Disable all options & highlight correct/wrong
    const optButtons = dom.rqOptionsGrid.querySelectorAll('.reasoning-opt-btn');
    optButtons.forEach((btn, idx) => {
      btn.disabled = true;
      if (idx === state.reasoningCurrentQ.correctIndex) {
        btn.classList.add('correct');
      } else if (idx === chosenIndex) {
        btn.classList.add('wrong');
      }
    });

    // Reveal Explanation Card
    if (dom.rqExplanationCard) {
      dom.rqExplanationCard.style.display = 'block';
      const letters = ['A', 'B', 'C', 'D', 'E'];
      if (isCorrect) {
        dom.rqExpHeader.className = 'rq-exp-header correct';
        dom.rqExpStatusIcon.textContent = '✓';
        dom.rqExpStatusText.textContent = `CORRECT! Answer is Option ${letters[state.reasoningCurrentQ.correctIndex]}`;
      } else {
        dom.rqExpHeader.className = 'rq-exp-header wrong';
        dom.rqExpStatusIcon.textContent = '✗';
        dom.rqExpStatusText.textContent = `INCORRECT. Correct Option was ${letters[state.reasoningCurrentQ.correctIndex]}`;
      }
      if (state.reasoningCurrentQ.type === 'syllogisms') {
        dom.rqExpContent.innerHTML = `${state.reasoningCurrentQ.explanation}
          <div style="margin-top: 0.75rem;">
            <button class="btn btn-outline btn-xs" onclick="window.openSyllogismVisualizer(1)">
              <span>⭕ Inspect Visual Proof in Venn Visualizer →</span>
            </button>
          </div>`;
      } else {
        dom.rqExpContent.textContent = state.reasoningCurrentQ.explanation;
      }
    }

    // Update Reasoning HUD
    updateReasoningHUD();

    // Auto-sync milestone to Analytics every 8 questions
    if (state.reasoningSessionHistory.length >= 8) {
      saveReasoningSession(false);
    }
  }

  function saveReasoningSession(isManual = false) {
    if (!state.reasoningSessionHistory || state.reasoningSessionHistory.length === 0) {
      if (isManual) showToast('ℹ️ Complete at least 1 question to log a drill session!');
      return;
    }

    const items = [...state.reasoningSessionHistory];
    const total = items.length;
    const correct = items.filter(q => q.isCorrect).length;
    const durationSec = Math.max(1, items.reduce((sum, q) => sum + q.elapsed, 0));
    const cpm = Math.round((total / (durationSec / 60)));
    const fastestTime = Math.min(...items.map(q => q.elapsed));
    const slowestTime = Math.max(...items.map(q => q.elapsed));

    const topicLabels = {
      puzzle_basics: 'Puzzle Basics',
      inequalities: 'Inequalities',
      syllogisms: 'Syllogisms',
      alphabet: 'Alphabet & Series',
      direction: 'Direction Sense',
      blood_relations: 'Blood Relations'
    };

    let catName = 'Reasoning (Mixed)';
    if (state.reasoningTopic !== 'all' && topicLabels[state.reasoningTopic]) {
      catName = `Reasoning: ${topicLabels[state.reasoningTopic]}`;
    } else if (items.length > 0 && items.every(it => it.topic === items[0].topic)) {
      catName = `Reasoning: ${topicLabels[items[0].topic] || items[0].topic}`;
    }

    const levelText = state.reasoningLevel === 'all' ? 'ADAPTIVE' : state.reasoningLevel.toUpperCase();

    window.analyticsManager.recordSession({
      category: catName,
      section: 'Reasoning',
      mode: 'Speed Drill',
      difficulty: levelText,
      total,
      correct,
      durationSec,
      cpm,
      maxStreak: state.reasoningMaxStreak,
      fastestTime,
      slowestTime
    });

    state.reasoningSessionHistory = [];

    const acc = Math.round((correct / total) * 100);
    showToast(`🧠 Reasoning Logged: ${correct}/${total} correct (${cpm} CPM, ${acc}% Acc) tracked in Performance graphs!`);
  }

  function updateReasoningHUD() {
    if (dom.reasoningHudSolved) dom.reasoningHudSolved.textContent = state.reasoningSolved;
    if (dom.reasoningHudAcc) {
      const acc = state.reasoningSolved > 0 ? Math.round((state.reasoningCorrect / state.reasoningSolved) * 100) : 100;
      dom.reasoningHudAcc.textContent = `${acc}%`;
    }
    if (dom.reasoningHudStreak) dom.reasoningHudStreak.textContent = `${state.reasoningStreak} 🔥`;
    if (dom.reasoningHudPace) {
      const pace = state.reasoningSolved > 0 ? (state.reasoningTotalTimeSec / state.reasoningSolved).toFixed(1) : '0.0';
      dom.reasoningHudPace.textContent = `${pace}s`;
    }
  }

  function renderReasoningRules() {
    if (!dom.reasoningRulesGrid || !window.REASONING_RULES) return;
    dom.reasoningRulesGrid.innerHTML = window.REASONING_RULES.map(rule => `
      <div class="reasoning-rule-card glass-panel">
        <div class="rule-top">
          <div>
            <h3 class="rule-title">${rule.title}</h3>
            <span class="rule-badge" style="display:inline-block; margin-top: 0.35rem; background: var(--primary-subtle); color: var(--primary);">${rule.category}</span>
          </div>
          <span class="rule-badge">${rule.badge}</span>
        </div>
        <p class="rule-summary">${rule.summary}</p>
        <ul class="rule-points-list">
          ${rule.rules.map(r => `<li>${r}</li>`).join('')}
        </ul>
        <div class="rule-example-box">
          <div class="ex-label">AUTHENTIC EXAM EXAMPLE:</div>
          <div class="ex-statement">Statement: ${rule.example.statement}</div>
          <div class="ex-conclusions">
            ${rule.example.conclusions.map(c => `<div>• ${c}</div>`).join('')}
          </div>
          ${rule.category === 'Syllogisms' ? `
            <button class="btn btn-primary btn-xs" style="margin-top: 0.85rem;" onclick="window.openSyllogismVisualizer(1)">
              <span>⭕ Open Syllogism Venn Visualizer (Interactive Proofs) →</span>
            </button>
          ` : ''}
        </div>
      </div>
    `).join('');
  }

  // ==========================================
  // 7. VEDIC SHORTCUTS TAB RENDERING
  // ==========================================
  function renderShortcutsTab() {
    if (!dom.shortcutsGrid) return;
    dom.shortcutsGrid.innerHTML = window.VEDIC_TRICKS.map(trick => `
      <div class="trick-card glass-panel">
        <div>
          <span class="trick-badge">${trick.badge}</span>
          <h3>${trick.title}</h3>
          <p class="trick-desc">${trick.description}</p>
        </div>

        <div class="trick-example-box">
          <div class="trick-example-title">Example: ${trick.example.problem}</div>
          <ul class="trick-steps">
            ${trick.example.steps.map(s => `<li>${s}</li>`).join('')}
          </ul>
        </div>

        <button class="btn btn-secondary btn-sm" onclick="practiceTrickCategory('${trick.category}')">
          ⚡ Practice This Pattern in Arena
        </button>
      </div>
    `).join('');
  }

  window.practiceTrickCategory = function(cat) {
    switchTab('arena');
    if (cat === 'Multiplication') dom.moduleSelect.value = 'multiplication';
    else if (cat === 'Squares') dom.moduleSelect.value = 'squares';
    else if (cat === 'Cubes') dom.moduleSelect.value = 'cubes';
    else if (cat === 'Cube Roots') dom.moduleSelect.value = 'cube_roots';
    else if (cat === 'Percentages') dom.moduleSelect.value = 'fractions_pct';
    else if (cat === 'Division') dom.moduleSelect.value = 'division';
    else if (cat === 'Approximation') dom.moduleSelect.value = 'approximation';
    else if (cat === 'Simplification') dom.moduleSelect.value = 'simplification';
    updateCategoryBadge();
    savePreference('module', dom.moduleSelect.value);
    startArena();
  };

  // ==========================================
  // 8. TABLES & CHARTS TAB RENDERING
  // ==========================================
  function renderChartsTab(chartType) {
    dom.chartTabBtns.forEach(b => b.classList.toggle('active', b.dataset.chart === chartType));

    if (chartType === 'fraction-pct') {
      const list = window.FRACTION_PERCENTAGE_TABLE || [];
      dom.chartContentArea.innerHTML = `
        <h3 style="font-family: var(--font-heading); margin-bottom: 0.5rem;">Fraction to Percentage Reciprocals (Crucial for Bank DI & Simplification)</h3>
        <p style="color: var(--text-secondary); margin-bottom: 1.5rem;">Memorize these fractions to solve DI percentage problems in seconds!</p>
        <div class="chart-grid-cards">
          ${list.map(item => `
            <div class="chart-item-card">
              <span class="chart-item-val">${item.fraction}</span>
              <span style="font-family: var(--font-mono); font-weight: 700; color: #38bdf8;">${item.decimal}</span>
              <span class="chart-item-sub">${item.note}</span>
            </div>
          `).join('')}
        </div>
      `;
    } else if (chartType === 'squares-chart') {
      let cards = '';
      for (let i = 1; i <= 60; i++) {
        cards += `
          <div class="chart-item-card">
            <span class="chart-item-sub">${i}²</span>
            <span class="chart-item-val">${i * i}</span>
          </div>
        `;
      }
      dom.chartContentArea.innerHTML = `
        <h3 style="font-family: var(--font-heading); margin-bottom: 0.5rem;">Squares from 1 to 60</h3>
        <p style="color: var(--text-secondary); margin-bottom: 1.5rem;">Knowing squares up to 50 saves 25% calculation time in every bank exam.</p>
        <div class="chart-grid-cards">${cards}</div>
      `;
    } else if (chartType === 'cubes-chart') {
      let cards = '';
      for (let i = 1; i <= 30; i++) {
        cards += `
          <div class="chart-item-card">
            <span class="chart-item-sub">${i}³</span>
            <span class="chart-item-val">${i * i * i}</span>
          </div>
        `;
      }
      dom.chartContentArea.innerHTML = `
        <h3 style="font-family: var(--font-heading); margin-bottom: 0.5rem;">Cubes from 1 to 30</h3>
        <p style="color: var(--text-secondary); margin-bottom: 1.5rem;">Standard bank questions frequently test cubes of 11, 12, 13, 14, 15, 17, 19, 21, 23, 25.</p>
        <div class="chart-grid-cards">${cards}</div>
      `;
    } else if (chartType === 'tables-chart') {
      let tablesHtml = '<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 1.25rem;">';
      for (let t = 12; t <= 25; t++) {
        let lines = '';
        for (let m = 1; m <= 10; m++) {
          lines += `<div style="display: flex; justify-content: space-between; font-family: var(--font-mono); font-size: 0.85rem; padding: 0.15rem 0;"><span>${t} × ${m}</span><strong>${t * m}</strong></div>`;
        }
        tablesHtml += `
          <div class="glass-panel" style="padding: 1rem 1.25rem; background: rgba(0,0,0,0.25);">
            <div style="font-weight: 800; color: var(--accent-gold); margin-bottom: 0.5rem; font-size: 1.1rem;">Table of ${t}</div>
            ${lines}
          </div>
        `;
      }
      tablesHtml += '</div>';

      dom.chartContentArea.innerHTML = `
        <h3 style="font-family: var(--font-heading); margin-bottom: 0.5rem;">Speed Multiplication Tables (12 to 25)</h3>
        <p style="color: var(--text-secondary); margin-bottom: 1.5rem;">Direct recall tables eliminate pen-and-paper scratchwork.</p>
        ${tablesHtml}
      `;
    }
  }

  dom.chartTabBtns.forEach(btn => {
    btn.addEventListener('click', () => renderChartsTab(btn.dataset.chart));
  });

  // Analytics tab actions
  if (dom.exportStatsBtn) dom.exportStatsBtn.addEventListener('click', () => window.analyticsManager.exportData());
  if (dom.clearStatsBtn) dom.clearStatsBtn.addEventListener('click', () => window.analyticsManager.clearData());

  // ==========================================
  // 9. GLOBAL KEYBOARD SHORTCUTS
  // ==========================================
  window.addEventListener('keydown', (e) => {
    // If inside a text input in modal or flash, don't intercept normal typing
    if (e.target.tagName === 'INPUT' && e.target !== dom.answerInput) return;

    // Toggle Shortcut Hint (H)
    if (e.key === 'h' || e.key === 'H') {
      if (state.arenaActive && dom.shortcutTipBox) {
        const isVisible = dom.shortcutTipBox.style.display !== 'none';
        dom.shortcutTipBox.style.display = isVisible ? 'none' : 'block';
      }
    }


    // Escape to end arena session or close modal
    if (e.key === 'Escape') {
      if (dom.hotkeysModal.style.display !== 'none') {
        dom.hotkeysModal.style.display = 'none';
      } else if (state.arenaActive) {
        endArenaSession('user_escaped');
      }
    }

    // Number keys 1-5 for MCQ options during active drill, reasoning, or exam
    if (['1', '2', '3', '4', '5'].includes(e.key)) {
      if (state.currentTab === 'reasoning' && state.reasoningMode === 'drill') {
        if (!state.reasoningAnswered) {
          handleReasoningOption(parseInt(e.key) - 1);
          return;
        }
      } else if (state.arenaActive && state.currentQuestion?.type === 'mcq') {
        const idx = parseInt(e.key) - 1;
        const btns = dom.mcqOptionsGrid.querySelectorAll('.mcq-btn');
        if (btns[idx]) {
          btns[idx].click();
        }
      } else if (state.examActive) {
        const idx = parseInt(e.key) - 1;
        const radios = dom.examOptionsContainer.querySelectorAll('.exam-opt-row');
        if (radios[idx]) {
          radios[idx].click();
        }
      }
    }

    // Enter in reasoning tab when answered moves to next question
    if (e.key === 'Enter' && state.currentTab === 'reasoning') {
      if (state.reasoningAnswered) {
        loadNextReasoningQuestion();
        return;
      }
    }

    // Number keys 1-7 for Step navigation when not in an active drill or typing
    if (['1', '2', '3', '4', '5', '6', '7'].includes(e.key) && !state.arenaActive && !state.examActive && !state.flashActive && (state.currentTab !== 'reasoning' || state.reasoningMode === 'rules')) {
      if (document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
        const stepTabs = ['shortcuts', 'tables', 'arena', 'reasoning', 'flash', 'exam', 'analytics'];
        const stepIdx = parseInt(e.key) - 1;
        if (stepTabs[stepIdx]) {
          switchTab(stepTabs[stepIdx]);
        }
      }
    }

    // Space or Enter on idle arena screen to start
    if ((e.key === ' ' || e.key === 'Enter') && !state.arenaActive && state.currentTab === 'arena') {
      if (dom.arenaSplash.style.display !== 'none') {
        startArena();
      } else if (dom.sessionSummaryCard.style.display !== 'none') {
        startArena();
      }
    }
  });

  // Initial module and tab render
  initReasoningModule();
  renderShortcutsTab();
});
