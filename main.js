import * as THREE from './assets/vendor/three.module.min.js';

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
const RING = [
  ['598049605623422999','Family portrait in autumn light'],['598049640865587217','Professional headshot in a navy suit'],
  ['593984373278531589','Smiling baby in a knit hat'],['546973922738389004','Prom couple under red leaves'],
  ['586566580716437511','Basketball jump shot'],['595262802035654669','Mother and baby against a blue sky'],
  ['593984370534957060','Outdoor portrait of a woman in denim'],['527964938138730518','Graduation day on campus'],
  ['546973926801637385','Prom group in gowns'],['598049602372739089','Baby looking over a parent’s shoulder'],
  ['591718284240855041','Friends at a street festival'],['593984374751215621','Sisters on a park bench'],
  ['546973920262782988','Prom portrait with sunglasses'],['586566582171164681','Basketball celebration'],
  ['527293882951393292','Little girl in a sparkling dress'],['595262803180560392','Father and baby on a sunny field'],
];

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
  const BG = new THREE.Color('#0e0c0a');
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
    const mat = new THREE.MeshBasicMaterial({ color: '#2a251f', toneMapped: false, side: THREE.DoubleSide });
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
  const endMat = new THREE.MeshBasicMaterial({ color: '#2a251f', toneMapped: false });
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

/* ---------------- 3D ring gallery ---------------- */
const ring = document.getElementById('ring');
RING.forEach(([id, alt], i) => {
  const b = document.createElement('button');
  b.className = 'card'; b.type = 'button'; b.dataset.full = `assets/photos/${id}.webp`;
  b.setAttribute('aria-label', `Open photo: ${alt}`);
  b.innerHTML = `<img src="${P(id)}" alt="${alt}" loading="lazy" decoding="async">`;
  ring.appendChild(b);
});
const cards = [...ring.children];
const ringState = { rot: 0, vel: 0, tx: 0, ty: 0 };
function layoutRing() {
  const cw = ring.clientWidth, n = cards.length, R = (cw / (2 * Math.tan(Math.PI / n))) * 1.12;
  ringState.R = R;
  cards.forEach((c, i) => { c.style.transform = `rotateY(${i * 360 / n}deg) translateZ(${R}px)`; });
}
if (!RM) {
  layoutRing(); window.addEventListener('resize', layoutRing);
  ScrollTrigger.create({
    trigger: '.gallery__pin', start: 'top top', end: () => '+=' + innerHeight * (MOBILE ? 2 : 2.6), pin: true, scrub: true,
    onUpdate: s => { ringState.target = -s.progress * 360 * 1.25; }
  });
  ringState.target = 0;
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
ring.addEventListener('click', e => {
  const c = e.target.closest('.card'); if (!c) return;
  lastFocus = c; lbImg.src = c.dataset.full; lbImg.alt = c.querySelector('img').alt; lb.hidden = false; lenis && lenis.stop(); lb.querySelector('button').focus();
});
function closeLb() { lb.hidden = true; lenis && lenis.start(); lastFocus && lastFocus.focus(); }
lb.addEventListener('click', e => { if (e.target === lb || e.target.closest('.lightbox__close')) closeLb(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !lb.hidden) closeLb(); });

/* ---------------- single ticker ---------------- */
let lastScroll = window.scrollY;
gsap.ticker.add(() => {
  if (!RM) {
    hero.p += (hero.target - hero.p) * 0.12;
    if (Math.abs(hero.target - hero.p) < 0.0001) hero.p = hero.target;
    const heroVisible = window.scrollY < innerHeight * ((MOBILE ? 3.5 : 5) + 1.05);
    if (heroVisible) heroDom(hero.p);
    if (renderHero && glOK && heroVisible) renderHero();
    // ring: scrubbed rotation + velocity lean + pointer tilt (additive)
    const sy = window.scrollY, v = sy - lastScroll; lastScroll = sy;
    ringState.vel += (Math.max(-40, Math.min(40, v)) - ringState.vel) * 0.1;
    ringState.rot += ((ringState.target || 0) - ringState.rot) * 0.1;
    ringState.tx += (mouse.y * -6 - ringState.tx) * 0.06;
    ringState.ty += (mouse.x * 10 - ringState.ty) * 0.06;
    ring.style.transform = `translateZ(${-(ringState.R || 0)}px) rotateX(${-6 + ringState.tx + ringState.vel * 0.12}deg) rotateY(${ringState.rot + ringState.ty}deg) skewX(${ringState.vel * -0.15}deg)`;
  }
});

window.addEventListener('load', () => ScrollTrigger.refresh());
