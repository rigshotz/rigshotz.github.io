import * as THREE from './assets/vendor/three.module.min.js';
import { RoomEnvironment } from './assets/vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './assets/vendor/RoundedBoxGeometry.js';

const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);

const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOBILE = window.matchMedia('(max-width: 760px)').matches;
const root = document.documentElement;
if (RM) root.classList.add('rm');

// Real Rig.Shotz portfolio frames (from the Thumbtack profile)
const P = id => `assets/tex/${id}.webp`;
const HERO_END = '595262803180560392';
const FRAMES = [
  '598049605623422999','598049640865587217','593984373278531589','546973922738389004','586566580716437511',
  '595262802035654669','593984370534957060','527964938138730518','546973926801637385','598049602372739089',
  '591718284240855041','593984374751215621','546973920262782988','586566582171164681','527293882951393292',
  '593984371881762818','546973924167843847','595262800490627085','591718282885267457','598049603894648855',
  '525108300896493577','527294107471355911','546973918971854857','586566579316793350','591718286805975045',
  '527293943762993152','591718281565822989','546973921324523532','527964910456184856','591718288237314053',
  '527294240620371975','591718285547094021'
];
const SLIDES = [
  ['595262800490627085','Family of four on an open field at golden hour'],['546973922738389004','Prom couple under red leaves'],
  ['598049640865587217','Professional headshot in a navy suit'],['586566582171164681','Jump shot on an outdoor court'],
  ['593984373278531589','Smiling baby in a knit hat'],['546973926801637385','Prom group in gowns'],
  ['591718284240855041','Street food at a summer festival'],['598049605623422999','Family portrait in autumn light'],
  ['527964938138730518','Friends under the cherry blossoms'],['586566580716437511','Basketball drive in a red jersey'],
  ['546973920262782988','Prom portrait with sunglasses'],['595262803180560392','Father and baby on a sunny field'],
];
// portrait screens open on a portrait frame so the camera's vertical screen is filled
if (window.matchMedia('(max-aspect-ratio: 9/10)').matches) { const t = SLIDES[0]; SLIDES[0] = SLIDES[7]; SLIDES[7] = t; }

/* ---------------- smooth scroll ---------------- */
let lenis = null;
if (!RM && window.Lenis) {
  lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const t = document.querySelector(a.getAttribute('href'));
  if (!t) return; e.preventDefault();
  lenis ? lenis.scrollTo(t, { offset: 0, duration: 1.6 }) : t.scrollIntoView();
}));

/* ---------------- nav + progress ---------------- */
const nav = document.getElementById('nav');
const bar = document.getElementById('progressBar');
ScrollTrigger.create({ start: 0, end: 'max', onUpdate: s => { bar.style.transform = `scaleX(${s.progress})`; nav.classList.toggle('is-solid', window.scrollY > window.innerHeight * 0.5 && s.progress > 0.12); } });

/* ---------------- pointer ---------------- */
const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
window.addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; });

/* ---------------- HERO: contact sheet -> 3D dive ---------------- */
const canvas = document.getElementById('gl');
let glOK = false;
const hero = { p: 0, target: 0, active: true };

function initHero() {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' }); }
  catch (e) { root.classList.add('no-gl'); return; }
  glOK = true;
  renderer.setPixelRatio(Math.min(devicePixelRatio, MOBILE ? 1.5 : 2));
  const BG = new THREE.Color('#000000');
  renderer.setClearColor(BG);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(BG, 5, MOBILE ? 18 : 24);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
  const TAN = Math.tan(THREE.MathUtils.degToRad(25));

  const N = MOBILE ? 20 : FRAMES.length;
  const COLS = MOBILE ? 4 : 8;
  const CW = 1, CH = 1.5, GAP = 0.14;
  const loader = new THREE.TextureLoader(); loader.setCrossOrigin('anonymous');
  const geo = new THREE.PlaneGeometry(1, 1);

  function coverTex(url, aspect, mat) {
    loader.load(url, tex => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      const ia = tex.image.width / tex.image.height;
      if (ia > aspect) { tex.repeat.set(aspect / ia, 1); tex.offset.set((1 - aspect / ia) / 2, 0); }
      else { tex.repeat.set(1, ia / aspect); tex.offset.set(0, (1 - ia / aspect) / 2); }
      mat.map = tex; mat.userData.loaded = true; mat.needsUpdate = true;
    });
  }

  const planes = [];
  const rows = Math.ceil(N / COLS);
  const gridW = COLS * (CW + GAP), gridH = rows * (CH + GAP);
  for (let i = 0; i < N; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: '#1c1c1c', toneMapped: false, side: THREE.DoubleSide });
    coverTex(P(FRAMES[i]), CW / CH, mat);
    const m = new THREE.Mesh(geo, mat);
    m.scale.set(CW, CH, 1);
    const c = i % COLS, r = Math.floor(i / COLS);
    const grid = new THREE.Vector3(-gridW / 2 + (c + .5) * (CW + GAP), gridH / 2 - (r + .5) * (CH + GAP), 0);
    const ang = i * 2.39996, rad = (MOBILE ? 1.15 : 1.85) + (i % 3) * 0.3;
    const tun = new THREE.Vector3(Math.cos(ang) * rad * (MOBILE ? .8 : 1.25), Math.sin(ang) * rad * .8, -2.5 - i * (MOBILE ? 1.6 : 1.25));
    const rot = new THREE.Euler(-tun.y * 0.12, -tun.x * 0.16, (Math.random() - .5) * 0.25);
    planes.push({ m, grid, tun, rot, seed: Math.random() * 6.28 });
    scene.add(m);
  }
  const ZEND = planes[N - 1].tun.z - (MOBILE ? 13 : 10);
  const endMat = new THREE.MeshBasicMaterial({ color: '#1c1c1c', toneMapped: false });
  coverTex(`assets/photos/${HERO_END}.webp`, 2 / 3, endMat);
  const endPlane = new THREE.Mesh(geo, endMat);
  endPlane.scale.set(4, 6, 1); endPlane.position.set(0, 0, ZEND);
  scene.add(endPlane);

  let camStart = 8, camEnd = ZEND + 2, aspect = 1;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    aspect = w / h; camera.aspect = aspect; camera.updateProjectionMatrix();
    // contact sheet slightly overfills the frame
    const fitW = (gridW * 0.92) / (2 * TAN * aspect), fitH = (gridH * 0.92) / (2 * TAN);
    camStart = Math.min(fitW, fitH);
    // end plane: a framed print at ~76% of viewport height (no upscaling)
    const dEnd = MOBILE ? Math.max(6 / 0.62 / (2 * TAN), 4 / 0.84 / (2 * TAN * aspect)) : 6 / 0.76 / (2 * TAN);
    camEnd = ZEND + dEnd;
    const visW = dEnd * 2 * TAN * aspect;
    endPlane.userData.x = MOBILE ? 0 : visW * 0.2;
    endPlane.userData.y = MOBILE ? dEnd * 2 * TAN * 0.12 : 0;
  }
  resize(); window.addEventListener('resize', resize);

  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const tmp = new THREE.Vector3();
  const clock = new THREE.Clock();

  return function render() {
    const t = clock.getElapsedTime();
    const p = hero.p;
    for (let i = 0; i < N; i++) {
      const o = planes[i];
      const k = ease(clamp((p - 0.015 - (i / N) * 0.06) / 0.16));
      tmp.lerpVectors(o.grid, o.tun, k);
      tmp.z += Math.sin(k * Math.PI) * 1.2;
      tmp.y += Math.sin(t * .8 + o.seed) * 0.04;
      o.m.position.copy(tmp);
      if (o.m.material.userData.loaded) o.m.material.color.setScalar(0.32 + 0.68 * k);
      o.m.rotation.set(o.rot.x * k + Math.sin(t * .5 + o.seed) * .02, o.rot.y * k, o.rot.z * k);
    }
    const c = ease(clamp((p - 0.04) / 0.86));
    const cz = THREE.MathUtils.lerp(camStart, camEnd, c);
    const sway = Math.sin(c * Math.PI);
    scene.fog.near = 5 + c * c * 10; scene.fog.far = (MOBILE ? 18 : 24) + c * c * 24;
    mouse.sx += (mouse.x - mouse.sx) * 0.06; mouse.sy += (mouse.y - mouse.sy) * 0.06;
    camera.position.set(Math.sin(c * 6) * 0.5 * sway + mouse.sx * 0.25 * (1 - c * .8), Math.cos(c * 5) * 0.3 * sway - mouse.sy * 0.18 * (1 - c * .8), cz);
    camera.lookAt(camera.position.x * 0.4, camera.position.y * 0.4, cz - 6);
    camera.rotation.z = Math.sin(c * Math.PI * 2) * 0.06 * sway;
    if (endMat.userData.loaded) endMat.color.setScalar(1);
    endPlane.position.x = (endPlane.userData.x || 0) * c; endPlane.position.y = (endPlane.userData.y || 0) * c + Math.sin(t * .8) * 0.02;
    endPlane.rotation.y = -0.18 * (1 - c) + mouse.sx * 0.05 * c; endPlane.rotation.x = mouse.sy * 0.04 * c;
    renderer.render(scene, camera);
  };
}

/* hero DOM choreography */
const heroCopy = document.getElementById('heroCopy');
const heroEnd = document.getElementById('heroEnd');
const caps = [...document.querySelectorAll('.cap')];
const cue = document.getElementById('cueFill');
const hudIso = document.getElementById('hudIso'), hudF = document.getElementById('hudF'), hudS = document.getElementById('hudS'), hudFrame = document.getElementById('hudFrame');
const focus = document.querySelector('.hud__focus');
const hud = document.querySelector('.hud');
const ISO = [100, 200, 400, 800, 400, 200, 100], FS = ['8.0', '5.6', '4.0', '2.8', '2.0', '1.8', '2.8'], SS = ['1/125', '1/250', '1/500', '1/1000', '1/2000', '1/500', '1/250'];
function heroDom(p) {
  const out = Math.min(1, p / 0.12);
  hud.style.opacity = 0.85 * Math.min(1, Math.max(0, (p - 0.04) / 0.08));
  heroCopy.style.opacity = 1 - out;
  heroCopy.style.transform = `scale(${1 + out * 0.35}) translateY(${-out * 4}vh)`;
  cue.style.transform = `scaleX(${0.05 + Math.min(1, p / 0.12) * 0.95})`;
  caps.forEach(c => { const at = +c.dataset.at, d = Math.abs(p - at); const o = Math.max(0, 1 - d / 0.06); c.style.opacity = o; c.style.transform = `translateX(${(p - at) * -120}vw)`; });
  const e = Math.max(0, Math.min(1, (p - 0.86) / 0.1));
  heroEnd.style.opacity = e; heroEnd.style.transform = `translateY(calc(${MOBILE ? "0%" : "-50%"} + ${(1 - e) * 30}px))`;
  const idx = Math.min(6, Math.floor(p * 7));
  hudIso.textContent = ISO[idx]; hudF.textContent = FS[idx]; hudS.textContent = SS[idx];
  hudFrame.textContent = String(Math.min(40, Math.round(p * 39) + 1)).padStart(2, '0');
  const f = Math.max(0, 1 - Math.abs(p - 0.88) / 0.05);
  focus.style.opacity = f; focus.style.transform = `translate(-50%,-50%) scale(${1.6 - f * 0.6})`;
}

let renderHero = null;
if (!RM) {
  renderHero = initHero();
  ScrollTrigger.create({
    trigger: '.hero', start: 'top top', end: () => '+=' + innerHeight * (MOBILE ? 3.5 : 5),
    pin: true, scrub: true, anticipatePin: 1,
    onUpdate: s => { hero.target = s.progress; }
  });
} else {
  root.classList.add('no-gl');
  document.querySelector('.hud').style.display = 'none';
}

/* ---------------- Aperture iris + word sweep ---------------- */
function splitWords(el) {
  el.innerHTML = el.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
  return [...el.querySelectorAll('.w')];
}
const sweepWords = splitWords(document.querySelector('[data-sweep]'));
const ap = document.getElementById('aperture');
const apImg = ap.querySelector('img');
function irisPoly(q) {
  const w = ap.clientWidth, h = ap.clientHeight, R = q * Math.hypot(w, h) * 0.62, rot = q * Math.PI * 0.6;
  const pts = [];
  for (let i = 0; i < 6; i++) { const a = rot + i * Math.PI / 3; pts.push(`${(w / 2 + Math.cos(a) * R).toFixed(1)}px ${(h / 2 + Math.sin(a) * R).toFixed(1)}px`); }
  return `polygon(${pts.join(',')})`;
}
if (!RM) {
  ScrollTrigger.create({
    trigger: ap, start: 'top top', end: () => '+=' + innerHeight * (MOBILE ? 1.3 : 1.8), pin: true, scrub: true,
    onUpdate: s => {
      const q = Math.min(1, s.progress / 0.55);
      ap.style.clipPath = q >= 1 ? 'none' : irisPoly(q);
      apImg.style.transform = `scale(${1.25 - q * 0.25}) rotate(${(1 - q) * -6}deg)`;
      const wq = Math.max(0, (s.progress - 0.45) / 0.5);
      sweepWords.forEach((w, i) => { const local = Math.max(0, Math.min(1, wq * sweepWords.length - i)); w.style.opacity = 0.18 + local * 0.82; });
    }
  });
  gsap.fromTo('.about__frame img', { yPercent: -12 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.about__split', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.about__text > *', { y: 40, opacity: 0, stagger: 0.08, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.about__text', start: 'top 75%' } });
}

/* ---------------- Services stack ---------------- */
const slabs = gsap.utils.toArray('.slab');
if (!RM) {
  gsap.set(slabs.slice(1), { yPercent: 115 });
  const tl = gsap.timeline({ scrollTrigger: { trigger: '.services', start: 'top top', end: () => '+=' + innerHeight * (MOBILE ? 2.6 : 3.6), pin: '.services', scrub: 0.8 } });
  slabs.forEach((s, i) => {
    if (i === 0) return;
    tl.to(s, { yPercent: 0, ease: 'power2.out', duration: 1 }, i - 1)
      .to(slabs[i - 1], { scale: 0.93, yPercent: -3, opacity: 0.45, ease: 'none', duration: 1 }, i - 1)
      .fromTo(s.querySelector('img'), { scale: 1.25 }, { scale: 1, ease: 'none', duration: 1 }, i - 1);
  });
  slabs.slice(0, -2).forEach((s, i) => tl.to(s, { opacity: 0, duration: 0.5 }, i + 1.5));
}

/* ---------------- 3D camera -> back screen -> slideshow ---------------- */
const cam = { p: 0, target: 0, active: false, idx: 0, ok: false };
const show = document.getElementById('show');
const showSlides = document.getElementById('showSlides');
const showCount = document.getElementById('showCount');
const showCap = document.getElementById('showCap');
const camHead = document.getElementById('camHead');
const camCanvas = document.getElementById('camGL');
const shutter = document.getElementById('shutter');
const blades = shutter.querySelectorAll('span');
const NS = SLIDES.length;
const pad2 = n => String(n).padStart(2, '0');

SLIDES.forEach(([id, alt], i) => {
  const im = document.createElement('img');
  im.src = `assets/photos/${id}.webp`; im.alt = alt; im.decoding = 'async';
  if (i > 1) im.loading = 'lazy';
  if (i === 0) im.className = 'on';
  showSlides.appendChild(im);
  const b = document.createElement('button');
  b.type = 'button'; b.dataset.full = `assets/photos/${id}.webp`; b.setAttribute('aria-label', `Open photo: ${alt}`);
  b.innerHTML = `<img src="${P(id)}" alt="${alt}" loading="lazy" decoding="async">`;
  document.getElementById('camGrid').appendChild(b);
});
const slideEls = [...showSlides.children];
showCap.textContent = SLIDES[0][1];

function setSlide(i, blink) {
  if (i === cam.idx) return;
  const swap = () => {
    slideEls[cam.idx].classList.remove('on');
    cam.idx = i;
    slideEls[i].classList.add('on');
    showCount.textContent = `${pad2(i + 1)} / ${pad2(NS)}`;
    showCap.textContent = SLIDES[i][1];
  };
  if (!blink) { swap(); return; }
  gsap.killTweensOf(blades);
  gsap.timeline()
    .to(blades, { scaleY: 1, duration: 0.08, ease: 'power2.in' })
    .call(swap)
    .to(blades, { scaleY: 0, duration: 0.16, ease: 'power2.out', delay: 0.03 });
}

const clamp01 = v => Math.max(0, Math.min(1, v));
const seg = (p, a, b) => clamp01((p - a) / (b - a));
const eio = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const lerp = (a, b, t) => a + (b - a) * t;
const HANDOFF = [0.42, 0.45], SHOW0 = 0.47, SHOW1 = 0.97;

let camFrame = () => {};
function initCam() {
  let r;
  try { r = new THREE.WebGLRenderer({ canvas: camCanvas, antialias: true, alpha: false, powerPreference: 'high-performance' }); }
  catch (e) { root.classList.add('no-gl'); return; }
  cam.ok = true;
  r.setPixelRatio(Math.min(devicePixelRatio, MOBILE ? 1.5 : 2));
  r.setClearColor(0x000000);
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(r);
  scene.environment = pm.fromScene(new RoomEnvironment(r), 0.04).texture;
  const view = new THREE.PerspectiveCamera(35, 1, 0.05, 100);
  const TAN = Math.tan(THREE.MathUtils.degToRad(17.5));

  // lights: soft key + cool white rim so a black body reads against black
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(3, 4, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 2.4); rim.position.set(-4, 3, -5); scene.add(rim);
  const rim2 = new THREE.DirectionalLight(0xffffff, 1.2); rim2.position.set(5, -1, -3); scene.add(rim2);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x111111, 0.35));

  // materials
  const leather = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.78, metalness: 0.05 });
  const plate = new THREE.MeshStandardMaterial({ color: 0x1d1d1d, roughness: 0.32, metalness: 0.75 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x0b0b0b, roughness: 0.9, metalness: 0 });
  const silver = new THREE.MeshStandardMaterial({ color: 0xcfcfcf, roughness: 0.22, metalness: 1 });
  const gloss = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.12, metalness: 0.4 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x0a0d14, roughness: 0.04, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.02, reflectivity: 1 });
  const knurl = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 8; const x = c.getContext('2d');
    for (let i = 0; i < 64; i++) { x.fillStyle = i % 2 ? '#2a2a2a' : '#0c0c0c'; x.fillRect(i * 4, 0, 4, 8); }
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const ridged = new THREE.MeshStandardMaterial({ map: knurl, roughness: 0.6, metalness: 0.3 });

  const g = new THREE.Group(); scene.add(g);
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };
  const RB = (w, h, d, rad, s = 4) => new RoundedBoxGeometry(w, h, d, s, rad);
  const CY = (rt, rb, h, s = 64) => new THREE.CylinderGeometry(rt, rb, h, s);
  const H = Math.PI / 2;

  // body, top plate, EVF hump, grip
  add(RB(3.2, 1.95, 0.82, 0.16), leather, 0, 0, 0);
  add(RB(3.22, 0.42, 0.86, 0.12), plate, 0, 0.8, 0);
  add(RB(1.12, 0.56, 0.92, 0.12), plate, -0.35, 1.18, 0.0);
  add(RB(0.84, 0.44, 0.24, 0.1), rubber, -0.35, 1.18, 0.5);
  add(new THREE.PlaneGeometry(0.46, 0.22), gloss, -0.35, 1.18, 0.625);
  add(RB(0.82, 1.9, 0.72, 0.3, 6), leather, 1.16, -0.02, -0.52);
  // lens
  add(CY(0.84, 0.84, 0.1), silver, -0.35, -0.04, -0.46, H);
  add(CY(0.78, 0.8, 0.5), plate, -0.35, -0.04, -0.75, H);
  add(CY(0.8, 0.8, 0.46), ridged, -0.35, -0.04, -1.2, H);
  add(CY(0.76, 0.78, 0.34), leather, -0.35, -0.04, -1.6, H);
  add(CY(0.8, 0.76, 0.08), plate, -0.35, -0.04, -1.8, H);
  add(new THREE.TorusGeometry(0.66, 0.035, 12, 64), silver, -0.35, -0.04, -1.84);
  add(new THREE.CircleGeometry(0.64, 64), glass, -0.35, -0.04, -1.82, 0, Math.PI);
  add(new THREE.CircleGeometry(0.28, 48), new THREE.MeshPhysicalMaterial({ color: 0x1a2236, roughness: 0.02, metalness: 0.6, clearcoat: 1 }), -0.35, -0.04, -1.825, 0, Math.PI);
  // dials, shutter button, lugs
  add(CY(0.3, 0.3, 0.18, 48), ridged, 0.72, 1.1, 0.1);
  add(CY(0.24, 0.24, 0.16, 48), ridged, 1.22, 1.08, 0.18);
  add(CY(0.15, 0.15, 0.1), silver, 1.2, 0.98, -0.5);
  add(new THREE.TorusGeometry(0.19, 0.035, 10, 40), plate, 1.2, 0.95, -0.5, H);
  add(CY(0.26, 0.26, 0.14, 48), ridged, -1.15, 1.08, 0.05);
  [-1.63, 1.63].forEach(x => add(new THREE.TorusGeometry(0.09, 0.028, 8, 24), silver, x, 0.72, 0, 0, H));
  // back: thumb rest, control dial, buttons
  add(RB(0.5, 0.42, 0.1, 0.05), rubber, 1.22, 0.5, 0.44);
  add(new THREE.TorusGeometry(0.22, 0.05, 12, 40), ridged, 1.2, -0.25, 0.44);
  add(CY(0.12, 0.12, 0.06), plate, 1.2, -0.25, 0.44, H);
  [[1.2, 0.12], [1.2, -0.68], [0.92, -0.8], [1.45, -0.8], [0.95, 0.72], [-1.3, 0.72]].forEach(([x, y]) => add(CY(0.07, 0.07, 0.06, 24), plate, x, y, 0.43, H));
  // brand mark on the hump
  new THREE.TextureLoader().load('assets/logo/rp-mark-sm.png', t => { t.colorSpace = THREE.SRGBColorSpace;
    add(new THREE.PlaneGeometry(0.44, 0.29), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }), -0.35, 1.2, -0.465, 0, Math.PI); });

  // back screen
  const SW = 1.92, SH = 1.28, SX = -0.32, SY = -0.12, SZ = 0.476;
  add(RB(SW + 0.14, SH + 0.14, 0.06, 0.05), gloss, SX, SY, 0.44);
  const sc = document.createElement('canvas');
  const sctx = sc.getContext('2d');
  const sTex = new THREE.CanvasTexture(sc); sTex.colorSpace = THREE.SRGBColorSpace; sTex.anisotropy = 8;
  const screen = add(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ map: sTex, toneMapped: false }), SX, SY, SZ);
  const firstImg = new Image(); firstImg.src = `assets/photos/${SLIDES[0][0]}.webp`;

  let dEnd = 2, dStart = 10, aspect = 1, vert = false, VSW = SW, VSH = SH;
  const sp = new THREE.Vector3();
  function wrapLines(text, maxW) {
    const words = text.split(' '), out = []; let line = '';
    words.forEach(w => { const t = line ? line + ' ' + w : w; if (sctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; });
    out.push(line); return out;
  }
  function paintScreen() {
    // the part of the screen that exactly fills the viewport at the end of the zoom
    const TW = MOBILE ? 1800 : 2600, TH = Math.round(TW / 1.5);
    sc.width = TW; sc.height = TH;
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.fillStyle = '#000'; sctx.fillRect(0, 0, TW, TH);
    // in vertical mode the body is rolled 90deg, so paint in a rotated frame
    const VW = vert ? TH : TW, VH = vert ? TW : TH;
    if (vert) sctx.setTransform(0, 1, -1, 0, TW, 0);
    const fh = (2 * dEnd * TAN) / VSH, fw = (2 * dEnd * TAN * aspect) / VSW;
    const rw = fw * VW, rh = fh * VH, rx = (VW - rw) / 2, ry = (VH - rh) / 2;
    const k = rw / innerWidth;
    if (firstImg.complete && firstImg.naturalWidth) {
      const s = Math.min(rw / firstImg.naturalWidth, rh / firstImg.naturalHeight);
      const w = firstImg.naturalWidth * s, h = firstImg.naturalHeight * s;
      sctx.drawImage(firstImg, rx + (rw - w) / 2, ry + (rh - h) / 2, w, h);
    }
    // mirror the DOM playback UI so the hand-off is seamless
    const box = show.getBoundingClientRect();
    show.querySelectorAll('.show__ui>span').forEach(el => {
      const b = el.getBoundingClientRect(), cs = getComputedStyle(el);
      sctx.font = `${cs.fontStyle} ${cs.fontWeight} ${parseFloat(cs.fontSize) * k}px ${cs.fontFamily}`;
      if ('letterSpacing' in sctx) sctx.letterSpacing = `${(parseFloat(cs.letterSpacing) || 0) * k}px`;
      sctx.fillStyle = '#fff'; sctx.textBaseline = 'top';
      let x = rx + (b.left - box.left) * k; const y = ry + (b.top - box.top) * k;
      let txt = el.textContent.trim();
      if (cs.textTransform === 'uppercase') txt = txt.toUpperCase();
      if (el.classList.contains('show__tl')) {
        const tri = 9 * k, cy = y + b.height * k / 2;
        sctx.beginPath(); sctx.moveTo(x, cy - 6 * k); sctx.lineTo(x + tri, cy); sctx.lineTo(x, cy + 6 * k); sctx.fill();
        x += tri + (parseFloat(cs.columnGap) || 0) * k;
        sctx.textBaseline = 'middle'; sctx.fillText(txt, x, cy); return;
      }
      const lh = (parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.6) * k;
      const lines = wrapLines(txt, b.width * k + 2);
      lines.forEach((ln, n) => sctx.fillText(ln, x, y + n * lh + (lh - parseFloat(cs.fontSize) * k) / 2));
    });
    sTex.needsUpdate = true;
  }
  function resize() {
    const w = camCanvas.clientWidth, h = camCanvas.clientHeight;
    r.setSize(w, h, false); aspect = w / h; view.aspect = aspect; view.updateProjectionMatrix();
    vert = aspect < 0.9;
    VSW = vert ? SH : SW; VSH = vert ? SW : SH;
    sp.set(vert ? -SY : SX, vert ? SX : SY, SZ);
    dEnd = Math.min(VSH / (2 * TAN), VSW / (2 * TAN * aspect)) * 0.995;
    const bw = vert ? 2.9 : 3.8, bh = vert ? 3.8 : 2.9;
    const fitW = bw / ((vert ? 0.82 : 0.6) * 2 * TAN * aspect), fitH = bh / ((vert ? 0.62 : 0.62) * 2 * TAN);
    dStart = Math.max(fitW, fitH);
    paintScreen();
  }
  resize();
  window.addEventListener('resize', resize);
  firstImg.onload = paintScreen;
  document.fonts && document.fonts.ready.then(paintScreen);

  const look = new THREE.Vector3(), from = new THREE.Vector3(), to = new THREE.Vector3();
  const tilt = { x: 0, y: 0 };
  camFrame = () => {
    const p = cam.p, t = performance.now() / 1000;
    const e = eio(seg(p, 0.0, 0.26)), z = eio(seg(p, 0.30, 0.44));
    const calm = 1 - z;
    tilt.x += (mouse.y * 0.12 - tilt.x) * 0.05; tilt.y += (mouse.x * 0.2 - tilt.y) * 0.05;
    g.position.set(lerp(2.4, 0, e), lerp(-2.8, 0, e) + Math.sin(t * 1.1) * 0.06 * calm, lerp(-3.5, 0, e));
    g.rotation.set(lerp(0.4, 0, e) + (tilt.x + Math.sin(t * 0.8) * 0.03) * calm,
                   lerp(Math.PI + 0.8, 0, e) + (tilt.y + Math.sin(t * 0.6) * 0.04) * calm,
                   lerp(-0.28, vert ? Math.PI / 2 : 0, e));
    // camera: frame the body, then dolly straight into the screen
    from.set(0, 0.12, dStart); to.set(sp.x, sp.y, sp.z + dEnd);
    view.position.lerpVectors(from, to, z);
    look.set(lerp(0, sp.x, z), lerp(0.08, sp.y, z), lerp(0, sp.z, z));
    view.lookAt(look);
    camHead.style.opacity = 1 - seg(p, 0.06, 0.18);
    camHead.style.transform = `translateY(${-seg(p, 0.06, 0.18) * 40}px)`;
    const h = seg(p, HANDOFF[0], HANDOFF[1]);
    show.style.opacity = h; show.classList.toggle('is-on', h > 0);
    if (h < 1) r.render(scene, view);
    // slideshow driven by scroll, shutter blink between frames
    const i = p < HANDOFF[1] ? 0 : Math.min(NS - 1, Math.floor(seg(p, SHOW0, SHOW1) * NS));
    setSlide(i, h >= 1);
  };
}

if (!RM) {
  initCam();
  if (cam.ok) ScrollTrigger.create({
    trigger: '.cam__pin', start: 'top top', end: () => '+=' + innerHeight * (MOBILE ? 8 : 9), pin: true,
    onUpdate: s => { cam.target = s.progress; },
  });
  ScrollTrigger.create({ trigger: '.cam', start: 'top bottom', end: 'bottom top', onToggle: s => { cam.active = s.isActive; if (s.isActive) camFrame(); } });
}

/* ---------------- Proof ---------------- */
const curveText = document.getElementById('curveText');
if (!RM) {
  ScrollTrigger.create({ trigger: '.proof', start: 'top bottom', end: 'bottom top', scrub: true, onUpdate: s => curveText.setAttribute('startOffset', `${-s.progress * 50}%`) });
  if (!MOBILE) {
    const track = document.querySelector('.reviews__track');
    gsap.to(track, { x: () => -(track.scrollWidth - innerWidth), ease: 'none', scrollTrigger: { trigger: '#reviewTrack', start: 'top 85%', end: () => 'bottom 15%', scrub: 0.6, invalidateOnRefresh: true } });
  }
  gsap.from('.list li', { y: 24, opacity: 0, stagger: 0.03, duration: 0.6, ease: 'power2.out', scrollTrigger: { trigger: '.details', start: 'top 75%' } });
}
document.querySelectorAll('[data-count]').forEach(el => {
  const to = +el.dataset.count, dec = +(el.dataset.dec || 0), suf = el.dataset.suffix || '';
  const set = v => el.textContent = v.toFixed(dec) + suf;
  if (RM) { set(to); return; }
  const o = { v: 0 };
  ScrollTrigger.create({ trigger: el, start: 'top 85%', once: true, onEnter: () => gsap.to(o, { v: to, duration: 1.6, ease: 'power3.out', onUpdate: () => set(o.v) }) });
});

/* ---------------- Magnetic buttons ---------------- */
document.querySelectorAll('.magnetic').forEach(b => {
  b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * 0.25, y: (e.clientY - r.top - r.height / 2) * 0.35, duration: 0.4 }); });
  b.addEventListener('pointerleave', () => gsap.to(b, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1,.4)' }));
});

/* ---------------- Lightbox ---------------- */
const lb = document.getElementById('lightbox'), lbImg = lb.querySelector('img');
let lastFocus = null;
function openLb(src, alt, from) { lastFocus = from; lbImg.src = src; lbImg.alt = alt; lb.hidden = false; lenis && lenis.stop(); lb.querySelector('button').focus(); }
document.getElementById('showOpen').addEventListener('click', e => { const [id, alt] = SLIDES[cam.idx]; openLb(`assets/photos/${id}.webp`, alt, e.currentTarget); });
document.getElementById('camGrid').addEventListener('click', e => { const b = e.target.closest('button'); if (b) openLb(b.dataset.full, b.querySelector('img').alt, b); });
function closeLb() { lb.hidden = true; lenis && lenis.start(); lastFocus && lastFocus.focus(); }
lb.addEventListener('click', e => { if (e.target === lb || e.target.closest('.lightbox__close')) closeLb(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !lb.hidden) closeLb(); });

/* ---------------- single ticker ---------------- */
gsap.ticker.add(() => {
  if (!RM) {
    hero.p += (hero.target - hero.p) * 0.12;
    if (Math.abs(hero.target - hero.p) < 0.0001) hero.p = hero.target;
    const heroVisible = window.scrollY < innerHeight * ((MOBILE ? 3.5 : 5) + 1.05);
    if (heroVisible) heroDom(hero.p);
    if (renderHero && glOK && heroVisible) renderHero();
    cam.p += (cam.target - cam.p) * 0.12;
    if (Math.abs(cam.target - cam.p) < 0.0001) cam.p = cam.target;
    if (cam.active) camFrame();
  }
});

window.addEventListener('load', () => ScrollTrigger.refresh());
