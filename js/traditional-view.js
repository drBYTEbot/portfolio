/* ===== traditional-view.js — "View as page" renderer =====
   Renders every section from js/portfolio-data.js (always in sync with the brain app),
   with tab switching, email copy buttons, read-aloud, and the Dino game. */
(function () {
  const data = window.PORTFOLIO;
  const root = document.getElementById('tradContent');
  if (!data || !root) return;

  let sectionCount = 0;
  function renderSection(s) {
    const reg = data.regions[s.region] || {};
    const num = String(++sectionCount).padStart(2, '0');
    return '<section class="pv-section" id="sec-' + s.id + '" aria-labelledby="h-' + s.id + '">' +
      '<div class="pv-sec-kicker"><span class="pv-num">' + num + '</span><span class="panel-region">' + (s.regionLabel || reg.theme || '') + '</span></div>' +
      '<h2 id="h-' + s.id + '">' + s.title + '</h2>' +
      '<div class="panel-body">' + s.body + '</div>' +
      '</section>';
  }
  root.innerHTML = data.sections.map(renderSection).join('');

  // Reveal sections as they scroll into view
  const reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (!reducedMotion && 'IntersectionObserver' in window) {
    document.body.classList.add('pv-anim');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        io.unobserve(en.target);
      });
    }, { root: null, rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    root.querySelectorAll('.pv-section').forEach((sec) => io.observe(sec));
  }

  // Tabs — Writing notebook + Education (nested) tabs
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
    group.querySelectorAll('.w-sheet').forEach((sh) => {
      if (sh.closest('.w-group') !== group) return;
      sh.classList.toggle('active', sh.id === sheetId);
    });
  });

  // Copy-to-clipboard email buttons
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
    } else fallbackCopy(mail, done);
  });
  function fallbackCopy(text, cb) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta); if (cb) cb();
  }

  // Read-aloud (About) — Web Speech API
  const synth = window.speechSynthesis;
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.tts-btn');
    if (!btn) return;
    if (!synth) { btn.textContent = 'TTS unsupported'; return; }
    if (synth.speaking && !synth.paused) { synth.cancel(); setTts(false); return; }
    const scope = btn.closest('.panel-body') || btn.closest('section');
    let text = scope ? scope.innerText : '';
    text = text.replace(btn.innerText, '').trim();
    if (!text) return;
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1; u.pitch = 1;
    u.onend = () => setTts(false);
    u.onerror = () => setTts(false);
    synth.cancel(); synth.speak(u); setTts(true);
  });
  function setTts(on) {
    document.querySelectorAll('.tts-btn').forEach((b) => {
      b.classList.toggle('speaking', on);
      b.innerHTML = on ? '&#9632; Stop' : '&#9836; Read aloud';
    });
  }

  // Dino game
  const dino = root.querySelector('#dinoGame');
  if (dino && window.DinoGame) window.DinoGame.init(dino);
})();
