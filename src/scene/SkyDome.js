import * as THREE from 'three';
import {
  STAR_CATALOG,
  STAR_MAP,
  CONSTELLATIONS,
  getLocalSiderealTimeDeg,
  equatorialToHorizontal,
  horizontalToCartesian,
  azimuthToCompass
} from '../astronomy/constellations.js';

const DOME_RADIUS = 135;

/**
 * Real-Time Astronomical Sky Dome for Astro Wok
 * Renders twilight-to-midnight gradient, ~1,100 twinkling background stars,
 * accurate real-time J2000 bright stars & constellations, Milky Way shimmer,
 * shooting stars, and interactive constellation metadata.
 */
export class SkyDome {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.lat = 40.7128; // Default: New York
    this.lon = -74.006;
    this.timeOffsetMinutes = 0; // Time-warp offset from real clock
    this.showLines = true;
    this.highlightedId = null;

    this.constellationMeta = []; // Updated each astronomical tick for HUD labels/selection
    this.constellationMeshes = new Map();

    this._buildSkyBackdrop();
    this._buildBackgroundStars();
    this._buildCatalogStars();
    this._buildConstellationLines();
    this._buildShootingStars();

    this.updateAstronomy(new Date());
  }

  _buildSkyBackdrop() {
    const geo = new THREE.SphereGeometry(DOME_RADIUS + 10, 48, 32);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTopColor: { value: new THREE.Color(0x030510) },
        uMidColor: { value: new THREE.Color(0x090f28) },
        uHorizonColor: { value: new THREE.Color(0x1b1236) },
        uGlowColor: { value: new THREE.Color(0x0e2a4a) }
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uGlowColor;
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = clamp(dir.y, -0.25, 1.0);
          vec3 col;
          if (h < 0.0) {
            col = mix(uHorizonColor, vec3(0.03, 0.02, 0.08), clamp(-h * 4.0, 0.0, 1.0));
          } else if (h < 0.22) {
            col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.22, h));
          } else {
            col = mix(uMidColor, uTopColor, smoothstep(0.22, 0.85, h));
          }
          // Subtle cyberpunk horizon cityglow band
          float band = exp(-abs(dir.y - 0.02) * 14.0);
          col += uGlowColor * band * 0.42;
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    const mesh = new THREE.Mesh(geo, mat);
    this.group.add(mesh);
  }

  _buildBackgroundStars() {
    // 1100 ambient deep-field stars + subtle Milky Way density band, rotated with LST!
    const count = 1150;
    this.bgStarEquatorial = [];
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    // Deterministic pseudo-random so sky is consistent
    let seed = 421337;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const palette = [
      new THREE.Color(0xc8e4ff),
      new THREE.Color(0xffffff),
      new THREE.Color(0xffe7c2),
      new THREE.Color(0xb8c8ff),
      new THREE.Color(0xffc9a8)
    ];

    for (let i = 0; i < count; i++) {
      let ra = rand() * 24;
      let dec;
      if (i < 380) {
        // Concentrated along approximate galactic plane (Milky Way shimmer)
        const galAngle = rand() * Math.PI * 2;
        ra = ((18.5 + Math.cos(galAngle) * 6.5 + (rand() - 0.5) * 1.4) + 24) % 24;
        dec = Math.sin(galAngle) * 62 + (rand() - 0.5) * 16;
        dec = Math.max(-88, Math.min(88, dec));
      } else {
        // Uniform sphere distribution
        dec = Math.asin(rand() * 2 - 1) * (180 / Math.PI);
      }
      this.bgStarEquatorial.push({ ra, dec });

      const col = palette[Math.floor(rand() * palette.length)];
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;

      sizes[i] = 1.2 + Math.pow(rand(), 3) * 3.1;
      phases[i] = rand() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.bgStarsMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) }
      },
      vertexShader: `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aPhase;
        varying vec3 vColor;
        varying float vAlpha;
        uniform float uTime;
        uniform float uPixelRatio;
        void main() {
          vColor = aColor;
          float twinkle = 0.72 + 0.28 * sin(uTime * 1.9 + aPhase);
          // Fade softly near horizon
          float horizonFade = smoothstep(-2.0, 14.0, position.y);
          vAlpha = twinkle * horizonFade * 0.85;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uPixelRatio * (220.0 / -mvPos.z);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float core = exp(-d * d * 24.0);
          float halo = exp(-d * d * 6.5) * 0.45;
          gl_FragColor = vec4(vColor, (core + halo) * vAlpha);
        }
      `
    });

    this.bgStarsPoints = new THREE.Points(geo, this.bgStarsMat);
    this.group.add(this.bgStarsPoints);
  }

  _buildCatalogStars() {
    const count = STAR_CATALOG.length;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    STAR_CATALOG.forEach(([, , , , mag, hex], i) => {
      const col = new THREE.Color(hex);
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
      // Brighter magnitude (smaller/negative number) -> larger glowing star
      const brightness = Math.max(0.25, (4.8 - mag) / 5.4);
      sizes[i] = 4.2 + Math.pow(brightness, 1.55) * 9.5;
      phases[i] = i * 1.37;
    });

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.catStarsMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) }
      },
      vertexShader: `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aPhase;
        varying vec3 vColor;
        varying float vAlpha;
        uniform float uTime;
        uniform float uPixelRatio;
        void main() {
          vColor = aColor;
          float twinkle = 0.82 + 0.18 * sin(uTime * 2.4 + aPhase);
          float horizonFade = smoothstep(-3.0, 9.0, position.y);
          vAlpha = twinkle * horizonFade;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uPixelRatio * (260.0 / -mvPos.z);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec2 uv = gl_PointCoord - vec2(0.5);
          float d = length(uv);
          if (d > 0.5) discard;
          // Crisp star core + subtle 4-point anime diffraction flare
          float core = exp(-d * d * 42.0);
          float halo = exp(-d * d * 8.0) * 0.52;
          float crossFlare = (exp(-abs(uv.x) * 28.0) * exp(-abs(uv.y) * 5.0)
                           +  exp(-abs(uv.y) * 28.0) * exp(-abs(uv.x) * 5.0)) * 0.35;
          float intensity = min(1.0, core + halo + crossFlare);
          gl_FragColor = vec4(mix(vColor, vec3(1.0), core * 0.65), intensity * vAlpha);
        }
      `
    });

    this.catStarsPoints = new THREE.Points(geo, this.catStarsMat);
    this.group.add(this.catStarsPoints);
  }

  _buildConstellationLines() {
    this.linesGroup = new THREE.Group();
    this.group.add(this.linesGroup);

    CONSTELLATIONS.forEach((con) => {
      const segCount = con.lines.length;
      const positions = new Float32Array(segCount * 2 * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

      const mat = new THREE.LineBasicMaterial({
        color: 0x36e6ff,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });

      const lines = new THREE.LineSegments(geo, mat);
      lines.frustumCulled = false;
      this.linesGroup.add(lines);
      this.constellationMeshes.set(con.id, lines);
    });
  }

  _buildShootingStars() {
    this.meteors = [];
    for (let i = 0; i < 2; i++) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
      const mat = new THREE.LineBasicMaterial({
        color: i === 0 ? 0x9ef9ff : 0xffd27d,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const line = new THREE.Line(geo, mat);
      this.group.add(line);
      this.meteors.push({
        line,
        active: false,
        cooldown: 3 + i * 5.5,
        age: 0,
        duration: 0.85,
        start: new THREE.Vector3(),
        dir: new THREE.Vector3()
      });
    }
  }

  setObserver(lat, lon) {
    this.lat = lat;
    this.lon = lon;
  }

  setShowLines(visible) {
    this.showLines = visible;
    this.linesGroup.visible = visible;
  }

  setHighlightedConstellation(id) {
    this.highlightedId = id;
    this.constellationMeshes.forEach((mesh, cid) => {
      if (id && cid === id) {
        mesh.material.color.setHex(0xffc94d);
        mesh.material.opacity = 0.95;
      } else {
        mesh.material.color.setHex(0x36e6ff);
        mesh.material.opacity = id ? 0.25 : 0.42;
      }
    });
  }

  /**
   * Recompute real sky positions for the given Date (with timeOffsetMinutes applied).
   */
  updateAstronomy(baseDate = new Date()) {
    const simDate = new Date(baseDate.getTime() + this.timeOffsetMinutes * 60000);
    const lstDeg = getLocalSiderealTimeDeg(simDate, this.lon);
    this.lastSimDate = simDate;
    this.lastLstDeg = lstDeg;

    // 1. Update background stars
    const bgAttr = this.bgStarsPoints.geometry.getAttribute('position');
    for (let i = 0; i < this.bgStarEquatorial.length; i++) {
      const s = this.bgStarEquatorial[i];
      const h = equatorialToHorizontal(s.ra, s.dec, this.lat, lstDeg);
      const p = horizontalToCartesian(h.altRad, h.azRad, DOME_RADIUS);
      bgAttr.setXYZ(i, p.x, p.y, p.z);
    }
    bgAttr.needsUpdate = true;

    // 2. Update catalog stars & cache their 3D positions
    const catAttr = this.catStarsPoints.geometry.getAttribute('position');
    const starPositions = new Map();
    STAR_CATALOG.forEach(([id, , ra, dec], i) => {
      const h = equatorialToHorizontal(ra, dec, this.lat, lstDeg);
      const p = horizontalToCartesian(h.altRad, h.azRad, DOME_RADIUS - 1.5);
      catAttr.setXYZ(i, p.x, p.y, p.z);
      starPositions.set(id, { ...p, altDeg: h.altDeg, azDeg: h.azDeg });
    });
    catAttr.needsUpdate = true;

    // 3. Update constellation line segments & compute centroids for visible constellations
    this.constellationMeta = [];
    CONSTELLATIONS.forEach((con) => {
      const mesh = this.constellationMeshes.get(con.id);
      const attr = mesh.geometry.getAttribute('position');
      let anyVisible = false;
      let cx = 0, cy = 0, cz = 0;
      let altSum = 0, azX = 0, azY = 0;
      const seenStars = new Set();

      con.lines.forEach(([aId, bId], segIdx) => {
        const a = starPositions.get(aId);
        const b = starPositions.get(bId);
        if (!a || !b) return;
        const above = a.altDeg > 2 || b.altDeg > 2;
        if (above) {
          anyVisible = true;
          attr.setXYZ(segIdx * 2, a.x, a.y, a.z);
          attr.setXYZ(segIdx * 2 + 1, b.x, b.y, b.z);
        } else {
          // Collapse below horizon
          attr.setXYZ(segIdx * 2, 0, -200, 0);
          attr.setXYZ(segIdx * 2 + 1, 0, -200, 0);
        }

        [aId, bId].forEach((sid) => {
          if (!seenStars.has(sid)) {
            seenStars.add(sid);
            const sp = starPositions.get(sid);
            cx += sp.x; cy += sp.y; cz += sp.z;
            altSum += sp.altDeg;
            const azRad = (sp.azDeg * Math.PI) / 180;
            azX += Math.cos(azRad);
            azY += Math.sin(azRad);
          }
        });
      });

      attr.needsUpdate = true;
      mesh.visible = anyVisible;

      const n = Math.max(1, seenStars.size);
      const meanAlt = altSum / n;
      let meanAz = (Math.atan2(azY, azX) * 180) / Math.PI;
      if (meanAz < 0) meanAz += 360;

      if (meanAlt > 6) {
        this.constellationMeta.push({
          ...con,
          worldPos: new THREE.Vector3(cx / n, cy / n, cz / n),
          altDeg: Math.round(meanAlt),
          azDeg: Math.round(meanAz),
          compass: azimuthToCompass(meanAz)
        });
      }
    });

    return { simDate, lstDeg, visibleCount: this.constellationMeta.length };
  }

  update(elapsed, delta) {
    this.bgStarsMat.uniforms.uTime.value = elapsed;
    this.catStarsMat.uniforms.uTime.value = elapsed;

    // Update shooting stars
    this.meteors.forEach((m) => {
      if (!m.active) {
        m.cooldown -= delta;
        if (m.cooldown <= 0) {
          m.active = true;
          m.age = 0;
          m.duration = 0.65 + Math.random() * 0.45;
          const az = Math.random() * Math.PI * 2;
          const alt = 0.42 + Math.random() * 0.65;
          const p = horizontalToCartesian(alt, az, DOME_RADIUS - 8);
          m.start.set(p.x, p.y, p.z);
          // Tangential streak across sky
          const tangent = new THREE.Vector3(-Math.sin(az), -0.35 - Math.random() * 0.3, Math.cos(az)).normalize();
          m.dir.copy(tangent).multiplyScalar(32 + Math.random() * 18);
        }
      } else {
        m.age += delta;
        const t = m.age / m.duration;
        if (t >= 1) {
          m.active = false;
          m.line.material.opacity = 0;
          m.cooldown = 6 + Math.random() * 11;
        } else {
          const headPos = m.start.clone().addScaledVector(m.dir, t);
          const tailPos = m.start.clone().addScaledVector(m.dir, Math.max(0, t - 0.24));
          const pos = m.line.geometry.getAttribute('position');
          pos.setXYZ(0, tailPos.x, tailPos.y, tailPos.z);
          pos.setXYZ(1, headPos.x, headPos.y, headPos.z);
          pos.needsUpdate = true;
          m.line.material.opacity = Math.sin(t * Math.PI) * 0.9;
        }
      }
    });
  }
}
