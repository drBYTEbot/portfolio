/* ===== main.js — landing, panel, traditional view, progress, dino ===== */
(function () {
  const data = window.PORTFOLIO;
  const reduced = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false;
  const STORE = 'mind-explored-v1';

  const landing = document.getElementById('landing');
  const app = document.getElementById('app');
  const traditional = document.getElementById('traditional');
  const tradContent = document.getElementById('tradContent');
  const panel = document.getElementById('panel');
  const panelRegion = document.getElementById('panelRegion');
  const panelTitle = document.getElementById('panelTitle');
  const panelBody = document.getElementById('panelBody');

  // Keep the URL shareable: #<section-id> reflects the open panel (e.g. index.html#writing)
  function setHash(id) {
    const base = location.pathname + location.search;
    try { history.replaceState(null, '', id ? base + '#' + id : base); } catch (e) {}
  }

  function getVisited() {
    try { return new Set(JSON.parse(localStorage.getItem(STORE) || '[]')); }
    catch (e) { return new Set(); }
  }
  function setVisited(id) {
    const v = getVisited(); v.add(id);
    localStorage.setItem(STORE, JSON.stringify([...v]));
    updateProgress();
  }
  function updateProgress() {
    const total = data.sections.length;
    const done = getVisited().size;
    const pct = Math.round((done / total) * 100);
    const fill = document.querySelector('.hud-fill');
    const pctEl = document.querySelector('.hud-pct');
    if (fill) fill.style.width = pct + '%';
    if (pctEl) pctEl.textContent = pct + '%';
    document.querySelectorAll('.neuron').forEach((n) => {
      if (getVisited().has(n.getAttribute('data-id'))) n.classList.add('visited');
    });
  }

  // ---- Landing ----
  document.getElementById('exploreBtn').addEventListener('click', startExplore);
  document.getElementById('skipBtn').addEventListener('click', () => { window.location.href = 'traditional-view.html'; });

  function startExplore() {
    landing.style.display = 'none';
    app.style.display = 'flex';
    document.getElementById('pageBtn').style.display = '';
    if (window.Background) window.Background.start('brainFx');
    updateProgress();
  }

  // ---- Home button: return to the landing / home screen ----
  document.getElementById('homeBtn').addEventListener('click', () => {
    app.style.display = 'none';
    if (window.Background) window.Background.stop('brainFx');
    landing.style.display = 'grid';
    if (window.Background) window.Background.start('landingCanvas');
    setHash(null);
  });

  // ---- Navigation ----
  document.getElementById('pageBtn').addEventListener('click', () => { window.location.href = 'traditional-view.html'; });

  // ---- Arcade music mute toggle ----
  const muteBtn = document.getElementById('muteBtn');
  if (muteBtn && window.Arcade) {
    muteBtn.addEventListener('click', (e) => {
      if (e) e.stopPropagation();
      const m = window.Arcade.toggle();
      muteBtn.textContent = m ? 'Muted' : 'Music';
      muteBtn.setAttribute('aria-pressed', String(m));
    });
  }
  document.getElementById('tradBack').addEventListener('click', () => {
    stopAllDino();
    traditional.style.display = 'none';
    app.style.display = 'flex';
  });

  function showTraditional() {
    stopAllDino();
    landing.style.display = 'none';
    app.style.display = 'none';
    traditional.style.display = 'block';
    document.getElementById('pageBtn').style.display = 'none';
    if (!tradContent.dataset.rendered) {
      tradContent.innerHTML = data.sections.map(renderSection).join('');
      tradContent.dataset.rendered = '1';
    }
    // ensure dino wired
    const dino = tradContent.querySelector('#dinoGame');
    if (dino) initDino(dino);
    setupChatAnim(tradContent);
  }

  // ---- Panel ----
  function open(id) {
    const s = data.sections.find((x) => x.id === id);
    if (!s) return;
    stopAllDino();
    stopTts();
    const reg = data.regions[s.region];
    panelRegion.textContent = s.regionLabel || reg.theme;
    panelTitle.textContent = s.title;
    panelBody.innerHTML = s.body;
    panel.style.display = 'grid';
    setVisited(id);
    if (s.type === 'game') {
      const dino = panelBody.querySelector('#dinoGame');
      if (dino) initDino(dino);
    }
    setupChatAnim(panelBody);
    document.querySelectorAll('.neuron.active').forEach((n) => n.classList.remove('active'));
    const node = document.querySelector('.neuron[data-id="' + id + '"]');
    if (node) node.classList.add('active');
    setHash(id);
  }
  window.__APP__ = { open };

  document.getElementById('panelClose').addEventListener('click', closePanel);
  panel.querySelector('.panel-scrim').addEventListener('click', closePanel);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePanel(); });

  // Text-to-speech for About (Web Speech API)
  const synth = window.speechSynthesis;
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.tts-btn');
    if (!btn) return;
    if (!synth) { btn.textContent = 'TTS unsupported'; return; }
    if (synth.speaking && !synth.paused) { synth.cancel(); setTts(false); return; }
    const scope = btn.closest('#panelBody') || btn.closest('section') || btn.closest('.panel-body');
    let text = scope ? scope.innerText : '';
    text = text.replace(btn.innerText, '').trim();
    if (!text) return;
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1; u.pitch = 1;
    u.onend = () => setTts(false);
    u.onerror = () => setTts(false);
    synth.cancel();
    synth.speak(u);
    setTts(true);
  });
  function setTts(on) {
    document.querySelectorAll('.tts-btn').forEach((b) => {
      b.classList.toggle('speaking', on);
      b.innerHTML = on ? '&#9632; Stop' : '&#9836; Read aloud';
    });
  }
  function stopTts() { if (synth && synth.speaking) synth.cancel(); setTts(false); }

  // Copy-to-clipboard for email (no native mailto dialog)
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.copy-mail');
    if (!b) return;
    const mail = b.dataset.mail;
    const hint = b.querySelector('.hint');
    const done = () => {
      b.classList.add('copied');
      if (hint) hint.textContent = 'copied!';
      setTimeout(() => { b.classList.remove('copied'); if (hint) hint.textContent = 'click to copy'; }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(mail).then(done).catch(() => fallbackCopy(mail, done));
    } else {
      fallbackCopy(mail, done);
    }
  });
  function fallbackCopy(text, cb) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta); if (cb) cb();
  }

  // Writing notebook: switch sheets via the scrollable top tabs
  document.addEventListener('click', (e) => {
    const tab = e.target.closest('.w-tab');
    if (!tab) return;
    const group = tab.closest('.w-group');
    if (!group) return;
    const sheetId = tab.dataset.sheet;
    group.querySelectorAll('.w-tab').forEach((t) => {
      if (t.closest('.w-group') !== group) return;
      const on = t === tab;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', String(on));
    });
    let activeSheet = null;
    group.querySelectorAll('.w-sheet').forEach((sh) => {
      if (sh.closest('.w-group') !== group) return;
      const on = sh.id === sheetId;
      sh.classList.toggle('active', on);
      if (on) activeSheet = sh;
    });
    if (activeSheet) replayChat(activeSheet);
    if (tab.closest('#panelBody')) {
      const card = panel.querySelector('.panel-card');
      if (card) card.scrollTop = 0;
    }
  });

  // ---- Chat transcripts: reveal bubbles as they scroll into view ----
  function setupChatAnim(scope) {
    if (!scope || reduced || !window.IntersectionObserver) return;
    scope.querySelectorAll('.chat').forEach((chat) => {
      if (chat.dataset.anim) return;
      chat.dataset.anim = '1';
      chat.classList.add('anim');
      const items = chat.querySelectorAll('.chat-msg, .chat-time, .chat-note, .chat-intro');
      const io = new IntersectionObserver((entries) => {
        let i = 0;
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          const el = en.target;
          el.style.transitionDelay = Math.min(i, 6) * 45 + 'ms';
          el.classList.add('in');
          io.unobserve(el);
          i++;
        });
      }, { root: null, rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
      chat._io = io;
      items.forEach((el) => io.observe(el));
    });
  }

  function replayChat(sheet) {
    if (!sheet || reduced) return;
    sheet.querySelectorAll('.chat').forEach((chat) => {
      const items = chat.querySelectorAll('.chat-msg, .chat-time, .chat-note, .chat-intro');
      items.forEach((el) => { el.classList.remove('in'); el.style.transitionDelay = ''; });
      void chat.offsetWidth;
      if (chat._io) items.forEach((el) => chat._io.observe(el));
    });
  }

  function closePanel() {
    if (panel.classList.contains('closing')) return;
    if (reduced) { finalClose(); return; }
    const card = panel.querySelector('.panel-card');
    panel.classList.add('closing');
    let finished = false;
    const finish = () => { if (finished) return; finished = true; finalClose(); };
    if (card) card.addEventListener('animationend', finish, { once: true });
    setTimeout(finish, 650);
  }

  function finalClose() {
    panel.classList.remove('closing');
    panel.style.display = 'none';
    stopAllDino();
    stopTts();
    document.querySelectorAll('.neuron.active').forEach((n) => n.classList.remove('active'));
    setHash(null);
  }

  // ---- Section renderer (panel + traditional share markup) ----
  function renderSection(s) {
    return `<section id="sec-${s.id}" aria-labelledby="h-${s.id}">
      <h2 id="h-${s.id}">${s.title}</h2>
      <div class="panel-body">${s.body}</div>
    </section>`;
  }

  // ---- Chrome Dino game (shared module: js/dino-game.js) ----
  function stopAllDino() { if (window.DinoGame) window.DinoGame.stopAll(); }
  function initDino(root) { if (window.DinoGame) window.DinoGame.init(root); }

  // reduced-motion: skip landing animation auto-start is fine; still allow explore
  updateProgress();

  // Deep-links:
  //   #mind      -> open the brain directly (used by "Back to Mind" on the page view)
  //   #<section> -> open that section's panel directly (e.g. index.html#writing)
  if (location.hash === '#mind') {
    history.replaceState(null, '', location.pathname + location.search);
    startExplore();
  } else if (location.hash.length > 1) {
    const wanted = location.hash.slice(1);
    if (data.sections.some((s) => s.id === wanted)) {
      startExplore();
      open(wanted);
    }
  }
})();
