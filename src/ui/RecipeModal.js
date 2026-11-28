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
    const steps = d.steps?.length
      ? d.steps
      : [{ title: 'Method', instruction: d.chefNote || 'Cook, taste, adjust.', heat: 3, heatLabel: 'Medium', timerSeconds: 0 }];
    const step = steps[Math.min(this.stepIndex, steps.length - 1)];
    const total = String(steps.length).padStart(2, '0');
    const heatDots = (n) =>
      Array.from({ length: 5 }, (_, i) => `<i class="heat-dot ${i < n ? 'on' : ''}"></i>`).join('');

    const stepPills = steps
      .map(
        (_, i) => `
          <button class="step-pill ${i === this.stepIndex ? 'active' : ''} ${this.completedSteps.has(i) ? 'done' : ''}" data-goto-step="${i}" aria-label="Step ${i + 1}">
            ${String(i + 1).padStart(2, '0')}
          </button>`
      )
      .join('');

    const tagsLine = (d.tags || []).map(escapeHtml).join('<span class="sep">·</span>');

    const ingredientsHtml = (d.ingredients || [])
      .map((ing, i) => {
        const checked = this.checkedIngredients.has(i);
        return `
          <label class="ing-item ${checked ? 'checked' : ''}" data-toggle-ing="${i}">
            <span class="ing-box">${checked ? '<svg viewBox="0 0 12 12" width="10" height="10"><path d="M2 6.5l2.5 2.5L10 3.5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>' : ''}</span>
            <span class="ing-text">${escapeHtml(ing)}</span>
          </label>`;
      })
      .join('');

    this.rootEl.innerHTML = `
      <div class="modal-backdrop" data-close-modal></div>
      <div class="recipe-shell" role="dialog" aria-modal="true" aria-label="${escapeHtml(d.name)}">
        <button class="modal-close-btn" data-close-modal aria-label="Close recipe">
          <svg viewBox="0 0 14 14" width="12" height="12"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" stroke-width="1.4"/></svg>
        </button>

        <aside class="recipe-visual-col">
          <figure class="dish-art-frame">
            <img src="${escapeHtml(d.image)}" alt="${escapeHtml(d.name)}" />
          </figure>
          ${d.credit ? `<figcaption class="photo-credit">${escapeHtml(d.credit)}</figcaption>` : ''}

          <dl class="dish-meta-strip">
            <div><dt>Time</dt><dd>${escapeHtml(d.prepTime || '30 min')}</dd></div>
            <div><dt>Serves</dt><dd>${escapeHtml(d.servings || 2)}</dd></div>
            <div><dt>Heat</dt><dd class="heat-dots">${heatDots(d.heatLevel || 3)}</dd></div>
          </dl>

          ${
            d.chefNote
              ? `<blockquote class="chef-note">
                  <span class="eyebrow">From the chef</span>
                  <p>${escapeHtml(d.chefNote)}</p>
                </blockquote>`
              : ''
          }
        </aside>

        <section class="recipe-main-col">
          <header class="recipe-header">
            <div class="eyebrow">${d.isStarter ? 'House recipe' : 'From your kitchen'}</div>
            <h2>${escapeHtml(d.name)}</h2>
            ${d.subtitle ? `<p class="recipe-sub">${escapeHtml(d.subtitle)}</p>` : ''}
            ${tagsLine ? `<div class="tag-line">${tagsLine}</div>` : ''}
          </header>

          <nav class="recipe-tabs" role="tablist">
            <button class="tab-btn ${this.mode === 'steps' ? 'active' : ''}" data-tab="steps" role="tab">
              Method <span class="tab-count">${steps.length}</span>
            </button>
            <button class="tab-btn ${this.mode === 'ingredients' ? 'active' : ''}" data-tab="ingredients" role="tab">
              Ingredients <span class="tab-count">${this.checkedIngredients.size}/${(d.ingredients || []).length}</span>
            </button>
            <button class="tab-btn danger-tab" data-delete-dish="${escapeHtml(d.id)}">Remove</button>
          </nav>

          ${
            this.mode === 'ingredients'
              ? `
              <div class="ingredients-panel">
                <p class="panel-hint">Check items off as you set up your station.</p>
                <div class="ing-list">${ingredientsHtml || '<p class="panel-hint">No ingredients listed.</p>'}</div>
                <div class="step-footer-actions end">
                  <button class="btn primary" data-tab="steps">Begin method</button>
                </div>
              </div>`
              : this.plated
              ? `
              <div class="plated-banner">
                <div class="eyebrow">Service</div>
                <h3>${escapeHtml(d.name)} is ready.</h3>
                <p>Plate it, sit down, and take it outside if the sky is clear.</p>
                <div class="plated-actions">
                  <button class="btn" data-restart-steps>Start over</button>
                  <button class="btn primary" data-close-modal>Back to the kitchen</button>
                </div>
              </div>`
              : `
              <div class="cook-stage">
                <div class="step-rail">${stepPills}</div>

                <article class="step-card">
                  <div class="step-card-top">
                    <span class="step-num">Step ${String(this.stepIndex + 1).padStart(2, '0')} <span>/ ${total}</span></span>
                    <span class="heat-meter">
                      <span class="heat-label">${escapeHtml(step.heatLabel || `Heat ${step.heat || 3}/5`)}</span>
                      <span class="heat-dots">${heatDots(step.heat || 3)}</span>
                    </span>
                  </div>

                  <h3 class="step-title">${escapeHtml(step.title)}</h3>
                  <p class="step-instruction">${escapeHtml(step.instruction)}</p>

                  ${step.tip ? `<p class="step-tip"><span>Note</span>${escapeHtml(step.tip)}</p>` : ''}

                  ${
                    step.timerSeconds > 0
                      ? `
                      <div class="step-timer-box ${this.timerRunning ? 'running' : ''} ${this.timerRemaining === 0 ? 'done' : ''}">
                        <div class="timer-left">
                          <span class="timer-label">${this.timerRemaining === 0 ? 'Time' : 'Timer'}</span>
                          <span class="timer-clock" data-timer-clock>${formatClock(this.timerRemaining)}</span>
                        </div>
                        <div class="timer-btns">
                          <button class="btn small primary" data-toggle-timer>
                            ${this.timerRunning ? 'Pause' : this.timerRemaining === 0 ? 'Done' : 'Start'}
                          </button>
                          <button class="btn small" data-reset-timer>Reset</button>
                        </div>
                      </div>`
                      : ''
                  }
                </article>

                <div class="step-footer-actions">
                  <button class="btn" data-prev-step ${this.stepIndex === 0 ? 'disabled' : ''}>Previous</button>
                  <button class="btn primary" data-next-step>
                    ${this.stepIndex === steps.length - 1 ? 'Finish' : 'Next step'}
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
      if (confirm(`Remove "${this.dish.name}" from your kitchen?`)) {
        soundFX.playClick();
        this.onDeleteDish?.(id);
        this.close();
      }
    });
  }
}
