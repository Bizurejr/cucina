import { soundFX } from './sound.js';

const ACCENT_CHOICES = [
  { hex: '#d9a066', name: 'Brass' },
  { hex: '#c2703d', name: 'Ember' },
  { hex: '#a8b5a0', name: 'Sage' },
  { hex: '#b9a389', name: 'Linen' },
  { hex: '#9fb3c8', name: 'Slate' }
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
 * Quiet typographic placeholder when a dish is saved without a photo.
 */
function generatePlaceholderArt(title, accentHex) {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 640;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(320, 300, 40, 320, 320, 420);
  g.addColorStop(0, '#2a1f17');
  g.addColorStop(1, '#0e0b09');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 640, 640);

  ctx.strokeStyle = accentHex;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(320, 300, 170, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f3e9dc';
  ctx.font = 'italic 400 44px "Instrument Serif", Georgia, serif';
  const words = (title || 'Untitled').split(' ');
  const lines = [];
  let line = '';
  words.forEach((w) => {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > 260 && line) {
      lines.push(line);
      line = w;
    } else line = test;
  });
  lines.push(line);
  lines.slice(0, 3).forEach((l, i, arr) => ctx.fillText(l, 320, 300 + (i - (arr.length - 1) / 2) * 50));

  ctx.fillStyle = accentHex;
  ctx.font = '500 14px "Inter", sans-serif';
  ctx.fillText('C U C I N A', 320, 560);
  return c.toDataURL('image/jpeg', 0.9);
}

export class UploadModal {
  constructor(rootEl, { onPublish }) {
    this.rootEl = rootEl;
    this.onPublish = onPublish;
    this.isOpen = false;
    this.imageDataUrl = null;
    this.accent = '#d9a066';

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen) this.close();
    });
  }

  open() {
    this.isOpen = true;
    this.imageDataUrl = null;
    this.accent = '#d9a066';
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
          <div class="eyebrow">Your kitchen</div>
          <h2>Add a dish</h2>
          <p>A photo and the method. It goes on the counter inside, and stays saved in this browser.</p>
        </header>

        <form class="upload-form" id="dishUploadForm">
          <div class="upload-grid">
            <div class="upload-left">
              <div class="drop-zone" id="photoDropZone">
                <input type="file" id="dishPhotoInput" accept="image/*" hidden />
                <div class="drop-preview" id="dropPreview">
                  <svg class="drop-icon" viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.2"><rect x="3" y="6" width="18" height="14" rx="2"/><circle cx="12" cy="13" r="3.5"/><path d="M8 6l1.5-2h5L16 6"/></svg>
                  <strong>Drop a photo, or click to browse</strong>
                  <small>Cropped square. Optional.</small>
                </div>
              </div>

              <div class="field-group">
                <label>Accent</label>
                <div class="swatch-row">${swatches}</div>
              </div>

              <div class="two-col">
                <div class="field-group">
                  <label for="uPrepTime">Time</label>
                  <input id="uPrepTime" type="text" placeholder="e.g. 25 min" value="30 min" />
                </div>
                <div class="field-group">
                  <label for="uHeat">Heat</label>
                  <input id="uHeat" type="range" min="1" max="5" value="3" />
                  <span class="range-val" id="uHeatVal">3 / 5</span>
                </div>
              </div>

              <div class="field-group">
                <label for="uNotes">Chef's note</label>
                <textarea id="uNotes" rows="3" placeholder="The one thing that makes it work."></textarea>
              </div>
            </div>

            <div class="upload-right">
              <div class="field-group">
                <label for="uName">Name</label>
                <input id="uName" type="text" required placeholder="e.g. Smoked Suya Chili Noodles" />
              </div>

              <div class="two-col">
                <div class="field-group">
                  <label for="uVibe">Subtitle</label>
                  <input id="uVibe" type="text" placeholder="e.g. Charred onion, lime" />
                </div>
                <div class="field-group">
                  <label for="uTags">Tags</label>
                  <input id="uTags" type="text" placeholder="Suya, Noodles, Crispy" />
                </div>
              </div>

              <div class="field-group">
                <label for="uIngredients">Ingredients <em>one per line</em></label>
                <textarea id="uIngredients" rows="4" required placeholder="1 lb wide rice noodles&#10;2 tbsp suya spice blend&#10;3 cloves charred garlic&#10;Fresh scallions & lime"></textarea>
              </div>

              <div class="field-group">
                <label for="uSteps">Method <em>one step per line; add [5m] for a timer</em></label>
                <textarea id="uSteps" rows="5" required placeholder="Sear aromatics in a smoking wok with chili oil [2m]&#10;Toss noodles with suya glaze on blazing heat [3m]&#10;Plate hot with crushed peanuts & fresh lime"></textarea>
              </div>
            </div>
          </div>

          <div class="upload-footer">
            <button type="button" class="btn" id="fillDemoDishBtn">Fill example</button>
            <div class="upload-footer-right">
              <button type="button" class="btn" data-close-upload>Cancel</button>
              <button type="submit" class="btn primary">Save to kitchen</button>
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
      heatVal.textContent = `${v} / 5`;
    });

    // Photo dropzone + file picker
    const dropZone = this.rootEl.querySelector('#photoDropZone');
    const fileInput = this.rootEl.querySelector('#dishPhotoInput');
    const preview = this.rootEl.querySelector('#dropPreview');

    const handleFile = async (file) => {
      if (!file || !file.type.startsWith('image/')) return;
      try {
        this.imageDataUrl = await compressImageToDataUrl(file, 640);
        preview.innerHTML = `<img src="${this.imageDataUrl}" alt="Dish preview" /><span class="change-photo-pill">Change</span>`;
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
      this.rootEl.querySelector('#uVibe').value = 'Yaji, chili crisp, roasted peanut';
      this.rootEl.querySelector('#uTags').value = 'Suya, Wok Noodles, Spicy, Street Food';
      this.rootEl.querySelector('#uPrepTime').value = '20 min';
      heatInput.value = '4';
      heatVal.textContent = '4 / 5';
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
        'Finish with crushed peanuts and lime'
      ].join('\n');
    });

    // Form submit -> build dish object & publish!
    this.rootEl.querySelector('#dishUploadForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = this.rootEl.querySelector('#uName').value.trim();
      if (!name) return;

      const vibe = this.rootEl.querySelector('#uVibe').value.trim() || '';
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

      const heatLabels = ['Off heat', 'Low', 'Medium', 'High', 'Full flame'];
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
          title: cleanInstruction.split(/[,.;]/)[0].slice(0, 48),
          instruction: cleanInstruction,
          heat: stepHeat,
          heatLabel: heatLabels[stepHeat - 1],
          timerSeconds,
          vibe: i === 0 ? 'Ignition & aroma' : i === rawSteps.length - 1 ? 'Plate & shine' : 'Keep the wok moving'
        };
      });

      const image = this.imageDataUrl || generatePlaceholderArt(name, this.accent);

      const newDish = {
        name,
        subtitle: vibe,
        vibe,
        image,
        accent: this.accent,
        prepTime,
        servings: 2,
        heatLevel,
        tags: tags.length ? tags : ['Home cooking'],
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
