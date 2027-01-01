"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const LOGO_SRC = "/sparkverse-logo.png";
const LOGO_NATURAL_W = 1600;
const LOGO_NATURAL_H = 875;
const LOGO_ASPECT = LOGO_NATURAL_W / LOGO_NATURAL_H;

// Measured non-transparent bounding box inside the untouched 1600x875 PNG
const BBOX_CENTER_X = (290 + 1242) / 2 / LOGO_NATURAL_W - 0.5;
const BBOX_CENTER_Y = 0.5 - (57 + 850) / 2 / LOGO_NATURAL_H;
const BBOX_WIDTH_FRAC = (1242 - 290) / LOGO_NATURAL_W;
const BBOX_HEIGHT_FRAC = (850 - 57) / LOGO_NATURAL_H;

// Measured inner-hole figure-eight coordinates (px) inside the clean 1600x875 PNG
// so the glowing blue fire revolves smoothly INSIDE both loops without staying stuck.
const LOOP_CX = 772;
const LOOP_CY = 610;
const LOOP_AX = 292;
const LOOP_AY = 96;

const FLAME_CREST_X = 965 / LOGO_NATURAL_W - 0.5;
const FLAME_CREST_Y = 0.5 - 280 / LOGO_NATURAL_H;

const FIRE_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying float vSideX;
  attribute float aSideX;

  void main() {
    vUv = uv;
    vSideX = aSideX;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FIRE_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uLightMode;
  uniform float uIsGlowPass;
  varying vec2 vUv;
  varying float vSideX;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.12 + vec2(1.9, 9.1);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    // Continuous seamless revolution around BOTH loops of the infinity symbol
    float head = fract(uTime * 0.26);
    float behind = fract(head - vUv.x);

    float arcLen = uIsGlowPass > 0.5 ? 0.58 : 0.52;
    float headMask = smoothstep(arcLen, 0.075, behind) * smoothstep(0.0, 0.06, behind);
    if (headMask < 0.004) discard;

    // Periodic angular coordinates warped with rapid turbulent flame licks (zero wrap seam)
    float ang = vUv.x * 6.2831853;
    vec2 ringUv = vec2(cos(ang), sin(ang)) * 3.1;
    float warp = fbm(ringUv * 1.4 + vec2(uTime * 0.9, -uTime * 1.1));
    float n1 = fbm(ringUv * 1.2 + vec2(uTime * 1.6 + warp * 0.9, vUv.y * 4.2 - uTime * 1.4));
    float n2 = fbm(ringUv * 2.3 + vec2(-uTime * 2.1, vUv.y * 6.2 + uTime * 1.8 - warp * 0.7));
    float wisps = mix(n1, n2, 0.52);

    // Extra jagged licking flame tongues peeling off both sides of the burning stream
    float tongue = sin(ang * 14.0 - uTime * 11.0 + warp * 5.0) * 0.5 + 0.5;
    float flameShape = mix(wisps, wisps * (0.68 + 0.52 * tongue), 0.58);

    float profile = smoothstep(0.0, 0.08, behind) * pow(max(0.0, 1.0 - behind / arcLen), 0.52);
    float edgeFade = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.84, vUv.y);

    // Dynamic color change along the loop path: left blue <-> radiant gold bridge <-> right orange-gold
    float sideMix = smoothstep(-0.22, 0.22, vSideX);

    vec3 deepBlue   = vec3(0.0, 0.20, 0.94);
    vec3 midBlue    = vec3(0.0, 0.62, 1.0);
    vec3 brightBlue = vec3(0.24, 0.90, 1.0);
    vec3 hotBlue    = vec3(0.90, 0.99, 1.0);

    vec3 deepFire   = vec3(0.88, 0.16, 0.0);
    vec3 midFire    = vec3(1.0, 0.44, 0.0);
    vec3 brightFire = vec3(1.0, 0.78, 0.12);
    vec3 hotFire    = vec3(1.0, 0.96, 0.74);

    vec3 deepCol   = mix(deepBlue, deepFire, sideMix);
    vec3 midCol    = mix(midBlue, midFire, sideMix);
    vec3 brightCol = mix(brightBlue, brightFire, sideMix);
    vec3 hotCol    = mix(hotBlue, hotFire, sideMix);

    // Molten gold flash right through the center crossover where blue meets orange
    float bridgeFlash = exp(-pow(vSideX / 0.16, 2.0)) * 0.45;
    brightCol = mix(brightCol, vec3(1.0, 0.86, 0.30), bridgeFlash);

    if (uIsGlowPass > 0.5) {
      float center = 0.5 + (flameShape - 0.5) * 0.28;
      float d = abs(vUv.y - center) / max(0.18, profile * 0.5);
      float bloom = exp(-d * d * 2.2) * edgeFade * headMask;
      float flicker = 0.82 + 0.18 * sin(uTime * 11.5 + vUv.x * 24.0 + warp * 3.0);
      vec3 glowCol = mix(deepCol, brightCol, clamp(bloom * 0.85 + flameShape * 0.3, 0.0, 1.0));
      float glowAlpha = bloom * flicker * (uLightMode > 0.5 ? 0.36 : 0.62) * uOpacity;
      gl_FragColor = vec4(glowCol, clamp(glowAlpha, 0.0, 0.88));
      return;
    }

    // Roaring core fire body with turbulent licking edges & white-hot flame head
    float widthScale = mix(0.26, 1.05, profile);
    float center = 0.5 + (flameShape - 0.5) * 0.44;
    float distFromCenter = abs(vUv.y - center) / max(0.11, widthScale * 0.5);

    float fireEdge = smoothstep(1.14, 0.12, distFromCenter + (0.48 - flameShape) * 0.92) * edgeFade;
    float fireMid  = smoothstep(0.80, 0.06, distFromCenter + (0.40 - flameShape) * 0.55) * edgeFade;
    float hotCore  = smoothstep(0.50, 0.0, distFromCenter + (0.30 - flameShape) * 0.28) * edgeFade;
    float leadBurst =
      smoothstep(0.0, 0.05, behind) *
      smoothstep(0.15, 0.036, behind) *
      smoothstep(0.90, 0.0, abs(vUv.y - 0.5) * 2.0);

    vec3 col = mix(deepCol, midCol, smoothstep(0.06, 0.68, fireEdge + flameShape * 0.28));
    col = mix(col, brightCol, clamp(fireMid * 0.94, 0.0, 1.0));
    col = mix(col, hotCol, clamp(hotCore * 0.9 + leadBurst * 0.84, 0.0, 1.0));

    float alpha = (fireEdge * headMask * 0.98 + leadBurst * 0.58) * uOpacity;
    if (uLightMode > 0.5) {
      col = mix(deepCol, midCol, clamp(fireMid * 0.72, 0.0, 1.0));
      col = mix(col, brightCol, clamp(hotCore * 0.62, 0.0, 1.0));
      alpha = clamp((fireEdge * headMask * 0.94 + leadBurst * 0.34) * uOpacity, 0.0, 0.95);
    }

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
  }
`;

function createRadialGlowTexture(stops: Array<[number, string]>): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops.forEach(([offset, color]) => gradient.addColorStop(offset, color));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createBokehTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
    gradient.addColorStop(0.28, "rgba(180, 232, 255, 0.82)");
    gradient.addColorStop(0.62, "rgba(0, 157, 255, 0.26)");
    gradient.addColorStop(1, "rgba(0, 157, 255, 0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function buildInfinityRibbonGeometry(
  planeW: number,
  planeH: number,
  halfWidth: number,
  zOffset: number,
  segments = 240,
): THREE.BufferGeometry {
  const positions = new Float32Array((segments + 1) * 2 * 3);
  const uvs = new Float32Array((segments + 1) * 2 * 2);
  const sideXs = new Float32Array((segments + 1) * 2);
  const indices: number[] = [];

  const getPt = (u: number) => {
    const t = u * Math.PI * 2;
    const sinT = Math.sin(t);
    const px = LOOP_CX + sinT * LOOP_AX;
    const py = LOOP_CY + Math.sin(t * 2) * LOOP_AY + sinT * 6;
    const lx = (px / LOGO_NATURAL_W - 0.5) * planeW;
    const ly = (0.5 - py / LOGO_NATURAL_H) * planeH;
    return { lx, ly, sinT };
  };

  for (let i = 0; i <= segments; i += 1) {
    const u = i / segments;
    const p = getPt(u);
    const prev = getPt(((i - 0.5 + segments) % segments) / segments);
    const next = getPt(((i + 0.5) % segments) / segments);

    let tx = next.lx - prev.lx;
    let ty = next.ly - prev.ly;
    const tLen = Math.hypot(tx, ty) || 1;
    tx /= tLen;
    ty /= tLen;
    const nx = -ty;
    const ny = tx;

    const v0 = i * 2;
    const v1 = v0 + 1;

    positions[v0 * 3] = p.lx + nx * halfWidth;
    positions[v0 * 3 + 1] = p.ly + ny * halfWidth;
    positions[v0 * 3 + 2] = zOffset;

    positions[v1 * 3] = p.lx - nx * halfWidth;
    positions[v1 * 3 + 1] = p.ly - ny * halfWidth;
    positions[v1 * 3 + 2] = zOffset;

    uvs[v0 * 2] = u;
    uvs[v0 * 2 + 1] = 0;
    uvs[v1 * 2] = u;
    uvs[v1 * 2 + 1] = 1;

    sideXs[v0] = p.sinT;
    sideXs[v1] = p.sinT;

    if (i < segments) {
      const a = v0;
      const b = v1;
      const c = v0 + 2;
      const d = v1 + 2;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute("aSideX", new THREE.BufferAttribute(sideXs, 1));
  geo.setIndex(indices);
  return geo;
}

export default function HeroCanvas() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let disposed = false;
    let renderer: THREE.WebGLRenderer;

    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      setFallback(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.domElement.className = "hero-webgl-canvas";
    renderer.domElement.setAttribute("aria-hidden", "true");
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
    camera.position.set(0, 0, 7.6);

    // Subtle ambient blue halo behind the logo (dark mode only)
    const haloTexture = createRadialGlowTexture([
      [0, "rgba(0, 157, 255, 0.26)"],
      [0.34, "rgba(0, 87, 184, 0.16)"],
      [0.64, "rgba(7, 20, 33, 0.08)"],
      [1, "rgba(3, 3, 3, 0)"],
    ]);
    const haloGeo = new THREE.PlaneGeometry(7.2, 5.4);
    const haloMat = new THREE.MeshBasicMaterial({
      map: haloTexture,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0,
    });
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.position.set(0, 0.05, -0.95);
    scene.add(haloMesh);

    // Grounded reflection pool beneath the logo (dark mode only)
    const poolTexture = createRadialGlowTexture([
      [0, "rgba(0, 157, 255, 0.24)"],
      [0.42, "rgba(0, 87, 184, 0.14)"],
      [0.72, "rgba(7, 20, 33, 0.05)"],
      [1, "rgba(3, 3, 3, 0)"],
    ]);
    const poolGeo = new THREE.PlaneGeometry(5.2, 2.4);
    const poolMat = new THREE.MeshBasicMaterial({
      map: poolTexture,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0,
    });
    const poolMesh = new THREE.Mesh(poolGeo, poolMat);
    poolMesh.rotation.x = -Math.PI * 0.44;
    poolMesh.position.set(0, -1.78, -0.35);
    scene.add(poolMesh);

    // Subtle blue bokeh dust field
    const particleCount = 120;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const palette = [
      new THREE.Color(0x009dff),
      new THREE.Color(0x0057b8),
      new THREE.Color(0xdcf0ff),
    ];

    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < particleCount; i += 1) {
      const angle = rand() * Math.PI * 2;
      const radius = 1.85 + rand() * 2.55;
      positions[i * 3] = Math.cos(angle) * radius * 1.12;
      positions[i * 3 + 1] = Math.sin(angle) * radius * 0.78;
      positions[i * 3 + 2] = -2.4 + rand() * 3.1;

      const tone = palette[i % palette.length];
      colors[i * 3] = tone.r;
      colors[i * 3 + 1] = tone.g;
      colors[i * 3 + 2] = tone.b;
    }

    const particlesGeo = new THREE.BufferGeometry();
    particlesGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    particlesGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const bokehTexture = createBokehTexture();
    const particlesMat = new THREE.PointsMaterial({
      size: 0.08,
      map: bokehTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    const particles = new THREE.Points(particlesGeo, particlesMat);
    scene.add(particles);

    // Untouched original infinity flame logo (clean empty loops)
    const logoGroup = new THREE.Group();
    scene.add(logoGroup);

    const basePlaneWidth = 4.6;
    const basePlaneHeight = basePlaneWidth / LOGO_ASPECT;
    const logoGeo = new THREE.PlaneGeometry(basePlaneWidth, basePlaneHeight, 1, 1);
    const logoMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      premultipliedAlpha: true,
      toneMapped: false,
      side: THREE.FrontSide,
    });
    const logoMesh = new THREE.Mesh(logoGeo, logoMat);
    logoMesh.position.set(-BBOX_CENTER_X * basePlaneWidth, -BBOX_CENTER_Y * basePlaneHeight, 0);
    logoMesh.renderOrder = 5;
    logoGroup.add(logoMesh);

    // Subtle pulsing electric-blue flame aura behind the logo's flame crest
    const flameAuraTexture = createRadialGlowTexture([
      [0, "rgba(0, 178, 255, 0.38)"],
      [0.36, "rgba(0, 128, 255, 0.22)"],
      [0.7, "rgba(0, 87, 184, 0.08)"],
      [1, "rgba(3, 3, 3, 0)"],
    ]);
    const flameAuraGeo = new THREE.PlaneGeometry(2.35, 2.9);
    const flameAuraMat = new THREE.MeshBasicMaterial({
      map: flameAuraTexture,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      opacity: 0,
    });
    const flameAuraMesh = new THREE.Mesh(flameAuraGeo, flameAuraMat);
    const crestLocalX = (FLAME_CREST_X - BBOX_CENTER_X) * basePlaneWidth;
    const crestLocalY = (FLAME_CREST_Y - BBOX_CENTER_Y) * basePlaneHeight;
    flameAuraMesh.position.set(crestLocalX, crestLocalY, -0.18);
    flameAuraMesh.renderOrder = 2;
    logoGroup.add(flameAuraMesh);

    // Two-pass glowing blue fire stream revolving around the ENTIRE infinity loop:
    // 1. Soft wide fire bloom halo  2. Sharp flickering electric-blue core flame
    const fireGlowGeo = buildInfinityRibbonGeometry(basePlaneWidth, basePlaneHeight, 0.24, 0.04, 280);
    const fireGlowUniforms = {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uLightMode: { value: 0 },
      uIsGlowPass: { value: 1 },
    };
    const fireGlowMat = new THREE.ShaderMaterial({
      vertexShader: FIRE_VERTEX_SHADER,
      fragmentShader: FIRE_FRAGMENT_SHADER,
      uniforms: fireGlowUniforms,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const fireGlowMesh = new THREE.Mesh(fireGlowGeo, fireGlowMat);
    fireGlowMesh.renderOrder = 7;
    logoMesh.add(fireGlowMesh);

    const fireCoreGeo = buildInfinityRibbonGeometry(basePlaneWidth, basePlaneHeight, 0.15, 0.06, 280);
    const fireCoreUniforms = {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uLightMode: { value: 0 },
      uIsGlowPass: { value: 0 },
    };
    const fireCoreMat = new THREE.ShaderMaterial({
      vertexShader: FIRE_VERTEX_SHADER,
      fragmentShader: FIRE_FRAGMENT_SHADER,
      uniforms: fireCoreUniforms,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const fireCoreMesh = new THREE.Mesh(fireCoreGeo, fireCoreMat);
    fireCoreMesh.renderOrder = 8;
    logoMesh.add(fireCoreMesh);

    // Fiery blue & cyan-white spark embers trailing off the moving blue flame
    const sparkCount = 40;
    const sparkPositions = new Float32Array(sparkCount * 3);
    const sparkColors = new Float32Array(sparkCount * 3);
    const sparkMeta = Array.from({ length: sparkCount }, () => ({
      offsetBack: rand() * 0.46,
      driftX: (rand() - 0.5) * 0.16,
      driftY: (rand() - 0.35) * 0.18,
      twinkle: rand() * Math.PI * 2,
      freq: 5 + rand() * 7,
    }));
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute("position", new THREE.BufferAttribute(sparkPositions, 3));
    sparkGeo.setAttribute("color", new THREE.BufferAttribute(sparkColors, 3));
    const sparkMat = new THREE.PointsMaterial({
      size: 0.125,
      map: bokehTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    const loopSparks = new THREE.Points(sparkGeo, sparkMat);
    loopSparks.renderOrder = 9;
    logoMesh.add(loopSparks);

    const blueSparkCol = new THREE.Color(0x00a8ff);
    const cyanSparkCol = new THREE.Color(0x6fe8ff);
    const goldSparkCol = new THREE.Color(0xff9d00);
    const amberSparkCol = new THREE.Color(0xffd23f);
    const whiteSparkCol = new THREE.Color(0xfff6d6);
    const tempSparkCol = new THREE.Color();
    const tempRightCol = new THREE.Color();

    let loadedTexture: THREE.Texture | null = null;
    let textureLoaded = false;
    let revealStart = 0;

    const computeBaseLogoScale = () => {
      const fovRad = THREE.MathUtils.degToRad(camera.fov);
      const visibleH = 2 * camera.position.z * Math.tan(fovRad / 2);
      const visibleW = visibleH * camera.aspect;
      const contentW = basePlaneWidth * BBOX_WIDTH_FRAC;
      const contentH = basePlaneHeight * BBOX_HEIGHT_FRAC;
      const maxScaleW = (visibleW * 0.84) / contentW;
      const maxScaleH = (visibleH * 0.78) / contentH;
      return Math.min(maxScaleW, maxScaleH);
    };

    let baseLogoScale = 1;
    let fxScale = 1;

    const resize = () => {
      const width = host.clientWidth || 1;
      const height = host.clientHeight || 1;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      baseLogoScale = computeBaseLogoScale();
      fxScale = THREE.MathUtils.clamp(baseLogoScale * 0.92, 0.74, 1.18);
      poolMesh.position.y = -1.62 * fxScale - 0.14;
      poolMesh.scale.setScalar(fxScale);
      haloMesh.scale.setScalar(fxScale * 1.08);
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    resize();

    const loader = new THREE.TextureLoader();
    loader.load(
      LOGO_SRC,
      (texture) => {
        if (disposed) {
          texture.dispose();
          return;
        }
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.premultiplyAlpha = true;
        texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.generateMipmaps = true;
        texture.needsUpdate = true;
        loadedTexture = texture;
        logoMat.map = texture;
        logoMat.needsUpdate = true;
        textureLoaded = true;
        revealStart = performance.now();
        setReady(true);
      },
      undefined,
      () => {
        if (!disposed) setFallback(true);
      },
    );

    const targetParallax = { x: 0, y: 0 };
    const currentParallax = { x: 0, y: 0 };
    const heroSection = host.closest("section") ?? host;

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const bounds = heroSection.getBoundingClientRect();
      if (bounds.width <= 0 || bounds.height <= 0) return;
      const nx = (event.clientX - bounds.left) / bounds.width - 0.5;
      const ny = (event.clientY - bounds.top) / bounds.height - 0.5;
      targetParallax.x = THREE.MathUtils.clamp(nx * 2, -1, 1);
      targetParallax.y = THREE.MathUtils.clamp(ny * 2, -1, 1);
    };

    const onPointerLeave = () => {
      targetParallax.x = 0;
      targetParallax.y = 0;
    };

    heroSection.addEventListener("pointermove", onPointerMove, { passive: true });
    heroSection.addEventListener("pointerleave", onPointerLeave, { passive: true });

    let inView = true;
    let pageVisible = document.visibilityState !== "hidden";
    let isLightTheme = document.documentElement.getAttribute("data-theme") === "light";

    const syncThemeMaterials = () => {
      isLightTheme = document.documentElement.getAttribute("data-theme") === "light";
      const blend = isLightTheme ? THREE.NormalBlending : THREE.AdditiveBlending;
      haloMat.blending = blend;
      haloMat.needsUpdate = true;
      poolMat.blending = blend;
      poolMat.needsUpdate = true;
      particlesMat.blending = blend;
      particlesMat.needsUpdate = true;
      flameAuraMat.blending = blend;
      flameAuraMat.needsUpdate = true;
      fireGlowMat.blending = blend;
      fireGlowMat.needsUpdate = true;
      fireCoreMat.blending = blend;
      fireCoreMat.needsUpdate = true;
      fireGlowUniforms.uLightMode.value = isLightTheme ? 1 : 0;
      fireCoreUniforms.uLightMode.value = isLightTheme ? 1 : 0;
      sparkMat.blending = blend;
      sparkMat.needsUpdate = true;
    };
    syncThemeMaterials();

    const themeObserver = new MutationObserver(syncThemeMaterials);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    let rafId = 0;
    const startTime = performance.now();

    const renderFrame = (now: number) => {
      if (disposed) return;

      const elapsed = (now - startTime) * 0.001;
      const revealElapsed = textureLoaded ? Math.min(1, (now - revealStart) / 1150) : 0;
      const reveal = easeOutCubic(revealElapsed);

      if (textureLoaded) {
        // 1. Fade-in & smooth scale-up on initial load
        logoMat.opacity = reveal;
        haloMat.opacity = isLightTheme ? 0 : reveal * (0.58 + Math.sin(elapsed * 0.85) * 0.08);
        poolMat.opacity = isLightTheme ? 0 : reveal * (0.44 - Math.sin(elapsed * 0.72) * 0.06);
        particlesMat.opacity = reveal * (isLightTheme ? 0.3 : 0.4);

        // 2. Smooth floating movement & restrained micro-depth tilt
        const floatY = Math.sin(elapsed * 0.72) * 0.08;
        const scaleReveal = 0.89 + 0.11 * reveal;
        logoGroup.scale.setScalar(baseLogoScale * scaleReveal);
        logoGroup.position.y = floatY - (1 - reveal) * 0.14;
        logoGroup.rotation.y = Math.sin(elapsed * 0.36) * 0.055 + currentParallax.x * 0.055;
        logoGroup.rotation.x = Math.cos(elapsed * 0.29) * 0.022 - currentParallax.y * 0.032;
        logoGroup.rotation.z = Math.sin(elapsed * 0.22) * 0.01;

        // 3. Ambient blue crest breathing behind the logo
        flameAuraMesh.scale.set(
          0.96 + Math.sin(elapsed * 4.2) * 0.05,
          0.92 + Math.sin(elapsed * 6.5) * 0.08,
          1,
        );
        flameAuraMat.opacity = isLightTheme ? 0 : reveal * (0.48 + Math.sin(elapsed * 7.2) * 0.1);

        // 4. Advance the glowing two-pass blue fire revolving around both loops
        fireGlowUniforms.uTime.value = elapsed;
        fireGlowUniforms.uOpacity.value = reveal;
        fireCoreUniforms.uTime.value = elapsed;
        fireCoreUniforms.uOpacity.value = reveal;

        // 5. Update fiery color-changing sparks peeling off the moving flame
        const headU = (elapsed * 0.26) % 1;
        const spPos = sparkGeo.getAttribute("position") as THREE.BufferAttribute;
        const spCol = sparkGeo.getAttribute("color") as THREE.BufferAttribute;
        for (let i = 0; i < sparkCount; i += 1) {
          const m = sparkMeta[i];
          const u = (headU - m.offsetBack + 1) % 1;
          const t = u * Math.PI * 2;
          const sinT = Math.sin(t);
          const px = LOOP_CX + sinT * LOOP_AX;
          const py = LOOP_CY + Math.sin(t * 2) * LOOP_AY + sinT * 6;
          const lx = (px / LOGO_NATURAL_W - 0.5) * basePlaneWidth;
          const ly = (0.5 - py / LOGO_NATURAL_H) * basePlaneHeight;
          const pulse = 0.45 + 0.55 * Math.sin(elapsed * m.freq + m.twinkle);
          const tailFade = Math.max(0, 1 - m.offsetBack / 0.46);
          const sideMix = THREE.MathUtils.smoothstep(sinT, -0.22, 0.22);

          spPos.setXYZ(
            i,
            lx + m.driftX + Math.sin(elapsed * 2.5 + i) * 0.04,
            ly + m.driftY + Math.cos(elapsed * 2.2 + i) * 0.04,
            0.09,
          );
          tempSparkCol.copy(blueSparkCol).lerp(cyanSparkCol, tailFade);
          tempRightCol.copy(goldSparkCol).lerp(amberSparkCol, tailFade);
          tempSparkCol.lerp(tempRightCol, sideMix).lerp(whiteSparkCol, 0.34 * pulse);
          const brightness = isLightTheme ? 0.72 + 0.28 * pulse : pulse * tailFade;
          spCol.setXYZ(i, tempSparkCol.r * brightness, tempSparkCol.g * brightness, tempSparkCol.b * brightness);
        }
        spPos.needsUpdate = true;
        spCol.needsUpdate = true;
        sparkMat.opacity = reveal * (isLightTheme ? 0.72 : 0.94);

        // Reflection response matching float height
        const poolPulse = 1 - floatY * 0.42;
        poolMesh.scale.x = fxScale * poolPulse;

        // Ambient particle drift
        particles.rotation.y = elapsed * 0.026;
        particles.rotation.x = Math.sin(elapsed * 0.15) * 0.03;

        // Controlled camera drift + damped pointer parallax
        currentParallax.x += (targetParallax.x - currentParallax.x) * 0.045;
        currentParallax.y += (targetParallax.y - currentParallax.y) * 0.045;
        camera.position.x = Math.sin(elapsed * 0.22) * 0.11 + currentParallax.x * 0.24;
        camera.position.y = Math.cos(elapsed * 0.19) * 0.065 - currentParallax.y * 0.14;
        camera.lookAt(0, 0, 0);
      }

      renderer.render(scene, camera);

      if (inView && pageVisible) {
        rafId = window.requestAnimationFrame(renderFrame);
      } else {
        rafId = 0;
      }
    };

    const startLoop = () => {
      if (!rafId && inView && pageVisible && !disposed) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) startLoop();
        else stopLoop();
      },
      { rootMargin: "120px" },
    );
    intersectionObserver.observe(host);

    const onVisibilityChange = () => {
      pageVisible = document.visibilityState !== "hidden";
      if (pageVisible) startLoop();
      else stopLoop();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    startLoop();

    return () => {
      disposed = true;
      stopLoop();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      themeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      heroSection.removeEventListener("pointermove", onPointerMove);
      heroSection.removeEventListener("pointerleave", onPointerLeave);

      haloGeo.dispose();
      haloMat.dispose();
      haloTexture.dispose();
      poolGeo.dispose();
      poolMat.dispose();
      poolTexture.dispose();
      particlesGeo.dispose();
      particlesMat.dispose();
      bokehTexture.dispose();
      flameAuraGeo.dispose();
      flameAuraMat.dispose();
      flameAuraTexture.dispose();
      fireGlowGeo.dispose();
      fireGlowMat.dispose();
      fireCoreGeo.dispose();
      fireCoreMat.dispose();
      sparkGeo.dispose();
      sparkMat.dispose();
      logoGeo.dispose();
      logoMat.dispose();
      loadedTexture?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  if (fallback) {
    return (
      <div className="hero-canvas-stage hero-canvas-fallback-wrap">
        <img
          src={LOGO_SRC}
          alt="SPARKVERSE infinity flame logo"
          width={LOGO_NATURAL_W}
          height={LOGO_NATURAL_H}
          className="hero-brand-image"
        />
      </div>
    );
  }

  return (
    <div
      ref={hostRef}
      className={`hero-canvas-stage${ready ? " is-ready" : ""}`}
      role="img"
      aria-label="SPARKVERSE infinity flame logo"
    >
      {!ready && (
        <img
          src={LOGO_SRC}
          alt=""
          aria-hidden="true"
          width={LOGO_NATURAL_W}
          height={LOGO_NATURAL_H}
          className="hero-brand-preload"
        />
      )}
    </div>
  );
}
