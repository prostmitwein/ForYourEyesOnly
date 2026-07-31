(() => {
  'use strict';

  const STORE_KEY = 'devsandbox_v1';
  const PIN = '290626';
  const TOTAL_PAGES = 8;

  const defaultState = {
    visits: 0,
    achievements: {},
    visitedPages: ['grid'],
    lovelyCount: 0,
    dnpPresses: 0,
    terminalHistory: [],
    terminalCommandsRun: []
  };

  const state = loadState();
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  let isAuthenticated = false;
  let devConsoleEntries = [];
  let matrixModeOn = false;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      return raw ? Object.assign(structuredCloneSafe(defaultState), JSON.parse(raw)) : structuredCloneSafe(defaultState);
    } catch (e) {
      return structuredCloneSafe(defaultState);
    }
  }

  function structuredCloneSafe(obj) { return JSON.parse(JSON.stringify(obj)); }
  function saveState() { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {} }

  const ACHIEVEMENTS = [
    { id: 'first-login', name: 'Professional Button Presser', desc: 'Logged in on the first try.' },
    { id: 'lovely-max', name: 'Simply Lovely', desc: 'Reached maximum Lovely.' },
    { id: 'bug-hunter', name: 'Certified Bug Hunter', desc: 'Filed a bug report.' },
    { id: 'ignored', name: 'Successfully Ignored Instructions', desc: 'Pressed DO NOT PRESS.' },
    { id: 'survivor', name: 'Website Survivor', desc: 'Spent 5 real minutes in the sandbox.' },
    { id: 'persistent', name: 'Persistent User', desc: 'Came back for a third visit.' },
    { id: 'boundary-tester', name: 'Professional Boundary Tester', desc: 'Kept pressing DO NOT PRESS.' },
    { id: 'compiler-mercy', name: 'Compiler Had Mercy', desc: 'Successful build on first compile.' },
    { id: 'terminal-explorer', name: 'Terminal Explorer', desc: 'Ran 10 different terminal commands.' },
    { id: 'root', name: 'Root Access Denied', desc: 'Typed sudo/root.' },
    { id: 'chaos-agent', name: 'Chaos Agent', desc: 'Triggered panic.' },
    { id: 'konami', name: 'Old Habits', desc: 'Entered Konami code.' },
    { id: 'jackpot', name: 'Jackpot', desc: 'Hit the 1% chance.' },
    { id: 'eagle-eyes', name: 'Eagle Eyes', desc: 'Opened dev tools.' },
    { id: 'old-habits', name: 'Triple Threat', desc: 'Triple-clicked version badge.' },
    { id: 'void-explorer', name: 'Void Explorer', desc: 'Found hidden route.' },
    { id: 'still-there', name: 'Still There', desc: 'Waited five idle minutes.' },
    { id: 'unknown', name: '???', desc: 'Requirements unknown.' }
  ];

  function unlockAchievement(id) {
    if (state.achievements[id]) return;
    state.achievements[id] = Date.now();
    saveState();
    const def = ACHIEVEMENTS.find(a => a.id === id);
    if (def) showToast(`Unlocked: ${def.name}`);
    renderAchievements();
    logToConsole(`achievement unlocked: ${id}`);
  }

  function detectDevice() {
    const isMobile = /Android|iPhone|iPad|iPod|Windows Phone/i.test(navigator.userAgent) || window.innerWidth < 768;
    document.body.classList.toggle('is-mobile', isMobile);
    return isMobile;
  }

  function updateLilyGrowth() {
    const pages = state.visitedPages ? state.visitedPages.length : 1;
    const progress = Math.min(1, pages / TOTAL_PAGES);
    const stem = $('#lily-stem');
    const leaf1 = $('#lily-leaf-1');
    const leaf2 = $('#lily-leaf-2');
    const bloom = $('#lily-bloom');
    if (!stem || !bloom) return;
    stem.style.strokeDashoffset = 100 - (progress * 100);
    if (leaf1) leaf1.style.opacity = progress >= 0.3 ? '1' : '0';
    if (leaf2) leaf2.style.opacity = progress >= 0.5 ? '1' : '0';
    if (progress >= 0.4) {
      const scale = ((progress - 0.4) / 0.6).toFixed(2);
      bloom.style.transform = `scale(${scale})`;
      bloom.style.opacity = `${Math.min(1, scale * 1.5)}`;
    }
  }

  function recordPageVisit(page) {
    if (!state.visitedPages) state.visitedPages = ['grid'];
    if (page !== 'notfound' && page !== 'void' && !state.visitedPages.includes(page)) {
      state.visitedPages.push(page);
      saveState();
    }
    updateLilyGrowth();
  }

  const screens = { landing: $('#screen-landing'), login: $('#screen-login'), dashboard: $('#screen-dashboard'), notfound: $('#screen-notfound') };
  const dashPages = {
    grid: $('#page-grid'), lovely: $('#page-lovely'), probability: $('#page-probability'),
    crash: $('#page-crash'), talk: $('#page-talk'), 'do-not-press': $('#page-do-not-press'),
    compiler: $('#page-compiler'), bugs: $('#page-bugs'), terminal: $('#page-terminal'),
    achievements: $('#page-achievements'), void: $('#page-void'), notfound: $('#page-notfound')
  };

  function parseHash() { return (location.hash.replace(/^#/, '') || '/').split('/').filter(Boolean); }

  function router() {
    const parts = parseHash();
    if (parts.length === 0) return showScreen('landing');
    if (parts[0] === 'login') return showScreen('login');
    if (parts[0] === 'void' || parts[0] === 'admin') return handleSecretRoute(parts[0]);
    if (parts[0] === 'dashboard') return handleDashboardRoute(parts[1] || 'grid');
    showScreen('notfound');
  }

  function handleSecretRoute(type) {
    if (!isAuthenticated) return showScreen('login');
    unlockAchievement(type === 'admin' ? 'unknown' : 'void-explorer');
    showScreen('dashboard');
    showDashPage('void');
  }

  function handleDashboardRoute(page) {
    if (!isAuthenticated) return showScreen('login');
    showScreen('dashboard');
    showDashPage(dashPages[page] ? page : 'notfound');
  }

  function showScreen(name) {
    Object.entries(screens).forEach(([k, el]) => el?.classList.toggle('hidden', k !== name));
  }

  function showDashPage(name) {
    Object.entries(dashPages).forEach(([k, el]) => el?.classList.toggle('hidden', k !== name));
    recordPageVisit(name);
    if (name === 'achievements') renderAchievements();
    if (name === 'terminal') setTimeout(() => $('#terminal-input')?.focus(), 200);
  }

  function runBoot() {
    const lines = ['initializing Ruhita\'s environment...', 'loading August 1st setup...', 'syncing shona.console...', '<b>ready.</b>'];
    const container = $('#boot-lines');
    lines.forEach((l, i) => {
      const p = document.createElement('p');
      p.innerHTML = l;
      p.style.animationDelay = `${i * 0.3}s`;
      container.appendChild(p);
    });
    const finish = () => $('#boot-overlay').classList.add('boot-done');
    const t = setTimeout(finish, 1700);
    $('#boot-overlay').addEventListener('click', () => { clearTimeout(t); finish(); });
  }

  function initMouseGlow() {
    let raf = null;
    document.addEventListener('mousemove', (e) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        document.documentElement.style.setProperty('--mx', `${(e.clientX / window.innerWidth) * 100}%`);
        document.documentElement.style.setProperty('--my', `${(e.clientY / window.innerHeight) * 100}%`);
        raf = null;
      });
    });
  }

  function initMatrixCanvas() {
    const canvas = $('#matrix-canvas');
    const ctx = canvas.getContext('2d');
    let w, h, particles;
    const resize = () => { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; };
    const make = () => { particles = Array.from({ length: Math.min(50, Math.floor((w * h) / 30000)) }, () => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.4 + 0.3, vy: Math.random() * 0.15 + 0.05 })); };
    resize(); make();
    window.addEventListener('resize', () => { resize(); make(); });
    const tick = () => {
      ctx.clearRect(0, 0, w, h); ctx.fillStyle = '#8ab4f8';
      particles.forEach(p => { p.y -= p.vy; if (p.y < -5) p.y = h + 5; ctx.globalAlpha = 0.4; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); });
      requestAnimationFrame(tick);
    };
    tick();
  }

  function showToast(msg) {
    const host = $('#toast-host');
    const el = document.createElement('div');
    el.className = 'toast'; el.textContent = msg; host.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  function logToConsole(msg) {
    devConsoleEntries.unshift(`[${new Date().toLocaleTimeString()}] ${msg}`);
    if (devConsoleEntries.length > 30) devConsoleEntries.pop();
    renderDevConsole();
  }

  function renderDevConsole() {
    const log = $('#dc-log');
    if (!log) return;
    log.innerHTML = devConsoleEntries.length === 0 ? '<p class="dc-empty">// waiting for telemetry...</p>' : devConsoleEntries.map(e => `<p>${escapeHtml(e)}</p>`).join('');
  }

  function escapeHtml(str) { const d = document.createElement('div'); d.textContent = str; return d.innerHTML; }

  function initDevConsole() {
    $('#dev-console-toggle').addEventListener('click', () => {
      $('#dev-console-panel').classList.toggle('hidden');
      $('#dev-console').classList.toggle('open');
    });
    const bootTime = Date.now();
    setInterval(() => {
      const s = Math.floor((Date.now() - bootTime) / 1000);
      $('#dc-uptime').textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    }, 1000);
  }

  function initLogin() {
    let pinBuffer = '';
    let attempts = 0;
    const dots = $$('#pin-dots span');
    const renderDots = () => dots.forEach((d, i) => d.classList.toggle('filled', i < pinBuffer.length));
    const reset = () => { pinBuffer = ''; renderDots(); };

    const checkPin = () => {
      if (pinBuffer === PIN) {
        dots.forEach(d => d.classList.add('success'));
        if (attempts === 0) unlockAchievement('first-login');
        setTimeout(() => {
          isAuthenticated = true;
          state.visits += 1;
          if (state.visits === 3) unlockAchievement('persistent');
          saveState();
          location.hash = '#/dashboard';
        }, 500);
      } else {
        attempts += 1;
        $('#login-shake').classList.add('shake');
        setTimeout(() => { $('#login-shake').classList.remove('shake'); reset(); }, 400);
      }
    };

    $('.keypad').addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const key = btn.dataset.key;
      if (key === 'clear') return reset();
      if (key === 'back') { pinBuffer = pinBuffer.slice(0, -1); return renderDots(); }
      if (pinBuffer.length < 6) { pinBuffer += key; renderDots(); if (pinBuffer.length === 6) setTimeout(checkPin, 100); }
    });
  }

  function initLovely() {
    $('#lovely-btn').addEventListener('click', () => {
      state.lovelyCount += 1;
      saveState();
      if (state.lovelyCount >= 12) {
        celebrateLovely();
        state.lovelyCount = 0;
        unlockAchievement('lovely-max');
      } else {
        $('#lovely-message').textContent = `Lovely Level: ${state.lovelyCount}`;
      }
    });
  }

  function celebrateLovely() {
    const overlay = $('#lovely-celebration');
    overlay.classList.remove('hidden');
    setTimeout(() => overlay.classList.add('hidden'), 3000);
  }

  function initProbability() {
    $('#prob-btn').addEventListener('click', () => {
      const val = $('#prob-input').value.trim();
      if (!val) return;
      $('#prob-result').classList.add('hidden');
      $('#prob-loading').classList.remove('hidden');
      setTimeout(() => {
        $('#prob-loading').classList.add('hidden');
        $('#prob-context').textContent = val;
        $('#prob-percent').textContent = `${Math.floor(Math.random() * 100)}%`;
        $('#prob-confidence').textContent = 'High';
        $('#prob-reasoning').textContent = 'Simulated 10,000 realities. All agreed.';
        $('#prob-result').classList.remove('hidden');
      }, 700);
    });
  }

  function initCrash() {
    $('#crash-btn').addEventListener('click', () => {
      $('#bsod-overlay').classList.remove('hidden');
      let pct = 0;
      const iv = setInterval(() => {
        pct += 15;
        $('#bsod-percent').textContent = String(pct);
        if (pct >= 100) { clearInterval(iv); setTimeout(() => $('#bsod-overlay').classList.add('hidden'), 400); }
      }, 150);
    });
  }

  function initTalk() { $$('.talk-btn').forEach(b => b.addEventListener('click', () => $('#talk-message').classList.remove('hidden'))); }

  function initDoNotPress() {
    $('#dnp-button').addEventListener('click', () => {
      state.dnpPresses += 1;
      saveState();
      if (state.dnpPresses === 1) unlockAchievement('ignored');
      if (state.dnpPresses >= 10) unlockAchievement('boundary-tester');
      $('#dnp-message').textContent = `Pressed ${state.dnpPresses} times. Why?`;
    });
  }

  function initCompiler() {
    let runs = 0;
    $('#compile-btn').addEventListener('click', () => {
      $('#compile-loading').classList.remove('hidden');
      setTimeout(() => {
        $('#compile-loading').classList.add('hidden');
        runs += 1;
        if (runs === 1) unlockAchievement('compiler-mercy');
        $('#compile-output').textContent = 'Build successful.';
        $('#compile-output').classList.remove('hidden');
      }, 800);
    });
  }

  function initBugs() {
    $('#bug-submit').addEventListener('click', () => {
      $('#bug-success').classList.remove('hidden');
      unlockAchievement('bug-hunter');
    });
  }

  const TERMINAL_HELP = 'help, clear, about, version, bhotika, coffee, sudo, compile, lovely, probability, matrix, party, panic, date, whoami';

  const cmdHandlers = {
    help: () => printLine(TERMINAL_HELP),
    clear: () => { $('#terminal-output').innerHTML = ''; },
    about: () => printLine('A custom August 1st sandbox created specifically for Ruhita.'),
    version: () => printLine('v1.08.26 — Special Edition for Ruhita.'),
    bhotika: () => printLine('Why are you staring at a terminal on August 1st when you should be talking to your loved one? Close this and go talk to them.', 't-danger'),
    coffee: () => printLine('Brewing blue mountain coffee... done.'),
    sudo: () => { printLine('Permission denied.', 't-danger'); unlockAchievement('root'); },
    root: () => { printLine('Access denied. Shona is watching.', 't-danger'); unlockAchievement('root'); },
    compile: () => printLine('Compiling... Build successful.', 't-accent'),
    lovely: () => { printLine('Lovely incremented.', 't-accent'); state.lovelyCount = Math.min(state.lovelyCount + 3, 12); saveState(); },
    probability: () => printLine(`Probability: ${Math.floor(Math.random() * 100)}%.`, 't-accent'),
    matrix: () => { matrixModeOn = !matrixModeOn; $('#matrix-canvas').style.opacity = matrixModeOn ? '0.35' : '0.05'; printLine('Wake up, Shona.'); },
    party: () => { triggerParty(); printLine('Celebrating August 1st!'); },
    panic: () => { triggerPanic(); unlockAchievement('chaos-agent'); },
    date: () => printLine(new Date().toString()),
    whoami: () => printLine('Shona — the intended user of this sandbox.')
  };

  function printLine(text, cls) {
    const p = document.createElement('p'); if (cls) p.className = cls; p.textContent = text;
    $('#terminal-output').appendChild(p);
  }

  function runTerminalCommand(raw) {
    const cmd = raw.trim().toLowerCase();
    if (!cmd) return;
    printLine(`$ ${raw}`, 't-cmd');
    state.terminalHistory.push(raw);
    if (!state.terminalCommandsRun) state.terminalCommandsRun = [];
    if (!state.terminalCommandsRun.includes(cmd)) {
      state.terminalCommandsRun.push(cmd);
      if (state.terminalCommandsRun.length >= 10) unlockAchievement('terminal-explorer');
    }
    saveState();
    if (cmdHandlers[cmd]) cmdHandlers[cmd]();
    else printLine(`command not found: ${cmd}`, 't-danger');
  }

  function initTerminal() {
    const input = $('#terminal-input');
    input?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const v = input.value; input.value = ''; runTerminalCommand(v);
      }
    });
  }

  function triggerPanic() {
    const overlay = $('#terminal-panic');
    overlay.classList.remove('hidden');
    setTimeout(() => overlay.classList.add('hidden'), 2000);
  }

  function triggerParty() {
    const overlay = $('#terminal-party');
    overlay.classList.remove('hidden');
    setTimeout(() => overlay.classList.add('hidden'), 2000);
  }

  function renderAchievements() {
    const total = ACHIEVEMENTS.length;
    const unlocked = Object.keys(state.achievements).length;
    if ($('#achv-count')) $('#achv-count').textContent = `${unlocked} / ${total}`;(() => {
  'use strict';

  const STORE_KEY = 'devsandbox_v1';
  const PIN = '290626';
  const TOTAL_PAGES = 8;

  const defaultState = {
    visits: 0,
    achievements: {},
    visitedPages: ['grid'],
    lovelyCount: 0,
    dnpPresses: 0,
    terminalHistory: [],
    terminalCommandsRun: []
  };

  const state = loadState();
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  let isAuthenticated = false;
  let devConsoleEntries = [];
  let historyIndex = -1;
  let matrixModeOn = false;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      return raw ? Object.assign(structuredCloneSafe(defaultState), JSON.parse(raw)) : structuredCloneSafe(defaultState);
    } catch (e) {
      return structuredCloneSafe(defaultState);
    }
  }

  function structuredCloneSafe(obj) { return JSON.parse(JSON.stringify(obj)); }
  function saveState() { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {} }

  const ACHIEVEMENTS = [
    { id: 'first-login', name: 'Professional Button Presser', desc: 'Logged in on the first try.' },
    { id: 'lovely-max', name: 'Simply Lovely', desc: 'Reached maximum Lovely.' },
    { id: 'bug-hunter', name: 'Certified Bug Hunter', desc: 'Filed a bug report.' },
    { id: 'ignored', name: 'Successfully Ignored Instructions', desc: 'Pressed DO NOT PRESS.' },
    { id: 'survivor', name: 'Website Survivor', desc: 'Spent 5 real minutes in the sandbox.' },
    { id: 'persistent', name: 'Persistent User', desc: 'Came back for a third visit.' },
    { id: 'boundary-tester', name: 'Professional Boundary Tester', desc: 'Kept pressing DO NOT PRESS.' },
    { id: 'compiler-mercy', name: 'Compiler Had Mercy', desc: 'Successful build on first compile.' },
    { id: 'terminal-explorer', name: 'Terminal Explorer', desc: 'Ran 10 different terminal commands.' },
    { id: 'root', name: 'Root Access Denied', desc: 'Typed sudo/root.' },
    { id: 'chaos-agent', name: 'Chaos Agent', desc: 'Triggered panic.' },
    { id: 'konami', name: 'Old Habits', desc: 'Entered Konami code.' },
    { id: 'jackpot', name: 'Jackpot', desc: 'Hit the 1% chance.' },
    { id: 'eagle-eyes', name: 'Eagle Eyes', desc: 'Opened dev tools.' },
    { id: 'old-habits', name: 'Triple Threat', desc: 'Triple-clicked version badge.' },
    { id: 'void-explorer', name: 'Void Explorer', desc: 'Found hidden route.' },
    { id: 'still-there', name: 'Still There', desc: 'Waited five idle minutes.' },
    { id: 'unknown', name: '???', desc: 'Requirements unknown.' }
  ];

  function unlockAchievement(id) {
    if (state.achievements[id]) return;
    state.achievements[id] = Date.now();
    saveState();
    const def = ACHIEVEMENTS.find(a => a.id === id);
    if (def) showToast(`Unlocked: ${def.name}`);
    renderAchievements();
    logToConsole(`achievement unlocked: ${id}`);
  }

  function detectDevice() {
    const isMobile = /Android|iPhone|iPad|iPod|Windows Phone/i.test(navigator.userAgent) || window.innerWidth < 768;
    document.body.classList.toggle('is-mobile', isMobile);
    return isMobile;
  }

  function updateLilyGrowth() {
    const pages = state.visitedPages ? state.visitedPages.length : 1;
    const progress = Math.min(1, pages / TOTAL_PAGES);
    const stem = $('#lily-stem');
    const leaf1 = $('#lily-leaf-1');
    const leaf2 = $('#lily-leaf-2');
    const bloom = $('#lily-bloom');
    if (!stem || !bloom) return;
    stem.style.strokeDashoffset = 100 - (progress * 100);
    if (leaf1) leaf1.style.opacity = progress >= 0.3 ? '1' : '0';
    if (leaf2) leaf2.style.opacity = progress >= 0.5 ? '1' : '0';
    if (progress >= 0.4) {
      const scale = ((progress - 0.4) / 0.6).toFixed(2);
      bloom.style.transform = `scale(${scale})`;
      bloom.style.opacity = `${Math.min(1, scale * 1.5)}`;
    }
  }

  function recordPageVisit(page) {
    if (!state.visitedPages) state.visitedPages = ['grid'];
    if (page !== 'notfound' && page !== 'void' && !state.visitedPages.includes(page)) {
      state.visitedPages.push(page);
      saveState();
    }
    updateLilyGrowth();
  }

  const screens = { landing: $('#screen-landing'), login: $('#screen-login'), dashboard: $('#screen-dashboard'), notfound: $('#screen-notfound') };
  const dashPages = {
    grid: $('#page-grid'), lovely: $('#page-lovely'), probability: $('#page-probability'),
    crash: $('#page-crash'), talk: $('#page-talk'), 'do-not-press': $('#page-do-not-press'),
    compiler: $('#page-compiler'), bugs: $('#page-bugs'), terminal: $('#page-terminal'),
    achievements: $('#page-achievements'), void: $('#page-void'), notfound: $('#page-notfound')
  };

  function parseHash() { return (location.hash.replace(/^#/, '') || '/').split('/').filter(Boolean); }

  function router() {
    const parts = parseHash();
    if (parts.length === 0) return showScreen('landing');
    if (parts[0] === 'login') return showScreen('login');
    if (parts[0] === 'void' || parts[0] === 'admin') return handleSecretRoute(parts[0]);
    if (parts[0] === 'dashboard') return handleDashboardRoute(parts[1] || 'grid');
    showScreen('notfound');
  }

  function handleSecretRoute(type) {
    if (!isAuthenticated) return showScreen('login');
    unlockAchievement(type === 'admin' ? 'unknown' : 'void-explorer');
    showScreen('dashboard');
    showDashPage('void');
  }

  function handleDashboardRoute(page) {
    if (!isAuthenticated) return showScreen('login');
    showScreen('dashboard');
    showDashPage(dashPages[page] ? page : 'notfound');
  }

  function showScreen(name) {
    Object.entries(screens).forEach(([k, el]) => el?.classList.toggle('hidden', k !== name));
  }

  function showDashPage(name) {
    Object.entries(dashPages).forEach(([k, el]) => el?.classList.toggle('hidden', k !== name));
    recordPageVisit(name);
    if (name === 'achievements') renderAchievements();
    if (name === 'terminal') setTimeout(() => $('#terminal-input')?.focus(), 200);
  }

  function runBoot() {
    const lines = ['initializing Ruhita\'s environment...', 'loading August 1st setup...', 'syncing shona.console...', '<b>ready.</b>'];
    const container = $('#boot-lines');
    lines.forEach((l, i) => {
      const p = document.createElement('p');
      p.innerHTML = l;
      p.style.animationDelay = `${i * 0.3}s`;
      container.appendChild(p);
    });
    const finish = () => $('#boot-overlay').classList.add('boot-done');
    const t = setTimeout(finish, 1700);
    $('#boot-overlay').addEventListener('click', () => { clearTimeout(t); finish(); });
  }

  function initMouseGlow() {
    let raf = null;
    document.addEventListener('mousemove', (e) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        document.documentElement.style.setProperty('--mx', `${(e.clientX / window.innerWidth) * 100}%`);
        document.documentElement.style.setProperty('--my', `${(e.clientY / window.innerHeight) * 100}%`);
        raf = null;
      });
    });
  }

  function initMatrixCanvas() {
    const canvas = $('#matrix-canvas');
    const ctx = canvas.getContext('2d');
    let w, h, particles;
    const resize = () => { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; };
    const make = () => { particles = Array.from({ length: Math.min(50, Math.floor((w * h) / 30000)) }, () => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.4 + 0.3, vy: Math.random() * 0.15 + 0.05 })); };
    resize(); make();
    window.addEventListener('resize', () => { resize(); make(); });
    const tick = () => {
      ctx.clearRect(0, 0, w, h); ctx.fillStyle = '#8ab4f8';
      particles.forEach(p => { p.y -= p.vy; if (p.y < -5) p.y = h + 5; ctx.globalAlpha = 0.4; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); });
      requestAnimationFrame(tick);
    };
    tick();
  }

  function showToast(msg) {
    const host = $('#toast-host');
    const el = document.createElement('div');
    el.className = 'toast'; el.textContent = msg; host.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  function logToConsole(msg) {
    devConsoleEntries.unshift(`[${new Date().toLocaleTimeString()}] ${msg}`);
    if (devConsoleEntries.length > 30) devConsoleEntries.pop();
    renderDevConsole();
  }

  function renderDevConsole() {
    const log = $('#dc-log');
    if (!log) return;
    log.innerHTML = devConsoleEntries.length === 0 ? '<p class="dc-empty">// waiting for telemetry...</p>' : devConsoleEntries.map(e => `<p>${escapeHtml(e)}</p>`).join('');
  }

  function escapeHtml(str) { const d = document.createElement('div'); d.textContent = str; return d.innerHTML; }

  function initDevConsole() {
    $('#dev-console-toggle').addEventListener('click', () => {
      $('#dev-console-panel').classList.toggle('hidden');
      $('#dev-console').classList.toggle('open');
    });
    const bootTime = Date.now();
    setInterval(() => {
      const s = Math.floor((Date.now() - bootTime) / 1000);
      $('#dc-uptime').textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    }, 1000);
  }

  function initLogin() {
    let pinBuffer = '';
    let attempts = 0;
    const dots = $$('#pin-dots span');
    const renderDots = () => dots.forEach((d, i) => d.classList.toggle('filled', i < pinBuffer.length));
    const reset = () => { pinBuffer = ''; renderDots(); };

    const checkPin = () => {
      if (pinBuffer === PIN) {
        dots.forEach(d => d.classList.add('success'));
        if (attempts === 0) unlockAchievement('first-login');
        setTimeout(() => { isAuthenticated = true; state.visits += 1; saveState(); location.hash = '#/dashboard'; }, 500);
      } else {
        attempts += 1;
        $('#login-shake').classList.add('shake');
        setTimeout(() => { $('#login-shake').classList.remove('shake'); reset(); }, 400);
      }
    };

    $('.keypad').addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const key = btn.dataset.key;
      if (key === 'clear') return reset();
      if (key === 'back') { pinBuffer = pinBuffer.slice(0, -1); return renderDots(); }
      if (pinBuffer.length < 6) { pinBuffer += key; renderDots(); if (pinBuffer.length === 6) setTimeout(checkPin, 100); }
    });
  }

  function initLovely() {
    $('#lovely-btn').addEventListener('click', () => {
      state.lovelyCount += 1;
      saveState();
      if (state.lovelyCount >= 12) {
        celebrateLovely();
        state.lovelyCount = 0;
        unlockAchievement('lovely-max');
      } else {
        $('#lovely-message').textContent = `Lovely Level: ${state.lovelyCount}`;
      }
    });
  }

  function celebrateLovely() {
    const overlay = $('#lovely-celebration');
    overlay.classList.remove('hidden');
    setTimeout(() => overlay.classList.add('hidden'), 3000);
  }

  function initProbability() {
    $('#prob-btn').addEventListener('click', () => {
      const val = $('#prob-input').value.trim();
      if (!val) return;
      $('#prob-result').classList.add('hidden');
      $('#prob-loading').classList.remove('hidden');
      setTimeout(() => {
        $('#prob-loading').classList.add('hidden');
        $('#prob-context').textContent = val;
        $('#prob-percent').textContent = `${Math.floor(Math.random() * 100)}%`;
        $('#prob-confidence').textContent = 'High';
        $('#prob-reasoning').textContent = 'Simulated 10,000 realities. All agreed.';
        $('#prob-result').classList.remove('hidden');
      }, 700);
    });
  }

  function initCrash() {
    $('#crash-btn').addEventListener('click', () => {
      $('#bsod-overlay').classList.remove('hidden');
      let pct = 0;
      const iv = setInterval(() => {
        pct += 15;
        $('#bsod-percent').textContent = String(pct);
        if (pct >= 100) { clearInterval(iv); setTimeout(() => $('#bsod-overlay').classList.add('hidden'), 400); }
      }, 150);
    });
  }

  function initTalk() { $$('.talk-btn').forEach(b => b.addEventListener('click', () => $('#talk-message').classList.remove('hidden'))); }

  function initDoNotPress() {
    $('#dnp-button').addEventListener('click', () => {
      state.dnpPresses += 1;
      saveState();
      if (state.dnpPresses === 1) unlockAchievement('ignored');
      if (state.dnpPresses >= 10) unlockAchievement('boundary-tester');
      $('#dnp-message').textContent = `Pressed ${state.dnpPresses} times. Why?`;
    });
  }

  function initCompiler() {
    let runs = 0;
    $('#compile-btn').addEventListener('click', () => {
      $('#compile-loading').classList.remove('hidden');
      setTimeout(() => {
        $('#compile-loading').classList.add('hidden');
        runs += 1;
        if (runs === 1) unlockAchievement('compiler-mercy');
        $('#compile-output').textContent = 'Build successful.';
        $('#compile-output').classList.remove('hidden');
      }, 800);
    });
  }

  function initBugs() {
    $('#bug-submit').addEventListener('click', () => {
      $('#bug-success').classList.remove('hidden');
      unlockAchievement('bug-hunter');
    });
  }

  const TERMINAL_HELP = 'help, clear, about, version, bhotika, coffee, sudo, compile, lovely, probability, matrix, party, panic, date, whoami';

  const cmdHandlers = {
    help: () => printLine(TERMINAL_HELP),
    clear: () => { $('#terminal-output').innerHTML = ''; },
    about: () => printLine('A custom August 1st sandbox created specifically for Ruhita.'),
    version: () => printLine('v1.08.26 — Special Edition for Ruhita.'),
    bhotika: () => printLine('Why are you staring at a terminal on August 1st when you should be talking to your loved one? Close this and go talk to them.', 't-danger'),
    coffee: () => printLine('Brewing blue mountain coffee... done.'),
    sudo: () => { printLine('Permission denied.', 't-danger'); unlockAchievement('root'); },
    root: () => { printLine('Access denied. Shona is watching.', 't-danger'); unlockAchievement('root'); },
    compile: () => printLine('Compiling... Build successful.', 't-accent'),
    lovely: () => { printLine('Lovely incremented.', 't-accent'); state.lovelyCount = Math.min(state.lovelyCount + 3, 12); saveState(); },
    probability: () => printLine(`Probability: ${Math.floor(Math.random() * 100)}%.`, 't-accent'),
    matrix: () => { matrixModeOn = !matrixModeOn; $('#matrix-canvas').style.opacity = matrixModeOn ? '0.35' : '0.05'; printLine('Wake up, Shona.'); },
    party: () => { triggerParty(); printLine('Celebrating August 1st!'); },
    panic: () => { triggerPanic(); unlockAchievement('chaos-agent'); },
    date: () => printLine(new Date().toString()),
    whoami: () => printLine('Shona — the intended user of this sandbox.')
  };

  function printLine(text, cls) {
    const p = document.createElement('p'); if (cls) p.className = cls; p.textContent = text;
    $('#terminal-output').appendChild(p);
  }

  function runTerminalCommand(raw) {
    const cmd = raw.trim().toLowerCase();
    if (!cmd) return;
    printLine(`$ ${raw}`, 't-cmd');
    state.terminalHistory.push(raw);
    saveState();
    if (cmdHandlers[cmd]) cmdHandlers[cmd]();
    else printLine(`command not found: ${cmd}`, 't-danger');
  }

  function initTerminal() {
    const input = $('#terminal-input');
    input?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const v = input.value; input.value = ''; runTerminalCommand(v);
      }
    });
  }

  function triggerPanic() {
    const overlay = $('#terminal-panic');
    overlay.classList.remove('hidden');
    setTimeout(() => overlay.classList.add('hidden'), 2000);
  }

  function triggerParty() {
    const overlay = $('#terminal-party');
    overlay.classList.remove('hidden');
    setTimeout(() => overlay.classList.add('hidden'), 2000);
  }

  function renderAchievements() {
    const total = ACHIEVEMENTS.length;
    const unlocked = Object.keys(state.achievements).length;
    if ($('#achv-count')) $('#achv-count').textContent = `${unlocked} / ${total}`;
    if ($('#achv-progress-fill')) $('#achv-progress-fill').style.width = `${(unlocked / total) * 100}%`;
    $$('.achv-item').forEach(item => {
      const isUnlocked = !!state.achievements[item.dataset.id];
      item.classList.toggle('unlocked', isUnlocked);
    });
  }

  function initSecrets() {
    let clicks = 0;
    $('#version-badge')?.addEventListener('click', () => {
      clicks += 1;
      if (clicks >= 3) { clicks = 0; $('#changelog-modal').classList.remove('hidden'); unlockAchievement('old-habits'); }
    });
    $('#changelog-modal')?.addEventListener('click', () => $('#changelog-modal').classList.add('hidden'));
    setTimeout(() => unlockAchievement('still-there'), 300000);
    setTimeout(() => unlockAchievement('survivor'), 300000);
  }

  function init() {
    detectDevice();
    runBoot();
    initMouseGlow();
    initMatrixCanvas();
    initDevConsole();
    initLogin();
    initLovely();
    initProbability();
    initCrash();
    initTalk();
    initDoNotPress();
    initCompiler();
    initBugs();
    initTerminal();
    initSecrets();
    renderAchievements();
    updateLilyGrowth();

    $('#btn-logout')?.addEventListener('click', () => { isAuthenticated = false; location.hash = '#/'; });
    $('#dash-logo')?.addEventListener('click', () => { location.hash = '#/dashboard'; });
    window.addEventListener('hashchange', router);
    router();
    logToConsole('shona.console initialized — optimal');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
    if ($('#achv-progress-fill')) $('#achv-progress-fill').style.width = `${(unlocked / total) * 100}%`;
    $$('.achv-item').forEach(item => {
      const id = item.dataset.id;
      const isUnlocked = !!state.achievements[id];
      item.classList.toggle('unlocked', isUnlocked);
      if (isUnlocked && item.classList.contains('hidden-achv')) {
        const def = ACHIEVEMENTS.find(a => a.id === id);
        if (def) {
          const nameEl = item.querySelector('.achv-name');
          const descEl = item.querySelector('.achv-desc');
          if (nameEl) nameEl.textContent = def.name;
          if (descEl) descEl.textContent = def.desc;
        }
      }
    });
  }

  function initKonami() {
    const seq = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
    let idx = 0;
    document.addEventListener('keydown', (e) => {
      idx = (e.key === seq[idx]) ? idx + 1 : (e.key === seq[0] ? 1 : 0);
      if (idx === seq.length) { idx = 0; unlockAchievement('konami'); triggerParty(); showToast('Old habits die hard.'); }
    });
  }

  function initEasterEggs() {
    let clicks = 0;
    $('#version-badge')?.addEventListener('click', () => {
      clicks += 1;
      if (clicks >= 3) { clicks = 0; $('#changelog-modal').classList.remove('hidden'); unlockAchievement('old-habits'); }
    });
    document.addEventListener('click', () => {
      if (Math.random() < 0.01) {
        $('#jackpot-overlay').classList.remove('hidden');
        unlockAchievement('jackpot');
        setTimeout(() => $('#jackpot-overlay').classList.add('hidden'), 2500);
      }
    });
    setInterval(() => {
      if ((window.outerWidth - window.innerWidth > 160 || window.outerHeight - window.innerHeight > 160)) unlockAchievement('eagle-eyes');
    }, 2000);
    setTimeout(() => unlockAchievement('still-there'), 300000);
    setTimeout(() => unlockAchievement('survivor'), 300000);
  }

  function init() {
    detectDevice();
    runBoot();
    initMouseGlow();
    initMatrixCanvas();
    initDevConsole();
    initLogin();
    initLovely();
    initProbability();
    initCrash();
    initTalk();
    initDoNotPress();
    initCompiler();
    initBugs();
    initTerminal();
    initKonami();
    initEasterEggs();
    renderAchievements();
    updateLilyGrowth();

    $('#btn-logout')?.addEventListener('click', () => { isAuthenticated = false; location.hash = '#/'; });
    $('#dash-logo')?.addEventListener('click', () => { location.hash = '#/dashboard'; });
    window.addEventListener('hashchange', router);
    router();
    logToConsole('shona.console initialized — optimal');
  }

  document.addEventListener('DOMContentLoaded', init);
})();