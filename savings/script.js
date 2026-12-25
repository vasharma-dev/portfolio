(() => {
  const YEAR = 2027, DAYS = 365, GOAL = DAYS * (DAYS + 1) / 2, KEY = 'coinQuest2027';
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const RANKS = [[0, 'Coin Rookie'], [500, 'Penny Scout'], [2000, 'Piggy Keeper'], [5000, 'Stash Hunter'], [10000, 'Vault Guard'], [20000, 'Gold Knight'], [33000, 'Treasure Lord'], [50000, 'Money Wizard'], [GOAL, 'Legend of 2027']];
  const BADGES = [
    ['🪙', 'First coin', s => s.days >= 1], ['🔥', '7-day streak', s => s.best >= 7], ['⚡', '30-day streak', s => s.best >= 30],
    ['💯', '100 coins', s => s.days >= 100], ['💰', '₹1,000', s => s.total >= 1000], ['💎', '₹10,000', s => s.total >= 10000],
    ['📅', 'Full month', s => s.fullMonth], ['⛰️', 'Halfway ₹', s => s.total >= GOAL / 2], ['🚀', '₹50,000', s => s.total >= 50000],
    ['👑', 'All 365', s => s.days === DAYS]
  ];
  const $ = id => document.getElementById(id);
  const rupees = n => '₹' + Math.round(n).toLocaleString('en-IN');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const clean = d => ({
    name: typeof d.name === 'string' ? d.name.trim().slice(0, 24) : '',
    done: [...new Set(Array.isArray(d.done) ? d.done : [])].filter(n => Number.isInteger(n) && n >= 1 && n <= DAYS),
    mute: !!d.mute
  });
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* start fresh */ }
  const state = clean(saved);
  const done = new Set(state.done);
  const save = () => {
    state.done = [...done];
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { toast('This browser is not saving progress'); }
  };

  // Day number in 2027: <1 before the quest starts, >365 after it ends.
  const todayNo = () => {
    const d = new Date();
    return (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(YEAR, 0, 1)) / 864e5 + 1;
  };
  const dateOf = n => new Date(YEAR, 0, n);
  const label = n => dateOf(n).getDate() + ' ' + MONTHS[dateOf(n).getMonth()];

  function stats() {
    let total = 0, best = 0, run = 0;
    for (let n = 1; n <= DAYS; n++) {
      if (done.has(n)) { total += n; best = Math.max(best, ++run); } else run = 0;
    }
    const t = todayNo();
    let streak = 0, n = Math.min(t, DAYS);
    if (!done.has(n)) n--; // today is still open
    while (done.has(n)) { streak++; n--; }
    let missed = 0;
    for (let i = 1; i < Math.min(t, DAYS + 1); i++) if (!done.has(i)) missed++;
    const fullMonth = MONTHS.some((_, m) => {
      const first = (Date.UTC(YEAR, m, 1) - Date.UTC(YEAR, 0, 1)) / 864e5 + 1;
      const len = new Date(YEAR, m + 1, 0).getDate();
      return Array.from({ length: len }, (_, i) => first + i).every(d => done.has(d));
    });
    return { total, days: done.size, best, streak, missed, fullMonth };
  }

  /* ---------- sound ---------- */
  let audio;
  function chime(notes) {
    if (state.mute) return;
    try {
      audio = audio || new AudioContext();
      audio.resume();
      notes.forEach((f, i) => {
        const o = audio.createOscillator(), g = audio.createGain(), at = audio.currentTime + i * .08;
        o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(.15, at); g.gain.exponentialRampToValueAtTime(.001, at + .25);
        o.connect(g).connect(audio.destination); o.start(at); o.stop(at + .26);
      });
    } catch { /* no audio */ }
  }

  /* ---------- confetti ---------- */
  const cv = $('fx'), ctx = cv.getContext('2d');
  let bits = [], running = false;
  const resize = () => { cv.width = innerWidth; cv.height = innerHeight; };
  addEventListener('resize', resize); resize();
  function burst(x, y, count) {
    if (calm) return;
    const colors = ['#ffc93c', '#ff7ac6', '#22d3ee', '#34d399', '#8b5cf6'];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * 6.28, v = 3 + Math.random() * 8;
      bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 5, life: 60 + Math.random() * 50, c: colors[i % 5], r: 3 + Math.random() * 4, coin: i % 4 === 0 });
    }
    if (!running) { running = true; requestAnimationFrame(draw); }
  }
  function draw() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    bits = bits.filter(p => p.life-- > 0);
    bits.forEach(p => {
      p.vy += .28; p.vx *= .985; p.x += p.vx; p.y += p.vy;
      ctx.fillStyle = p.coin ? '#ffc93c' : p.c;
      ctx.beginPath();
      if (p.coin) ctx.ellipse(p.x, p.y, Math.abs(Math.cos(p.life / 5)) * 9 + 1, 9, 0, 0, 7);
      else ctx.rect(p.x, p.y, p.r, p.r * 1.8);
      ctx.fill();
    });
    if (bits.length) requestAnimationFrame(draw); else running = false;
  }
  function flyCoin(from, amount) {
    if (calm) return;
    const a = from.getBoundingClientRect(), b = $('jar').getBoundingClientRect();
    const el = document.createElement('div');
    el.className = 'fly'; el.textContent = '+' + rupees(amount);
    el.style.left = a.left + 'px'; el.style.top = a.top + 'px';
    document.body.append(el);
    const dx = b.left + b.width / 2 - a.left - 30, dy = b.top + b.height / 2 - a.top;
    el.animate([
      { transform: 'translate(0,0) scale(.6)' },
      { transform: `translate(${dx * .3}px,-90px) scale(1.5)`, offset: .4 },
      // long jumps off screen just fade out on the way
      { transform: `translate(${dx}px,${dy}px) scale(.5)`, opacity: .2 }
    ], { duration: 900, easing: 'ease-in' }).onfinish = () => {
      el.remove();
      $('jar').classList.remove('bump'); void $('jar').offsetWidth; $('jar').classList.add('bump');
    };
  }

  let toastTimer;
  function toast(msg) {
    const t = $('toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 3000);
  }

  /* ---------- board ---------- */
  const cells = [], monthEls = [];
  MONTHS.forEach((name, m) => {
    const box = document.createElement('article');
    box.className = 'month';
    box.innerHTML = `<h3>${name}<small></small></h3><div class="grid">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => `<span class="wd">${d}</span>`).join('')}</div>`;
    const grid = box.lastElementChild;
    const first = (Date.UTC(YEAR, m, 1) - Date.UTC(YEAR, 0, 1)) / 864e5 + 1;
    const len = new Date(YEAR, m + 1, 0).getDate();
    for (let d = 1; d <= len; d++) {
      const n = first + d - 1, b = document.createElement('button');
      b.innerHTML = `<b>₹${n}</b><small>${d}</small>`;
      if (d === 1) b.style.gridColumnStart = (new Date(YEAR, m, 1).getDay() + 6) % 7 + 1;
      b.onclick = () => toggle(n, b);
      grid.append(b);
      cells[n] = b;
    }
    monthEls.push({ box, first, len, small: box.querySelector('small') });
    $('months').append(box);
  });

  BADGES.forEach(([icon, name]) => {
    const el = document.createElement('div');
    el.className = 'badge';
    el.innerHTML = `<span>${icon}</span>${name}`;
    $('badges').append(el);
  });

  let shownTotal = 0, countFrame;
  function countTo(value) {
    cancelAnimationFrame(countFrame);
    const from = shownTotal, start = performance.now();
    const step = now => {
      const k = calm ? 1 : Math.min(1, (now - start) / 900);
      shownTotal = from + (value - from) * (1 - (1 - k) ** 3);
      $('total').textContent = rupees(shownTotal);
      if (k < 1) countFrame = requestAnimationFrame(step);
    };
    countFrame = requestAnimationFrame(step);
  }

  let drawnDay;
  function render(celebrate) {
    const s = stats(), t = drawnDay = todayNo();
    cells.forEach((b, n) => {
      const isDone = done.has(n);
      b.className = 'day' + (isDone ? ' done' : n > t ? ' locked' : n < t ? ' missed' : '') + (n === t ? ' today' : '');
      b.setAttribute('aria-pressed', isDone);
      b.setAttribute('aria-label', `${label(n)}, ${rupees(n)}${isDone ? ', saved' : ''}`);
      b.title = `${label(n)} · save ${rupees(n)}`;
    });
    monthEls.forEach(({ box, first, len, small }) => {
      let got = 0, count = 0;
      for (let n = first; n < first + len; n++) if (done.has(n)) { got += n; count++; }
      const sum = (first * 2 + len - 1) * len / 2;
      small.textContent = `${rupees(got)} / ${rupees(sum)}`;
      box.classList.toggle('full', count === len);
    });

    const pct = s.total / GOAL * 100;
    countTo(s.total);
    $('pct').textContent = (pct > 0 && pct < 1 ? pct.toFixed(2) : Math.floor(pct)) + '%';
    $('liquid').style.height = (s.total ? Math.max(5, pct) : 0) + '%';
    $('bar').style.width = pct + '%';
    $('left').textContent = rupees(GOAL - s.total);
    $('sDays').textContent = s.days;
    $('sStreak').textContent = s.streak;
    $('sBest').textContent = s.best;
    $('sMissed').textContent = s.missed;

    let level = 0;
    RANKS.forEach(([min], i) => { if (s.total >= min) level = i; });
    const oldLevel = Number($('level').textContent);
    $('level').textContent = level + 1;
    $('rank').textContent = RANKS[level][1];

    const won = [];
    BADGES.forEach(([, name, test], i) => {
      const el = $('badges').children[i], now = test(s);
      if (now && !el.classList.contains('won') && celebrate) won.push(name);
      el.classList.toggle('new', now && celebrate && !el.classList.contains('won'));
      el.classList.toggle('won', now);
    });
    if (celebrate && (won.length || level + 1 > oldLevel)) {
      toast(level + 1 > oldLevel ? `⬆️ Level ${level + 1}: ${RANKS[level][1]}!` : `🏆 Trophy unlocked: ${won.join(', ')}`);
      burst(innerWidth / 2, innerHeight / 3, 160);
      chime([523, 659, 784, 1047]);
    }

    const btn = $('todayBtn'), note = $('todayNote');
    btn.disabled = false;
    if (t < 1) {
      btn.textContent = '✨ Try a practice coin';
      note.textContent = `The quest starts on 1 January ${YEAR}, ${1 - t} day${t === 0 ? '' : 's'} from now.`;
    } else if (t > DAYS) {
      btn.textContent = '🏁 2027 is over';
      btn.disabled = true;
      note.textContent = 'You can still mark any day you saved.';
    } else if (done.has(t)) {
      btn.textContent = `✅ ${rupees(t)} saved today`;
      btn.disabled = true;
      note.textContent = t < DAYS ? `Come back tomorrow for ${rupees(t + 1)}.` : 'Final coin collected!';
    } else {
      btn.textContent = `💰 Save ${rupees(t)} today`;
      note.textContent = label(t);
    }
  }

  function toggle(n, el) {
    if (n > todayNo()) {
      el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
      toast(`🔒 ${rupees(n)} unlocks on ${label(n)}`);
      chime([180]);
      return;
    }
    const adding = !done.has(n);
    adding ? done.add(n) : done.delete(n);
    save();
    render(adding);
    if (adding) {
      cells[n].classList.add('flip');
      const r = el.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height / 2, 45);
      flyCoin(el, n);
      chime([880, 1320]);
    }
  }

  $('todayBtn').onclick = e => {
    const t = todayNo();
    if (t >= 1) return toggle(t, e.currentTarget);
    const r = e.currentTarget.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top, 90);
    flyCoin(e.currentTarget, 1);
    chime([880, 1320]);
    toast('Practice run! Real coins start on 1 January.');
  };

  /* ---------- screens ---------- */
  function showApp() {
    $('intro').hidden = $('welcome').hidden = true;
    $('app').hidden = false;
    $('playerName').textContent = state.name;
    $('soundBtn').textContent = state.mute ? '🔇' : '🔊';
    shownTotal = 0;
    render(false);
  }
  $('nameForm').onsubmit = e => {
    e.preventDefault();
    const name = $('nameInput').value.trim();
    if (!name) return;
    state.name = name;
    save();
    $('intro').hidden = true;
    $('welcomeName').textContent = name + '!';
    $('welcome').hidden = false;
    chime([523, 659, 784, 1047, 1319]);
    [0, 500, 1000, 1500].forEach(ms => setTimeout(() => burst(innerWidth * (.2 + Math.random() * .6), innerHeight * (.25 + Math.random() * .3), 110), ms));
    setTimeout(showApp, calm ? 600 : 2800);
  };

  $('soundBtn').onclick = () => {
    state.mute = !state.mute;
    save();
    $('soundBtn').textContent = state.mute ? '🔇' : '🔊';
    chime([880]);
  };
  $('renameBtn').onclick = () => {
    const name = (prompt('Your name', state.name) || '').trim().slice(0, 24);
    if (!name) return;
    state.name = name;
    save();
    $('playerName').textContent = name;
  };
  $('backupBtn').onclick = () => {
    $('backupText').value = JSON.stringify({ name: state.name, done: [...done].sort((a, b) => a - b) });
    $('backupDlg').showModal();
  };
  $('closeBtn').onclick = () => $('backupDlg').close();
  $('copyBtn').onclick = () => {
    $('backupText').select();
    navigator.clipboard.writeText($('backupText').value).then(() => toast('Backup code copied'), () => toast('Copy it by hand'));
    $('backupDlg').close();
  };
  $('restoreBtn').onclick = () => {
    let data;
    try { data = JSON.parse($('backupText').value); } catch { /* handled below */ }
    $('backupDlg').close();
    if (!data || !Array.isArray(data.done)) return toast('That backup code is not valid');
    const next = clean(data);
    done.clear();
    next.done.forEach(n => done.add(n));
    state.name = next.name || state.name;
    save();
    showApp();
    toast('Progress restored');
  };

  for (let i = 0; i < 18; i++) {
    const c = document.createElement('i');
    c.textContent = '₹';
    c.style.cssText = `left:${Math.random() * 100}%;font-size:${14 + Math.random() * 26}px;animation-duration:${12 + Math.random() * 16}s;animation-delay:${-Math.random() * 25}s`;
    $('sky').append(c);
  }

  // Roll over to the next day if the page is left open past midnight.
  setInterval(() => { if (!$('app').hidden && todayNo() !== drawnDay) render(false); }, 60000);

  if (state.name) showApp(); else $('intro').hidden = false;
})();
