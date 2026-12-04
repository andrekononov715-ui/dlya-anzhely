'use strict';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand = (a, b) => a + Math.random() * (b - a);


/* ================= живой фон =================
   Рисуем на крошечном холсте (~1/10 экрана) и растягиваем:
   браузер сам даёт мягкое размытие бесплатно, нагрузка почти нулевая. */
(function () {
  const cv = document.getElementById('bg'), c = cv.getContext('2d', { alpha: false });
  const blobs = [
    { col: [62, 201, 242], a: .75, r: .62, x: .15, y: .15, sx: .23, sy: .17, px: 0, py: 1 },
    { col: [255, 255, 255], a: .55, r: .5, x: .85, y: .25, sx: .19, sy: .21, px: 2, py: 0 },
    { col: [164, 107, 255], a: .6, r: .6, x: .55, y: .95, sx: .15, sy: .25, px: 4, py: 3 },
    { col: [255, 45, 143], a: .7, r: .45, x: .6, y: .5, sx: .27, sy: .19, px: 1, py: 5 },
    { col: [191, 234, 255], a: .6, r: .4, x: .15, y: .85, sx: .21, sy: .13, px: 3, py: 2 },
    { col: [255, 209, 234], a: .65, r: .38, x: .85, y: .8, sx: .17, sy: .23, px: 5, py: 4 }
  ];
  let W = 0, H = 0;
  function size() {
    const k = 10;
    W = Math.max(24, Math.round(innerWidth / k)); H = Math.max(24, Math.round(innerHeight / k));
    cv.width = W; cv.height = H;
  }
  size(); addEventListener('resize', size);
  function frame(now) {
    const t = now / 1000, m = Math.max(W, H);
    const base = c.createLinearGradient(0, 0, W * .4, H);
    base.addColorStop(0, '#ff8cc6'); base.addColorStop(.5, '#ff4fa0'); base.addColorStop(1, '#e0127a');
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = base; c.fillRect(0, 0, W, H);
    for (const b of blobs) {
      const x = (b.x + Math.sin(t * b.sx + b.px) * .28) * W;
      const y = (b.y + Math.cos(t * b.sy + b.py) * .28) * H;
      const r = b.r * m * (1 + Math.sin(t * .3 + b.px) * .15);
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      const [R, G, B] = b.col;
      g.addColorStop(0, `rgba(${R},${G},${B},${b.a})`);
      g.addColorStop(.5, `rgba(${R},${G},${B},${b.a * .45})`);
      g.addColorStop(1, `rgba(${R},${G},${B},0)`);
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
    if (!reduced) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

/* ================= буквы по одной ================= */
$$('.split').forEach(el => {
  let i = 0;
  const words = el.textContent.trim().split(/\s+/);
  el.textContent = '';
  words.forEach((w, wi) => {
    const word = document.createElement('span');
    word.style.whiteSpace = 'nowrap';
    for (const c of w) {
      const ch = document.createElement('span');
      ch.className = 'ch'; ch.textContent = c; ch.style.setProperty('--i', i++);
      word.append(ch);
    }
    el.append(word);
    if (wi < words.length - 1) el.append(' ');
  });
});

/* ================= сцены ================= */
const order = ['s-intro', 's-ask', 's-love', 's-music', 's-game', 's-end'];
let current = 's-intro';
const hooks = {};
function go(id) {
  if (id === current) return;
  const from = $('#' + current), to = $('#' + id);
  from.classList.add('leave'); from.classList.remove('active');
  setTimeout(() => from.classList.remove('leave'), 900);
  to.classList.add('active');
  const prev = current; current = id;
  $$('.dots i').forEach((d, i) => d.classList.toggle('on', i === order.indexOf(id)));
  if (hooks[prev] && hooks[prev].leave) hooks[prev].leave();
  if (hooks[id] && hooks[id].enter) hooks[id].enter();
}
$$('[data-go]').forEach(b => b.addEventListener('click', () => go(b.dataset.go)));

/* ================= конфетти и сердечки ================= */
const fx = $('#fx'), fctx = fx.getContext('2d');
let parts = [], fxRun = false;
function sizeFx() { const r = Math.min(devicePixelRatio || 1, 2); fx.width = innerWidth * r; fx.height = innerHeight * r; fctx.setTransform(r, 0, 0, r, 0, 0); }
sizeFx(); addEventListener('resize', sizeFx);
function burst(x, y, n = 60, glyphs = ['💗', '💊', '✨', '🩷', '💖']) {
  if (reduced) return;
  const colors = ['#fff', '#7cd3ff', '#ffd1ea', '#a46bff', '#ff2d8f'];
  for (let i = 0; i < n; i++) {
    const a = rand(0, Math.PI * 2), v = rand(4, 13);
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 6, life: 0, max: rand(60, 110), rot: rand(0, 6), vr: rand(-.25, .25),
      g: Math.random() < .45 ? glyphs[i % glyphs.length] : null, c: colors[i % colors.length], s: rand(14, 30) });
  }
  if (!fxRun) { fxRun = true; requestAnimationFrame(fxLoop); }
}
function fxLoop() {
  fctx.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter(p => p.life < p.max);
  for (const p of parts) {
    p.life++; p.vy += .32; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
    fctx.save(); fctx.globalAlpha = 1 - p.life / p.max; fctx.translate(p.x, p.y); fctx.rotate(p.rot);
    if (p.g) { fctx.font = p.s + 'px serif'; fctx.textAlign = 'center'; fctx.fillText(p.g, 0, 0); }
    else { fctx.fillStyle = p.c; fctx.fillRect(-p.s / 4, -p.s / 8, p.s / 2, p.s / 4); }
    fctx.restore();
  }
  if (parts.length) requestAnimationFrame(fxLoop); else { fxRun = false; fctx.clearRect(0, 0, innerWidth, innerHeight); }
}
const center = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

/* ================= кнопка «Половину», которая убегает ================= */
const half = $('#half'), whole = $('#whole'), tease = $('#tease');
const teases = ['не-а 😏', 'мимо 😂', 'даже не пытайся', 'половинки не принимаются', 'таблетки пьют ЦЕЛИКОМ', 'я всё вижу 👀',
  'ну давай, ещё разок', 'Анжела, хватит 😭', 'кнопка устала, но не сдаётся', 'это нечестно, знаю', 'жми «Целую», ну', 'ты упрямая, я тоже'];
let flying = false, lastJump = 0, dodges = 0;
function resetHalf() {
  flying = false; dodges = 0;
  half.classList.remove('fly', 'boing');
  half.removeAttribute('style');
  tease.textContent = '';
}
function jump(px, py) {
  const now = performance.now();
  if (now - lastJump < 110) return;
  lastJump = now;
  const b = half.getBoundingClientRect(), w = b.width, h = b.height;
  if (!flying) {
    half.style.left = b.left + 'px'; half.style.top = b.top + 'px'; half.style.width = w + 'px';
    half.classList.add('fly'); flying = true; void half.offsetWidth;
  }
  const W = innerWidth, H = innerHeight, wr = whole.getBoundingClientRect();
  const far = Math.min(230, Math.max(W, H) * .35);
  let x, y, t = 0;
  do {
    x = rand(12, W - w - 12); y = rand(64, H - h - 24); t++;
  } while (t < 60 && (Math.hypot(x + w / 2 - px, y + h / 2 - py) < far ||
    (x < wr.right + 24 && x + w > wr.left - 24 && y < wr.bottom + 24 && y + h > wr.top - 24)));
  half.style.left = x + 'px'; half.style.top = y + 'px';
  half.style.setProperty('--r', rand(-14, 14).toFixed(1) + 'deg');
  half.classList.toggle('boing');
  tease.textContent = teases[dodges++ % teases.length];
  tease.classList.remove('pop'); void tease.offsetWidth; tease.classList.add('pop');
}
let pmQueued = false, pmE = null;
document.addEventListener('pointermove', e => {
  if (current !== 's-ask' || e.pointerType === 'touch') return;
  pmE = e; if (pmQueued) return; pmQueued = true;
  requestAnimationFrame(() => { pmQueued = false; nearHalf(pmE); });
});
function nearHalf(e) {
  const b = half.getBoundingClientRect();
  const dx = Math.max(Math.abs(e.clientX - (b.left + b.width / 2)) - b.width / 2, 0);
  const dy = Math.max(Math.abs(e.clientY - (b.top + b.height / 2)) - b.height / 2, 0);
  if (Math.hypot(dx, dy) < 70) jump(e.clientX, e.clientY);
}
half.addEventListener('pointerdown', e => { e.preventDefault(); jump(e.clientX, e.clientY); });
half.addEventListener('touchstart', e => { e.preventDefault(); const t = e.touches[0]; jump(t.clientX, t.clientY); }, { passive: false });
half.addEventListener('click', e => { e.preventDefault(); jump(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2); });
half.addEventListener('focus', () => { half.blur(); jump(innerWidth / 2, innerHeight / 2); });
addEventListener('resize', () => { if (flying && current === 's-ask') { lastJump = 0; jump(innerWidth / 2, innerHeight / 2); } });
hooks['s-ask'] = { enter: resetHalf };

/* ================= «я тебя тоже,» → 3 сек → шутка ================= */
let loveRun = 0;
whole.addEventListener('click', () => {
  const [x, y] = center(whole);
  burst(x, y, 70);
  setTimeout(() => go('s-love'), 250);
});
hooks['s-love'] = {
  enter() {
    const run = ++loveRun, love = $('#love'), ring = $('#ring'), count = $('#count'), joke = $('#joke');
    love.className = 'love'; ring.className = 'ring'; joke.className = 'joke'; count.textContent = '3';
    void love.offsetWidth;
    love.classList.add('in');
    const later = (ms, fn) => setTimeout(() => { if (run === loveRun) fn(); }, ms);
    later(1000, () => { ring.classList.add('go'); count.classList.add('tick'); });
    [2, 1].forEach((n, i) => later(2000 + i * 1000, () => {
      count.textContent = n; count.classList.remove('tick'); void count.offsetWidth; count.classList.add('tick');
    }));
    later(4000, () => { love.className = 'love out'; ring.classList.add('hide'); });
    later(4500, () => { love.style.display = 'none'; ring.style.display = 'none'; joke.classList.add('show'); });
    later(6000, () => { const [bx, by] = center($('#joke .big')); burst(bx, by, 90, ['😂', '🖤', '💗', '🤣', '✨']); });
  },
  leave() { loveRun++; $('#love').style.display = ''; $('#ring').style.display = ''; }
};

/* ================= пластинки ================= */
const crate = $('#crate'), slides = $$('.slide'), audios = [$('#a0'), $('#a1')];
const playBtn = $('#play'), bar = $('#progress'), mHint = $('#musicHint');
let track = 0;
function setUi() {
  const a = audios[track], on = !a.paused;
  slides.forEach((s, i) => s.classList.toggle('playing', i === track && on));
  playBtn.querySelector('.ico').textContent = on ? '❚❚' : '▶';
  playBtn.setAttribute('aria-label', on ? 'Пауза' : 'Играть');
}
function stopAll(except) { audios.forEach((a, i) => { if (i !== except && !a.paused) a.pause(); }); }
function playTrack(i) {
  stopAll(i); track = i;
  audios[i].play().then(() => { mHint.textContent = 'свайпни, чтобы сменить пластинку'; }).catch(() => {
    mHint.textContent = 'этот трек ещё не положили в папку music 🙈';
  });
}
function toSlide(i, smooth = true) { crate.scrollTo({ left: i * crate.clientWidth, behavior: smooth ? 'smooth' : 'auto' }); }
playBtn.addEventListener('click', () => { const a = audios[track]; if (a.paused) playTrack(track); else a.pause(); });
$('#prev').addEventListener('click', () => toSlide(Math.max(0, track - 1)));
$('#nextTrack').addEventListener('click', () => toSlide(Math.min(slides.length - 1, track + 1)));
let scrollT;
crate.addEventListener('scroll', () => {
  clearTimeout(scrollT);
  scrollT = setTimeout(() => {
    const i = Math.round(crate.scrollLeft / crate.clientWidth);
    if (i === track) return;
    const wasPlaying = !audios[track].paused;
    audios[track].pause(); audios[track].currentTime = 0;
    track = i; bar.style.width = '0';
    if (wasPlaying) playTrack(i);
    setUi();
  }, 120);
});
audios.forEach((a, i) => {
  a.addEventListener('play', setUi); a.addEventListener('pause', setUi);
  a.addEventListener('timeupdate', () => { if (i === track && a.duration) bar.style.width = (a.currentTime / a.duration * 100) + '%'; });
  a.addEventListener('ended', () => {
    a.currentTime = 0;
    if (i < audios.length - 1) { toSlide(i + 1); playTrack(i + 1); } else setUi();
  });
});

/* ================= мини-игра «Витаминный дождь» ================= */
const arena = $('#arena'), cv = $('#game'), g = cv.getContext('2d'), veil = $('#veil');
const KINDS = [
  { e: '💊', pts: 1, w: 50 }, { e: '🍊', pts: 2, w: 18 }, { e: '💗', pts: 3, w: 7 }, { e: '🦠', pts: 0, bad: true, w: 25 }
];
let G = null, gW = 0, gH = 0;
function sizeGame() {
  const r = Math.min(devicePixelRatio || 1, 2), b = arena.getBoundingClientRect();
  gW = b.width; gH = b.height; cv.width = gW * r; cv.height = gH * r; g.setTransform(r, 0, 0, r, 0, 0);
}
function pick(t) {
  const badBoost = Math.min(t / 30, 1) * 15;
  const ws = KINDS.map(k => k.bad ? k.w + badBoost : k.w), sum = ws.reduce((a, b) => a + b);
  let r = Math.random() * sum;
  for (let i = 0; i < KINDS.length; i++) { if ((r -= ws[i]) < 0) return KINDS[i]; }
  return KINDS[0];
}
function startGame() {
  sizeGame();
  G = { t: 0, left: 30, score: 0, lives: 3, items: [], spawn: 0, x: gW / 2, shake: 0, pops: [], last: performance.now(), on: true };
  veil.classList.add('hidden'); hud();
  requestAnimationFrame(loop);
}
function hud() {
  $('#hScore').textContent = G.score;
  $('#hTime').textContent = Math.ceil(G.left);
  $('#hLives').textContent = '❤'.repeat(G.lives) + '♡'.repeat(3 - G.lives);
}
function endGame() {
  G.on = false;
  const s = G.score;
  const verdict = s >= 40 ? 'Иммунитет: железобетон 💪' : s >= 25 ? 'Почти здорова, ещё денёк 💗' : s >= 12 ? 'Неплохо, но витаминов маловато 🍊' : 'Срочно чай с мёдом и под одеяло 🫖';
  $('#veilTitle').textContent = 'Счёт: ' + s;
  $('#veilText').innerHTML = verdict + '<br>Микробы ' + (G.lives ? 'не победили' : 'победили в этот раз 🦠');
  $('#startGame span').textContent = 'Ещё раз';
  veil.classList.remove('hidden');
  if (s >= 25) { const [x, y] = center(arena); burst(x, y, 80); }
}
function drawCup(x, y) {
  g.save(); g.translate(x, y);
  g.fillStyle = 'rgba(255,255,255,.95)';
  g.beginPath(); g.moveTo(-36, -22); g.lineTo(36, -22); g.lineTo(28, 22); g.quadraticCurveTo(0, 30, -28, 22); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 7;
  g.beginPath(); g.arc(38, -2, 12, -1.3, 1.3); g.stroke();
  g.fillStyle = '#ff4fa0'; g.font = '800 18px Manrope, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('♥', 0, 2);
  g.restore();
}
function loop(now) {
  if (!G || !G.on) return;
  const dt = Math.min((now - G.last) / 1000, .05); G.last = now;
  G.t += dt; G.left -= dt;
  if (G.left <= 0 || G.lives <= 0) { G.left = Math.max(G.left, 0); hud(); endGame(); return; }
  G.spawn -= dt;
  if (G.spawn <= 0) {
    const k = pick(G.t);
    G.items.push({ k, x: rand(24, gW - 24), y: -30, vy: rand(150, 220) + G.t * 7, rot: rand(0, 6), vr: rand(-2, 2) });
    G.spawn = Math.max(.28, .75 - G.t * .015);
  }
  const cy = gH - 46;
  g.clearRect(0, 0, gW, gH);
  g.save();
  if (G.shake > 0) { G.shake -= dt; g.translate(rand(-6, 6), rand(-6, 6)); }
  for (let i = G.items.length - 1; i >= 0; i--) {
    const it = G.items[i];
    it.y += it.vy * dt; it.rot += it.vr * dt;
    if (it.y > cy - 34 && it.y < cy + 6 && Math.abs(it.x - G.x) < 42) {
      G.items.splice(i, 1);
      if (it.k.bad) { G.lives--; G.shake = .35; G.pops.push({ x: it.x, y: cy - 40, txt: '-❤', life: 0 }); if (navigator.vibrate) navigator.vibrate(60); }
      else { G.score += it.k.pts; G.pops.push({ x: it.x, y: cy - 40, txt: '+' + it.k.pts, life: 0 }); }
      hud(); continue;
    }
    if (it.y > gH + 40) { G.items.splice(i, 1); continue; }
    g.save(); g.translate(it.x, it.y); g.rotate(it.k.bad ? it.rot : Math.sin(it.rot) * .4);
    g.font = '34px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(it.k.e, 0, 0);
    g.restore();
  }
  drawCup(G.x, cy);
  g.font = '800 20px Unbounded, sans-serif'; g.textAlign = 'center';
  G.pops = G.pops.filter(p => (p.life += dt) < .8);
  for (const p of G.pops) { g.globalAlpha = 1 - p.life / .8; g.fillStyle = p.txt[0] === '-' ? '#3a0a26' : '#fff'; g.fillText(p.txt, p.x, p.y - p.life * 50); }
  g.globalAlpha = 1;
  g.restore();
  $('#hTime').textContent = Math.ceil(G.left);
  requestAnimationFrame(loop);
}
function aim(clientX) { if (!G) return; const b = arena.getBoundingClientRect(); G.x = Math.max(36, Math.min(gW - 36, clientX - b.left)); }
arena.addEventListener('pointermove', e => aim(e.clientX));
arena.addEventListener('pointerdown', e => aim(e.clientX));
arena.addEventListener('touchmove', e => { e.preventDefault(); aim(e.touches[0].clientX); }, { passive: false });
$('#startGame').addEventListener('click', startGame);
hooks['s-game'] = { enter: sizeGame, leave() { if (G && G.on) { G.on = false; veil.classList.remove('hidden'); $('#startGame span').textContent = 'Начать'; } } };
addEventListener('resize', () => { if (current === 's-game') sizeGame(); });

/* ================= финал: имя из звёздочек ================= */
const nameCv = $('#name'), nctx = nameCv.getContext('2d');
let nameFrame = 0;
async function drawName() {
  try { await document.fonts.load('80px "Marck Script"'); } catch (e) {}
  cancelAnimationFrame(nameFrame);
  const w = nameCv.clientWidth, h = nameCv.clientHeight, r = Math.min(devicePixelRatio || 1, 2);
  nameCv.width = w * r; nameCv.height = h * r; nctx.setTransform(r, 0, 0, r, 0, 0);
  const m = document.createElement('canvas'); m.width = w; m.height = h;
  const mc = m.getContext('2d');
  mc.font = (h * .8) + 'px "Marck Script", cursive'; mc.textAlign = 'center'; mc.textBaseline = 'middle';
  mc.fillText('Анжела', w / 2, h / 2, w * .95);
  const d = mc.getImageData(0, 0, w, h).data, step = Math.max(3, Math.round(w / 150)), pts = [];
  for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) if (d[(y * w + x) * 4 + 3] > 120)
    pts.push({ x, y, fx: rand(0, w), fy: rand(-h, h * 2), ph: rand(0, 7), c: Math.random() < .25 ? '#7cd3ff' : '#fff' });
  const t0 = performance.now();
  const white = pts.filter(q => q.c === '#fff'), blue = pts.filter(q => q.c !== '#fff');
  const rad = Math.max(1, w / 420);
  (function paint(now) {
    const el = now - t0, p = reduced ? 1 : Math.min(1, el / 2200), e = 1 - (1 - p) ** 3;
    nctx.clearRect(0, 0, w, h);
    for (const [list, col] of [[white, '#fff'], [blue, '#7cd3ff']]) {
      nctx.fillStyle = col; nctx.beginPath();
      for (const q of list) {
        const x = q.fx + (q.x - q.fx) * e, y = q.fy + (q.y - q.fy) * e, rr = rad * (1 + .3 * Math.sin(el / 300 + q.ph));
        nctx.moveTo(x + rr, y); nctx.arc(x, y, rr, 0, 6.283);
      }
      nctx.fill();
    }
    if (current === 's-end' && !reduced && el < 6000) nameFrame = requestAnimationFrame(paint);
  })(t0);
}
hooks['s-end'] = { enter() { drawName(); setTimeout(() => { const [x, y] = center(nameCv); burst(x, y, 60); }, 1800); } };

if (order.includes(location.hash.slice(1))) go(location.hash.slice(1));
