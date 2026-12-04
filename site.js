document.documentElement.classList.add('js');
const motion = matchMedia('(prefers-reduced-motion: no-preference)').matches;
const clamp = (x) => Math.min(1, Math.max(0, x));

const hero = document.querySelector('.hero');
const pin = hero.querySelector('.hero-pin');
const display = hero.querySelector('.mac-screen');
const stage = document.querySelector('.stage');
const stagePin = stage.querySelector('.stage-pin');
const projects = [...stage.querySelectorAll('.project')];
const tabs = [...stage.querySelectorAll('.tabs a')];
const statement = document.querySelector('.statement');
const pinned = matchMedia('(min-width: 1024px) and (min-height: 720px)');
const OPEN_AT = 0.3;

let m = {};
const pageTop = (el) => el.getBoundingClientRect().top + scrollY;
function measure() {
  m = {
    heroTop: pageTop(hero),
    heroRange: hero.offsetHeight - pin.offsetHeight,
    cover: Math.max(pin.offsetWidth / display.offsetWidth, pin.offsetHeight / display.offsetHeight) * 1.1,
    stageTop: pageTop(stage),
    travel: stage.offsetHeight - stagePin.offsetHeight,
    statementTop: pageTop(statement),
    statementHeight: statement.offsetHeight,
    vh: innerHeight,
  };
}

let lastP;
function lift() {
  const p = m.heroRange > 0 ? clamp((scrollY - m.heroTop) / m.heroRange) : 0;
  if (p === lastP) return;
  lastP = p;
  const open = clamp(p / 0.5);
  const zoom = clamp((p - 0.5) / 0.5);
  hero.style.setProperty('--open', 1 - (1 - open) ** 3);
  hero.style.setProperty('--zoom', zoom);
  hero.style.setProperty('--scale', m.cover ** zoom);
  hero.style.setProperty('--fade', clamp(p / 0.12));
}

function step() {
  if (!pinned.matches) return;
  const at = ((scrollY - m.stageTop) / m.travel) * projects.length;
  const i = Math.min(projects.length - 1, Math.max(0, Math.floor(at)));
  const live = !motion || at >= 0;
  stage.classList.toggle('live', live);
  projects.forEach((p, k) => {
    p.classList.toggle('on', k === i);
    p.classList.toggle('past', k < i);
    if (k === i && live) {
      clearTimeout(p.reset); p.reset = 0;
      if (!motion || at - i >= OPEN_AT) p.classList.add('open');
    } else if (p.classList.contains('open') && !p.reset) {
      p.reset = setTimeout(() => { p.classList.remove('open'); p.reset = 0; }, 800);
    }
  });
  tabs.forEach((t, k) => (k === i ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current')));
}
tabs.forEach((t, k) => t.addEventListener('click', (e) => {
  if (!pinned.matches) return;
  e.preventDefault();
  scrollTo(0, m.stageTop + (m.travel * (k + OPEN_AT + 0.1)) / projects.length);
}));

const seen = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting || (pinned.matches && e.target.matches('.project'))) continue;
    e.target.classList.add('open');
    seen.unobserve(e.target);
  }
}, { threshold: 0.2 });
document.querySelectorAll('.reveal, .project').forEach((el) => seen.observe(el));

let words = [];
if (motion) {
  words = statement.textContent.trim().split(/\s+/).map((w) => Object.assign(document.createElement('span'), { textContent: w }));
  statement.replaceChildren(...words.flatMap((w) => [w, ' ']));
}
let lastLit;
function light() {
  const p = (m.vh * 0.85 - (m.statementTop - scrollY)) / (m.statementHeight + m.vh * 0.4);
  const n = Math.round(clamp(p) * words.length);
  if (n === lastLit) return;
  lastLit = n;
  words.forEach((w, i) => w.classList.toggle('lit', i < n));
}

let queued = false;
const update = () => { queued = false; if (motion) lift(); step(); light(); };
const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
const remeasure = () => { measure(); lastP = lastLit = undefined; schedule(); };
addEventListener('scroll', schedule, { passive: true });
addEventListener('resize', remeasure, { passive: true });
new ResizeObserver(remeasure).observe(document.body);
measure();
update();

const clean = document.querySelector('#winfastcleaner .pv');
function total() {
  const mb = [...clean.querySelectorAll(':checked')].reduce((sum, c) => sum + +c.value, 0);
  return mb >= 1000 ? (mb / 1000).toFixed(2) + ' GB' : mb + ' MB';
}
console.assert(total() === clean.querySelector('output').textContent, 'cleaner rows do not add up to the figure in the markup');
clean.addEventListener('change', () => { clean.querySelector('output').textContent = total(); });

const link = document.querySelector('#screenlink .pv');
link.addEventListener('change', (e) => { link.querySelector('output').textContent = `1080p · ${e.target.value} Hz`; });
const connect = link.querySelector('button');
connect.addEventListener('click', () => {
  const on = connect.getAttribute('aria-pressed') !== 'true';
  connect.setAttribute('aria-pressed', on);
  connect.textContent = on ? 'Disconnect' : 'Connect';
  link.querySelector('.state').textContent = on ? 'Streaming' : 'Paired';
});

const reactor = document.querySelector('#fusion-reactor .pv');
const rods = reactor.querySelector('input');
const TARGET = 42, FAR = 8;
const out = (k, text) => { reactor.querySelector(`[data-k="${k}"]`).textContent = text; };
function read() {
  const off = Math.abs(rods.value - TARGET);
  const eff = Math.max(0, 99.6 - off * off * 0.04);
  out('eff', eff.toFixed(1) + '%');
  out('err', (100 - eff).toFixed(1) + '%');
  out('rods', rods.value + '%');
  out('mode', off > FAR ? 'Coarse' : 'Fine-tune');
  reactor.querySelector('.bar i').style.transform = `scaleX(${eff / 100})`;
}
let touched = 0;
rods.addEventListener('input', () => { touched = Date.now(); read(); });
setInterval(() => {
  const off = TARGET - rods.value;
  if (!off || Date.now() - touched < 1200) return;
  rods.value = +rods.value + Math.sign(off) * (Math.abs(off) > FAR ? 4 : 1);
  read();
}, 500);
