import * as THREE from 'three';

/**
 * 3D Cyberpunk Anime Sky-Kitchen World
 *
 * Builds the floating neo-rooftop cyber-deck, distant skyline below the clouds,
 * L-shaped neon kitchen counter, overhead ASTRO WOK neon gantry & lanterns,
 * transparent 2.5D anime chef with animated wok-toss + fiery particle systems,
 * and dynamic interactive holographic 3D dish stations.
 */
export class KitchenWorld {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.textureLoader = new THREE.TextureLoader();
    this.dishStations = []; // { dish, group, cardMesh, hitMesh, ringMesh, basePos, hoverAmt, steam }
    this.interactiveMeshes = []; // Raycast targets (dishes + chef)
    this.lanterns = [];

    this.wokBurst = 0; // Triggers flame & toss surge when > 0
    this.nextAutoToss = 3.2;

    this._setupLighting();
    this._buildSkyline();
    this._buildFloatingDeck();
    this._buildKitchenCounter();
    this._buildOverheadGantry();
    this._buildAnimeChef();
    this._buildWokParticles();
  }

  _setupLighting() {
    const hemi = new THREE.HemisphereLight(0x5599ff, 0x1e0e32, 0.9);
    this.scene.add(hemi);

    // Key cyan moonlight from sky-left
    const cyanDir = new THREE.DirectionalLight(0x58e8ff, 1.35);
    cyanDir.position.set(-10, 14, 10);
    this.scene.add(cyanDir);

    // Magenta rim light from right
    const magDir = new THREE.DirectionalLight(0xff3c98, 1.0);
    magDir.position.set(12, 8, -6);
    this.scene.add(magDir);

    // Dynamic fiery amber light right at the chef's wok
    this.wokLight = new THREE.PointLight(0xff8c1a, 5.2, 13, 1.5);
    this.wokLight.position.set(-0.55, 2.35, -0.95);
    this.root.add(this.wokLight);

    // Soft cyan fill on the chef's face & front counter
    this.counterGlow = new THREE.PointLight(0x00f0ff, 2.6, 12, 1.6);
    this.counterGlow.position.set(0, 2.2, 2.6);
    this.root.add(this.counterGlow);

    // Warm overhead lantern fill
    const lanternLight = new THREE.PointLight(0xffa94d, 2.0, 10, 1.6);
    lanternLight.position.set(2.8, 3.8, -0.5);
    this.root.add(lanternLight);
  }

  _createDeckTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#0c1020';
    ctx.fillRect(0, 0, 512, 512);

    // Wet slate tile grid
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.16)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 512; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
    }

    // Subtle puddle reflections & diagonal hazard micro-marks
    for (let i = 0; i < 18; i++) {
      const gx = (i * 97) % 512;
      const gy = (i * 173) % 512;
      const gr = ctx.createRadialGradient(gx, gy, 4, gx, gy, 55);
      gr.addColorStop(0, i % 2 === 0 ? 'rgba(0, 240, 255, 0.14)' : 'rgba(255, 42, 133, 0.12)');
      gr.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = gr;
      ctx.fillRect(gx - 60, gy - 60, 120, 120);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _createNeonSignTexture() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 256;
    const ctx = c.getContext('2d');

    // Deep glass backing
    ctx.fillStyle = '#070917';
    ctx.fillRect(0, 0, 1024, 256);

    // Outer neon border
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 8;
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 22;
    ctx.strokeRect(18, 18, 988, 220);

    // Inner magenta accent corners
    ctx.strokeStyle = '#ff2a85';
    ctx.lineWidth = 4;
    ctx.shadowColor = '#ff2a85';
    ctx.shadowBlur = 14;
    ctx.strokeRect(30, 30, 964, 196);

    // Main title: ASTRO WOK
    ctx.font = '900 112px "Chakra Petch", "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Glow pass
    ctx.fillStyle = '#00f0ff';
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 32;
    ctx.fillText('ASTRO', 345, 118);

    ctx.fillStyle = '#ff9e00';
    ctx.shadowColor = '#ff5e00';
    ctx.shadowBlur = 34;
    ctx.fillText('WOK', 745, 118);

    // Crisp white-hot core
    ctx.shadowBlur = 6;
    ctx.fillStyle = '#e8ffff';
    ctx.fillText('ASTRO', 345, 118);
    ctx.fillStyle = '#fff5db';
    ctx.fillText('WOK', 745, 118);

    // Sub-tag
    ctx.font = '700 30px "JetBrains Mono", monospace';
    ctx.fillStyle = '#ff5eb3';
    ctx.shadowColor = '#ff2a85';
    ctx.shadowBlur = 16;
    ctx.fillText('星鍋 // SKY-KITCHEN · LATE-NIGHT ORBITAL FLAME', 512, 194);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _buildSkyline() {
    // Distant neo-city towers rising from below the floating kitchen deck
    const skyline = new THREE.Group();
    const towerMat = new THREE.MeshStandardMaterial({
      color: 0x090d1c,
      roughness: 0.7,
      metalness: 0.4
    });

    const neonColors = [0x00f0ff, 0xff2a85, 0xff9e00, 0x8b5cf6];
    let seed = 88421;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let i = 0; i < 46; i++) {
      const angle = (i / 46) * Math.PI * 2 + (rand() - 0.5) * 0.1;
      const dist = 34 + rand() * 34;
      const w = 2.4 + rand() * 4.2;
      const d = 2.4 + rand() * 4.2;
      const h = 14 + rand() * 24;

      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), towerMat);
      mesh.position.set(
        Math.cos(angle) * dist,
        -24 + h * 0.5,
        Math.sin(angle) * dist
      );
      skyline.add(mesh);

      // Glowing neon roof strip or beacon
      const col = neonColors[i % neonColors.length];
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.92, 0.28, d * 0.92),
        new THREE.MeshBasicMaterial({ color: col })
      );
      strip.position.set(mesh.position.x, mesh.position.y + h * 0.5 + 0.15, mesh.position.z);
      skyline.add(strip);
    }

    this.root.add(skyline);
  }

  _buildFloatingDeck() {
    const deckTex = this._createDeckTexture();

    // Main octagonal floating cyber-rooftop platform
    const deckGeo = new THREE.CylinderGeometry(7.2, 6.2, 0.65, 8);
    const deckMat = new THREE.MeshStandardMaterial({
      map: deckTex,
      roughness: 0.28,
      metalness: 0.68
    });
    const deck = new THREE.Mesh(deckGeo, deckMat);
    deck.position.y = -0.325;
    deck.rotation.y = Math.PI / 8;
    this.root.add(deck);

    // Glowing cyan perimeter ring around deck edge
    const edgeRingGeo = new THREE.RingGeometry(6.78, 6.95, 8);
    const edgeRingMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      side: THREE.DoubleSide
    });
    const edgeRing = new THREE.Mesh(edgeRingGeo, edgeRingMat);
    edgeRing.rotation.x = -Math.PI / 2;
    edgeRing.rotation.z = Math.PI / 8;
    edgeRing.position.y = 0.015;
    this.root.add(edgeRing);

    // Anti-gravity thruster rings pulsing underneath the floating deck
    this.thrusterRings = [];
    const ringSpecs = [
      { r: 4.5, y: -0.95, color: 0x00f0ff },
      { r: 3.1, y: -1.45, color: 0xff2a85 },
      { r: 1.8, y: -1.9, color: 0x00f0ff }
    ];
    ringSpecs.forEach((spec) => {
      const mesh = new THREE.Mesh(
        new THREE.TorusGeometry(spec.r, 0.065, 10, 48),
        new THREE.MeshBasicMaterial({
          color: spec.color,
          transparent: true,
          opacity: 0.78
        })
      );
      mesh.rotation.x = Math.PI / 2;
      mesh.position.y = spec.y;
      this.root.add(mesh);
      this.thrusterRings.push(mesh);
    });

    // Subtle safety railing pillars at back-sides of rooftop
    const postMat = new THREE.MeshStandardMaterial({ color: 0x1b233a, metalness: 0.85, roughness: 0.25 });
    const railGlowMat = new THREE.MeshBasicMaterial({ color: 0xff2a85 });
    const backAngles = [-2.5, -2.05, -1.57, -1.09, -0.64];
    for (let i = 0; i < backAngles.length; i++) {
      const a = backAngles[i];
      const px = Math.cos(a) * 6.35;
      const pz = Math.sin(a) * 6.35;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.05, 0.12), postMat);
      post.position.set(px, 0.52, pz);
      this.root.add(post);

      if (i < backAngles.length - 1) {
        const na = backAngles[i + 1];
        const nx = Math.cos(na) * 6.35;
        const nz = Math.sin(na) * 6.35;
        const dx = nx - px;
        const dz = nz - pz;
        const len = Math.hypot(dx, dz);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.05), railGlowMat);
        rail.position.set((px + nx) / 2, 0.96, (pz + nz) / 2);
        rail.rotation.y = -Math.atan2(dz, dx);
        this.root.add(rail);
      }
    }
  }

  _buildKitchenCounter() {
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x121829,
      roughness: 0.42,
      metalness: 0.72
    });
    const topMat = new THREE.MeshStandardMaterial({
      color: 0x1c253d,
      roughness: 0.18,
      metalness: 0.82
    });
    const cyanNeon = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
    const amberNeon = new THREE.MeshBasicMaterial({ color: 0xff9e00 });
    const magNeon = new THREE.MeshBasicMaterial({ color: 0xff2a85 });

    // Front main counter bar (in front of chef, where dishes float!)
    const frontBody = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.12, 1.15), bodyMat);
    frontBody.position.set(0, 0.56, 0.55);
    this.root.add(frontBody);

    const frontTop = new THREE.Mesh(new THREE.BoxGeometry(6.65, 0.11, 1.35), topMat);
    frontTop.position.set(0, 1.17, 0.55);
    this.root.add(frontTop);

    // Neon trim strips on front counter
    const topStrip = new THREE.Mesh(new THREE.BoxGeometry(6.68, 0.04, 0.05), cyanNeon);
    topStrip.position.set(0, 1.15, 1.23);
    this.root.add(topStrip);

    const kickStrip = new THREE.Mesh(new THREE.BoxGeometry(6.42, 0.05, 0.05), magNeon);
    kickStrip.position.set(0, 0.08, 1.14);
    this.root.add(kickStrip);

    // Left L-wing prep counter
    const leftBody = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.12, 3.2), bodyMat);
    leftBody.position.set(-2.95, 0.56, -1.4);
    this.root.add(leftBody);

    const leftTop = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.11, 3.35), topMat);
    leftTop.position.set(-2.95, 1.17, -1.4);
    this.root.add(leftTop);

    const leftStrip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 3.36), cyanNeon);
    leftStrip.position.set(-3.6, 1.15, -1.4);
    this.root.add(leftStrip);

    // Glowing induction wok burner ring right beneath the chef's wok
    const burnerOuter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.74, 0.07, 32),
      new THREE.MeshStandardMaterial({ color: 0x0b0f1b, metalness: 0.9, roughness: 0.2 })
    );
    burnerOuter.position.set(-0.62, 1.25, 0.25);
    this.root.add(burnerOuter);

    this.burnerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.045, 12, 36),
      amberNeon
    );
    this.burnerRing.rotation.x = Math.PI / 2;
    this.burnerRing.position.set(-0.62, 1.29, 0.25);
    this.root.add(this.burnerRing);

    // Cyberpunk spice jars & stacked bowls on the left wing
    const jarColors = [0xff5e00, 0x00f0ff, 0xb6ff2e, 0xff2a85, 0xffd000];
    jarColors.forEach((hex, idx) => {
      const jar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.09, 0.26, 12),
        new THREE.MeshStandardMaterial({
          color: hex,
          emissive: hex,
          emissiveIntensity: 0.45,
          roughness: 0.2,
          metalness: 0.1
        })
      );
      jar.position.set(-3.1, 1.36, -0.55 - idx * 0.34);
      this.root.add(jar);

      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.095, 0.05, 12),
        topMat
      );
      cap.position.set(-3.1, 1.51, -0.55 - idx * 0.34);
      this.root.add(cap);
    });

    // Stack of glossy dark ramen bowls on right back corner
    const bowlMat = new THREE.MeshStandardMaterial({ color: 0x19233d, roughness: 0.2, metalness: 0.6 });
    for (let i = 0; i < 3; i++) {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.14, 20), bowlMat);
      bowl.position.set(2.65, 1.3 + i * 0.13, 0.35);
      this.root.add(bowl);
    }

    // Two sleek cyber barstools in front of the counter
    [-1.75, 1.75].forEach((sx) => {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.06, 16), topMat);
      base.position.set(sx, 0.03, 2.05);
      this.root.add(base);

      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.78, 12), topMat);
      stem.position.set(sx, 0.42, 2.05);
      this.root.add(stem);

      const seat = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.28, 0.1, 20),
        new THREE.MeshStandardMaterial({ color: 0x181d33, roughness: 0.35, metalness: 0.5 })
      );
      seat.position.set(sx, 0.84, 2.05);
      this.root.add(seat);

      const seatGlow = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.018, 8, 28), cyanNeon);
      seatGlow.rotation.x = Math.PI / 2;
      seatGlow.position.set(sx, 0.83, 2.05);
      this.root.add(seatGlow);
    });
  }

  _buildOverheadGantry() {
    const trussMat = new THREE.MeshStandardMaterial({
      color: 0x151c30,
      metalness: 0.85,
      roughness: 0.3
    });

    // Two tall rear support pillars + overhead beam framing the chef
    [-3.3, 3.3].forEach((px) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.22, 5.4, 0.22), trussMat);
      col.position.set(px, 2.7, -2.55);
      this.root.add(col);

      // Vertical cyan accent LED strip on inner pillar face
      const led = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 4.9, 0.04),
        new THREE.MeshBasicMaterial({ color: 0x00f0ff })
      );
      led.position.set(px + (px < 0 ? 0.12 : -0.12), 2.7, -2.44);
      this.root.add(led);
    });

    const beam = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.24, 0.26), trussMat);
    beam.position.set(0, 5.35, -2.55);
    this.root.add(beam);

    // ASTRO WOK Glowing Neon Sign mounted on the overhead gantry
    const signTex = this._createNeonSignTexture();
    const signGeo = new THREE.PlaneGeometry(5.6, 1.4);
    const signMat = new THREE.MeshBasicMaterial({
      map: signTex,
      transparent: false
    });
    this.neonSign = new THREE.Mesh(signGeo, signMat);
    this.neonSign.position.set(0, 5.55, -2.38);
    this.root.add(this.neonSign);

    // Back casing for neon sign
    const signBack = new THREE.Mesh(new THREE.BoxGeometry(5.72, 1.5, 0.14), trussMat);
    signBack.position.set(0, 5.55, -2.48);
    this.root.add(signBack);

    // Hanging warm izakaya cyber-lanterns on left and right of the gantry
    const lanternPositions = [
      { x: -3.5, y: 4.35, z: -1.65, color: 0xff9e00 },
      { x: 3.5, y: 4.35, z: -1.65, color: 0xff2a85 },
      { x: 3.15, y: 4.55, z: -0.35, color: 0xff9e00 }
    ];

    lanternPositions.forEach((lp, i) => {
      const grp = new THREE.Group();
      grp.position.set(lp.x, lp.y + 0.65, lp.z);

      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.55, 6), trussMat);
      cord.position.y = -0.28;
      grp.add(cord);

      const body = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.24, 0.34, 8, 16),
        new THREE.MeshBasicMaterial({ color: lp.color })
      );
      body.position.y = -0.75;
      grp.add(body);

      const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.08, 12), trussMat);
      capTop.position.y = -0.45;
      grp.add(capTop);

      const capBot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.08, 12), trussMat);
      capBot.position.y = -1.05;
      grp.add(capBot);

      this.root.add(grp);
      this.lanterns.push({ grp, phase: i * 1.9 });
    });
  }

  _buildAnimeChef() {
    this.chefGroup = new THREE.Group();
    // Stand behind the counter so the chef's upper body, smiling face, and flaming wok tower above the counter!
    this.chefGroup.position.set(0.32, 0.0, -0.95);
    this.root.add(this.chefGroup);

    const chefTex = this.textureLoader.load('./assets/chef.png', (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
    });

    // chef.png aspect ratio is 591 x 1160 (0.5095)
    const chefH = 4.35;
    const chefW = chefH * (591 / 1160);

    const chefMat = new THREE.MeshBasicMaterial({
      map: chefTex,
      transparent: true,
      alphaTest: 0.08,
      side: THREE.DoubleSide
    });

    this.chefMesh = new THREE.Mesh(new THREE.PlaneGeometry(chefW, chefH), chefMat);
    this.chefMesh.position.y = chefH * 0.5 + 0.06;
    this.chefMesh.userData = { type: 'chef' };
    this.chefGroup.add(this.chefMesh);
    this.interactiveMeshes.push(this.chefMesh);

    // Subtle soft cyan-amber rim aura disc behind the chef for anime pop
    const auraCanvas = document.createElement('canvas');
    auraCanvas.width = 256;
    auraCanvas.height = 256;
    const actx = auraCanvas.getContext('2d');
    const g = actx.createRadialGradient(128, 128, 12, 128, 128, 124);
    g.addColorStop(0, 'rgba(255, 160, 40, 0.34)');
    g.addColorStop(0.5, 'rgba(0, 240, 255, 0.16)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    actx.fillStyle = g;
    actx.fillRect(0, 0, 256, 256);

    const auraTex = new THREE.CanvasTexture(auraCanvas);
    const auraMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3.5, 4.2),
      new THREE.MeshBasicMaterial({
        map: auraTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    auraMesh.position.set(-0.1, 2.55, -0.18);
    this.chefGroup.add(auraMesh);
  }

  _buildWokParticles() {
    // 1. Live Wok Flame + Spice Ember Sparks erupting from the chef's wok
    const count = 95;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    this.flameParticles = [];
    const flameOrigin = new THREE.Vector3(-0.34, 2.48, -0.78);
    this.flameOrigin = flameOrigin;

    for (let i = 0; i < count; i++) {
      const isSpice = i >= 65;
      const p = {
        isSpice,
        life: Math.random(),
        speed: isSpice ? 1.5 + Math.random() * 1.4 : 1.0 + Math.random() * 1.2,
        vx: (Math.random() - 0.5) * (isSpice ? 0.9 : 0.42),
        vz: (Math.random() - 0.5) * (isSpice ? 0.7 : 0.38),
        x: flameOrigin.x,
        y: flameOrigin.y,
        z: flameOrigin.z
      };
      this.flameParticles.push(p);

      const c = isSpice
        ? new THREE.Color(i % 2 === 0 ? 0xb6ff2e : 0x00f0ff)
        : new THREE.Color(i % 3 === 0 ? 0xff4d00 : i % 3 === 1 ? 0xffa600 : 0xfff099);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
      sizes[i] = isSpice ? 0.14 : 0.34;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // Soft circular particle sprite
    const spCanvas = document.createElement('canvas');
    spCanvas.width = 64;
    spCanvas.height = 64;
    const sctx = spCanvas.getContext('2d');
    const sg = sctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    sg.addColorStop(0, 'rgba(255,255,255,1)');
    sg.addColorStop(0.45, 'rgba(255,220,160,0.75)');
    sg.addColorStop(1, 'rgba(255,120,0,0)');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 64, 64);
    const spTex = new THREE.CanvasTexture(spCanvas);

    const mat = new THREE.PointsMaterial({
      size: 0.34,
      map: spTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.flamePoints = new THREE.Points(geo, mat);
    this.root.add(this.flamePoints);

    // 2. Rising ambient culinary steam wisps
    const steamCount = 28;
    const steamPos = new Float32Array(steamCount * 3);
    this.steamParticles = [];
    for (let i = 0; i < steamCount; i++) {
      this.steamParticles.push({
        life: Math.random(),
        speed: 0.32 + Math.random() * 0.28,
        driftX: (Math.random() - 0.5) * 0.25,
        phase: Math.random() * Math.PI * 2
      });
    }
    const steamGeo = new THREE.BufferGeometry();
    steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPos, 3));
    const steamMat = new THREE.PointsMaterial({
      size: 0.72,
      map: spTex,
      color: 0x9cecff,
      transparent: true,
      opacity: 0.18,
      depthWrite: false
    });
    this.steamPoints = new THREE.Points(steamGeo, steamMat);
    this.root.add(this.steamPoints);
  }

  /**
   * Trigger a lively fiery Wok-Toss animation burst!
   */
  triggerWokToss() {
    this.wokBurst = 1.0;
  }

  /**
   * Build or rebuild all interactive 3D floating holographic dish stations
   * for the provided dishes array (starter + user-uploaded dishes).
   */
  setDishes(dishes) {
    // Clear existing dish stations cleanly
    this.dishStations.forEach((st) => {
      this.root.remove(st.group);
    });
    this.dishStations = [];
    this.interactiveMeshes = [this.chefMesh];

    const n = dishes.length;
    dishes.forEach((dish, idx) => {
      const station = this._createDishStation(dish, idx, n);
      this.dishStations.push(station);
      this.root.add(station.group);
      this.interactiveMeshes.push(station.hitMesh);
    });
  }

  _computeStationPosition(idx, total) {
    // Arrange the first 3 dishes cleanly across the front counter bar,
    // and smoothly fan additional uploaded dishes into a wider curved cyber-arc!
    if (total <= 3) {
      const xs = [-2.25, 0.25, 2.35];
      const zs = [0.68, 0.88, 0.68];
      return new THREE.Vector3(xs[idx] ?? 0, 1.24, zs[idx] ?? 0.8);
    }

    if (idx < 4) {
      const span = 5.4;
      const x = -span / 2 + (idx / 3) * span;
      const z = 0.76 + Math.cos(((idx - 1.5) / 2.2) * Math.PI * 0.5) * 0.22;
      return new THREE.Vector3(x, 1.24, z);
    }

    // Extra dishes orbit in a glowing outer rooftop arc!
    const extraIdx = idx - 4;
    const extraCount = Math.max(1, total - 4);
    const angleStart = 0.22 * Math.PI;
    const angleEnd = 0.78 * Math.PI;
    const t = extraCount === 1 ? 0.5 : extraIdx / (extraCount - 1);
    const angle = angleStart + t * (angleEnd - angleStart);
    const radius = 3.85;
    return new THREE.Vector3(
      Math.cos(angle) * radius,
      0.85,
      Math.sin(angle) * radius * 0.72 + 0.4
    );
  }

  _createDishStation(dish, idx, total) {
    const group = new THREE.Group();
    const basePos = this._computeStationPosition(idx, total);
    group.position.copy(basePos);

    const accentColor = new THREE.Color(dish.accent || '#00f0ff');

    // Holographic emitter pad base
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.48, 0.08, 24),
      new THREE.MeshStandardMaterial({ color: 0x0e1528, metalness: 0.88, roughness: 0.22 })
    );
    pad.position.y = 0.04;
    group.add(pad);

    // Spinning neon ring
    const ringMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.44, 0.025, 10, 32),
      new THREE.MeshBasicMaterial({ color: accentColor })
    );
    ringMesh.rotation.x = Math.PI / 2;
    ringMesh.position.y = 0.09;
    group.add(ringMesh);

    // Soft translucent holo beam cone
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.34, 0.95, 24, 1, true),
      new THREE.MeshBasicMaterial({
        color: accentColor,
        transparent: true,
        opacity: 0.13,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    beam.position.y = 0.55;
    group.add(beam);

    // Floating holographic dish showcase card container
    const cardHolder = new THREE.Group();
    cardHolder.position.y = 0.88;
    group.add(cardHolder);

    // Glowing beveled holo backing frame
    const frameMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.08, 1.08, 0.055),
      new THREE.MeshStandardMaterial({
        color: 0x0b1022,
        emissive: accentColor,
        emissiveIntensity: 0.55,
        roughness: 0.25,
        metalness: 0.75
      })
    );
    cardHolder.add(frameMesh);

    // Dish artwork texture plane (front & back so it looks great from any orbit angle!)
    const dishTex = this.textureLoader.load(dish.image, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
    });
    const artMat = new THREE.MeshBasicMaterial({ map: dishTex });
    const artFront = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.98), artMat);
    artFront.position.z = 0.032;
    cardHolder.add(artFront);

    const artBack = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.98), artMat);
    artBack.position.z = -0.032;
    artBack.rotation.y = Math.PI;
    cardHolder.add(artBack);

    // Invisible slightly larger raycast hit box for effortless clicking
    const hitMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.36, 1.48, 0.45),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 0.0;
    hitMesh.userData = { type: 'dish', dishId: dish.id };
    cardHolder.add(hitMesh);

    return {
      dish,
      group,
      cardHolder,
      frameMesh,
      ringMesh,
      beam,
      hitMesh,
      basePos,
      phase: idx * 1.45,
      hoverAmt: 0
    };
  }

  getDishStationById(dishId) {
    return this.dishStations.find((s) => s.dish.id === dishId) || null;
  }

  update(elapsed, delta, camera, hoveredDishId) {
    // Periodic automatic wok toss!
    this.nextAutoToss -= delta;
    if (this.nextAutoToss <= 0) {
      this.wokBurst = Math.max(this.wokBurst, 0.72);
      this.nextAutoToss = 4.5 + Math.random() * 4.5;
    }

    if (this.wokBurst > 0) {
      this.wokBurst = Math.max(0, this.wokBurst - delta * 1.55);
    }

    // 1. Animate Chef subtle cooking motion + wok toss bounce
    const tossLift = Math.sin(this.wokBurst * Math.PI) * 0.16;
    const tossTilt = Math.sin(this.wokBurst * Math.PI) * 0.055;
    this.chefGroup.position.y = Math.sin(elapsed * 2.5) * 0.035 + tossLift;
    this.chefMesh.rotation.z = Math.sin(elapsed * 1.8) * 0.014 - tossTilt;

    // 2. Flickering wok fire light & burner pulse
    const flicker = 0.85 + 0.15 * Math.sin(elapsed * 19.0) + 0.1 * Math.cos(elapsed * 31.0);
    this.wokLight.intensity = (4.8 + this.wokBurst * 5.5) * flicker;
    this.burnerRing.scale.setScalar(1 + 0.03 * Math.sin(elapsed * 8.0) + this.wokBurst * 0.08);

    // 3. Anti-grav thruster rings shimmer
    this.thrusterRings.forEach((ring, i) => {
      ring.rotation.z = elapsed * (i % 2 === 0 ? 0.45 : -0.6);
      ring.material.opacity = 0.52 + 0.25 * Math.sin(elapsed * 3.0 + i * 1.5);
    });

    // 4. Gently sway izakaya lanterns
    this.lanterns.forEach(({ grp, phase }) => {
      grp.rotation.z = Math.sin(elapsed * 1.4 + phase) * 0.055;
      grp.rotation.x = Math.cos(elapsed * 1.1 + phase) * 0.03;
    });

    // 5. Update Wok Flame & Spice Particles
    const fAttr = this.flamePoints.geometry.getAttribute('position');
    const boost = 1 + this.wokBurst * 1.85;
    for (let i = 0; i < this.flameParticles.length; i++) {
      const p = this.flameParticles[i];
      p.life += delta * p.speed * (0.85 + this.wokBurst * 0.85);
      if (p.life >= 1) {
        p.life = 0;
        const spread = p.isSpice ? 0.34 : 0.26;
        p.x = this.flameOrigin.x + (Math.random() - 0.5) * spread;
        p.y = this.flameOrigin.y + (Math.random() - 0.5) * 0.12;
        p.z = this.flameOrigin.z + (Math.random() - 0.5) * spread;
        p.vx = (Math.random() - 0.5) * (p.isSpice ? 1.15 : 0.45);
        p.vz = (Math.random() - 0.5) * (p.isSpice ? 0.9 : 0.4);
      }
      const rise = p.life * (p.isSpice ? 1.65 : 1.15) * boost;
      const sway = Math.sin(elapsed * 6 + i) * 0.07 * p.life;
      fAttr.setXYZ(
        i,
        p.x + p.vx * p.life * boost + sway,
        p.y + rise,
        p.z + p.vz * p.life * boost
      );
    }
    fAttr.needsUpdate = true;

    // 6. Update Rising Steam Particles
    const sAttr = this.steamPoints.geometry.getAttribute('position');
    for (let i = 0; i < this.steamParticles.length; i++) {
      const sp = this.steamParticles[i];
      sp.life += delta * sp.speed;
      if (sp.life >= 1) sp.life = 0;
      const sy = this.flameOrigin.y + 0.5 + sp.life * 3.1;
      const sx = this.flameOrigin.x + Math.sin(elapsed * 1.3 + sp.phase + sp.life * 4.0) * 0.45;
      const sz = this.flameOrigin.z + Math.cos(elapsed * 1.1 + sp.phase) * 0.32;
      sAttr.setXYZ(i, sx, sy, sz);
    }
    sAttr.needsUpdate = true;

    // 7. Update Floating Holographic Dish Stations
    this.dishStations.forEach((st) => {
      const isHovered = hoveredDishId === st.dish.id;
      const targetHover = isHovered ? 1 : 0;
      st.hoverAmt += (targetHover - st.hoverAmt) * Math.min(1, delta * 9);

      const bob = Math.sin(elapsed * 2.1 + st.phase) * 0.075;
      st.cardHolder.position.y = 0.88 + bob + st.hoverAmt * 0.22;

      const scale = 1 + st.hoverAmt * 0.13;
      st.cardHolder.scale.setScalar(scale);

      // Softly turn card toward camera horizontally while keeping playful floating sway
      const dx = camera.position.x - st.group.position.x;
      const dz = camera.position.z - st.group.position.z;
      const targetYaw = Math.atan2(dx, dz);
      st.cardHolder.rotation.y = targetYaw + Math.sin(elapsed * 1.2 + st.phase) * 0.09;

      st.ringMesh.rotation.z = elapsed * (1.2 + st.hoverAmt * 2.4);
      st.ringMesh.scale.setScalar(1 + st.hoverAmt * 0.14);
      st.beam.material.opacity = 0.13 + st.hoverAmt * 0.18;
      st.frameMesh.material.emissiveIntensity = 0.5 + st.hoverAmt * 0.9;
    });
  }
}
