const select = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const motionEnabled = () => document.documentElement.dataset.motion === 'full';
const glyphs = ['⌘', '01', '{}', '</>', '✳', '&&', '::', '++', '→', '[]'];
const noise = (x, y) => Math.abs(Math.sin(x * 18.391 + y * 57.123) * 43758.5453) % 1;

for (let n = 0; n < 52; n++) {
  const glyph = document.createElement('i');
  glyph.textContent = glyphs[n % glyphs.length];
  glyph.style.left = (4 + noise(n, 0) * 91) + '%';
  glyph.style.top = (13 + noise(n, 1) * 83) + '%';
  select('.glyphs').append(glyph);
}

const portrait = select('.portrait').getContext('2d');
const glyphRamp = '.:;=+*%#@';
const oval = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;

portrait.font = '10px monospace';
portrait.textAlign = 'center';
for (let y = 80; y < 628; y += 8) {
  for (let x = 56; x < 468; x += 6) {
    const hair = oval(x, y, 260, 344, 190, 248);
    const face = oval(x, y, 262, 312, 133 - Math.max(0, y - 325) * .26, 178);
    const shoulders = oval(x, y, 260, 660, 258, 141);
    const neck = x > 215 && x < 300 && y > 440 && y < 580;
    if (hair > 1 && face > 1 && shoulders > 1 && !neck) continue;

    let shade = .79 + .13 * Math.cos(x * .054 + y * .017);
    if (shoulders < 1 || neck) shade = .48 + .26 * noise(x, y);
    if (face < 1) {
      const eye = Math.min(oval(x, y, 212, 292, 32, 9), oval(x, y, 311, 292, 32, 9));
      const brow = Math.min(oval(x, y + Math.abs(x - 212) * .15, 212, 265, 42, 8), oval(x, y + Math.abs(x - 311) * .15, 311, 265, 42, 8));
      const lips = oval(x, y - ((x - 263) / 16) ** 2, 263, 400, 40, 9);
      const nose = oval(x, y, 261 + (y - 345) * .13, 337, 10, 34);
      shade = .14 + .27 * face + Math.max(0, x - 255) * .001;
      if (eye < 1 || brow < 1 || lips < 1) shade = .96;
      if (nose < 1) shade += .23;
    }
    const sample = noise(x, y);
    const density = Math.min(1, Math.max(0, shade + (sample - .5) * .28));
    portrait.fillStyle = 'rgba(34,34,31,' + (.23 + density * .77) + ')';
    portrait.fillText(glyphRamp[Math.floor(density * 8)], x, y);
  }
}

const hat = select('.hat');
const hatCanvas = hat.querySelector('canvas');
const fallback = document.createElement('canvas');
fallback.width = hatCanvas.width;
fallback.height = hatCanvas.height;
const brush = fallback.getContext('2d');
const gradient = brush.createLinearGradient(0, 0, 420, 200);
gradient.addColorStop(0, '#33235f');
gradient.addColorStop(.55, '#9e86df');
gradient.addColorStop(1, '#493473');
brush.beginPath();
brush.moveTo(18, 204);
brush.bezierCurveTo(12, 36, 113, 12, 210, 12);
brush.bezierCurveTo(330, 12, 410, 65, 402, 204);
brush.quadraticCurveTo(210, 255, 18, 204);
brush.fillStyle = gradient;
brush.fill();
brush.save();
brush.clip();
brush.strokeStyle = 'rgba(37,19,76,.28)';
for (let x = -30; x <= 450; x += 8) {
  brush.beginPath();
  brush.moveTo(210 + (x - 210) * .56, 6);
  brush.quadraticCurveTo(x, 105, x, 243);
  brush.stroke();
}
brush.restore();
hat.style.background = 'center / contain no-repeat url(' + fallback.toDataURL() + ')';

let hatModel;
async function buildHat() {
  const THREE = window.THREE;
  const renderer = new THREE.WebGLRenderer({ canvas: hatCanvas, alpha: true, antialias: true });
  renderer.setSize(420, 240, false);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-2.1, 2.1, 1.2, -1.2, .1, 15);
  camera.position.set(0, .45, 6);
  camera.lookAt(0, .35, 0);
  const model = new THREE.Group();
  const points = [[0,1.42],[.52,1.39],[.95,1.24],[1.32,.95],[1.49,.54],[1.53,.18],[1.53,-.36],[1.47,-.47],[0,-.48]];
  const geometry = new THREE.LatheGeometry(points.map(([x,y]) => new THREE.Vector2(x,y)), 144);
  const positions = geometry.attributes.position;
  for (let index = 0; index < positions.count; index++) {
    const x = positions.getX(index);
    const z = positions.getZ(index);
    const rib = 1 + .017 * Math.cos(44 * Math.atan2(x, z));
    positions.setX(index, x * rib);
    positions.setZ(index, z * rib);
  }
  geometry.computeVertexNormals();
  model.add(new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({color:0x8269c5, roughness:.93, side:THREE.DoubleSide})));
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(1.54,1.5,.34,144),new THREE.MeshStandardMaterial({color:0x645099,roughness:1}));
  cuff.position.y = -.25;
  model.add(cuff);
  model.rotation.z = -.09;
  scene.add(model, new THREE.HemisphereLight(0xfff4ff,0x33234e,2));
  const light = new THREE.DirectionalLight(0xffeafa,2);
  light.position.set(-3,4,5);
  scene.add(light);
  const render = () => renderer.render(scene,camera);
  render();
  hat.style.background = 'none';
  hatModel = {model,render};
}
buildHat().catch(() => { /* The painted canvas remains available when WebGL is unavailable. */ });

const hasMotion = Boolean(window.gsap && window.ScrollTrigger);
if (hasMotion) gsap.registerPlugin(ScrollTrigger);

hat.addEventListener('click', () => {
  if (!motionEnabled() || !hasMotion) return;
  gsap.timeline({defaults:{overwrite:true}})
    .to(hat,{y:-110,rotation:-26,duration:.36,ease:'power2.out'})
    .to(hat,{y:0,rotation:0,duration:.7,ease:'bounce.out'});
  if (hatModel) {
    const {model,render} = hatModel;
    gsap.to(model.rotation,{y:model.rotation.y + Math.PI * 2,duration:1.05,onUpdate:render,overwrite:true});
  }
});

const stepButtons = all('.steps button');
const screens = all('.screen');
let activeStep = 0;
function showStep(index) {
  activeStep = index;
  stepButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
  screens.forEach((screen, i) => {
    screen.setAttribute('aria-hidden', String(i !== index));
    screen.style.visibility = i === index ? 'visible' : 'hidden';
    screen.style.opacity = i === index ? '1' : '0';
  });
}
showStep(0);
function animateStep(index) {
  if (index === activeStep) return;
  showStep(index);
  if (!motionEnabled() || !hasMotion) return;
  gsap.fromTo(screens[index].children, {opacity:0,y:18}, {
    opacity:1,y:0,duration:.34,stagger:.06,overwrite:true,clearProps:'opacity,transform'
  });
}
let processTrigger;
stepButtons.forEach((button, index) => button.addEventListener('click', () => {
  animateStep(index);
  if (!processTrigger) return;
  const {start,end} = processTrigger;
  scrollTo({
    top:start + (end - start) * ((index + .14) / screens.length),
    behavior:'instant'
  });
}));

if (hasMotion) {
  const toggle = select('.motion-toggle');
  let override;
  try { override = localStorage.getItem('portfolio-motion'); } catch {}
  let animations;
  let activeMode;
  function setupAnimations(mode) {
    const full = mode === 'full';
    if (full && scrollY < 8) gsap.from('.hero-copy > *', {
      y:24,opacity:0,duration:.7,stagger:.12,clearProps:'transform,opacity'
    });
    const hero = gsap.timeline({
      defaults:{ease:'none'},
      scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom bottom',scrub:full ? .25 : true,invalidateOnRefresh:true}
    })
      .to('.hero-progress i',{scaleX:1,duration:1},0)
      .to('.hero-copy',{y:full ? -44 : 0,opacity:0,duration:.28},0)
      .to('.scroll-cue',{autoAlpha:0,duration:.18},0)
      .fromTo('.hero-next',{y:full ? 24 : 0,opacity:0},{y:0,opacity:1,duration:.17},.29)
      .to('.hero-next',{y:full ? -25 : 0,opacity:0,duration:.23},.56);
    if (full) hero
      .to('.stage',{y:() => -Math.min(innerHeight * .18,130),scale:1.12,duration:.45},0)
      .to('.glyphs',{yPercent:18,opacity:.35,duration:.7},0)
      .to('.stage',{y:() => -innerHeight * .19,scale:1.18,opacity:.68,duration:.27},.73);

    processTrigger = ScrollTrigger.create({
      trigger:'.process',start:'top top',end:'bottom bottom',
      onUpdate({progress}) {
        const position = progress * screens.length;
        stepButtons.forEach((button, index) => {
          button.style.setProperty('--step-fill', gsap.utils.clamp(0, 1, position - index));
        });
        animateStep(Math.min(screens.length - 1, Math.floor(position)));
      }
    });
    gsap.to('.journey-progress i',{
      scaleX:1,ease:'none',
      scrollTrigger:{trigger:'.journey',start:'top 88%',end:'center 48%',scrub:full ? .25 : true}
    });
    if (full) gsap.from('.type-tiles span',{
      x: (index) => [22,-12,16,-24][index],
      y: (index) => [22,-18,30,-22][index],
      rotation: (index) => [-15,12,-16,18][index],
      stagger:.08,ease:'none',
      scrollTrigger:{trigger:'.type-stage',start:'top bottom',end:'center 50%',scrub:.25}
    });
    if (full) all('[data-reveal]').forEach((element) => gsap.from(element,{
      y:42,opacity:0,duration:.65,ease:'power2.out',
      scrollTrigger:{trigger:element,start:'top 90%',once:true}
    }));
    if (!full) return;
    const pin = select('.hero-pin');
    function followPointer(event) {
      if (event.pointerType === 'touch') return;
      gsap.to(portrait.canvas,{
        x:(event.clientX / innerWidth - .5) * 15,
        rotation:(event.clientX / innerWidth - .5) * 2,
        duration:.5,overwrite:true
      });
      if (hatModel && !gsap.isTweening(hatModel.model.rotation)) {
        hatModel.model.rotation.y += (event.movementX || 0) * .002;
        hatModel.render();
      }
    }
    const resetPointer = () => gsap.to(portrait.canvas,{x:0,rotation:0,duration:.45,overwrite:true});
    pin.addEventListener('pointermove',followPointer);
    pin.addEventListener('pointerleave',resetPointer);
    return () => {
      pin.removeEventListener('pointermove',followPointer);
      pin.removeEventListener('pointerleave',resetPointer);
      gsap.killTweensOf(portrait.canvas);
      gsap.set(portrait.canvas,{clearProps:'transform'});
    };
  }
  function syncMotion() {
    const mode = override === 'off' ? 'off' : override === 'full' || !reduceMotion.matches ? 'full' : 'reduced';
    if (mode === activeMode) return;
    animations?.revert();
    processTrigger = undefined;
    stepButtons.forEach((button) => button.style.removeProperty('--step-fill'));
    activeMode = mode;
    document.documentElement.dataset.motion = mode;
    toggle.setAttribute('aria-pressed', String(mode === 'full'));
    animations = mode === 'off' ? undefined : gsap.context(() => setupAnimations(mode));
    ScrollTrigger.refresh();
  }
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    override = motionEnabled() ? 'off' : 'full';
    try { localStorage.setItem('portfolio-motion', override); } catch {}
    syncMotion();
  });
  reduceMotion.addEventListener('change', syncMotion);
  syncMotion();
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}

const links = all('.nav nav a');
const navSections = links.map((link) => select(link.hash));
function updateNavigation() {
  const active = navSections.findLastIndex((section) => section.getBoundingClientRect().top <= innerHeight * .42);
  links.forEach((link, index) => {
    if (index === active) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
let navFrame = 0;
addEventListener('scroll', () => {
  if (navFrame) return;
  navFrame = requestAnimationFrame(() => {
    navFrame = 0;
    updateNavigation();
  });
}, {passive:true});
updateNavigation();

const weight = select('#weight');
weight.addEventListener('input', () => {
  select('.specimen').style.fontWeight = weight.value;
  select('#weight-value').value = weight.value;
});

all('[data-copy]').forEach((button) => button.addEventListener('click', async () => {
  const status = select('#copy-status');
  try {
    await navigator.clipboard.writeText('hello@snehalsutar.example');
    button.textContent = 'Copied';
    status.textContent = 'Demo email copied.';
    setTimeout(() => { button.textContent = 'Copy demo email'; }, 1800);
  } catch {
    status.textContent = 'Clipboard unavailable. Demo email shown in Contact.';
    location.hash = 'contact';
  }
}));
