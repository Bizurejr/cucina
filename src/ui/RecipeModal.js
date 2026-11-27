import { soundFX } from './sound.js';

function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export class RecipeModal {
  constructor(rootEl, { onClose, onDeleteDish }) {
    this.rootEl = rootEl;
    this.onClose = onClose;
    this.onDeleteDish = onDeleteDish;

    this.dish = null;
    this.mode = 'steps'; // 'steps' | 'ingredients'
    this.stepIndex = 0;
    this.checkedIngredients = new Set();
    this.completedSteps = new Set();
    this.plated = false;

    // Built-in step timer state
    this.timerRemaining = 0;
    this.timerRunning = false;
    this.timerInterval = null;

    this._bindEscape();
  }

  _bindEscape() {
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.dish) {
        this.close();
      }
    });
  }

  open(dish) {
    this._stopTimer();
    this.dish = dish;
    this.mode = 'steps';
    this.stepIndex = 0;
    this.checkedIngredients = new Set();
    this.completedSteps = new Set();
    this.plated = false;
    this._resetStepTimer();

    this.rootEl.classList.add('open');
    this.rootEl.setAttribute('aria-hidden', 'false');
    this.render();
  }

  close() {
    this._stopTimer();
    this.dish = null;
    this.rootEl.classList.remove('open');
    this.rootEl.setAttribute('aria-hidden', 'true');
    this.onClose?.();
  }

  _stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    this.timerRunning = false;
  }

  _resetStepTimer() {
    this._stopTimer();
    const step = this.dish?.steps?.[this.stepIndex];
    this.timerRemaining = step?.timerSeconds || 0;
  }

  _toggleTimer() {
    if (this.timerRemaining <= 0) return;
    soundFX.playClick();
    if (this.timerRunning) {
      this._stopTimer();
      this.render();
      return;
    }
    this.timerRunning = true;
    this.timerInterval = setInterval(() => {
      this.timerRemaining -= 1;
      if (this.timerRemaining <= 0) {
        this.timerRemaining = 0;
        this._stopTimer();
        soundFX.playTimerDone();
      }
      const clockEl = this.rootEl.querySelector('[data-timer-clock]');
      if (clockEl) {
        clockEl.textContent = formatClock(this.timerRemaining);
        if (this.timerRemaining === 0) {
          this.render();
        }
      }
    }, 1000);
    this.render();
  }

  render() {
    if (!this.dish) return;
    const d = this.dish;
    const accent = d.accent || '#00f0ff';
    const steps = d.steps?.length ? d.steps : [{ title: 'Cook with Soul', instruction: d.chefNote || 'Cook to perfection.', heat: 3, heatLabel: 'Medium', timerSeconds: 0 }];
    const step = steps[Math.min(this.stepIndex, steps.length - 1)];
    const fp = d.flavorProfile || { heat: (d.heatLevel || 3) * 20, umami: 85, crunch: 70, soul: 95 };

    const flames = Array.from({ length: 5 }, (_, i) =>
      `<span class="flame-pip ${i < (d.heatLevel || 3) ? 'lit' : ''}">🔥</span>`
    ).join('');

    const stepHeatBars = Array.from({ length: 5 }, (_, i) =>
      `<span class="heat-seg ${i < (step.heat || 3) ? 'hot' : ''}"></span>`
    ).join('');

    const stepPills = steps
      .map(
        (_, i) => `
          <button class="step-pill ${i === this.stepIndex ? 'active' : ''} ${this.completedSteps.has(i) ? 'done' : ''}" data-goto-step="${i}">
            <span>0${i + 1}</span>
          </button>`
      )
      .join('');

    const tagsHtml = (d.tags || [])
      .map((t) => `<span class="cyber-tag">${escapeHtml(t)}</span>`)
      .join('');

    const ingredientsHtml = (d.ingredients || [])
      .map((ing, i) => {
        const checked = this.checkedIngredients.has(i);
        return `
          <label class="ing-item ${checked ? 'checked' : ''}" data-toggle-ing="${i}">
            <span class="ing-box">${checked ? '✓' : ''}</span>
            <span class="ing-text">${escapeHtml(ing)}</span>
          </label>`;
      })
      .join('');

    this.rootEl.innerHTML = `
      <div class="modal-backdrop" data-close-modal></div>
      <div class="recipe-shell" style="--dish-accent: ${escapeHtml(accent)}">
        <button class="modal-close-btn" data-close-modal aria-label="Close recipe">✕</button>

        <aside class="recipe-visual-col">
          <div class="dish-art-frame">
            <img src="${escapeHtml(d.image)}" alt="${escapeHtml(d.name)}" />
            <div class="dish-art-scanline"></div>
            <span class="dish-vibe-chip">${escapeHtml(d.vibe || 'Sky-Kitchen Special')}</span>
          </div>

          <div class="dish-meta-strip">
            <div><span class="meta-k">PREP / COOK</span><strong>${escapeHtml(d.prepTime || '30 min')}</strong></div>
            <div><span class="meta-k">SERVES</span><strong>${escapeHtml(d.servings || 2)}</strong></div>
            <div><span class="meta-k">HEAT</span><div class="flame-row">${flames}</div></div>
          </div>

          <div class="flavor-telemetry">
            <div class="telemetry-title">FLAVOR TELEMETRY</div>
            ${['heat', 'umami', 'crunch', 'soul']
              .map(
                (k) => `
                <div class="tele-row">
                  <span>${k.toUpperCase()}</span>
                  <div class="tele-bar"><div class="tele-fill" style="width:${Math.min(100, fp[k] ?? 80)}%"></div></div>
                  <span class="tele-num">${fp[k] ?? 80}</span>
                </div>`
              )
              .join('')}
          </div>

          ${
            d.chefNote
              ? `<div class="chef-secret-box">
                  <span class="secret-badge">CHEF'S WOK NOTE</span>
                  <p>${escapeHtml(d.chefNote)}</p>
                </div>`
              : ''
          }
        </aside>

        <section class="recipe-main-col">
          <header class="recipe-header">
            <div class="recipe-kicker">ASTRO WOK // CULINARY DOSSIER ${d.isStarter ? '· SIGNATURE' : '· USER DROP'}</div>
            <h2>${escapeHtml(d.name)}</h2>
            <p class="recipe-sub">${escapeHtml(d.subtitle || '')}</p>
            <div class="tag-row">${tagsHtml}</div>
          </header>

          <div class="recipe-tabs">
            <button class="tab-btn ${this.mode === 'steps' ? 'active' : ''}" data-tab="steps">
              ⚡ LIVE COOK MODE <span class="tab-count">${steps.length}</span>
            </button>
            <button class="tab-btn ${this.mode === 'ingredients' ? 'active' : ''}" data-tab="ingredients">
              🥢 MISE EN PLACE <span class="tab-count">${this.checkedIngredients.size}/${(d.ingredients || []).length}</span>
            </button>
            ${
              !d.isStarter
                ? `<button class="tab-btn danger-tab" data-delete-dish="${escapeHtml(d.id)}">🗑 REMOVE</button>`
                : ''
            }
          </div>

          ${
            this.mode === 'ingredients'
              ? `
              <div class="ingredients-panel">
                <div class="panel-hint">Tap items to check off your prep station before firing up the wok.</div>
                <div class="ing-list">${ingredientsHtml || '<p class="muted">No ingredients listed.</p>'}</div>
                <div class="step-footer-actions">
                  <button class="cyber-btn primary" data-tab="steps">FIRE UP COOK MODE →</button>
                </div>
              </div>`
              : this.plated
              ? `
              <div class="plated-banner">
                <div class="plated-glow">✨ ORDER UP // DISH PLATED ✨</div>
                <h3>${escapeHtml(d.name)} is ready for the rooftop counter!</h3>
                <p>Grab a barstool under the constellations or toss another dish on the burner.</p>
                <div class="plated-actions">
                  <button class="cyber-btn" data-restart-steps>COOK AGAIN</button>
                  <button class="cyber-btn primary" data-close-modal>BACK TO SKY-KITCHEN</button>
                </div>
              </div>`
              : `
              <div class="cook-stage">
                <div class="step-rail">${stepPills}</div>

                <div class="step-card">
                  <div class="step-card-top">
                    <span class="step-num-badge">STEP 0${this.stepIndex + 1} / 0${steps.length}</span>
                    <div class="heat-meter">
                      <span class="heat-label">${escapeHtml(step.heatLabel || `Heat ${step.heat || 3}/5`)}</span>
                      <div class="heat-bars">${stepHeatBars}</div>
                    </div>
                  </div>

                  <h3 class="step-title">${escapeHtml(step.title)}</h3>
                  ${step.vibe ? `<div class="step-vibe-line">VIBE: ${escapeHtml(step.vibe)}</div>` : ''}
                  <p class="step-instruction">${escapeHtml(step.instruction)}</p>

                  ${
                    step.tip
                      ? `<div class="step-tip"><strong>PRO TIP:</strong> ${escapeHtml(step.tip)}</div>`
                      : ''
                  }

                  ${
                    step.timerSeconds > 0
                      ? `
                      <div class="step-timer-box ${this.timerRunning ? 'running' : ''} ${this.timerRemaining === 0 ? 'done' : ''}">
                        <div class="timer-left">
                          <span class="timer-label">${this.timerRemaining === 0 ? '🔔 TIMER COMPLETE!' : 'STEP TIMER'}</span>
                          <span class="timer-clock" data-timer-clock>${formatClock(this.timerRemaining)}</span>
                        </div>
                        <div class="timer-btns">
                          <button class="cyber-btn small primary" data-toggle-timer>
                            ${this.timerRunning ? 'PAUSE' : this.timerRemaining === 0 ? 'DONE' : 'START'}
                          </button>
                          <button class="cyber-btn small" data-reset-timer>RESET</button>
                        </div>
                      </div>`
                      : ''
                  }
                </div>

                <div class="step-footer-actions">
                  <button class="cyber-btn" data-prev-step ${this.stepIndex === 0 ? 'disabled' : ''}>← PREV</button>
                  <button class="cyber-btn primary" data-next-step>
                    ${this.stepIndex === steps.length - 1 ? '🔥 PLATE THIS DISH' : 'NEXT STEP →'}
                  </button>
                </div>
              </div>`
          }
        </section>
      </div>
    `;

    this._bindInteractions(steps);
  }

  _bindInteractions(steps) {
    this.rootEl.querySelectorAll('[data-close-modal]').forEach((el) => {
      el.addEventListener('click', () => {
        soundFX.playClick();
        this.close();
      });
    });

    this.rootEl.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundFX.playClick();
        this.mode = btn.dataset.tab;
        this.render();
      });
    });

    this.rootEl.querySelectorAll('[data-toggle-ing]').forEach((el) => {
      el.addEventListener('click', () => {
        soundFX.playClick();
        const idx = Number(el.dataset.toggleIng);
        if (this.checkedIngredients.has(idx)) this.checkedIngredients.delete(idx);
        else this.checkedIngredients.add(idx);
        this.render();
      });
    });

    this.rootEl.querySelectorAll('[data-goto-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundFX.playClick();
        this.stepIndex = Number(btn.dataset.gotoStep);
        this.plated = false;
        this._resetStepTimer();
        this.render();
      });
    });

    const prevBtn = this.rootEl.querySelector('[data-prev-step]');
    prevBtn?.addEventListener('click', () => {
      if (this.stepIndex > 0) {
        soundFX.playClick();
        this.stepIndex -= 1;
        this._resetStepTimer();
        this.render();
      }
    });

    const nextBtn = this.rootEl.querySelector('[data-next-step]');
    nextBtn?.addEventListener('click', () => {
      this.completedSteps.add(this.stepIndex);
      if (this.stepIndex < steps.length - 1) {
        soundFX.playClick();
        this.stepIndex += 1;
        this._resetStepTimer();
      } else {
        this._stopTimer();
        soundFX.playWokToss();
        this.plated = true;
      }
      this.render();
    });

    const restartBtn = this.rootEl.querySelector('[data-restart-steps]');
    restartBtn?.addEventListener('click', () => {
      soundFX.playClick();
      this.plated = false;
      this.stepIndex = 0;
      this.completedSteps.clear();
      this._resetStepTimer();
      this.render();
    });

    const timerToggle = this.rootEl.querySelector('[data-toggle-timer]');
    timerToggle?.addEventListener('click', () => this._toggleTimer());

    const timerReset = this.rootEl.querySelector('[data-reset-timer]');
    timerReset?.addEventListener('click', () => {
      soundFX.playClick();
      this._resetStepTimer();
      this.render();
    });

    const delBtn = this.rootEl.querySelector('[data-delete-dish]');
    delBtn?.addEventListener('click', () => {
      const id = delBtn.dataset.deleteDish;
      if (confirm(`Remove "${this.dish.name}" from your Sky-Kitchen?`)) {
        soundFX.playClick();
        this.onDeleteDish?.(id);
        this.close();
      }
    });
  }
}
