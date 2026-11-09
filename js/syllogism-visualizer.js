/**
 * SpeedBanker - Bank Exam Visual Deduction Studio
 * Pure, minimal, functional graphics following Google Material 3 & Meta Clean Design Systems.
 * NO neon glows, NO gradient blobs. Crisp vector lines, high-contrast typography, and rock-solid button controls.
 */

class BankVisualizerEngine {
  constructor() {
    this.quizMode = true; // Default: Quiz Mode ON (Hide Answers)
    this.currentTopicId = 'syllogisms';
    this.currentScenarioId = 4; // Default to Scenario 4 (matching original screenshot)
    this.activeConclusionId = 'c1';
    this.revealedConclusions = new Set();
    this.eitherOrCase = 1; // 1 = Disjoint, 2 = Overlapping
    this.eventsBound = false;

    this.topics = this.initTopicsData();
    this.dom = {};
  }

  init() {
    this.cacheDom();
    if (!this.dom.container) return;
    if (!this.eventsBound) {
      this.bindEvents();
      this.eventsBound = true;
    }
    this.loadTopic(this.currentTopicId, this.currentScenarioId, this.activeConclusionId);
  }

  cacheDom() {
    this.dom = {
      container: document.getElementById('reasoning-venn-view'),
      quizToggle: document.getElementById('venn-quiz-toggle'),
      topicsStrip: document.getElementById('venn-topics-strip'),
      scenariosStrip: document.getElementById('venn-scenarios-strip'),
      scenarioHeading: document.getElementById('venn-scenario-heading'),
      premisesList: document.getElementById('venn-premises-list'),
      activeProofTag: document.getElementById('venn-active-proof-tag'),
      replayBtn: document.getElementById('venn-replay-btn'),
      svgCanvas: document.getElementById('venn-svg-canvas'),
      canvasWrapper: document.getElementById('venn-canvas-wrapper'),
      legendBar: document.getElementById('venn-legend-bar'),
      conclusionsList: document.getElementById('venn-conclusions-list'),
      takeawayText: document.getElementById('venn-takeaway-text'),
      takeawayTitle: document.getElementById('venn-takeaway-title'),
      hackText: document.getElementById('venn-hack-text'),
      quickRuleBody: document.getElementById('venn-quick-rule-body'),
      revealAllBtn: document.getElementById('venn-reveal-all-btn'),
      hideAllBtn: document.getElementById('venn-hide-all-btn')
    };
  }

  bindEvents() {
    // 1. Quiz Mode Toggle Switch
    if (this.dom.quizToggle) {
      this.dom.quizToggle.checked = this.quizMode;
      this.dom.quizToggle.addEventListener('change', (e) => {
        this.quizMode = e.target.checked;
        if (!this.quizMode) {
          const scenario = this.getCurrentScenario();
          if (scenario) {
            scenario.conclusions.forEach(c => this.revealedConclusions.add(c.id));
          }
        } else {
          this.revealedConclusions.clear();
        }
        this.renderConclusions();
      });
    }

    // 2. Topic Selector Tabs (Event Delegation)
    if (this.dom.topicsStrip) {
      this.dom.topicsStrip.addEventListener('click', (e) => {
        const tab = e.target.closest('.venn-topic-tab');
        if (!tab) return;
        const topicId = tab.dataset.topic;
        if (topicId && this.topics[topicId]) {
          this.loadTopic(topicId);
        }
      });
    }

    // 3. Scenario Pills (Event Delegation)
    if (this.dom.scenariosStrip) {
      this.dom.scenariosStrip.addEventListener('click', (e) => {
        const pill = e.target.closest('.venn-scenario-pill');
        if (!pill) return;
        const sId = parseInt(pill.dataset.scenario, 10);
        if (!isNaN(sId)) {
          this.loadScenario(sId);
        }
      });
    }

    // 4. Conclusion Rows & Reveal Buttons (Event Delegation on conclusions list)
    if (this.dom.conclusionsList) {
      this.dom.conclusionsList.addEventListener('click', (e) => {
        const revealBtn = e.target.closest('.venn-reveal-btn');
        if (revealBtn) {
          e.stopPropagation();
          const cId = revealBtn.dataset.conclusion;
          this.revealedConclusions.add(cId);
          this.selectConclusion(cId);
          return;
        }

        const row = e.target.closest('.venn-conclusion-row');
        if (row) {
          const cId = row.dataset.conclusion;
          if (cId) {
            this.selectConclusion(cId);
          }
        }
      });
    }

    // 5. Replay Proof Button
    if (this.dom.replayBtn) {
      this.dom.replayBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.replayProof();
      });
    }

    // 6. Reveal All Button
    if (this.dom.revealAllBtn) {
      this.dom.revealAllBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const scenario = this.getCurrentScenario();
        if (scenario) {
          scenario.conclusions.forEach(c => this.revealedConclusions.add(c.id));
          this.renderConclusions();
        }
      });
    }

    // 7. Reset / Re-test Button
    if (this.dom.hideAllBtn) {
      this.dom.hideAllBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.revealedConclusions.clear();
        this.renderConclusions();
      });
    }

    // 8. Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
      if (!this.dom.container || this.dom.container.style.display === 'none') return;
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

      // 1 to 9 for scenario switching
      const num = parseInt(e.key, 10);
      if (!isNaN(num) && num >= 1 && num <= 9 && !e.ctrlKey && !e.altKey && !e.metaKey) {
        const topic = this.getCurrentTopic();
        if (topic && topic.scenarios[num]) {
          e.preventDefault();
          this.loadScenario(num);
        }
      }

      // Up/Down arrows to cycle conclusions
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const scenario = this.getCurrentScenario();
        if (!scenario) return;
        const cIds = scenario.conclusions.map(c => c.id);
        const currIdx = cIds.indexOf(this.activeConclusionId);
        if (currIdx !== -1) {
          let nextIdx = e.key === 'ArrowDown' ? currIdx + 1 : currIdx - 1;
          if (nextIdx >= 0 && nextIdx < cIds.length) {
            e.preventDefault();
            this.selectConclusion(cIds[nextIdx]);
          }
        }
      }

      // 'R' key to replay
      if ((e.key === 'r' || e.key === 'R') && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        this.replayProof();
      }
    });
  }

  getCurrentTopic() {
    return this.topics[this.currentTopicId] || this.topics['syllogisms'];
  }

  getCurrentScenario() {
    const topic = this.getCurrentTopic();
    return topic.scenarios[this.currentScenarioId] || Object.values(topic.scenarios)[0];
  }

  loadTopic(topicId, scenarioId = null, conclusionId = null) {
    if (!this.topics[topicId]) topicId = 'syllogisms';
    this.currentTopicId = topicId;

    // Update Topic Tabs UI
    const allTopicTabs = document.querySelectorAll('.venn-topic-tab');
    allTopicTabs.forEach(tab => {
      const isAct = tab.dataset.topic === topicId;
      tab.classList.toggle('active', isAct);
      tab.setAttribute('aria-selected', isAct ? 'true' : 'false');
    });

    const topic = this.getCurrentTopic();
    const scenarioKeys = Object.keys(topic.scenarios).map(k => parseInt(k, 10)).sort((a,b)=>a-b);

    // If no scenario specified, use first available
    const targetScenarioId = (scenarioId && topic.scenarios[scenarioId]) ? scenarioId : scenarioKeys[0];

    // Render Scenario Pills
    if (this.dom.scenariosStrip) {
      this.dom.scenariosStrip.innerHTML = scenarioKeys.map(k => {
        const sc = topic.scenarios[k];
        const isAct = k === targetScenarioId;
        return `<button class="venn-scenario-pill ${isAct ? 'active' : ''}" data-scenario="${k}" role="tab" aria-selected="${isAct ? 'true' : 'false'}">${sc.tabLabel || (k + '. ' + sc.title)}</button>`;
      }).join('');
    }

    this.loadScenario(targetScenarioId, conclusionId);
  }

  loadScenario(scenarioId, conclusionId = null) {
    const topic = this.getCurrentTopic();
    if (!topic.scenarios[scenarioId]) {
      scenarioId = parseInt(Object.keys(topic.scenarios)[0], 10);
    }
    this.currentScenarioId = scenarioId;

    // Update Scenario Pills UI
    if (this.dom.scenariosStrip) {
      const pills = this.dom.scenariosStrip.querySelectorAll('.venn-scenario-pill');
      pills.forEach(pill => {
        const pId = parseInt(pill.dataset.scenario, 10);
        const isAct = pId === scenarioId;
        pill.classList.toggle('active', isAct);
        pill.setAttribute('aria-selected', isAct ? 'true' : 'false');
      });
    }

    const scenario = topic.scenarios[scenarioId];
    this.activeConclusionId = conclusionId || scenario.conclusions[0].id;
    this.revealedConclusions.clear();
    if (!this.quizMode) {
      scenario.conclusions.forEach(c => this.revealedConclusions.add(c.id));
    }

    // Render Heading & Premises
    if (this.dom.scenarioHeading) {
      this.dom.scenarioHeading.textContent = scenario.title;
    }

    if (this.dom.premisesList) {
      this.dom.premisesList.innerHTML = scenario.premises.map(p => `
        <div class="venn-premise-chip">
          <span class="premise-prefix">${p.code}:</span>
          <span class="premise-text">${p.text}</span>
        </div>
      `).join('');
    }

    // Render Legend
    if (this.dom.legendBar && scenario.legend) {
      this.dom.legendBar.innerHTML = scenario.legend.map(item => `
        <div class="venn-legend-item">
          <span class="legend-dot ${item.dotClass}"></span>
          <span>${item.label}</span>
        </div>
      `).join('');
    }

    // Render Rule Body
    if (this.dom.quickRuleBody) {
      this.dom.quickRuleBody.innerHTML = `<strong>${scenario.goldenRuleTitle}:</strong> ${scenario.goldenRuleText}`;
    }

    this.renderConclusions();
    this.renderSvgProof(true);
    this.updateTakeaway();
  }

  selectConclusion(conclusionId) {
    this.activeConclusionId = conclusionId;
    this.renderConclusions();
    this.renderSvgProof(true);
    this.updateTakeaway();
  }

  renderConclusions() {
    if (!this.dom.conclusionsList) return;
    const scenario = this.getCurrentScenario();
    if (!scenario) return;

    this.dom.conclusionsList.innerHTML = scenario.conclusions.map(c => {
      const isSelected = c.id === this.activeConclusionId;
      const isRevealed = this.revealedConclusions.has(c.id) || !this.quizMode;

      let statusHtml = '';
      if (!isRevealed) {
        statusHtml = `
          <button class="venn-reveal-btn" data-conclusion="${c.id}" title="Click to reveal deduction answer">
            ? Reveal
          </button>
        `;
      } else {
        const badgeClass = c.follows 
          ? (c.isEitherOr ? 'status-either-or' : 'status-follows') 
          : 'status-does-not-follow';
        statusHtml = `
          <span class="venn-status-badge ${badgeClass}">
            ${c.statusLabel}
          </span>
        `;
      }

      const typeBadgeClass = c.type === 'Possibility' 
        ? 'type-possibility' 
        : (c.type === 'Either/Or Pair' ? 'type-either-or' : 'type-definite');

      return `
        <div class="venn-conclusion-row ${isSelected ? 'active' : ''}" data-conclusion="${c.id}" role="button" tabindex="0" aria-selected="${isSelected}">
          <div class="venn-conclusion-left">
            <span class="conclusion-num">${c.num}.</span>
            <span class="conclusion-text">${c.text}</span>
          </div>
          <div class="venn-conclusion-right">
            <span class="venn-type-badge ${typeBadgeClass}">${c.type}</span>
            <div class="venn-status-container">
              ${statusHtml}
            </div>
          </div>
        </div>
      `;
    }).join('');

    const activeC = scenario.conclusions.find(c => c.id === this.activeConclusionId) || scenario.conclusions[0];
    if (this.dom.activeProofTag && activeC) {
      this.dom.activeProofTag.textContent = `ACTIVE PROOF: C${activeC.num}`;
    }
  }

  updateTakeaway() {
    const scenario = this.getCurrentScenario();
    if (!scenario) return;
    const activeC = scenario.conclusions.find(c => c.id === this.activeConclusionId) || scenario.conclusions[0];

    if (this.dom.takeawayTitle) {
      this.dom.takeawayTitle.textContent = `Visual Proof: "${activeC.text}"`;
    }

    if (this.dom.takeawayText) {
      this.dom.takeawayText.innerHTML = `
        <strong>Deduction:</strong> <span class="${activeC.follows ? 'text-success' : 'text-danger'} font-bold">${activeC.statusLabel}</span><br>
        ${activeC.proofExplanation}
      `;
    }

    if (this.dom.hackText) {
      this.dom.hackText.textContent = activeC.examHack;
    }
  }

  replayProof() {
    if (this.isReplaying) return;
    this.isReplaying = true;

    // 1. Button active state with animated spinner
    if (this.dom.replayBtn) {
      this.dom.replayBtn.classList.add('is-replaying');
      this.dom.replayBtn.innerHTML = '<span><span class="replay-spinner">🔄</span> Replaying...</span>';
    }

    // 2. Stage wrapper active border sweep / glow
    if (this.dom.canvasWrapper) {
      this.dom.canvasWrapper.classList.remove('stage-replaying');
      void this.dom.canvasWrapper.offsetWidth; // Force reflow
      this.dom.canvasWrapper.classList.add('stage-replaying');
    }

    // 3. Active proof badge pulse
    if (this.dom.activeProofTag) {
      this.dom.activeProofTag.classList.remove('tag-pulsing');
      void this.dom.activeProofTag.offsetWidth;
      this.dom.activeProofTag.classList.add('tag-pulsing');
    }

    // 4. Force full re-animation of SVG proof from frame 0
    this.renderSvgProof(true);

    // 5. Reset states after animation cycle (1100ms)
    clearTimeout(this.replayTimer);
    this.replayTimer = setTimeout(() => {
      this.isReplaying = false;
      if (this.dom.replayBtn) {
        this.dom.replayBtn.classList.remove('is-replaying');
        this.dom.replayBtn.innerHTML = '<span>▶ Replay Proof</span>';
      }
      if (this.dom.canvasWrapper) {
        this.dom.canvasWrapper.classList.remove('stage-replaying');
      }
      if (this.dom.activeProofTag) {
        this.dom.activeProofTag.classList.remove('tag-pulsing');
      }
    }, 1100);
  }

  renderSvgProof(animate = true) {
    if (!this.dom.svgCanvas) return;
    const scenario = this.getCurrentScenario();
    if (!scenario) return;
    const activeC = scenario.conclusions.find(c => c.id === this.activeConclusionId) || scenario.conclusions[0];

    // If animate is requested, reset SVG content and force reflow so keyframe animations re-trigger from 0
    if (animate) {
      this.dom.svgCanvas.innerHTML = '';
      void this.dom.svgCanvas.offsetWidth;
    }

    this.dom.svgCanvas.innerHTML = scenario.generateSvg(activeC, animate, this);

    // Apply interactive SVG proof animations (drawing strokes, pop-ins, pulses)
    if (animate) {
      this.applySvgProofAnimations();
    }

    // Interactive button inside SVG (e.g. Scenario 3 Either/Or Case Toggle)
    const toggleCaseBtn = this.dom.svgCanvas.querySelector('#svg-toggle-case-btn');
    if (toggleCaseBtn) {
      toggleCaseBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.eitherOrCase = this.eitherOrCase === 1 ? 2 : 1;
        this.renderSvgProof(false);
      });
    }
  }

  applySvgProofAnimations() {
    const svg = this.dom.svgCanvas;
    if (!svg) return;

    // 1. Animate dashed deduction paths & lines
    const dashedPaths = svg.querySelectorAll('path[stroke-dasharray], line[stroke-dasharray]');
    dashedPaths.forEach((el, idx) => {
      el.classList.add('proof-draw-path');
      el.style.animationDelay = `${idx * 0.12}s`;
    });

    // 2. Animate solid connectors & vector paths
    const solidPaths = svg.querySelectorAll('path:not([stroke-dasharray]):not([fill="transparent"]):not([fill="none"])');
    solidPaths.forEach((el, idx) => {
      el.classList.add('proof-draw-line');
      el.style.animationDelay = `${idx * 0.15}s`;
    });

    // 3. Animate restriction markers (✕, ⛔), checkmarks (✓), and status tokens
    const textEls = svg.querySelectorAll('text');
    textEls.forEach(el => {
      const txt = (el.textContent || '').trim();
      if (
        txt === '✕' ||
        txt === '⛔' ||
        txt.includes('✓') ||
        txt.includes('Restricted') ||
        txt.includes('LOCKED') ||
        txt.includes('BLOCKED') ||
        txt.includes('VALID') ||
        txt.includes('DEFINITE') ||
        txt.includes('ALLOWED') ||
        txt.includes('FORBIDDEN') ||
        txt.includes('SHIELD')
      ) {
        el.classList.add('proof-pop-element');
      }
    });

    // 4. Animate red/warning dots, lock icons, and highlight nodes
    const focusCircles = svg.querySelectorAll('circle[fill="#ef4444"], circle[fill="#f59e0b"], circle[fill="#10b981"], circle[stroke="#ef4444"], circle[stroke="#10b981"]');
    focusCircles.forEach(el => {
      const r = parseFloat(el.getAttribute('r') || '0');
      if (r <= 16) {
        el.classList.add('proof-pulse-dot');
      } else if (el.hasAttribute('stroke-dasharray')) {
        el.classList.add('proof-expand-circle');
      }
    });

    // 5. Animate explanation banner pills inside SVG
    const bannerRects = svg.querySelectorAll('rect[rx="6"]');
    bannerRects.forEach(rect => {
      const parentG = rect.closest('g') || rect;
      parentG.classList.add('proof-banner-group');
    });
  }

  // =========================================================================
  // TOPIC DATA DEFINITIONS (CLEAN MINIMAL GRAPHICS)
  // =========================================================================
  initTopicsData() {
    return {
      // ---------------------------------------------------------------------
      // 1. SYLLOGISMS
      // ---------------------------------------------------------------------
      syllogisms: {
        id: 'syllogisms',
        title: 'Syllogism Venn Diagram Visualizer',
        badge: '⭕ Syllogisms',
        scenarios: {
          1: {
            id: 1,
            tabLabel: '1. "Only a Few" Trap',
            title: 'Scenario 1: "Only a Few" Trap',
            legend: [
              { dotClass: 'dot-overlap', label: 'Overlap (Some)' },
              { dotClass: 'dot-restriction', label: 'Restriction (Forbidden to B)' },
              { dotClass: 'dot-possibility', label: 'Allowed Entry' }
            ],
            premises: [
              { code: 'S1', text: 'Only a few A are B' },
              { code: 'S2', text: 'Some B are C' }
            ],
            goldenRuleTitle: 'The "Only a Few" Decoupling Law',
            goldenRuleText: '"Only a few A are B" means BOTH: 1) Some A are B AND 2) Some A are NOT B. A cannot enter B completely, but B can enter A fully!',
            conclusions: [
              { id: 'c1', num: 1, text: 'All A can be B', type: 'Possibility', follows: false, statusLabel: 'Does NOT Follow ✗', proofExplanation: '"Only a few" guarantees that Some A are NOT B. Hence All A can never be B.', examHack: '"Only a few A are B" => "All A can be B" is FALSE!' },
              { id: 'c2', num: 2, text: 'All B can be A', type: 'Possibility', follows: true, statusLabel: 'Follows ✓', proofExplanation: 'The restriction is strictly from A to B. B has no restriction entering A!', examHack: 'All B can be A is ALWAYS TRUE in possibility!' },
              { id: 'c3', num: 3, text: 'Some A are not B', type: 'Definite', follows: true, statusLabel: 'Follows ✓', proofExplanation: 'Definite fact directly given by "Only a few".', examHack: '"Only a few" automatically yields a definite "Some Not".' },
              { id: 'c4', num: 4, text: 'All C can be A', type: 'Possibility', follows: true, statusLabel: 'Follows ✓', proofExplanation: 'No negative boundary exists between C and A. Independent sets can merge fully.', examHack: 'No negative link = All can be is TRUE!' }
            ],
            generateSvg: (activeC) => {
              const isC1 = activeC.id === 'c1', isC2 = activeC.id === 'c2', isC3 = activeC.id === 'c3', isC4 = activeC.id === 'c4';
              return `
                <rect width="100%" height="100%" fill="transparent"/>
                <!-- Circles A, B, C with clean crisp white/slate stroke -->
                <circle cx="150" cy="150" r="75" fill="none" stroke="${isC1 ? '#ef4444' : '#e2e8f0'}" stroke-width="2"/>
                <circle cx="245" cy="150" r="75" fill="none" stroke="${isC2 ? '#10b981' : '#e2e8f0'}" stroke-width="2"/>
                <circle cx="355" cy="150" r="55" fill="none" stroke="${isC4 ? '#10b981' : '#e2e8f0'}" stroke-width="2"/>
                <text x="110" y="145" fill="#f8fafc" font-size="16" font-weight="700" text-anchor="middle">A</text>
                <text x="245" y="145" fill="#f8fafc" font-size="16" font-weight="700" text-anchor="middle">B</text>
                <text x="355" y="152" fill="#f8fafc" font-size="16" font-weight="700" text-anchor="middle">C</text>
                <!-- Red restricted dot in A -->
                <circle cx="105" cy="175" r="8" fill="#ef4444"/>
                <text x="105" y="196" fill="#f87171" font-size="10" font-weight="600" text-anchor="middle">Restricted</text>
                ${isC1 ? `<g><path d="M 115 175 Q 160 120 220 135" fill="none" stroke="#ef4444" stroke-width="2" stroke-dasharray="4,4"/><text x="220" y="140" fill="#ef4444" font-size="16" font-weight="bold" text-anchor="middle">✕</text><rect x="140" y="25" width="220" height="26" rx="6" fill="#1e293b" stroke="#ef4444" stroke-width="1.2"/><text x="250" y="42" fill="#fca5a5" font-size="11" font-weight="600" text-anchor="middle">BLOCKED: Red zone cannot enter B</text></g>` : ''}
                ${isC2 ? `<g><circle cx="150" cy="150" r="42" fill="none" stroke="#10b981" stroke-width="2" stroke-dasharray="4,4"/><text x="150" y="154" fill="#10b981" font-size="11" font-weight="bold" text-anchor="middle">B inside A ✓</text><rect x="140" y="25" width="220" height="26" rx="6" fill="#1e293b" stroke="#10b981" stroke-width="1.2"/><text x="250" y="42" fill="#6ee7b7" font-size="11" font-weight="600" text-anchor="middle">VALID: B has no restriction entering A</text></g>` : ''}
                ${isC3 ? `<g><circle cx="105" cy="175" r="14" fill="none" stroke="#10b981" stroke-width="2"/><rect x="130" y="25" width="240" height="26" rx="6" fill="#1e293b" stroke="#10b981" stroke-width="1.2"/><text x="250" y="42" fill="#6ee7b7" font-size="11" font-weight="600" text-anchor="middle">DEFINITE: Directly guaranteed by premise</text></g>` : ''}
                ${isC4 ? `<g><path d="M 330 110 Q 240 60 170 100" fill="none" stroke="#10b981" stroke-width="2" stroke-dasharray="4,4"/><rect x="130" y="25" width="240" height="26" rx="6" fill="#1e293b" stroke="#10b981" stroke-width="1.2"/><text x="250" y="42" fill="#6ee7b7" font-size="11" font-weight="600" text-anchor="middle">ALLOWED: Independent sets can merge</text></g>` : ''}
              `;
            }
          },
          2: {
            id: 2,
            tabLabel: '2. "Only" Lock',
            title: 'Scenario 2: "Only" Lock',
            legend: [
              { dotClass: 'dot-overlap', label: 'Parent Set A' },
              { dotClass: 'dot-shield', label: 'Locked Set B 🔒' }
            ],
            premises: [
              { code: 'S1', text: 'Only A are B' },
              { code: 'S2', text: 'Some A are C' }
            ],
            goldenRuleTitle: 'Exclusive Lock Rule',
            goldenRuleText: '"Only A are B" means All B are A with B locked exclusively. Outsiders like C cannot touch B under any circumstance!',
            conclusions: [
              { id: 'c1', num: 1, text: 'All B can be C', type: 'Possibility', follows: false, statusLabel: 'Does NOT Follow ✗', proofExplanation: 'B is locked to A exclusively; outsiders cannot touch B.', examHack: 'Locked set B cannot touch outsiders.' },
              { id: 'c2', num: 2, text: 'Some C can be B', type: 'Possibility', follows: false, statusLabel: 'Does NOT Follow ✗', proofExplanation: 'Intersection is symmetric; C touching B violates the lock.', examHack: 'Outsiders cannot penetrate locked set.' },
              { id: 'c3', num: 3, text: 'Some A are C', type: 'Definite', follows: true, statusLabel: 'Follows ✓', proofExplanation: 'Explicitly given in premise S2.', examHack: 'Direct premise deduction.' }
            ],
            generateSvg: (activeC) => {
              const isC1 = activeC.id === 'c1' || activeC.id === 'c2';
              return `
                <rect width="100%" height="100%" fill="transparent"/>
                <circle cx="170" cy="150" r="95" fill="none" stroke="#e2e8f0" stroke-width="2"/>
                <text x="170" y="78" fill="#e2e8f0" font-size="16" font-weight="700" text-anchor="middle">A</text>
                <circle cx="125" cy="150" r="42" fill="none" stroke="#f59e0b" stroke-width="2"/>
                <text x="125" y="145" fill="#fef08a" font-size="14" font-weight="700" text-anchor="middle">B 🔒</text>
                <text x="125" y="162" fill="#f59e0b" font-size="10" font-weight="600" text-anchor="middle">LOCKED</text>
                <circle cx="310" cy="150" r="65" fill="none" stroke="#e2e8f0" stroke-width="2"/>
                <text x="330" y="152" fill="#e2e8f0" font-size="16" font-weight="700" text-anchor="middle">C</text>
                ${isC1 ? `<g><line x1="170" y1="150" x2="245" y2="150" stroke="#ef4444" stroke-width="2" stroke-dasharray="4,4"/><text x="215" y="145" fill="#ef4444" font-size="16" font-weight="bold" text-anchor="middle">✕</text><rect x="130" y="20" width="240" height="26" rx="6" fill="#1e293b" stroke="#ef4444" stroke-width="1.2"/><text x="250" y="37" fill="#fca5a5" font-size="11" font-weight="600" text-anchor="middle">DEFLECTED: B belongs exclusively to A</text></g>` : ''}
              `;
            }
          },
          3: {
            id: 3,
            tabLabel: '3. Either / Or Pair',
            title: 'Scenario 3: Either / Or Pair',
            legend: [
              { dotClass: 'dot-overlap', label: 'Case 1: Disjoint' },
              { dotClass: 'dot-shield', label: 'Case 2: Overlapping' }
            ],
            premises: [
              { code: 'S1', text: 'Some A are B' },
              { code: 'S2', text: 'Some B are C' }
            ],
            goldenRuleTitle: 'The Complementary Pair Rule',
            goldenRuleText: 'Same subject & predicate (A & C), both individually doubtful, one positive ("Some") and one negative ("No"). In any reality, exactly ONE must be true!',
            conclusions: [
              { id: 'c1', num: 1, text: 'Some A are C', type: 'Definite', follows: false, statusLabel: 'Doubtful ✗', proofExplanation: 'Fails in basic disjoint diagram.', examHack: 'Individually doubtful alone.' },
              { id: 'c2', num: 2, text: 'No A is C', type: 'Definite', follows: false, statusLabel: 'Doubtful ✗', proofExplanation: 'Fails in possible overlapping diagram.', examHack: 'Individually doubtful alone.' },
              { id: 'c3', num: 3, text: 'Either Conclusion 1 or 2 follows', type: 'Either/Or Pair', isEitherOr: true, follows: true, statusLabel: 'Either-Or Pair ✓', proofExplanation: 'Case 1 satisfies No A is C; Case 2 satisfies Some A are C. One must hold!', examHack: 'Some + No with same elements = EITHER-OR!' }
            ],
            generateSvg: (activeC, animate, ctx) => {
              const isCase1 = ctx.eitherOrCase === 1;
              return `
                <rect width="100%" height="100%" fill="transparent"/>
                <g id="svg-toggle-case-btn" style="cursor: pointer;"><rect x="130" y="16" width="240" height="26" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/><text x="250" y="33" fill="#38bdf8" font-size="11" font-weight="600" text-anchor="middle">${isCase1 ? '👁️ Current: Case 1 (Disjoint)' : '👁️ Current: Case 2 (Overlap)'} [Click to Toggle]</text></g>
                ${isCase1 ? `
                  <circle cx="120" cy="150" r="60" fill="none" stroke="#e2e8f0" stroke-width="2"/><text x="100" y="155" fill="#f8fafc" font-size="16" font-weight="700" text-anchor="middle">A</text>
                  <circle cx="215" cy="150" r="65" fill="none" stroke="#e2e8f0" stroke-width="2"/><text x="215" y="155" fill="#f8fafc" font-size="16" font-weight="700" text-anchor="middle">B</text>
                  <circle cx="330" cy="150" r="60" fill="none" stroke="#e2e8f0" stroke-width="2"/><text x="350" y="155" fill="#f8fafc" font-size="16" font-weight="700" text-anchor="middle">C</text>
                  <text x="250" y="250" fill="#94a3b8" font-size="11" font-weight="500" text-anchor="middle">Case 1: No A is C = TRUE | Some A are C = FALSE</text>
                ` : `
                  <circle cx="150" cy="140" r="60" fill="none" stroke="#e2e8f0" stroke-width="2"/><text x="120" y="145" fill="#f8fafc" font-size="16" font-weight="700" text-anchor="middle">A</text>
                  <circle cx="240" cy="170" r="65" fill="none" stroke="#e2e8f0" stroke-width="2"/><text x="240" y="195" fill="#f8fafc" font-size="16" font-weight="700" text-anchor="middle">B</text>
                  <circle cx="270" cy="130" r="60" fill="none" stroke="#e2e8f0" stroke-width="2"/><text x="300" y="135" fill="#f8fafc" font-size="16" font-weight="700" text-anchor="middle">C</text>
                  <text x="250" y="250" fill="#94a3b8" font-size="11" font-weight="500" text-anchor="middle">Case 2: Some A are C = TRUE | No A is C = FALSE</text>
                `}
              `;
            }
          },
          4: {
            id: 4,
            tabLabel: '4. All + Some Not',
            title: 'Scenario 4: All + Some Not Direction Check',
            legend: [
              { dotClass: 'dot-overlap', label: 'Outer Set B / Inner A' },
              { dotClass: 'dot-restriction', label: 'Restriction (✕ / Dot)' },
              { dotClass: 'dot-possibility', label: 'Possibility Shift' }
            ],
            premises: [
              { code: 'S1', text: 'All A are B' },
              { code: 'S2', text: 'Some B are not C' }
            ],
            goldenRuleTitle: 'Direction Check Law',
            goldenRuleText: '"Some B are not C" means a portion of B is restricted from C. That restricted portion sits in B\'s outer ring; inner circle A is free to enter C!',
            conclusions: [
              { id: 'c1', num: 1, text: 'Some A are not C', type: 'Definite', follows: false, statusLabel: 'Does NOT Follow ✗', proofExplanation: 'Circle A is not constrained by B\'s red dot. All A can be inside C!', examHack: '"Some Not" in parent does NOT trickle into child.' },
              { id: 'c2', num: 2, text: 'All A can be C', type: 'Possibility', follows: true, statusLabel: 'Follows ✓', proofExplanation: 'Circle A is free to enter C without violating S2.', examHack: 'Parent has "Some Not"? Child ALWAYS has "All can be" open!' },
              { id: 'c3', num: 3, text: 'All B can be C', type: 'Possibility', follows: false, statusLabel: 'Does NOT Follow ✗', proofExplanation: 'Explicitly forbidden by premise S2 ("Some B are not C").', examHack: '"Some Not" kills "All can be" immediately.' }
            ],
            generateSvg: (activeC) => {
              const isC1 = activeC.id === 'c1', isC2 = activeC.id === 'c2', isC3 = activeC.id === 'c3';
              return `
                <rect width="100%" height="100%" fill="transparent"/>
                <!-- Outer Circle B (Exact minimal graphic matching user screenshot) -->
                <circle cx="160" cy="150" r="85" fill="none" stroke="#ffffff" stroke-width="2"/>
                <text x="145" y="85" fill="#f8fafc" font-size="16" font-weight="700" text-anchor="middle">B</text>
                <!-- Inner Circle A -->
                <circle cx="155" cy="140" r="42" fill="none" stroke="#ffffff" stroke-width="2"/>
                <text x="155" y="145" fill="#f8fafc" font-size="16" font-weight="700" text-anchor="middle">A</text>
                <!-- Circle C -->
                <circle cx="340" cy="150" r="62" fill="none" stroke="#ffffff" stroke-width="2"/>
                <text x="340" y="108" fill="#f8fafc" font-size="16" font-weight="700" text-anchor="middle">C</text>
                <!-- Red restriction dot in B (outside A) -->
                <circle cx="190" cy="195" r="8" fill="#ef4444"/>
                <!-- Dotted curved line to C with red cross -->
                <path d="M 198 190 Q 250 160 280 150" fill="none" stroke="#ef4444" stroke-width="2" stroke-dasharray="4,4"/>
                <text x="280" y="155" fill="#ef4444" font-size="18" font-weight="bold" text-anchor="middle">✕</text>
                ${isC1 ? `<g><circle cx="340" cy="150" r="40" fill="none" stroke="#10b981" stroke-width="2" stroke-dasharray="4,4"/><text x="340" y="154" fill="#10b981" font-size="11" font-weight="bold" text-anchor="middle">A in C (valid)</text><rect x="110" y="20" width="280" height="26" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/><text x="250" y="37" fill="#93c5fd" font-size="11" font-weight="600" text-anchor="middle">A is UNCONSTRAINED: All A can be C!</text></g>` : ''}
                ${isC2 ? `<g><circle cx="340" cy="150" r="38" fill="none" stroke="#10b981" stroke-width="2" stroke-dasharray="3,3"/><text x="340" y="154" fill="#10b981" font-size="11" font-weight="bold" text-anchor="middle">A in C ✓</text><rect x="130" y="20" width="240" height="26" rx="6" fill="#1e293b" stroke="#10b981" stroke-width="1.2"/><text x="250" y="37" fill="#6ee7b7" font-size="11" font-weight="600" text-anchor="middle">VALID POSSIBILITY: A enters C freely!</text></g>` : ''}
                ${isC3 ? `<g><text x="280" y="185" fill="#ef4444" font-size="18" font-weight="bold" text-anchor="middle">⛔</text><rect x="120" y="20" width="260" height="26" rx="6" fill="#1e293b" stroke="#ef4444" stroke-width="1.2"/><text x="250" y="37" fill="#fca5a5" font-size="11" font-weight="600" text-anchor="middle">FORBIDDEN: S2 states Some B are NOT C!</text></g>` : ''}
              `;
            }
          },
          5: {
            id: 5,
            tabLabel: '5. Transitive "No" Shield',
            title: 'Scenario 5: Transitive "No" Shield',
            legend: [
              { dotClass: 'dot-overlap', label: 'Parent B / Inner A' },
              { dotClass: 'dot-shield', label: 'Fortress "No" Barrier' }
            ],
            premises: [
              { code: 'S1', text: 'All A are B' },
              { code: 'S2', text: 'No B is C' },
              { code: 'S3', text: 'Some C are D' }
            ],
            goldenRuleTitle: 'The Fortress Firewall Rule',
            goldenRuleText: 'Outer parent B has a "NO" relation with C. Inner child A is 100% shielded from C. Also, the (C ∩ D) slice of D can never enter B!',
            conclusions: [
              { id: 'c1', num: 1, text: 'No A is C', type: 'Definite', follows: true, statusLabel: 'Follows ✓', proofExplanation: 'B shields A completely. C cannot touch B, so it cannot touch A.', examHack: 'No B is C => No A is C is ALWAYS TRUE!' },
              { id: 'c2', num: 2, text: 'Some D are not B', type: 'Definite', follows: true, statusLabel: 'Follows ✓', proofExplanation: 'The portion of D inside C (C ∩ D) can never enter B.', examHack: 'Intersection with an enemy set = Guaranteed "Some Not"!' },
              { id: 'c3', num: 3, text: 'All D can be B', type: 'Possibility', follows: false, statusLabel: 'Does NOT Follow ✗', proofExplanation: 'The (C ∩ D) slice cannot cross into B.', examHack: '"Some Not" kills "All can be" possibility.' }
            ],
            generateSvg: (activeC) => {
              const isC1 = activeC.id === 'c1', isC2 = activeC.id === 'c2', isC3 = activeC.id === 'c3';
              return `
                <rect width="100%" height="100%" fill="transparent"/>
                <circle cx="115" cy="150" r="75" fill="none" stroke="#e2e8f0" stroke-width="2"/><text x="115" y="90" fill="#e2e8f0" font-size="16" font-weight="700" text-anchor="middle">B</text>
                <circle cx="115" cy="150" r="40" fill="none" stroke="#e2e8f0" stroke-width="2"/><text x="115" y="155" fill="#f8fafc" font-size="15" font-weight="700" text-anchor="middle">A</text>
                <!-- Red barrier line -->
                <line x1="205" y1="75" x2="205" y2="225" stroke="#ef4444" stroke-width="2.5"/>
                <text x="205" y="115" fill="#ef4444" font-size="14" font-weight="bold" text-anchor="middle">✕</text>
                <text x="205" y="155" fill="#ef4444" font-size="14" font-weight="bold" text-anchor="middle">✕</text>
                <text x="205" y="195" fill="#ef4444" font-size="14" font-weight="bold" text-anchor="middle">✕</text>
                <circle cx="280" cy="150" r="55" fill="none" stroke="#e2e8f0" stroke-width="2"/><text x="265" y="155" fill="#e2e8f0" font-size="16" font-weight="700" text-anchor="middle">C</text>
                <circle cx="365" cy="150" r="60" fill="none" stroke="#e2e8f0" stroke-width="2"/><text x="385" y="155" fill="#e2e8f0" font-size="16" font-weight="700" text-anchor="middle">D</text>
                ${isC1 ? `<g><circle cx="115" cy="150" r="77" fill="none" stroke="#10b981" stroke-width="2" stroke-dasharray="4,4"/><rect x="130" y="20" width="240" height="26" rx="6" fill="#1e293b" stroke="#10b981" stroke-width="1.2"/><text x="250" y="37" fill="#6ee7b7" font-size="11" font-weight="600" text-anchor="middle">FORTRESS SHIELD: C cannot touch A</text></g>` : ''}
                ${isC2 ? `<g><rect x="110" y="20" width="280" height="26" rx="6" fill="#1e293b" stroke="#10b981" stroke-width="1.2"/><text x="250" y="37" fill="#6ee7b7" font-size="11" font-weight="600" text-anchor="middle">DEFINITE TRUE: (C ∩ D) can never enter B</text></g>` : ''}
                ${isC3 ? `<g><text x="205" y="155" fill="#ef4444" font-size="20" font-weight="bold" text-anchor="middle">⛔</text><rect x="120" y="20" width="260" height="26" rx="6" fill="#1e293b" stroke="#ef4444" stroke-width="1.2"/><text x="250" y="37" fill="#fca5a5" font-size="11" font-weight="600" text-anchor="middle">BLOCKED: Tainted slice cannot cross</text></g>` : ''}
              `;
            }
          }
        }
      },

      // ---------------------------------------------------------------------
      // 2. DIRECTION SENSE & DISTANCE
      // ---------------------------------------------------------------------
      direction: {
        id: 'direction',
        title: 'Direction & Distance Sense Visualizer',
        badge: '🧭 Direction Sense',
        scenarios: {
          1: {
            id: 1,
            tabLabel: '1. Shadow Rule Trap',
            title: 'Scenario 1: Sunrise & Sunset Shadow Trap',
            legend: [
              { dotClass: 'dot-overlap', label: 'Sun Position (East)' },
              { dotClass: 'dot-shield', label: 'Facing Vector (South)' },
              { dotClass: 'dot-restriction', label: 'Shadow Cast (West)' }
            ],
            premises: [
              { code: 'S1', text: 'At 8:00 AM after sunrise, Rohan is standing facing a pole.' },
              { code: 'S2', text: 'The shadow of the pole falls to his exact right.' }
            ],
            goldenRuleTitle: 'The Universal Shadow Law',
            goldenRuleText: 'Sunrise: Sun in EAST -> Shadow falls to WEST. Facing North: Right is East, Left is West. Facing South: Right is West, Left is East. If Shadow is on his Right, he MUST face SOUTH!',
            conclusions: [
              { id: 'c1', num: 1, text: 'Rohan is definitely facing South', type: 'Definite', follows: true, statusLabel: 'Follows ✓', proofExplanation: 'Morning shadow falls to West. For Rohan, West is on his right. Therefore, Rohan is facing South!', examHack: 'Sunrise shadow = West. Right is West => Facing South!' },
              { id: 'c2', num: 2, text: 'Rohan is facing North', type: 'Definite', follows: false, statusLabel: 'Does NOT Follow ✗', proofExplanation: 'If facing North, his right would be East, but the shadow is in the West!', examHack: 'North-facing person has morning shadow on LEFT.' }
            ],
            generateSvg: () => `
              <rect width="100%" height="100%" fill="transparent"/>
              <!-- Sun at East -->
              <circle cx="410" cy="150" r="28" fill="#f59e0b"/>
              <text x="410" y="154" fill="#0f172a" font-size="11" font-weight="bold" text-anchor="middle">SUN (E)</text>
              <!-- Compass Cross -->
              <g transform="translate(80, 80)">
                <line x1="0" y1="-35" x2="0" y2="35" stroke="#475569" stroke-width="1.5"/>
                <line x1="-35" y1="0" x2="35" y2="0" stroke="#475569" stroke-width="1.5"/>
                <text x="0" y="-40" fill="#38bdf8" font-size="11" font-weight="bold" text-anchor="middle">N</text>
                <text x="0" y="48" fill="#38bdf8" font-size="11" font-weight="bold" text-anchor="middle">S</text>
                <text x="44" y="4" fill="#f59e0b" font-size="11" font-weight="bold">E</text>
                <text x="-48" y="4" fill="#94a3b8" font-size="11" font-weight="bold">W</text>
              </g>
              <!-- Center Pole -->
              <circle cx="250" cy="150" r="10" fill="#cbd5e1"/>
              <text x="250" y="132" fill="#cbd5e1" font-size="11" font-weight="600" text-anchor="middle">POLE</text>
              <!-- Shadow pointing West -->
              <line x1="240" y1="150" x2="130" y2="150" stroke="#64748b" stroke-width="6" stroke-linecap="round"/>
              <text x="185" y="170" fill="#94a3b8" font-size="11" font-weight="600" text-anchor="middle">SHADOW (WEST)</text>
              <!-- Rohan facing South -->
              <g transform="translate(250, 195)">
                <circle cx="0" cy="0" r="14" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/>
                <text x="0" y="4" fill="#fff" font-size="10" font-weight="bold" text-anchor="middle">ROHAN</text>
                <line x1="0" y1="14" x2="0" y2="40" stroke="#38bdf8" stroke-width="2.5"/>
                <polygon points="0,46 -4,38 4,38" fill="#38bdf8"/>
                <text x="14" y="38" fill="#38bdf8" font-size="10" font-weight="bold">Facing South</text>
                <line x1="-14" y1="0" x2="-40" y2="0" stroke="#ef4444" stroke-width="2" stroke-dasharray="3,3"/>
                <text x="-45" y="-5" fill="#f87171" font-size="10" font-weight="bold">RIGHT (West)</text>
              </g>
            `
          },
          2: {
            id: 2,
            tabLabel: '2. Pythagorean Displacement',
            title: 'Scenario 2: Pythagorean Displacement',
            legend: [
              { dotClass: 'dot-overlap', label: 'Travel Path (Total = 25m)' },
              { dotClass: 'dot-possibility', label: 'Shortest Distance (Hypotenuse)' }
            ],
            premises: [
              { code: 'S1', text: 'Aman walks 12m North from P, turns right and walks 9m East to Q.' },
              { code: 'S2', text: 'From Q, he turns right and walks 4m South to point R.' }
            ],
            goldenRuleTitle: 'Displacement vs Distance',
            goldenRuleText: 'Net coordinates: dx = +9m (East), dy = +12 - 4 = +8m (North). Shortest distance = sqrt(9^2 + 8^2) = sqrt(81 + 64) = sqrt(145) m! Total distance = 12 + 9 + 4 = 25m.',
            conclusions: [
              { id: 'c1', num: 1, text: 'Shortest distance between P and R is sqrt(145) m', type: 'Definite', follows: true, statusLabel: 'Follows ✓', proofExplanation: 'Hypotenuse = sqrt(9^2 + 8^2) = sqrt(145) m.', examHack: 'Shortest distance = sqrt(dx^2 + dy^2).' },
              { id: 'c2', num: 2, text: 'Total distance travelled is 25m', type: 'Definite', follows: true, statusLabel: 'Follows ✓', proofExplanation: 'Total path = 12 + 9 + 4 = 25m.', examHack: 'Total distance is simple sum of steps.' }
            ],
            generateSvg: () => `
              <rect width="100%" height="100%" fill="transparent"/>
              <g transform="translate(140, 230)">
                <circle cx="0" cy="0" r="6" fill="#38bdf8"/><text x="-16" y="5" fill="#38bdf8" font-size="11" font-weight="bold">P (0,0)</text>
                <line x1="0" y1="0" x2="0" y2="-140" stroke="#f59e0b" stroke-width="2.5"/><text x="-25" y="-70" fill="#f59e0b" font-size="11" font-weight="600">12m North</text>
                <line x1="0" y1="-140" x2="160" y2="-140" stroke="#f59e0b" stroke-width="2.5"/><circle cx="160" cy="-140" r="5" fill="#f59e0b"/><text x="172" y="-140" fill="#f59e0b" font-size="11" font-weight="600">Q (9, 12)</text>
                <line x1="160" y1="-140" x2="160" y2="-90" stroke="#f59e0b" stroke-width="2.5"/><circle cx="160" cy="-90" r="7" fill="#10b981"/><text x="172" y="-86" fill="#10b981" font-size="12" font-weight="bold">R (9, 8)</text>
                <!-- Dashed hypotenuse -->
                <line x1="0" y1="0" x2="160" y2="-90" stroke="#10b981" stroke-width="2.5" stroke-dasharray="4,4"/>
                <text x="65" y="-55" fill="#10b981" font-size="12" font-weight="bold">Displacement = √145m</text>
              </g>
            `
          }
        }
      },

      // ---------------------------------------------------------------------
      // 3. BLOOD RELATIONS (FAMILY TREE)
      // ---------------------------------------------------------------------
      family: {
        id: 'family',
        title: 'Blood Relations & Family Tree Visualizer',
        badge: '👥 Blood Relations',
        scenarios: {
          1: {
            id: 1,
            tabLabel: '1. "Only Son" vs "Only Child"',
            title: 'Scenario 1: "Only Son" vs "Only Child" Trap',
            legend: [
              { dotClass: 'dot-overlap', label: 'Male Member [+ / Square]' },
              { dotClass: 'dot-shield', label: 'Female Member [- / Circle]' }
            ],
            premises: [
              { code: 'S1', text: 'P is the mother of Q.' },
              { code: 'S2', text: 'P has only one son, R.' },
              { code: 'S3', text: 'Q is a child of P.' }
            ],
            goldenRuleTitle: '"Only Son" != "Only Child"',
            goldenRuleText: '"Only son" means there are NO other sons, but there CAN be multiple daughters! Since R is the only son, any other child of P (like Q) MUST BE A DAUGHTER!',
            conclusions: [
              { id: 'c1', num: 1, text: 'Q is definitely the daughter of P', type: 'Definite', follows: true, statusLabel: 'Follows ✓', proofExplanation: 'R is the only son. Since Q is also P\'s child, Q MUST be female (daughter).', examHack: 'Child + Only son elsewhere = Child is a DAUGHTER!' },
              { id: 'c2', num: 2, text: 'Q is the sister of R', type: 'Definite', follows: true, statusLabel: 'Follows ✓', proofExplanation: 'Both Q and R are children of P; Q is female => Sister.', examHack: 'Direct sibling deduction.' }
            ],
            generateSvg: () => `
              <rect width="100%" height="100%" fill="transparent"/>
              <g transform="translate(250, 75)">
                <circle cx="0" cy="0" r="26" fill="none" stroke="#ec4899" stroke-width="2"/>
                <text x="0" y="5" fill="#ec4899" font-size="13" font-weight="bold" text-anchor="middle">P [-]</text>
                <text x="0" y="-34" fill="#ec4899" font-size="10" font-weight="bold" text-anchor="middle">MOTHER (Gen 0)</text>
                <line x1="0" y1="26" x2="0" y2="65" stroke="#64748b" stroke-width="2"/>
              </g>
              <line x1="160" y1="140" x2="340" y2="140" stroke="#64748b" stroke-width="2"/>
              <g transform="translate(160, 195)">
                <line x1="0" y1="-55" x2="0" y2="-24" stroke="#64748b" stroke-width="2"/>
                <rect x="-24" y="-24" width="48" height="48" rx="6" fill="none" stroke="#38bdf8" stroke-width="2"/>
                <text x="0" y="5" fill="#38bdf8" font-size="13" font-weight="bold" text-anchor="middle">R [+]</text>
                <text x="0" y="38" fill="#f59e0b" font-size="10" font-weight="bold" text-anchor="middle">ONLY SON 🔒</text>
              </g>
              <g transform="translate(340, 195)">
                <line x1="0" y1="-55" x2="0" y2="-26" stroke="#64748b" stroke-width="2"/>
                <circle cx="0" cy="0" r="25" fill="none" stroke="#10b981" stroke-width="2"/>
                <text x="0" y="5" fill="#10b981" font-size="13" font-weight="bold" text-anchor="middle">Q [-]</text>
                <text x="0" y="38" fill="#10b981" font-size="10" font-weight="bold" text-anchor="middle">FORCED DAUGHTER ✓</text>
              </g>
            `
          }
        }
      },

      // ---------------------------------------------------------------------
      // 4. INEQUALITIES
      // ---------------------------------------------------------------------
      inequalities: {
        id: 'inequalities',
        title: 'Inequalities Priority Visualizer',
        badge: '👑 Inequalities',
        scenarios: {
          1: {
            id: 1,
            tabLabel: '1. King-Queen Priority',
            title: 'Scenario 1: King-Queen-Soldier Priority Rule',
            legend: [
              { dotClass: 'dot-overlap', label: 'King (>) Priority 1' },
              { dotClass: 'dot-shield', label: 'Queen (≥) Priority 2' }
            ],
            premises: [
              { code: 'S1', text: 'P > Q ≥ R = S > T ≥ U' }
            ],
            goldenRuleTitle: 'The Crown Priority Hierarchy',
            goldenRuleText: 'If King (>) is present on an open path, KING WINS! Queen (≥) only wins if NO King is present. Path P->S has >, ≥, = => King (>) is present => P > S is TRUE!',
            conclusions: [
              { id: 'c1', num: 1, text: 'P > S', type: 'Definite', follows: true, statusLabel: 'Follows ✓', proofExplanation: 'King (>) is present on open path P->S. King wins!', examHack: 'King present = King answer.' },
              { id: 'c2', num: 2, text: 'P ≥ S', type: 'Definite', follows: false, statusLabel: 'Does NOT Follow ✗', proofExplanation: 'Queen cannot override the King.', examHack: 'Queen loses to King.' }
            ],
            generateSvg: () => `
              <rect width="100%" height="100%" fill="transparent"/>
              <g transform="translate(60, 140)">
                <text x="0" y="0" fill="#38bdf8" font-size="22" font-weight="bold">P</text>
                <text x="50" y="0" fill="#f59e0b" font-size="24" font-weight="bold">&gt;</text>
                <text x="100" y="0" fill="#cbd5e1" font-size="22" font-weight="bold">Q</text>
                <text x="150" y="0" fill="#94a3b8" font-size="24" font-weight="bold">≥</text>
                <text x="200" y="0" fill="#cbd5e1" font-size="22" font-weight="bold">R</text>
                <text x="250" y="0" fill="#64748b" font-size="24" font-weight="bold">=</text>
                <text x="300" y="0" fill="#38bdf8" font-size="22" font-weight="bold">S</text>
              </g>
              <rect x="120" y="200" width="260" height="28" rx="6" fill="#1e293b" stroke="#10b981" stroke-width="1.2"/>
              <text x="250" y="218" fill="#6ee7b7" font-size="11" font-weight="600" text-anchor="middle">👑 KING PRESENT: P > S is 100% TRUE!</text>
            `
          }
        }
      },

      // ---------------------------------------------------------------------
      // 5. QUANT: QUADRATIC EQUATIONS
      // ---------------------------------------------------------------------
      quadratics: {
        id: 'quadratics',
        title: 'Quadratic Equations Comparison Visualizer',
        badge: '⚖️ Quadratic Signs',
        scenarios: {
          1: {
            id: 1,
            tabLabel: '1. 2-Second Negative CND',
            title: 'Scenario 1: Both Constant Negative CND Rule',
            legend: [
              { dotClass: 'dot-overlap', label: 'x Roots Range' },
              { dotClass: 'dot-shield', label: 'y Roots Range' }
            ],
            premises: [
              { code: 'Eq 1', text: 'x² + 5x - 24 = 0  (c1 = -24 < 0)' },
              { code: 'Eq 2', text: 'y² - 3y - 28 = 0  (c2 = -28 < 0)' }
            ],
            goldenRuleTitle: 'The 2-Second CND Rule',
            goldenRuleText: 'When constant terms of BOTH equations are NEGATIVE (c1 < 0, c2 < 0), both have one (+) root and one (-) root. Their intervals mutually overlap -> Relationship is ALWAYS CND without solving!',
            conclusions: [
              { id: 'c1', num: 1, text: 'Relationship is CND (Cannot be determined / x = y)', type: 'Definite', follows: true, statusLabel: 'Follows ✓', proofExplanation: 'Roots of x: (-8, +3). Roots of y: (-4, +7). Overlap causes contradiction -> CND.', examHack: 'Both constants negative? Mark CND in 2 seconds!' },
              { id: 'c2', num: 2, text: 'x > y holds', type: 'Definite', follows: false, statusLabel: 'Does NOT Follow ✗', proofExplanation: '-8 is less than -4, so x > y fails.', examHack: 'Mutual overlap prevents any definite inequality.' }
            ],
            generateSvg: () => `
              <rect width="100%" height="100%" fill="transparent"/>
              <!-- Line for x -->
              <g transform="translate(50, 90)">
                <line x1="0" y1="0" x2="380" y2="0" stroke="#334155" stroke-width="2"/>
                <text x="390" y="4" fill="#38bdf8" font-size="12" font-weight="bold">x</text>
                <circle cx="80" cy="0" r="6" fill="#ef4444"/>
                <text x="80" y="-12" fill="#ef4444" font-size="11" font-weight="bold" text-anchor="middle">-8</text>
                <circle cx="240" cy="0" r="6" fill="#10b981"/>
                <text x="240" y="-12" fill="#10b981" font-size="11" font-weight="bold" text-anchor="middle">+3</text>
                <line x1="80" y1="0" x2="240" y2="0" stroke="#38bdf8" stroke-width="3"/>
              </g>
              <!-- Line for y -->
              <g transform="translate(50, 160)">
                <line x1="0" y1="0" x2="380" y2="0" stroke="#334155" stroke-width="2"/>
                <text x="390" y="4" fill="#ec4899" font-size="12" font-weight="bold">y</text>
                <circle cx="130" cy="0" r="6" fill="#ef4444"/>
                <text x="130" y="18" fill="#ef4444" font-size="11" font-weight="bold" text-anchor="middle">-4</text>
                <circle cx="320" cy="0" r="6" fill="#10b981"/>
                <text x="320" y="18" fill="#10b981" font-size="11" font-weight="bold" text-anchor="middle">+7</text>
                <line x1="130" y1="0" x2="320" y2="0" stroke="#ec4899" stroke-width="3"/>
              </g>
              <rect x="110" y="215" width="280" height="28" rx="6" fill="#1e293b" stroke="#ef4444" stroke-width="1.2"/>
              <text x="250" y="233" fill="#fca5a5" font-size="11" font-weight="600" text-anchor="middle">MUTUAL OVERLAP CONTRADICTION -> CND</text>
            `
          }
        }
      },

      // ---------------------------------------------------------------------
      // 6. QUANT: SPEED, TRAINS & BOATS
      // ---------------------------------------------------------------------
      trains: {
        id: 'trains',
        title: 'Speed, Trains & Boats Visualizer',
        badge: '🚂 Trains & Speed',
        scenarios: {
          1: {
            id: 1,
            tabLabel: '1. Platform vs Pole',
            title: 'Scenario 1: Train Crossing Platform vs Pole',
            legend: [
              { dotClass: 'dot-overlap', label: 'Train Length (L1 = 200m)' },
              { dotClass: 'dot-shield', label: 'Platform Length (L2 = 300m)' }
            ],
            premises: [
              { code: 'S1', text: 'A 200m train crosses a pole in 10s (Speed = 20 m/s).' },
              { code: 'S2', text: 'The same train crosses a 300m platform at the same speed.' }
            ],
            goldenRuleTitle: 'Platform Adds Length',
            goldenRuleText: 'Pole: Distance = L_train = 200m. Platform: Distance = L_train + L_plat = 200 + 300 = 500m. Time = 500 / 20 = 25 seconds!',
            conclusions: [
              { id: 'c1', num: 1, text: 'Time taken to cross platform is 25 seconds', type: 'Definite', follows: true, statusLabel: 'Follows ✓', proofExplanation: 'Total D = 200 + 300 = 500m. Time = 500 / 20 = 25s.', examHack: 'Platform crossing: D = L_train + L_platform.' },
              { id: 'c2', num: 2, text: 'Train speed is 72 km/h (20 m/s)', type: 'Definite', follows: true, statusLabel: 'Follows ✓', proofExplanation: '20 * (18/5) = 72 km/h.', examHack: 'Multiply m/s by 18/5 to get km/h.' }
            ],
            generateSvg: () => `
              <rect width="100%" height="100%" fill="transparent"/>
              <g transform="translate(50, 70)">
                <line x1="0" y1="30" x2="380" y2="30" stroke="#475569" stroke-width="1.5"/>
                <rect x="40" y="12" width="120" height="18" rx="3" fill="#1e293b" stroke="#38bdf8" stroke-width="1.5"/>
                <text x="100" y="25" fill="#38bdf8" font-size="10" font-weight="bold" text-anchor="middle">TRAIN 200m</text>
                <line x1="220" y1="5" x2="220" y2="30" stroke="#f59e0b" stroke-width="3"/>
                <text x="220" y="-2" fill="#f59e0b" font-size="10" font-weight="bold" text-anchor="middle">POLE (D = 200m)</text>
              </g>
              <g transform="translate(50, 160)">
                <line x1="0" y1="30" x2="380" y2="30" stroke="#475569" stroke-width="1.5"/>
                <rect x="40" y="12" width="120" height="18" rx="3" fill="#1e293b" stroke="#38bdf8" stroke-width="1.5"/>
                <text x="100" y="25" fill="#38bdf8" font-size="10" font-weight="bold" text-anchor="middle">TRAIN 200m</text>
                <rect x="180" y="8" width="180" height="22" rx="3" fill="#1e293b" stroke="#ec4899" stroke-width="1.5"/>
                <text x="270" y="23" fill="#ec4899" font-size="10" font-weight="bold" text-anchor="middle">PLATFORM 300m</text>
                <text x="200" y="52" fill="#10b981" font-size="11" font-weight="600">Total D = 500m -> Time = 25s</text>
              </g>
            `
          }
        }
      },

      // ---------------------------------------------------------------------
      // 7. QUANT: TIME & WORK
      // ---------------------------------------------------------------------
      time_work: {
        id: 'time_work',
        title: 'Time & Work / Pipes Visualizer',
        badge: '⏳ Time & Work',
        scenarios: {
          1: {
            id: 1,
            tabLabel: '1. % More Efficient Inversion',
            title: 'Scenario 1: "% More Efficient" Inversion Trap',
            legend: [
              { dotClass: 'dot-overlap', label: 'Efficiency Ratio (8 : 5)' },
              { dotClass: 'dot-possibility', label: 'Time Ratio (5 : 8)' }
            ],
            premises: [
              { code: 'S1', text: 'Pipe A is 60% MORE EFFICIENT than Pipe B.' },
              { code: 'S2', text: 'Pipe B alone takes 40 hours to fill a tank.' }
            ],
            goldenRuleTitle: 'Efficiency is Inverse to Time',
            goldenRuleText: 'Efficiency ratio = 160 : 100 = 8 : 5. Time ratio is the EXACT INVERSE = 5 : 8. If 8 units = 40h (multiplier = 5), then Pipe A takes 5 * 5 = 25 hours!',
            conclusions: [
              { id: 'c1', num: 1, text: 'Pipe A alone fills the tank in 25 hours', type: 'Definite', follows: true, statusLabel: 'Follows ✓', proofExplanation: 'Time(A) = 40 * (5/8) = 25 hours.', examHack: 'Efficiency 8:5 => Time 5:8!' },
              { id: 'c2', num: 2, text: 'Pipe A takes 16 hours', type: 'Definite', follows: false, statusLabel: 'Does NOT Follow ✗', proofExplanation: 'Subtraction trap: 40 - (40*0.6) is mathematically false.', examHack: 'Never subtract percentages directly from time!' }
            ],
            generateSvg: () => `
              <rect width="100%" height="100%" fill="transparent"/>
              <g transform="translate(60, 60)">
                <text x="0" y="0" fill="#94a3b8" font-size="11" font-weight="bold">EFFICIENCY (RATE):</text>
                <rect x="0" y="15" width="240" height="20" rx="3" fill="#1e293b" stroke="#38bdf8" stroke-width="1.5"/>
                <text x="120" y="29" fill="#38bdf8" font-size="10" font-weight="bold" text-anchor="middle">Eff(A) = 8 units</text>
                <rect x="0" y="42" width="150" height="20" rx="3" fill="#1e293b" stroke="#818cf8" stroke-width="1.5"/>
                <text x="75" y="56" fill="#818cf8" font-size="10" font-weight="bold" text-anchor="middle">Eff(B) = 5 units</text>
              </g>
              <g transform="translate(60, 160)">
                <text x="0" y="0" fill="#94a3b8" font-size="11" font-weight="bold">TIME RATIO (INVERSE):</text>
                <rect x="0" y="15" width="150" height="20" rx="3" fill="#1e293b" stroke="#10b981" stroke-width="1.5"/>
                <text x="75" y="29" fill="#10b981" font-size="10" font-weight="bold" text-anchor="middle">Time(A) = 5 units = 25h</text>
                <rect x="0" y="42" width="240" height="20" rx="3" fill="#1e293b" stroke="#fbbf24" stroke-width="1.5"/>
                <text x="120" y="56" fill="#fbbf24" font-size="10" font-weight="bold" text-anchor="middle">Time(B) = 8 units = 40h</text>
              </g>
            `
          }
        }
      },

      // ---------------------------------------------------------------------
      // 8. QUANT: MIXTURE & ALLIGATION
      // ---------------------------------------------------------------------
      alligation: {
        id: 'alligation',
        title: 'Mixture & Alligation Visualizer',
        badge: '🧪 Mixture & Alligation',
        scenarios: {
          1: {
            id: 1,
            tabLabel: '1. Alligation Cross Rule',
            title: 'Scenario 1: The Alligation Cross Rule',
            legend: [
              { dotClass: 'dot-overlap', label: 'Cheaper Price (Rs.45)' },
              { dotClass: 'dot-shield', label: 'Dearer Price (Rs.60)' }
            ],
            premises: [
              { code: 'S1', text: 'Rice at Rs. 45/kg is mixed with Rice at Rs. 60/kg.' },
              { code: 'S2', text: 'The mixture is worth Rs. 54/kg.' }
            ],
            goldenRuleTitle: 'The Alligation Cross Ratio',
            goldenRuleText: 'Ratio = (D - M) : (M - C) = (60 - 54) : (54 - 45) = 6 : 9 = 2 : 3!',
            conclusions: [
              { id: 'c1', num: 1, text: 'Ratio of cheaper to dearer rice is 2 : 3', type: 'Definite', follows: true, statusLabel: 'Follows ✓', proofExplanation: '(60 - 54) / (54 - 45) = 6 / 9 = 2 / 3.', examHack: 'Cross-subtract: Ratio = (D-M) : (M-C).' },
              { id: 'c2', num: 2, text: 'Ratio is 3 : 2', type: 'Definite', follows: false, statusLabel: 'Does NOT Follow ✗', proofExplanation: 'Inverted order trap.', examHack: 'Cheaper quantity is opposite dearer deviation.' }
            ],
            generateSvg: () => `
              <rect width="100%" height="100%" fill="transparent"/>
              <g transform="translate(110, 70)">
                <circle cx="0" cy="0" r="24" fill="none" stroke="#38bdf8" stroke-width="2"/>
                <text x="0" y="4" fill="#38bdf8" font-size="11" font-weight="bold" text-anchor="middle">C: 45</text>
              </g>
              <g transform="translate(290, 70)">
                <circle cx="0" cy="0" r="24" fill="none" stroke="#ec4899" stroke-width="2"/>
                <text x="0" y="4" fill="#ec4899" font-size="11" font-weight="bold" text-anchor="middle">D: 60</text>
              </g>
              <g transform="translate(200, 135)">
                <circle cx="0" cy="0" r="26" fill="none" stroke="#fbbf24" stroke-width="2"/>
                <text x="0" y="4" fill="#fbbf24" font-size="12" font-weight="bold" text-anchor="middle">M: 54</text>
              </g>
              <line x1="130" y1="88" x2="270" y2="182" stroke="#475569" stroke-width="1.5"/>
              <line x1="270" y1="88" x2="130" y2="182" stroke="#475569" stroke-width="1.5"/>
              <g transform="translate(110, 200)">
                <rect x="-30" y="-15" width="60" height="30" rx="5" fill="#1e293b" stroke="#10b981" stroke-width="1.5"/>
                <text x="0" y="4" fill="#10b981" font-size="12" font-weight="bold" text-anchor="middle">6 (2)</text>
              </g>
              <g transform="translate(290, 200)">
                <rect x="-30" y="-15" width="60" height="30" rx="5" fill="#1e293b" stroke="#10b981" stroke-width="1.5"/>
                <text x="0" y="4" fill="#10b981" font-size="12" font-weight="bold" text-anchor="middle">9 (3)</text>
              </g>
              <text x="200" y="250" fill="#10b981" font-size="14" font-weight="bold" text-anchor="middle">RATIO = 2 : 3</text>
            `
          }
        }
      },

      // ---------------------------------------------------------------------
      // 9. QUANT: CI VS SI
      // ---------------------------------------------------------------------
      ci_si: {
        id: 'ci_si',
        title: 'CI vs SI Difference Visualizer',
        badge: '📈 CI vs SI Differences',
        scenarios: {
          1: {
            id: 1,
            tabLabel: '1. 2-Year CI-SI Difference',
            title: 'Scenario 1: 2-Year CI - SI Difference Formula',
            legend: [
              { dotClass: 'dot-overlap', label: 'Simple Interest Line' },
              { dotClass: 'dot-restriction', label: 'Delta Difference (D2)' }
            ],
            premises: [
              { code: 'S1', text: 'Principal P = Rs. 15,000 at Rate R = 10% per annum for 2 years.' }
            ],
            goldenRuleTitle: 'The 2-Year Difference Formula',
            goldenRuleText: '2-Year Difference D2 = P * (R/100)^2 = 15000 * (0.10)^2 = 15000 * 0.01 = Rs. 150! It is simply the interest on Year 1\'s interest (10% of 1500 = 150).',
            conclusions: [
              { id: 'c1', num: 1, text: '2-Year difference between CI and SI is Rs. 150', type: 'Definite', follows: true, statusLabel: 'Follows ✓', proofExplanation: 'D2 = 15000 * (10/100)^2 = 15000 * 0.01 = Rs. 150.', examHack: 'D2 = P*(R/100)^2.' },
              { id: 'c2', num: 2, text: 'Total 2-year Simple Interest is Rs. 3,000', type: 'Definite', follows: true, statusLabel: 'Follows ✓', proofExplanation: 'SI = 15000 * 10% * 2 = Rs. 3,000.', examHack: 'SI is flat linear growth.' }
            ],
            generateSvg: () => `
              <rect width="100%" height="100%" fill="transparent"/>
              <g transform="translate(60, 60)">
                <text x="0" y="0" fill="#38bdf8" font-size="12" font-weight="bold">Principal P = Rs. 15,000 (R = 10%)</text>
                <rect x="0" y="20" width="160" height="36" rx="4" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
                <text x="80" y="42" fill="#38bdf8" font-size="11" font-weight="bold" text-anchor="middle">Year 1 SI: Rs. 1500</text>
                <rect x="180" y="20" width="160" height="36" rx="4" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
                <text x="260" y="42" fill="#38bdf8" font-size="11" font-weight="bold" text-anchor="middle">Year 2 SI: Rs. 1500</text>
              </g>
              <g transform="translate(240, 150)">
                <line x1="0" y1="0" x2="0" y2="30" stroke="#ec4899" stroke-width="1.5"/>
                <rect x="-80" y="30" width="160" height="40" rx="6" fill="#1e293b" stroke="#ec4899" stroke-width="1.5"/>
                <text x="0" y="48" fill="#ec4899" font-size="10" font-weight="bold" text-anchor="middle">Interest on Int (10% of 1500):</text>
                <text x="0" y="62" fill="#f43f5e" font-size="12" font-weight="bold" text-anchor="middle">D2 = Rs. 150</text>
              </g>
            `
          }
        }
      }
    };
  }
}

// Global instances & aliases
window.bankVisualizer = new BankVisualizerEngine();
window.syllogismVisualizer = window.bankVisualizer;

// Initialize as soon as DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    window.bankVisualizer.init();
  });
} else {
  window.bankVisualizer.init();
}

// Global launcher helper to easily open visualizer for ANY topic & scenario
window.openVisualizer = function(topicId = 'syllogisms', scenarioId = null) {
  if (window.switchTab) {
    window.switchTab('reasoning');
  }
  const vennModeBtn = document.getElementById('reasoning-mode-venn-btn');
  if (vennModeBtn) {
    vennModeBtn.click();
  }
  if (window.bankVisualizer) {
    window.bankVisualizer.loadTopic(topicId, scenarioId);
  }
};

window.openSyllogismVisualizer = function(scenarioId = 4) {
  window.openVisualizer('syllogisms', scenarioId);
};
