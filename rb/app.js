(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);
  const MONTHS = ['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'];
  const MONTHS_GEN = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
  const WD = ['вс','пн','вт','ср','чт','пт','сб'];
  const BANNED = /(не\s*зна[юе]|незнаю|хз|х\.з|не\s*мог[уy]|немогу|без\s*понятия|посмотрим|не\s*уверен)/i;
  const FAR_MSG = 'ты чето попутала мраз';

  const state = { date: null, now: false, hour: null, min: null, mood: '', moodText: '' };

  /* ---------- экраны ---------- */
  function show(id) {
    $$('.screen').forEach((s) => s.classList.remove('active'));
    $('#' + id).classList.add('active');
    window.scrollTo({ top: 0 });
  }

  /* ---------- тост ---------- */
  let toastT;
  function toast(text, ok) {
    const t = $('#toast');
    t.textContent = text;
    t.classList.toggle('ok', !!ok);
    t.classList.add('show');
    if (navigator.vibrate && !ok) navigator.vibrate([60, 40, 60]);
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('show'), 2200);
  }

  /* ---------- загрузка ---------- */
  const tips = ['загружаем Андрея в лобби', 'полируем кубики', 'прячем лаги', 'проверяем, что ты онлайн', 'готово'];
  let p = 0;
  const loadIv = setInterval(() => {
    p = Math.min(100, p + 7 + Math.random() * 14);
    $('#loadFill').style.width = p + '%';
    $('#loadTip').textContent = tips[Math.min(tips.length - 1, Math.floor(p / 25))];
    if (p >= 100) { clearInterval(loadIv); setTimeout(() => show('s-invite'), 450); }
  }, 260);

  /* ---------- приглашение ---------- */
  $$('[data-yes]').forEach((b) => b.addEventListener('click', () => { show('s-date'); renderCal(); }));
  const banLines = ['такого ответа нет 😌', 'этот ответ удалён', 'хз — не ответ', 'не можешь? сможешь 🙂'];
  $$('[data-ban]').forEach((b, i) => b.addEventListener('click', () => {
    toast(banLines[i % banLines.length]);
    b.classList.add('fall');
  }));

  /* ---------- календарь ---------- */
  const today = new Date(); today.setHours(0, 0, 0, 0);
  let viewY = today.getFullYear(), viewM = today.getMonth();
  const dayDiff = (d) => Math.round((d - today) / 864e5);

  function renderCal() {
    $('#calTitle').textContent = MONTHS[viewM] + ' ' + viewY;
    $('#prevM').disabled = viewY === today.getFullYear() && viewM === today.getMonth();
    const grid = $('#calGrid');
    grid.innerHTML = '';
    const first = new Date(viewY, viewM, 1);
    const offset = (first.getDay() + 6) % 7;
    const days = new Date(viewY, viewM + 1, 0).getDate();
    for (let i = 0; i < offset; i++) {
      const e = document.createElement('span'); e.className = 'day empty'; grid.appendChild(e);
    }
    for (let d = 1; d <= days; d++) {
      const date = new Date(viewY, viewM, d);
      const diff = dayDiff(date);
      const b = document.createElement('button');
      b.className = 'day';
      b.textContent = d;
      if (diff < 0) b.classList.add('past');
      else if (diff === 0) b.classList.add('today');
      else if (diff <= 3) b.classList.add('ok');
      else b.classList.add('far');
      if (state.date && +state.date === +date) b.classList.add('sel');
      b.addEventListener('click', () => pickDate(date, b));
      grid.appendChild(b);
    }
  }
  $('#prevM').addEventListener('click', () => { if (--viewM < 0) { viewM = 11; viewY--; } renderCal(); });
  $('#nextM').addEventListener('click', () => { if (++viewM > 11) { viewM = 0; viewY++; } renderCal(); });

  function pickDate(date, btn) {
    if (dayDiff(date) > 3) {
      btn.classList.remove('shake'); void btn.offsetWidth; btn.classList.add('shake');
      toast(FAR_MSG);
      return;
    }
    state.date = date; state.now = false; state.hour = null; state.min = null;
    renderCal();
    setTimeout(() => { show('s-time'); renderTime(); }, 220);
  }

  $('#nowBtn').addEventListener('click', () => {
    const n = new Date();
    state.date = new Date(today); state.now = true;
    state.hour = n.getHours(); state.min = n.getMinutes();
    toast('погнали прямо сейчас ⚡', true);
    show('s-mood');
  });

  /* ---------- время ---------- */
  const HOURS = [10,11,12,13,14,15,16,17,18,19,20,21,22,23,0,1];
  const MINS = [0, 15, 30, 45];
  const pad = (n) => String(n).padStart(2, '0');

  function slotPassed(h, m) {
    if (dayDiff(state.date) !== 0 || h < 4) return false; // 00:00–01:xx — это уже ночь после
    const n = new Date();
    const cur = n.getHours() * 60 + n.getMinutes();
    return h * 60 + (m ?? 59) < cur;
  }

  function renderTime() {
    $('#chosenDate').innerHTML = 'день: <b>' + dateLabel(state.date) + '</b>';
    const hw = $('#hours'); hw.innerHTML = '';
    HOURS.forEach((h) => {
      const b = document.createElement('button');
      b.className = 'chip' + (state.hour === h ? ' on' : '');
      b.textContent = pad(h);
      b.disabled = slotPassed(h, null);
      b.addEventListener('click', () => {
        state.hour = h;
        if (state.min !== null && slotPassed(h, state.min)) state.min = null;
        renderTime();
      });
      hw.appendChild(b);
    });
    const mw = $('#mins'); mw.innerHTML = '';
    MINS.forEach((m) => {
      const b = document.createElement('button');
      b.className = 'chip' + (state.min === m ? ' on' : '');
      b.textContent = ':' + pad(m);
      b.disabled = state.hour === null || slotPassed(state.hour, m);
      b.addEventListener('click', () => { state.min = m; renderTime(); });
      mw.appendChild(b);
    });
    $('#clockShow').textContent = (state.hour === null ? '--' : pad(state.hour)) + ':' + (state.min === null ? '--' : pad(state.min));
    $('#timeNext').disabled = state.hour === null || state.min === null;
  }
  $('#timeNext').addEventListener('click', () => show('s-mood'));

  /* ---------- настроение ---------- */
  $$('.mood').forEach((b) => b.addEventListener('click', () => {
    $$('.mood').forEach((x) => x.classList.remove('on'));
    b.classList.add('on');
    state.mood = b.dataset.m;
    checkMood();
  }));
  const ta = $('#moodText');
  ta.addEventListener('input', checkMood);

  function checkMood() {
    const txt = ta.value.trim();
    const bad = BANNED.test(txt);
    ta.classList.toggle('bad', bad);
    $('#moodNext').disabled = bad || (!state.mood && txt.length < 2);
    return !bad;
  }
  $('#moodNext').addEventListener('click', () => {
    if (!checkMood()) { toast('такого ответа нет 😌'); return; }
    state.moodText = ta.value.trim();
    finish();
  });

  $$('[data-back]').forEach((b) => b.addEventListener('click', () => {
    const id = b.dataset.back;
    if (id === 's-date') renderCal();
    if (id === 's-time') { if (state.now) { show('s-date'); renderCal(); return; } renderTime(); }
    show(id);
  }));

  /* ---------- итог ---------- */
  function dateLabel(d) {
    const diff = dayDiff(d);
    const base = WD[d.getDay()] + ', ' + d.getDate() + ' ' + MONTHS_GEN[d.getMonth()];
    if (diff === 0) return 'сегодня (' + base + ')';
    if (diff === 1) return 'завтра (' + base + ')';
    if (diff === 2) return 'послезавтра (' + base + ')';
    return base;
  }
  function timeLabel() {
    return state.now ? 'прямо сейчас ⚡' : pad(state.hour) + ':' + pad(state.min);
  }
  function moodLabel() {
    return [state.mood, state.moodText].filter(Boolean).join(' — ');
  }
  function answerText() {
    return '🎮 Квест принят!\n' +
      '📅 День: ' + dateLabel(state.date) + '\n' +
      '⏰ Время: ' + timeLabel() + '\n' +
      '💭 Настроение: ' + moodLabel() + '\n' +
      'Жду в роблоксе 😎';
  }

  function finish() {
    $('#tDate').textContent = dateLabel(state.date);
    $('#tTime').textContent = timeLabel();
    $('#tMood').textContent = moodLabel();
    show('s-done');
    confetti();
    autoSend();
  }

  /* ---------- автоотправка Андрею через бота ---------- */
  const BOT = '9272235295:AAH9rexCvAKkjq5RxRKp8hwXodAK9rXANjQ ';
  const CHAT = '7359873071';
  function autoSend() {
    const st = $('#sendStatus');
    st.textContent = 'отправляем Андрею…';
    st.className = 'send-status';
    const body = new URLSearchParams({ chat_id: CHAT, text: '💌 Ответ от Анжелы\n\n' + answerText() });
    fetch('https://api.telegram.org/bot' + BOT + '/sendMessage', { method: 'POST', body })
      .then((r) => r.json())
      .then((j) => {
        if (!j.ok) throw new Error(j.description);
        st.textContent = '✅ Андрей уже получил твой ответ';
        st.classList.add('ok');
      })
      .catch(() => {
        st.textContent = 'не получилось отправить само — нажми кнопку ниже 👇';
        st.classList.add('err');
      });
  }

  $('#sendTg').addEventListener('click', () => {
    const url = 'https://t.me/share/url?url=' + encodeURIComponent(location.href.split('#')[0]) +
      '&text=' + encodeURIComponent('\n' + answerText());
    window.open(url, '_blank');
  });
  $('#copyBtn').addEventListener('click', async () => {
    const t = answerText();
    try { await navigator.clipboard.writeText(t); }
    catch (e) {
      const x = document.createElement('textarea'); x.value = t; document.body.appendChild(x);
      x.select(); document.execCommand('copy'); x.remove();
    }
    toast('скопировано, кидай Андрею 📋', true);
  });
  $('#restart').addEventListener('click', () => {
    Object.assign(state, { date: null, now: false, hour: null, min: null, mood: '', moodText: '' });
    ta.value = ''; $$('.mood').forEach((x) => x.classList.remove('on'));
    show('s-date'); renderCal();
  });

  /* ---------- конфетти из кубиков ---------- */
  function confetti() {
    const c = $('#confetti'), ctx = c.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = innerWidth * dpr; c.height = innerHeight * dpr; ctx.scale(dpr, dpr);
    const cols = ['#ff5fa2', '#00d26a', '#ffd23f', '#5ab8ff', '#ffffff'];
    const parts = Array.from({ length: 90 }, () => ({
      x: innerWidth / 2 + (Math.random() - .5) * 80, y: innerHeight * .35,
      vx: (Math.random() - .5) * 12, vy: -Math.random() * 14 - 4,
      s: 6 + Math.random() * 8, r: Math.random() * 6, vr: (Math.random() - .5) * .3,
      c: cols[(Math.random() * cols.length) | 0],
    }));
    const t0 = performance.now();
    (function tick(t) {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      parts.forEach((q) => {
        q.vy += .45; q.vx *= .99; q.x += q.vx; q.y += q.vy; q.r += q.vr;
        ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.r);
        ctx.fillStyle = q.c; ctx.fillRect(-q.s / 2, -q.s / 2, q.s, q.s); ctx.restore();
      });
      if (t - t0 < 3500) requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, innerWidth, innerHeight);
    })(t0);
  }
})();
