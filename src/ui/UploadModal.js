import { soundFX } from './sound.js';

const ACCENT_CHOICES = [
  { hex: '#ffb85c', name: 'Warm Amber' },
  { hex: '#ff7e29', name: 'Wok Ember' },
  { hex: '#9cdbff', name: 'Starlight Blue' },
  { hex: '#d4a373', name: 'Cedar Gold' },
  { hex: '#f48fb1', name: 'Midnight Rose' }
];

/**
 * Resize an uploaded image File into a crisp square-friendly JPEG data URL
 * (max 640px) so localStorage stays snappy and 3D dish pedestals look sharp.
 */
function compressImageToDataUrl(file, maxDim = 640) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        // Center-crop to 1:1 square so it frames beautifully in the 3D holo-station
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        const outSize = Math.min(maxDim, side);

        const canvas = document.createElement('canvas');
        canvas.width = outSize;
        canvas.height = outSize;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, sx, sy, side, side, 0, 0, outSize, outSize);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Generate a stylized cyberpunk fallback dish card image if user publishes
 * a quick recipe without uploading a photo first.
 */
function generateCyberDishArt(title, accentHex) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 512, 512);
  g.addColorStop(0, '#0a0f26');
  g.addColorStop(0.5, '#191038');
  g.addColorStop(1, '#071422');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Glowing neon rings
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.shadowColor = accentHex;
  ctx.shadowBlur = 24;
  ctx.beginPath();
  ctx.arc(256, 230, 128, 0, Math.PI * 2);
  ctx.stroke();

  ctx.font = '900 108px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🍜', 256, 235);

  ctx.shadowBlur = 12;
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 34px "Chakra Petch", sans-serif';
  const safe = (title || 'ASTRO SPECIAL').slice(0, 22).toUpperCase();
  ctx.fillText(safe, 256, 415);

  ctx.fillStyle = accentHex;
  ctx.font = '700 18px monospace';
  ctx.fillText('ASTRO WOK // USER DROP', 256, 458);

  return c.toDataURL('image/jpeg', 0.88);
}

export class UploadModal {
  constructor(rootEl, { onPublish }) {
    this.rootEl = rootEl;
    this.onPublish = onPublish;
    this.isOpen = false;
    this.imageDataUrl = null;
    this.accent = '#ffb85c';

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen) this.close();
    });
  }

  open() {
    this.isOpen = true;
    this.imageDataUrl = null;
    this.accent = '#ffb85c';
    this.rootEl.classList.add('open');
    this.rootEl.setAttribute('aria-hidden', 'false');
    this.render();
  }

  close() {
    this.isOpen = false;
    this.rootEl.classList.remove('open');
    this.rootEl.setAttribute('aria-hidden', 'true');
  }

  render() {
    const swatches = ACCENT_CHOICES.map(
      (c) => `
        <button type="button" class="accent-swatch ${this.accent === c.hex ? 'active' : ''}"
          style="--sw:${c.hex}" data-pick-accent="${c.hex}" title="${c.name}"></button>`
    ).join('');

    this.rootEl.innerHTML = `
      <div class="modal-backdrop" data-close-upload></div>
      <div class="upload-shell" style="--dish-accent: ${this.accent}">
        <button class="modal-close-btn" data-close-upload aria-label="Close uploader">✕</button>

        <header class="upload-header">
          <div class="recipe-kicker">CUCINA // MY KITCHEN ARCHIVE</div>
          <h2>Add a Dish You Cooked</h2>
          <p>Upload a photo and recipe from your own cooking — it will be plated warm right on the counter inside the kitchen (saved locally in your browser).</p>
        </header>

        <form class="upload-form" id="dishUploadForm">
          <div class="upload-grid">
            <div class="upload-left">
              <div class="drop-zone" id="photoDropZone">
                <input type="file" id="dishPhotoInput" accept="image/*" hidden />
                <div class="drop-preview" id="dropPreview">
                  <span class="drop-icon">📸</span>
                  <strong>Drop dish photo here or click to browse</strong>
                  <small>Auto-cropped to crisp 1:1 holo card · Optional (cyber art auto-generated if skipped)</small>
                </div>
              </div>

              <div class="field-group">
                <label>HOLO NEON ACCENT</label>
                <div class="swatch-row">${swatches}</div>
              </div>

              <div class="two-col">
                <div class="field-group">
                  <label for="uPrepTime">PREP / COOK TIME</label>
                  <input id="uPrepTime" type="text" placeholder="e.g. 25 min" value="30 min" />
                </div>
                <div class="field-group">
                  <label for="uHeat">HEAT LEVEL (1–5)</label>
                  <input id="uHeat" type="range" min="1" max="5" value="3" />
                  <span class="range-val" id="uHeatVal">🔥🔥🔥 (3/5)</span>
                </div>
              </div>

              <div class="field-group">
                <label for="uNotes">CHEF'S SECRET NOTE</label>
                <textarea id="uNotes" rows="3" placeholder="The key trick, spice swap, or midnight vibe behind this dish..."></textarea>
              </div>
            </div>

            <div class="upload-right">
              <div class="field-group">
                <label for="uName">DISH NAME *</label>
                <input id="uName" type="text" required placeholder="e.g. Smoked Suya Chili Noodles" />
              </div>

              <div class="two-col">
                <div class="field-group">
                  <label for="uVibe">VIBE / SUBTITLE</label>
                  <input id="uVibe" type="text" placeholder="e.g. Late-Night Rooftop Heat" />
                </div>
                <div class="field-group">
                  <label for="uTags">TAGS (comma separated)</label>
                  <input id="uTags" type="text" placeholder="Suya, Noodles, Crispy" />
                </div>
              </div>

              <div class="field-group">
                <label for="uIngredients">INGREDIENTS (one per line) *</label>
                <textarea id="uIngredients" rows="4" required placeholder="1 lb wide rice noodles&#10;2 tbsp suya spice blend&#10;3 cloves charred garlic&#10;Fresh scallions & lime"></textarea>
              </div>

              <div class="field-group">
                <label for="uSteps">COOKING STEPS (one step per line · optional [5m] timer tag) *</label>
                <textarea id="uSteps" rows="5" required placeholder="Sear aromatics in a smoking wok with chili oil [2m]&#10;Toss noodles with suya glaze on blazing heat [3m]&#10;Plate hot with crushed peanuts & fresh lime"></textarea>
              </div>
            </div>
          </div>

          <div class="upload-footer">
            <button type="button" class="cyber-btn" id="fillDemoDishBtn">Fill Example</button>
            <div class="upload-footer-right">
              <button type="button" class="cyber-btn" data-close-upload>Cancel</button>
              <button type="submit" class="cyber-btn primary">✨ Plate in Kitchen</button>
            </div>
          </div>
        </form>
      </div>
    `;

    this._bindEvents();
  }

  _bindEvents() {
    this.rootEl.querySelectorAll('[data-close-upload]').forEach((el) => {
      el.addEventListener('click', () => {
        soundFX.playClick();
        this.close();
      });
    });

    // Accent swatches
    this.rootEl.querySelectorAll('[data-pick-accent]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundFX.playClick();
        this.accent = btn.dataset.pickAccent;
        this.rootEl.querySelector('.upload-shell').style.setProperty('--dish-accent', this.accent);
        this.rootEl.querySelectorAll('[data-pick-accent]').forEach((b) =>
          b.classList.toggle('active', b === btn)
        );
      });
    });

    // Heat slider label
    const heatInput = this.rootEl.querySelector('#uHeat');
    const heatVal = this.rootEl.querySelector('#uHeatVal');
    heatInput.addEventListener('input', () => {
      const v = Number(heatInput.value);
      heatVal.textContent = `${'🔥'.repeat(v)} (${v}/5)`;
    });

    // Photo dropzone + file picker
    const dropZone = this.rootEl.querySelector('#photoDropZone');
    const fileInput = this.rootEl.querySelector('#dishPhotoInput');
    const preview = this.rootEl.querySelector('#dropPreview');

    const handleFile = async (file) => {
      if (!file || !file.type.startsWith('image/')) return;
      try {
        this.imageDataUrl = await compressImageToDataUrl(file, 640);
        preview.innerHTML = `<img src="${this.imageDataUrl}" alt="Dish preview" /><span class="change-photo-pill">CHANGE PHOTO</span>`;
        dropZone.classList.add('has-image');
      } catch (err) {
        alert('Could not process that image. Please try another JPG/PNG.');
      }
    };

    dropZone.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => handleFile(e.target.files?.[0]));
    dropZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropZone.classList.add('dragover');
    });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
    dropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropZone.classList.remove('dragover');
      handleFile(e.dataTransfer?.files?.[0]);
    });

    // Quick example filler so users can test spawning in 1 click
    this.rootEl.querySelector('#fillDemoDishBtn').addEventListener('click', () => {
      soundFX.playClick();
      this.rootEl.querySelector('#uName').value = 'Midnight Suya Chili Noodles';
      this.rootEl.querySelector('#uVibe').value = 'Lagos-to-Neo-Tokyo Wok Fire';
      this.rootEl.querySelector('#uTags').value = 'Suya, Wok Noodles, Spicy, Street Food';
      this.rootEl.querySelector('#uPrepTime').value = '20 min';
      heatInput.value = '4';
      heatVal.textContent = '🔥🔥🔥🔥 (4/5)';
      this.rootEl.querySelector('#uNotes').value =
        'Toast the suya peanut-ginger spice in hot oil for just 15 seconds so the aroma explodes without scorching.';
      this.rootEl.querySelector('#uIngredients').value = [
        '12 oz hand-pulled wheat noodles',
        '3 tbsp smoky Nigerian suya spice (yaji)',
        '8 oz seared beef strips or crispy oyster mushrooms',
        '2 tbsp chili crisp + 2 tbsp dark soy + 1 tbsp honey',
        'Charred red onion petals, scallions & crushed roasted peanuts'
      ].join('\n');
      this.rootEl.querySelector('#uSteps').value = [
        'Boil noodles until bouncy, drain, and toss with a drop of sesame oil [4m]',
        'Sear beef or mushrooms in a smoking wok with charred red onion petals [3m]',
        'Bloom suya spice, chili crisp, dark soy, and honey, then wok-toss noodles on blazing heat [2m]',
        'Plate high under neon lights with crushed peanuts and lime'
      ].join('\n');
    });

    // Form submit -> build dish object & publish!
    this.rootEl.querySelector('#dishUploadForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = this.rootEl.querySelector('#uName').value.trim();
      if (!name) return;

      const vibe = this.rootEl.querySelector('#uVibe').value.trim() || 'Homemade Sky-Kitchen Drop';
      const prepTime = this.rootEl.querySelector('#uPrepTime').value.trim() || '30 min';
      const heatLevel = Number(heatInput.value) || 3;
      const chefNote = this.rootEl.querySelector('#uNotes').value.trim();

      const tags = this.rootEl
        .querySelector('#uTags')
        .value.split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const ingredients = this.rootEl
        .querySelector('#uIngredients')
        .value.split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const rawSteps = this.rootEl
        .querySelector('#uSteps')
        .value.split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const heatLabels = ['Finish & Glow', 'Low Simmer', 'Steady Sizzle', 'High Sear', 'Wok Hei Inferno'];
      const steps = rawSteps.map((line, i) => {
        // Parse optional [Xm] or [Xs] timer shorthand inside step line
        let timerSeconds = 0;
        const mMatch = line.match(/\[(\d+)\s*m\]/i);
        const sMatch = line.match(/\[(\d+)\s*s\]/i);
        if (mMatch) timerSeconds = Number(mMatch[1]) * 60;
        else if (sMatch) timerSeconds = Number(sMatch[1]);
        const cleanInstruction = line.replace(/\[\d+\s*[ms]\]/gi, '').trim();

        const stepHeat = i === rawSteps.length - 1 ? 1 : Math.min(5, Math.max(2, heatLevel));
        return {
          title: `Phase 0${i + 1}`,
          instruction: cleanInstruction,
          heat: stepHeat,
          heatLabel: heatLabels[stepHeat - 1],
          timerSeconds,
          vibe: i === 0 ? 'Ignition & aroma' : i === rawSteps.length - 1 ? 'Plate & shine' : 'Keep the wok moving'
        };
      });

      const image = this.imageDataUrl || generateCyberDishArt(name, this.accent);

      const newDish = {
        name,
        subtitle: vibe,
        vibe,
        image,
        accent: this.accent,
        prepTime,
        servings: 2,
        heatLevel,
        tags: tags.length ? tags : ['User Drop', 'Astro Wok'],
        flavorProfile: {
          heat: Math.min(100, heatLevel * 20),
          umami: 88,
          crunch: 78,
          soul: 100
        },
        chefNote,
        ingredients,
        steps
      };

      soundFX.playWokToss();
      this.onPublish?.(newDish);
      this.close();
    });
  }
}
