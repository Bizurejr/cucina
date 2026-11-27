import * as THREE from 'three';
import {
  STAR_CATALOG,
  CONSTELLATIONS,
  getLocalSiderealTimeDeg,
  equatorialToHorizontal,
  horizontalToCartesian,
  azimuthToCompass
} from '../astronomy/constellations.js';

const DOME_RADIUS = 175;

/**
 * Pure Dark-Sky Real-Time Astronomical Dome
 * Built for the "middle of nowhere" atmosphere: pitch-deep night sky,
 * luminous rotating Milky Way stardust band, ~2,400 twinkling stars,
 * accurate J2000 bright stars & 14 constellations, and shooting stars.
 */
export class SkyDome {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.lat = 40.7128;
    this.lon = -74.006;
    this.timeOffsetMinutes = 0;
    this.showLines = true;
    this.highlightedId = null;

    this.constellationMeta = [];
    this.constellationMeshes = new Map();

    this._buildSkyBackdrop();
    this._buildBackgroundStars();
    this._buildCatalogStars();
    this._buildConstellationLines();
    this._buildShootingStars();

    this.updateAstronomy(new Date());
  }

  _buildSkyBackdrop() {
    const geo = new THREE.SphereGeometry(DOME_RADIUS + 14, 64, 40);
    this.skyBackdropMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uZenithColor: { value: new THREE.Color(0x01030a) },
        uMidColor: { value: new THREE.Color(0x040818) },
        uHorizonColor: { value: new THREE.Color(0x0a1126) },
        uLstRad: { value: 0 },
        uLatRad: { value: 40.7 * (Math.PI / 180) }
      },
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uZenithColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        uniform float uLstRad;
        uniform float uLatRad;
        varying vec3 vWorldDir;

        // Smooth value noise for subtle Milky Way nebula clouds
        float hash(vec3 p) {
          p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        float noise(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
                mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z
          );
        }

        float fbm(vec3 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * noise(p);
            p *= 2.05;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 d = normalize(vWorldDir);
          float h = clamp(d.y, -0.2, 1.0);
          vec3 col;
          if (h < 0.0) {
            col = mix(uHorizonColor, vec3(0.01, 0.015, 0.03), clamp(-h * 5.0, 0.0, 1.0));
          } else if (h < 0.25) {
            col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.25, h));
          } else {
            col = mix(uMidColor, uZenithColor, smoothstep(0.25, 0.85, h));
          }

          // Subtle luminous Milky Way band aligned to sidereal rotation
          if (d.y > -0.05) {
            float cL = cos(-uLstRad), sL = sin(-uLstRad);
            vec3 eq = vec3(d.x, d.y * cos(uLatRad) - d.z * sin(uLatRad), d.y * sin(uLatRad) + d.z * cos(uLatRad));
            vec3 rot = vec3(eq.x * cL - eq.z * sL, eq.y, eq.x * sL + eq.z * cL);
            // Galactic plane normal tilted ~62 deg
            vec3 galNormal = normalize(vec3(0.45, 0.46, 0.76));
            float planeDist = abs(dot(rot, galNormal));
            float band = exp(-planeDist * planeDist * 18.0);
            float clouds = fbm(rot * 5.5);
            float dust = smoothstep(0.42, 0.68, fbm(rot * 10.5 + 3.1));
            float mw = band * (0.55 + 0.75 * clouds) * (1.0 - dust * 0.42);
            float horizonMask = smoothstep(-0.02, 0.18, d.y);
            col += vec3(0.11, 0.16, 0.28) * mw * horizonMask * 0.85;
            col += vec3(0.16, 0.13, 0.22) * pow(mw, 2.0) * horizonMask * 0.45;
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    const mesh = new THREE.Mesh(geo, this.skyBackdropMat);
    this.group.add(mesh);
  }

  _buildBackgroundStars() {
    // 2,400 crisp deep-field stars + concentrated Milky Way star river
    const count = 2400;
    this.bgStarEquatorial = [];
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    let seed = 77319;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const palette = [
      new THREE.Color(0xd2e8ff),
      new THREE.Color(0xffffff),
      new THREE.Color(0xfff1d6),
      new THREE.Color(0xb8d4ff),
      new THREE.Color(0xffd2b0)
    ];

    for (let i = 0; i < count; i++) {
      let ra, dec;
      if (i < 950) {
        // Dense shimmering Milky Way star band
        const galAngle = rand() * Math.PI * 2;
        const spread = (rand() + rand() - 1) * 14;
        ra = ((18.8 + Math.cos(galAngle) * 6.3 + (rand() - 0.5) * 1.6) + 24) % 24;
        dec = Math.max(-88, Math.min(88, Math.sin(galAngle) * 62 + spread));
      } else {
        ra = rand() * 24;
        dec = Math.asin(rand() * 2 - 1) * (180 / Math.PI);
      }
      this.bgStarEquatorial.push({ ra, dec });

      const col = palette[Math.floor(rand() * palette.length)];
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;

      sizes[i] = 1.0 + Math.pow(rand(), 3.2) * 3.6;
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
          float twinkle = 0.7 + 0.3 * sin(uTime * 1.7 + aPhase);
          float horizonFade = smoothstep(-2.0, 12.0, position.y);
          vAlpha = twinkle * horizonFade * 0.92;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uPixelRatio * (270.0 / max(10.0, -mvPos.z));
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float core = exp(-d * d * 28.0);
          float halo = exp(-d * d * 7.5) * 0.45;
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
      const brightness = Math.max(0.25, (4.8 - mag) / 5.4);
      sizes[i] = 4.6 + Math.pow(brightness, 1.5) * 10.5;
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
          float twinkle = 0.84 + 0.16 * sin(uTime * 2.2 + aPhase);
          float horizonFade = smoothstep(-3.0, 9.0, position.y);
          vAlpha = twinkle * horizonFade;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uPixelRatio * (320.0 / max(10.0, -mvPos.z));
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
          float core = exp(-d * d * 46.0);
          float halo = exp(-d * d * 8.5) * 0.55;
          float crossFlare = (exp(-abs(uv.x) * 30.0) * exp(-abs(uv.y) * 5.2)
                           +  exp(-abs(uv.y) * 30.0) * exp(-abs(uv.x) * 5.2)) * 0.34;
          float intensity = min(1.0, core + halo + crossFlare);
          gl_FragColor = vec4(mix(vColor, vec3(1.0), core * 0.72), intensity * vAlpha);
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
        color: 0x8ad8ff,
        transparent: true,
        opacity: 0.28,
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
    for (let i = 0; i < 3; i++) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
      const mat = new THREE.LineBasicMaterial({
        color: i === 0 ? 0xfff3d4 : 0xbceeff,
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
        cooldown: 2.5 + i * 4.5,
        age: 0,
        duration: 0.8,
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

  setLineIntensity(isStargazing) {
    this.isStargazing = isStargazing;
    this.setHighlightedConstellation(this.highlightedId);
  }

  setHighlightedConstellation(id) {
    this.highlightedId = id;
    const baseOpacity = this.isStargazing ? 0.38 : 0.2;
    this.constellationMeshes.forEach((mesh, cid) => {
      if (id && cid === id) {
        mesh.material.color.setHex(0xffd27d);
        mesh.material.opacity = 0.92;
      } else {
        mesh.material.color.setHex(0x8ad8ff);
        mesh.material.opacity = id ? 0.16 : baseOpacity;
      }
    });
  }

  updateAstronomy(baseDate = new Date()) {
    const simDate = new Date(baseDate.getTime() + this.timeOffsetMinutes * 60000);
    const lstDeg = getLocalSiderealTimeDeg(simDate, this.lon);
    this.lastSimDate = simDate;
    this.lastLstDeg = lstDeg;

    this.skyBackdropMat.uniforms.uLstRad.value = (lstDeg * Math.PI) / 180;
    this.skyBackdropMat.uniforms.uLatRad.value = (this.lat * Math.PI) / 180;

    // 1. Background stars
    const bgAttr = this.bgStarsPoints.geometry.getAttribute('position');
    for (let i = 0; i < this.bgStarEquatorial.length; i++) {
      const s = this.bgStarEquatorial[i];
      const h = equatorialToHorizontal(s.ra, s.dec, this.lat, lstDeg);
      const p = horizontalToCartesian(h.altRad, h.azRad, DOME_RADIUS);
      bgAttr.setXYZ(i, p.x, p.y, p.z);
    }
    bgAttr.needsUpdate = true;

    // 2. Catalog stars
    const catAttr = this.catStarsPoints.geometry.getAttribute('position');
    const starPositions = new Map();
    STAR_CATALOG.forEach(([id, , ra, dec], i) => {
      const h = equatorialToHorizontal(ra, dec, this.lat, lstDeg);
      const p = horizontalToCartesian(h.altRad, h.azRad, DOME_RADIUS - 2);
      catAttr.setXYZ(i, p.x, p.y, p.z);
      starPositions.set(id, { ...p, altDeg: h.altDeg, azDeg: h.azDeg });
    });
    catAttr.needsUpdate = true;

    // 3. Constellation lines & centroids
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
          attr.setXYZ(segIdx * 2, 0, -240, 0);
          attr.setXYZ(segIdx * 2 + 1, 0, -240, 0);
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

      if (meanAlt > 7) {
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

    this.meteors.forEach((m) => {
      if (!m.active) {
        m.cooldown -= delta;
        if (m.cooldown <= 0) {
          m.active = true;
          m.age = 0;
          m.duration = 0.65 + Math.random() * 0.45;
          const az = Math.random() * Math.PI * 2;
          const alt = 0.35 + Math.random() * 0.72;
          const p = horizontalToCartesian(alt, az, DOME_RADIUS - 10);
          m.start.set(p.x, p.y, p.z);
          const tangent = new THREE.Vector3(-Math.sin(az), -0.35 - Math.random() * 0.25, Math.cos(az)).normalize();
          m.dir.copy(tangent).multiplyScalar(36 + Math.random() * 20);
        }
      } else {
        m.age += delta;
        const t = m.age / m.duration;
        if (t >= 1) {
          m.active = false;
          m.line.material.opacity = 0;
          m.cooldown = 5 + Math.random() * 10;
        } else {
          const headPos = m.start.clone().addScaledVector(m.dir, t);
          const tailPos = m.start.clone().addScaledVector(m.dir, Math.max(0, t - 0.24));
          const pos = m.line.geometry.getAttribute('position');
          pos.setXYZ(0, tailPos.x, tailPos.y, tailPos.z);
          pos.setXYZ(1, headPos.x, headPos.y, headPos.z);
          pos.needsUpdate = true;
          m.line.material.opacity = Math.sin(t * Math.PI) * 0.88;
        }
      }
    });
  }
}
