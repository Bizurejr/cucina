import * as THREE from 'three';

/**
 * Cucina // Astro Wok — A Lone Glowing Kitchen in the Middle of Nowhere
 *
 * Built around a pure atmospheric premise:
 * - Vast, quiet, dark rolling terrain stretching out under an infinite sky of real stars
 * - A single warm, handcrafted timber-and-glass kitchen pavilion glowing like a beacon
 * - The ONLY light in the world comes from the warm kitchen interior, wok fire, and stars
 * - Inside: the Black anime chef cooking at the wok + all your cooked dishes plated & steaming
 * - Outside: stepping stones leading into the dark clearing to look up at the stars
 */
export class KitchenWorld {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.textureLoader = new THREE.TextureLoader();
    this.dishStations = [];
    this.interactiveMeshes = [];

    this.wokBurst = 0;
    this.nextAutoToss = 3.6;

    this._createSharedSprites();
    this._setupLighting();
    this._buildDarkLandscape();
    this._buildStargazingPath();
    this._buildKitchenPavilion();
    this._buildKitchenInterior();
    this._buildAnimeChef();
    this._buildWokAndChimneyParticles();
  }

  _createSharedSprites() {
    // Soft radial glow particle sprite for flames, embers & delicate steam
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.45, 'rgba(255,232,195,0.68)');
    g.addColorStop(1, 'rgba(255,160,80,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    this.softSpriteTex = new THREE.CanvasTexture(c);
  }

  _setupLighting() {
    // Faint silver-blue starlight — just enough to trace dark silhouettes against the night
    const starHemi = new THREE.HemisphereLight(0x2f487a, 0x04050a, 0.28);
    this.scene.add(starHemi);

    const starRim = new THREE.DirectionalLight(0x7094cf, 0.24);
    starRim.position.set(-18, 32, -24);
    this.scene.add(starRim);

    // --- WARM KITCHEN LIGHTS (the sole warm beacon in the world) ---
    // 1. Central warm pendant glow illuminating the interior & plated dishes
    this.interiorLight = new THREE.PointLight(0xffb866, 8.2, 14, 1.45);
    this.interiorLight.position.set(0.1, 2.75, 0.75);
    this.root.add(this.interiorLight);

    // 2. Dynamic flickering wok firelight on the chef & tiled backsplash
    this.wokLight = new THREE.PointLight(0xff7e22, 6.8, 10, 1.55);
    this.wokLight.position.set(-0.08, 1.85, -1.25);
    this.root.add(this.wokLight);

    // 3. Warm light pouring out of the open doorway & front panoramic window onto the porch & ground
    this.porchSpillLight = new THREE.PointLight(0xffaa4a, 6.4, 17, 1.45);
    this.porchSpillLight.position.set(-0.8, 2.35, 3.85);
    this.root.add(this.porchSpillLight);

    // 4. Right side window warm glow spilling onto the dark earth
    this.sideWindowLight = new THREE.PointLight(0xffa444, 3.6, 12, 1.55);
    this.sideWindowLight.position.set(4.8, 2.1, 0.1);
    this.root.add(this.sideWindowLight);

    // 5. Overhead back-counter range hood work light
    const hoodLight = new THREE.PointLight(0xffd093, 3.4, 7.5, 1.6);
    hoodLight.position.set(0.2, 2.85, -2.0);
    this.root.add(hoodLight);
  }

  _createGroundTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0a0d14';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle organic midnight soil & desert gravel grain
    for (let i = 0; i < 4200; i++) {
      const x = (i * 73) % 512;
      const y = (i * 197 + Math.floor(i / 512) * 31) % 512;
      const v = 12 + (i % 16);
      ctx.fillStyle = `rgb(${v}, ${v + 2}, ${v + 7})`;
      ctx.fillRect(x, y, 2, 2);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(28, 28);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _createWoodTexture(baseHex = '#231812', grainHex = '#140d09') {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = grainHex;
    for (let y = 0; y < 256; y += 8) {
      ctx.lineWidth = y % 32 === 0 ? 2 : 0.8;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y + Math.sin(y * 0.1) * 1.5);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _createTileTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#121c1d';
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = '#080c0d';
    ctx.lineWidth = 3;
    for (let row = 0; row < 8; row++) {
      const y = row * 32;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
      const offset = (row % 2) * 32;
      for (let x = offset; x < 256; x += 64) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 32); ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 2);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _createSignTexture() {
    const c = document.createElement('canvas');
    c.width = 768;
    c.height = 160;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#140f0c';
    ctx.fillRect(0, 0, 768, 160);

    // Subtle warm brass hairline border
    ctx.strokeStyle = 'rgba(255, 196, 118, 0.72)';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, 748, 140);

    // Warm golden bistro glow lettering
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 66px "Chakra Petch", Georgia, serif';
    ctx.shadowColor = '#ff9d3b';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#ffe2b0';
    ctx.fillText('CUCINA  ·  ASTRO WOK', 384, 68);

    ctx.shadowBlur = 8;
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillStyle = '#e2b784';
    ctx.fillText('星 鍋   //   OPEN UNDER THE STARS', 384, 120);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _buildDarkLandscape() {
    // 280m x 280m vast quiet terrain with rolling dark hills around the distant perimeter
    const geo = new THREE.PlaneGeometry(280, 280, 96, 96);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const dist = Math.hypot(x, z);
      // Keep the clearing around the kitchen & stargazing path gently flat
      const hillMask = THREE.MathUtils.smoothstep(dist, 16, 62);
      const ridge1 = Math.sin(x * 0.032 + 0.6) * Math.cos(z * 0.028 - 0.4) * 5.2;
      const ridge2 = Math.sin(x * 0.075 - z * 0.06) * 2.1;
      const bowlRise = Math.max(0, (dist - 55) * 0.08);
      const y = (ridge1 + ridge2 + bowlRise) * hillMask;
      pos.setY(i, Math.max(-0.4, y));
    }
    geo.computeVertexNormals();

    const groundMat = new THREE.MeshStandardMaterial({
      map: this._createGroundTexture(),
      roughness: 0.94,
      metalness: 0.05
    });
    const terrain = new THREE.Mesh(geo, groundMat);
    this.root.add(terrain);

    // Subtle warm golden light pool painted onto the ground directly outside the front doorway & windows
    const spillCanvas = document.createElement('canvas');
    spillCanvas.width = 256;
    spillCanvas.height = 256;
    const sctx = spillCanvas.getContext('2d');
    const sg = sctx.createRadialGradient(128, 128, 12, 128, 128, 126);
    sg.addColorStop(0, 'rgba(255, 178, 90, 0.34)');
    sg.addColorStop(0.45, 'rgba(255, 148, 56, 0.14)');
    sg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 256, 256);

    const spillPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(17, 13),
      new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(spillCanvas),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    spillPlane.rotation.x = -Math.PI / 2;
    spillPlane.position.set(0.2, 0.02, 5.2);
    this.root.add(spillPlane);

    // Sparse silhouetted dark boulders & desert tufts far out in the quiet plain
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x0d1018, roughness: 0.95 });
    let seed = 4291;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 38; i++) {
      const a = rand() * Math.PI * 2;
      const r = 13 + rand() * 44;
      const rx = Math.cos(a) * r;
      const rz = Math.sin(a) * r;
      // Keep the stepping-stone path clear
      if (rz > 4 && rz < 18 && rx > -9 && rx < 2) continue;
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.35 + rand() * 0.85, 0),
        rockMat
      );
      rock.scale.set(1.2, 0.55 + rand() * 0.35, 1.0);
      rock.position.set(rx, 0.12, rz);
      rock.rotation.set(rand(), rand() * 3, rand());
      this.root.add(rock);
    }
  }

  _buildStargazingPath() {
    // Subtle dark flat stepping stones leading from the front porch out into the dark open plain
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x1b202b, roughness: 0.85, metalness: 0.1 });
    const steps = [
      [-2.7, 6.2], [-3.1, 7.4], [-3.7, 8.6], [-4.3, 9.8],
      [-4.9, 11.1], [-5.4, 12.4], [-5.6, 13.7]
    ];
    steps.forEach(([sx, sz], i) => {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.07, 7), stoneMat);
      st.position.set(sx, 0.035, sz);
      st.rotation.y = i * 0.9;
      this.root.add(st);
    });

    // Quiet dark cedar stargazing bench out in the dark clearing (no bright lights around it!)
    const benchWood = new THREE.MeshStandardMaterial({ color: 0x1c1512, roughness: 0.8 });
    const benchGroup = new THREE.Group();
    benchGroup.position.set(-6.1, 0, 14.9);
    benchGroup.rotation.y = 0.42;

    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.09, 0.56), benchWood);
    seat.position.y = 0.46;
    benchGroup.add(seat);

    [-0.82, 0.82].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.46, 0.46), benchWood);
      leg.position.set(lx, 0.23, 0);
      benchGroup.add(leg);
    });
    this.root.add(benchGroup);
  }

  _buildKitchenPavilion() {
    const darkTimber = new THREE.MeshStandardMaterial({
      map: this._createWoodTexture('#1b1411', '#0e0a08'),
      roughness: 0.78,
      metalness: 0.08
    });
    const warmCedar = new THREE.MeshStandardMaterial({
      map: this._createWoodTexture('#5c3922', '#3a2214'),
      roughness: 0.62,
      metalness: 0.06
    });
    const matteSteel = new THREE.MeshStandardMaterial({
      color: 0x161a22,
      roughness: 0.45,
      metalness: 0.75
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffeed8,
      transparent: true,
      opacity: 0.14,
      roughness: 0.1,
      metalness: 0.1,
      side: THREE.DoubleSide
    });

    // 1. Raised Timber Foundation & Wraparound Front Porch (engawa)
    const baseDeck = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.36, 8.2), darkTimber);
    baseDeck.position.set(0, 0.18, 0.8);
    this.root.add(baseDeck);

    // Interior dark honed-slate floor inlay (y = 0.37)
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x1c1c21, roughness: 0.42, metalness: 0.22 });
    const innerFloor = new THREE.Mesh(new THREE.BoxGeometry(9.1, 0.04, 6.2), floorMat);
    innerFloor.position.set(0, 0.37, 0);
    this.root.add(innerFloor);

    // Front entry stairs leading up to the open doorway on the left (x = -2.75)
    const step1 = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.16, 0.55), warmCedar);
    step1.position.set(-2.75, 0.08, 5.15);
    this.root.add(step1);

    const stepGlow = new THREE.Mesh(
      new THREE.BoxGeometry(2.15, 0.03, 0.04),
      new THREE.MeshBasicMaterial({ color: 0xffb357 })
    );
    stepGlow.position.set(-2.75, 0.17, 4.92);
    this.root.add(stepGlow);

    // 2. Back Wall (solid charred cedar exterior + warm interior framing)
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(9.4, 3.35, 0.22), darkTimber);
    backWall.position.set(0, 2.04, -3.15);
    this.root.add(backWall);

    // Glossy dark ceramic tile backsplash behind the chef's stove
    const backsplash = new THREE.Mesh(
      new THREE.PlaneGeometry(8.8, 2.85),
      new THREE.MeshStandardMaterial({
        map: this._createTileTexture(),
        roughness: 0.22,
        metalness: 0.18
      })
    );
    backsplash.position.set(0, 1.88, -3.02);
    this.root.add(backsplash);

    // 3. Left Wall (solid timber with a small high clerestory window)
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.35, 6.4), darkTimber);
    leftWall.position.set(-4.65, 2.04, 0);
    this.root.add(leftWall);

    // 4. Right Wall (panoramic framed window overlooking the dark hillside)
    const rightLowWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.92, 6.4), darkTimber);
    rightLowWall.position.set(4.65, 0.82, 0);
    this.root.add(rightLowWall);

    const rightHeader = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.55, 6.4), darkTimber);
    rightHeader.position.set(4.65, 3.45, 0);
    this.root.add(rightHeader);

    [-3.1, -1.0, 1.1, 3.1].forEach((rz) => {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.1, 0.14), matteSteel);
      mullion.position.set(4.65, 2.24, rz);
      this.root.add(mullion);
    });

    const rightGlass = new THREE.Mesh(new THREE.PlaneGeometry(6.1, 1.95), glassMat);
    rightGlass.rotation.y = Math.PI / 2;
    rightGlass.position.set(4.65, 2.24, 0);
    this.root.add(rightGlass);

    // 5. Front Façade (Open Walk-In Doorway on Left + Wide Open Viewing Window on Right)
    // Structural steel/timber corner posts & door frame
    [-4.65, -3.75, -1.75, 1.45, 4.65].forEach((fx) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.48, 0.18), matteSteel);
      col.position.set(fx, 2.1, 3.15);
      this.root.add(col);
    });

    // Small wall panel far-left of doorway
    const frontFarLeft = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.4, 0.2), darkTimber);
    frontFarLeft.position.set(-4.18, 2.06, 3.15);
    this.root.add(frontFarLeft);

    // Low wainscot below the huge front counter viewing window (x = -1.75 .. +4.65)
    const frontLow = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.96, 0.22), darkTimber);
    frontLow.position.set(1.45, 0.84, 3.15);
    this.root.add(frontLow);

    // Exterior wooden window ledge/bar (so you can lean on it from the porch!)
    const windowLedge = new THREE.Mesh(new THREE.BoxGeometry(6.45, 0.09, 0.46), warmCedar);
    windowLedge.position.set(1.45, 1.34, 3.24);
    this.root.add(windowLedge);

    // Front transom beam above doorway & window
    const frontHeader = new THREE.Mesh(new THREE.BoxGeometry(9.45, 0.56, 0.24), darkTimber);
    frontHeader.position.set(0, 3.55, 3.15);
    this.root.add(frontHeader);

    // Subtle warm linen noren curtain strips fluttering gently over the open doorway
    const norenMat = new THREE.MeshStandardMaterial({
      color: 0x1b2434,
      emissive: 0x1d130b,
      emissiveIntensity: 0.4,
      roughness: 0.88,
      side: THREE.DoubleSide
    });
    this.norenFlaps = [];
    for (let i = 0; i < 3; i++) {
      const flap = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.58), norenMat);
      flap.position.set(-3.38 + i * 0.63, 2.98, 3.24);
      this.root.add(flap);
      this.norenFlaps.push({ mesh: flap, phase: i * 1.1 });
    }

    // 6. Cantilevered Overhanging Roof with Warm Cedar Soffits
    const roofGroup = new THREE.Group();
    roofGroup.position.set(0, 3.92, 0.45);
    roofGroup.rotation.x = -0.075; // Gentle architectural pitch upward toward the front stars

    const roofTop = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.2, 9.8), matteSteel);
    roofGroup.add(roofTop);

    const roofSoffit = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 9.4), warmCedar);
    roofSoffit.rotation.x = Math.PI / 2;
    roofSoffit.position.y = -0.11;
    roofGroup.add(roofSoffit);

    // Exposed interior timber rafters under the ceiling
    for (let rx = -4.2; rx <= 4.2; rx += 1.4) {
      const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 9.0), darkTimber);
      rafter.position.set(rx, -0.2, 0);
      roofGroup.add(rafter);
    }
    this.root.add(roofGroup);

    // Two slender steel porch columns supporting the front roof overhang
    [-4.55, 4.55].forEach((px) => {
      const pcol = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.95, 0.14), matteSteel);
      pcol.position.set(px, 2.15, 4.72);
      this.root.add(pcol);
    });

    // Roof exhaust chimney stack directly above the wok range
    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.55, 16), matteSteel);
    chimney.position.set(-0.2, 4.55, -1.65);
    this.root.add(chimney);

    const chimneyCap = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.08, 16), matteSteel);
    chimneyCap.position.set(-0.2, 5.38, -1.65);
    this.root.add(chimneyCap);

    // 7. Subtle Warm Illuminated Timber Bistro Sign under the Front Eave
    const signTex = this._createSignTexture();
    const signBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 0.75),
      new THREE.MeshBasicMaterial({ map: signTex })
    );
    signBoard.position.set(1.45, 3.68, 3.36);
    this.root.add(signBoard);

    // 8. One Warm Glowing Paper Lantern beside the Open Doorway
    this.doorLantern = new THREE.Group();
    this.doorLantern.position.set(-3.92, 3.25, 3.55);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 6), matteSteel);
    cord.position.y = -0.21;
    this.doorLantern.add(cord);

    const lanternBody = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.18, 0.26, 8, 16),
      new THREE.MeshBasicMaterial({ color: 0xffbe6b })
    );
    lanternBody.position.y = -0.58;
    this.doorLantern.add(lanternBody);

    const lCap1 = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.06, 12), matteSteel);
    lCap1.position.y = -0.34;
    this.doorLantern.add(lCap1);

    const lCap2 = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.06, 12), matteSteel);
    lCap2.position.y = -0.82;
    this.doorLantern.add(lCap2);
    this.root.add(this.doorLantern);
  }

  _buildKitchenInterior() {
    const walnutMat = new THREE.MeshStandardMaterial({
      map: this._createWoodTexture('#6b4126', '#422514'),
      roughness: 0.42,
      metalness: 0.08
    });
    const darkCabinetMat = new THREE.MeshStandardMaterial({
      color: 0x17181f,
      roughness: 0.62,
      metalness: 0.25
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x3b404d,
      roughness: 0.3,
      metalness: 0.82
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xc9934c,
      roughness: 0.3,
      metalness: 0.85
    });

    // 1. Back Chef Cooking Counter & Stove Line (z = -2.35)
    const backCounter = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.88, 0.95), darkCabinetMat);
    backCounter.position.set(0.1, 0.82, -2.42);
    this.root.add(backCounter);

    const backSteelTop = new THREE.Mesh(new THREE.BoxGeometry(7.25, 0.06, 1.02), steelMat);
    backSteelTop.position.set(0.1, 1.29, -2.42);
    this.root.add(backSteelTop);

    // Wok range recessed glowing ember burner right beneath chef's wok
    const wokGrate = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.06, 20), darkCabinetMat);
    wokGrate.position.set(-0.15, 1.34, -2.25);
    this.root.add(wokGrate);

    this.burnerGlow = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.032, 10, 24),
      new THREE.MeshBasicMaterial({ color: 0xff7b1c })
    );
    this.burnerGlow.rotation.x = Math.PI / 2;
    this.burnerGlow.position.set(-0.15, 1.38, -2.25);
    this.root.add(this.burnerGlow);

    // Brushed Steel Overhead Range Hood above the wok
    const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.15, 0.65, 4), steelMat);
    hood.rotation.y = Math.PI / 4;
    hood.position.set(0.05, 3.25, -2.18);
    this.root.add(hood);

    const hoodFlue = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.75, 0.65), steelMat);
    hoodFlue.position.set(0.05, 3.72, -2.18);
    this.root.add(hoodFlue);

    // Floating walnut spice & bottle shelves along the back tiled wall
    [-2.55, 2.45].forEach((sx) => {
      [2.05, 2.55].forEach((sy) => {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 0.3), walnutMat);
        shelf.position.set(sx, sy, -2.86);
        this.root.add(shelf);
      });
    });

    // Warm amber oil bottles, ceramic spice crocks & stacked ramen bowls on shelves
    const bottleColors = [0xd97925, 0x3b6e5c, 0xc7422a, 0xe8b954, 0x6b4730];
    for (let i = 0; i < 6; i++) {
      const bx = -3.3 + i * 0.3;
      const bottle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.055, 0.24 + (i % 2) * 0.07, 10),
        new THREE.MeshStandardMaterial({
          color: bottleColors[i % bottleColors.length],
          emissive: bottleColors[i % bottleColors.length],
          emissiveIntensity: 0.18,
          roughness: 0.22
        })
      );
      bottle.position.set(bx, 2.22, -2.84);
      this.root.add(bottle);
    }

    // Stacked ceramic bowls on right shelf
    const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xd9cbb8, roughness: 0.35 });
    for (let s = 0; s < 3; s++) {
      for (let stack = 0; stack < 3; stack++) {
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.08, 0.09, 14), ceramicMat);
        bowl.position.set(1.85 + s * 0.42, 2.13 + stack * 0.075, -2.84);
        this.root.add(bowl);
      }
    }

    // Hanging copper pans on a brass rail on the left back wall
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.6, 8), brassMat);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(-2.55, 1.85, -2.92);
    this.root.add(rail);
    [-3.0, -2.55, -2.1].forEach((px, idx) => {
      const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.16 - idx * 0.02, 0.14 - idx * 0.02, 0.04, 16), brassMat);
      pan.rotation.x = Math.PI / 2;
      pan.position.set(px, 1.56, -2.9);
      this.root.add(pan);
    });

    // 2. Main Warm Walnut Tasting Counter (z = +0.75) — Where YOUR Plated Dishes Sit!
    const mainBase = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.88, 0.92), darkCabinetMat);
    mainBase.position.set(0.35, 0.82, 0.72);
    this.root.add(mainBase);

    const mainTop = new THREE.Mesh(new THREE.BoxGeometry(6.15, 0.1, 1.18), walnutMat);
    mainTop.position.set(0.35, 1.31, 0.72);
    this.root.add(mainTop);

    // Subtle warm under-counter toe-kick accent light
    const kickGlow = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.03, 0.03),
      new THREE.MeshBasicMaterial({ color: 0xffaa4c })
    );
    kickGlow.position.set(0.35, 0.42, 1.19);
    this.root.add(kickGlow);

    // Side Tasting Table along the Right Panoramic Window (holds extra uploaded dishes!)
    const sideTop = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 2.9), walnutMat);
    sideTop.position.set(3.85, 1.24, -0.5);
    this.root.add(sideTop);
    const sideBase = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.84, 2.5), darkCabinetMat);
    sideBase.position.set(3.85, 0.8, -0.5);
    this.root.add(sideBase);

    // 3. Three Warm Amber Pendant Lamps Hanging Over the Dish Counter
    [-1.45, 0.35, 2.15].forEach((lx) => {
      const pCord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.05, 6), darkCabinetMat);
      pCord.position.set(lx, 3.38, 0.72);
      this.root.add(pCord);

      const shade = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 0.2, 18, 1, true),
        brassMat
      );
      shade.material.side = THREE.DoubleSide;
      shade.position.set(lx, 2.84, 0.72);
      this.root.add(shade);

      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xffd594 })
      );
      bulb.position.set(lx, 2.75, 0.72);
      this.root.add(bulb);
    });

    // 4. Warm Timber Barstools on the Guest Side of the Counter
    [-1.2, 0.35, 1.9].forEach((sx) => {
      const stGroup = new THREE.Group();
      stGroup.position.set(sx, 0.38, 1.82);

      const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.07, 18), walnutMat);
      seat.position.y = 0.64;
      stGroup.add(seat);

      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.62, 10), darkCabinetMat);
      leg.position.y = 0.31;
      stGroup.add(leg);

      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.04, 14), darkCabinetMat);
      foot.position.y = 0.02;
      stGroup.add(foot);
      this.root.add(stGroup);
    });
  }

  _buildAnimeChef() {
    this.chefGroup = new THREE.Group();
    // Standing right behind the wok range inside the warm kitchen, framed through the front window!
    this.chefGroup.position.set(0.28, 0.38, -1.55);
    this.root.add(this.chefGroup);

    const chefTex = this.textureLoader.load('./assets/chef.png', (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
    });

    // Realistic human scale inside the 3.9m tall kitchen pavilion
    const chefH = 2.45;
    const chefW = chefH * (591 / 1160);

    // Subtle warm golden tint so the anime chef blends naturally into the warm kitchen light!
    const chefMat = new THREE.MeshBasicMaterial({
      map: chefTex,
      color: 0xffe9cf,
      transparent: true,
      alphaTest: 0.08,
      side: THREE.DoubleSide
    });

    this.chefMesh = new THREE.Mesh(new THREE.PlaneGeometry(chefW, chefH), chefMat);
    this.chefMesh.position.y = chefH * 0.5;
    this.chefMesh.userData = { type: 'chef' };
    this.chefGroup.add(this.chefMesh);
    this.interactiveMeshes.push(this.chefMesh);

    // Warm soft firelight glow halo behind the chef's wok area
    const haloMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 2.2),
      new THREE.MeshBasicMaterial({
        map: this.softSpriteTex,
        color: 0xff9a3c,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    haloMesh.position.set(-0.22, 1.45, -0.14);
    this.chefGroup.add(haloMesh);
  }

  _buildWokAndChimneyParticles() {
    // 1. Live Wok Flame & Spice Sparks erupting from the chef's wok inside the kitchen
    const count = 75;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    this.flameOrigin = new THREE.Vector3(-0.08, 1.72, -1.42);
    this.flameParticles = [];

    for (let i = 0; i < count; i++) {
      const isSpark = i >= 52;
      this.flameParticles.push({
        isSpark,
        life: Math.random(),
        speed: isSpark ? 1.3 + Math.random() * 1.1 : 1.0 + Math.random() * 0.9,
        vx: (Math.random() - 0.5) * (isSpark ? 0.55 : 0.25),
        vz: (Math.random() - 0.5) * (isSpark ? 0.45 : 0.22),
        x: this.flameOrigin.x,
        y: this.flameOrigin.y,
        z: this.flameOrigin.z
      });
      const col = isSpark
        ? new THREE.Color(i % 2 === 0 ? 0xffd166 : 0xff7b29)
        : new THREE.Color(i % 3 === 0 ? 0xff4d00 : i % 3 === 1 ? 0xff9f2e : 0xfff0b3);
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    const fGeo = new THREE.BufferGeometry();
    fGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    fGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.flamePoints = new THREE.Points(
      fGeo,
      new THREE.PointsMaterial({
        size: 0.24,
        map: this.softSpriteTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    this.root.add(this.flamePoints);

    // 2. Chimney Steam Plume rising out of the roof flue into the cold starry night!
    const cCount = 34;
    const cPos = new Float32Array(cCount * 3);
    this.chimneyParticles = [];
    for (let i = 0; i < cCount; i++) {
      this.chimneyParticles.push({
        life: Math.random(),
        speed: 0.14 + Math.random() * 0.1,
        phase: Math.random() * Math.PI * 2,
        drift: 0.35 + Math.random() * 0.35
      });
    }
    const cGeo = new THREE.BufferGeometry();
    cGeo.setAttribute('position', new THREE.BufferAttribute(cPos, 3));
    this.chimneyPoints = new THREE.Points(
      cGeo,
      new THREE.PointsMaterial({
        size: 1.15,
        map: this.softSpriteTex,
        color: 0xd8c8b8,
        transparent: true,
        opacity: 0.16,
        depthWrite: false
      })
    );
    this.root.add(this.chimneyPoints);
  }

  triggerWokToss() {
    this.wokBurst = 1.0;
  }

  /**
   * Place all dishes (starter + user-cooked dishes) physically on stoneware plates
   * & tabletop menu easels inside the warm kitchen!
   */
  setDishes(dishes) {
    this.dishStations.forEach((st) => this.root.remove(st.group));
    this.dishStations = [];
    this.interactiveMeshes = [this.chefMesh];

    dishes.forEach((dish, idx) => {
      const station = this._createPlatedDish(dish, idx, dishes.length);
      this.dishStations.push(station);
      this.root.add(station.group);
      this.interactiveMeshes.push(station.hitMesh);
    });
  }

  _computeDishPlacement(idx, total) {
    // First 4 dishes sit along the main warm walnut tasting counter inside the kitchen
    if (idx < 4) {
      const count = Math.min(total, 4);
      const span = count === 1 ? 0 : Math.min(4.4, (count - 1) * 1.48);
      const x = 0.35 - span / 2 + (count === 1 ? 0 : (idx / (count - 1)) * span);
      return {
        pos: new THREE.Vector3(x, 1.36, 0.72),
        rotY: 0
      };
    }

    // Dishes 5-8 sit along the cozy right-window tasting table
    if (idx < 8) {
      const sub = idx - 4;
      const z = -1.4 + sub * 0.72;
      return {
        pos: new THREE.Vector3(3.82, 1.28, z),
        rotY: -Math.PI / 2
      };
    }

    // Extra dishes line the warm front window porch ledge!
    const extra = idx - 8;
    return {
      pos: new THREE.Vector3(-1.1 + extra * 1.15, 1.39, 3.24),
      rotY: 0
    };
  }

  _createPlatedDish(dish, idx, total) {
    const { pos, rotY } = this._computeDishPlacement(idx, total);
    const group = new THREE.Group();
    group.position.copy(pos);
    group.rotation.y = rotY;

    const accent = new THREE.Color(dish.accent || '#ffb85c');

    // Warm oiled wooden serving tray beneath the stoneware plate
    const tray = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.024, 0.62),
      new THREE.MeshStandardMaterial({ color: 0x3a2417, roughness: 0.65 })
    );
    tray.position.y = 0.012;
    group.add(tray);

    // Handcrafted matte-black ceramic stoneware plate
    const plateMat = new THREE.MeshStandardMaterial({ color: 0x161820, roughness: 0.35, metalness: 0.2 });
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.21, 0.045, 28), plateMat);
    plate.position.set(-0.04, 0.045, 0.06);
    group.add(plate);

    // Subtle warm golden hover halo ring around the plate rim
    const glowRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.285, 0.01, 8, 32),
      new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.45 })
    );
    glowRing.rotation.x = Math.PI / 2;
    glowRing.position.set(-0.04, 0.068, 0.06);
    group.add(glowRing);

    // Dish artwork textured directly onto the plated circular dish top!
    const dishTex = this.textureLoader.load(dish.image, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
    });
    const foodDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.245, 28),
      new THREE.MeshBasicMaterial({ map: dishTex })
    );
    foodDisc.rotation.x = -Math.PI / 2;
    foodDisc.position.set(-0.04, 0.072, 0.06);
    group.add(foodDisc);

    // Pair of slender chopsticks resting beside the plate
    const chopMat = new THREE.MeshStandardMaterial({ color: 0x201510, roughness: 0.4 });
    [0.26, 0.29].forEach((cx) => {
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.009, 0.42, 6), chopMat);
      stick.rotation.x = Math.PI / 2;
      stick.position.set(cx, 0.032, 0.05);
      group.add(stick);
    });

    // Angled tabletop photo easel behind the plate so the dish is vividly visible at eye-level!
    const easelGroup = new THREE.Group();
    easelGroup.position.set(0.0, 0.36, -0.22);
    easelGroup.rotation.x = -0.14;
    group.add(easelGroup);

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.62, 0.03),
      new THREE.MeshStandardMaterial({
        color: 0x1b1512,
        emissive: accent,
        emissiveIntensity: 0.25,
        roughness: 0.4
      })
    );
    easelGroup.add(frame);

    const artPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.56, 0.56),
      new THREE.MeshBasicMaterial({ map: dishTex })
    );
    artPlane.position.z = 0.018;
    easelGroup.add(artPlane);

    const artBack = new THREE.Mesh(
      new THREE.PlaneGeometry(0.56, 0.56),
      new THREE.MeshBasicMaterial({ map: dishTex })
    );
    artBack.position.z = -0.018;
    artBack.rotation.y = Math.PI;
    easelGroup.add(artBack);

    // Delicate rising hot steam wisps directly above this dish!
    const steamCount = 6;
    const sPos = new Float32Array(steamCount * 3);
    const sMeta = Array.from({ length: steamCount }, (_, k) => ({
      life: k / steamCount,
      speed: 0.28 + Math.random() * 0.16,
      phase: k * 1.4
    }));
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    const steamPoints = new THREE.Points(
      sGeo,
      new THREE.PointsMaterial({
        size: 0.22,
        map: this.softSpriteTex,
        color: 0xfff1dc,
        transparent: true,
        opacity: 0.24,
        depthWrite: false
      })
    );
    group.add(steamPoints);

    // Generous invisible raycast hit box for effortless clicking
    const hitMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.86, 0.72),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 0.38;
    hitMesh.userData = { type: 'dish', dishId: dish.id };
    group.add(hitMesh);

    return {
      dish,
      group,
      easelGroup,
      frame,
      glowRing,
      steamPoints,
      steamMeta: sMeta,
      hitMesh,
      hoverAmt: 0
    };
  }

  getDishStationById(dishId) {
    return this.dishStations.find((s) => s.dish.id === dishId) || null;
  }

  update(elapsed, delta, hoveredDishId) {
    // Occasional natural chef wok toss
    this.nextAutoToss -= delta;
    if (this.nextAutoToss <= 0) {
      this.wokBurst = Math.max(this.wokBurst, 0.68);
      this.nextAutoToss = 5.0 + Math.random() * 5.0;
    }
    if (this.wokBurst > 0) {
      this.wokBurst = Math.max(0, this.wokBurst - delta * 1.5);
    }

    // 1. Chef cooking animation
    const tossLift = Math.sin(this.wokBurst * Math.PI) * 0.09;
    const tossTilt = Math.sin(this.wokBurst * Math.PI) * 0.045;
    this.chefGroup.position.y = 0.38 + Math.sin(elapsed * 2.3) * 0.02 + tossLift;
    this.chefMesh.rotation.z = Math.sin(elapsed * 1.6) * 0.01 - tossTilt;

    // 2. Warm firelight flicker inside the kitchen & spilling out the windows
    const flicker = 0.88 + 0.12 * Math.sin(elapsed * 16.0) + 0.08 * Math.cos(elapsed * 27.0);
    this.wokLight.intensity = (6.4 + this.wokBurst * 6.0) * flicker;
    this.porchSpillLight.intensity = 6.2 + Math.sin(elapsed * 6.5) * 0.35 + this.wokBurst * 1.2;
    this.burnerGlow.scale.setScalar(1 + 0.04 * Math.sin(elapsed * 9) + this.wokBurst * 0.1);

    // 3. Gentle night breeze on the doorway lantern & noren curtains
    this.doorLantern.rotation.z = Math.sin(elapsed * 1.3) * 0.055;
    this.doorLantern.rotation.x = Math.cos(elapsed * 1.05) * 0.03;
    this.norenFlaps.forEach(({ mesh, phase }) => {
      mesh.rotation.x = Math.sin(elapsed * 1.5 + phase) * 0.09;
    });

    // 4. Wok flames & sparks
    const fAttr = this.flamePoints.geometry.getAttribute('position');
    const boost = 1 + this.wokBurst * 1.65;
    for (let i = 0; i < this.flameParticles.length; i++) {
      const p = this.flameParticles[i];
      p.life += delta * p.speed * (0.85 + this.wokBurst * 0.75);
      if (p.life >= 1) {
        p.life = 0;
        const spread = p.isSpark ? 0.22 : 0.16;
        p.x = this.flameOrigin.x + (Math.random() - 0.5) * spread;
        p.y = this.flameOrigin.y + (Math.random() - 0.5) * 0.06;
        p.z = this.flameOrigin.z + (Math.random() - 0.5) * spread;
        p.vx = (Math.random() - 0.5) * (p.isSpark ? 0.65 : 0.24);
        p.vz = (Math.random() - 0.5) * (p.isSpark ? 0.5 : 0.22);
      }
      const rise = p.life * (p.isSpark ? 0.95 : 0.62) * boost;
      fAttr.setXYZ(
        i,
        p.x + p.vx * p.life * boost + Math.sin(elapsed * 7 + i) * 0.03,
        p.y + rise,
        p.z + p.vz * p.life * boost
      );
    }
    fAttr.needsUpdate = true;

    // 5. Chimney smoke drifting gently upward into the starry sky
    const cAttr = this.chimneyPoints.geometry.getAttribute('position');
    for (let i = 0; i < this.chimneyParticles.length; i++) {
      const cp = this.chimneyParticles[i];
      cp.life += delta * cp.speed;
      if (cp.life >= 1) cp.life = 0;
      const y = 5.42 + cp.life * 6.5;
      const x = -0.2 + cp.life * cp.drift * 2.4 + Math.sin(elapsed * 0.7 + cp.phase) * 0.35;
      const z = -1.65 - cp.life * 1.1 + Math.cos(elapsed * 0.6 + cp.phase) * 0.25;
      cAttr.setXYZ(i, x, y, z);
    }
    cAttr.needsUpdate = true;

    // 6. Plated dishes: subtle hover glow & gentle rising steam
    this.dishStations.forEach((st) => {
      const isHovered = hoveredDishId === st.dish.id;
      st.hoverAmt += ((isHovered ? 1 : 0) - st.hoverAmt) * Math.min(1, delta * 9);

      st.easelGroup.position.y = 0.36 + st.hoverAmt * 0.08;
      st.easelGroup.scale.setScalar(1 + st.hoverAmt * 0.09);
      st.frame.material.emissiveIntensity = 0.22 + st.hoverAmt * 0.85;
      st.glowRing.material.opacity = 0.35 + st.hoverAmt * 0.65;

      const sAttr = st.steamPoints.geometry.getAttribute('position');
      for (let k = 0; k < st.steamMeta.length; k++) {
        const sm = st.steamMeta[k];
        sm.life += delta * sm.speed;
        if (sm.life >= 1) sm.life = 0;
        sAttr.setXYZ(
          k,
          -0.04 + Math.sin(elapsed * 1.4 + sm.phase + sm.life * 3) * 0.08,
          0.12 + sm.life * 0.55,
          0.06 + Math.cos(elapsed * 1.2 + sm.phase) * 0.05
        );
      }
      sAttr.needsUpdate = true;
    });
  }
}
