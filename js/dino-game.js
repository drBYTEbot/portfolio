/* ===== dino-game.js — shared Chrome Dino mini-game (SPA + page view) ===== */
(function () {
  const reg = (window.__dino = window.__dino || { instances: [], active: null, keyBound: false });

  function stopAll() { reg.instances.forEach((i) => i.stop()); reg.active = null; }

  function init(root) {
    if (!root || root.dataset.init) return;
    root.dataset.init = '1';
    const canvas = root.querySelector('#gameCanvas');
    const startBtn = root.querySelector('#gameStart');
    const scoreEl = root.querySelector('#score');
    const hiEl = root.querySelector('#highscore');
    if (!canvas || !startBtn) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = 600, H = 180, groundY = 170;
    canvas.width = W; canvas.height = H;

    let gameRunning = false, score = 0;
    let highscore = parseInt(localStorage.getItem('dinoHighScore') || '0', 10);
    let frame = 0, speed = 4, gravity = 0.5, groundOffset = 0, raf = null;
    const dino = { x: 60, y: groundY - 28, vy: 0, w: 20, h: 28, grounded: true };
    let obstacles = [];

    if (hiEl) hiEl.textContent = highscore;

    function reset() {
      dino.y = groundY - dino.h; dino.vy = 0; dino.grounded = true;
      obstacles = []; score = 0; speed = 4; frame = 0; gameRunning = true;
    }
    function jump() { if (dino.grounded && gameRunning) { dino.vy = -8; dino.grounded = false; } }
    function start() {
      if (gameRunning) return;
      stopAll();
      reset();
      reg.active = api;
      startBtn.textContent = 'Playing…';
      if (!raf) raf = requestAnimationFrame(loop);
    }
    function stop() { gameRunning = false; if (raf) { cancelAnimationFrame(raf); raf = null; } }

    function update() {
      if (!gameRunning) return;
      frame++;
      dino.vy += gravity; dino.y += dino.vy;
      if (dino.y >= groundY - dino.h) { dino.y = groundY - dino.h; dino.vy = 0; dino.grounded = true; }
      groundOffset = (groundOffset - speed) % 20;
      if (frame % 80 === 0 && Math.random() > 0.4) {
        const type = Math.random() > 0.5 ? 'cactus' : 'cactus_small';
        const h = type === 'cactus' ? 32 : 20;
        obstacles.push({ x: W, y: groundY - h, w: type === 'cactus' ? 16 : 10, h });
      }
      obstacles.forEach((o) => (o.x -= speed));
      obstacles = obstacles.filter((o) => o.x + o.w > 0);
      for (const o of obstacles) {
        if (dino.x < o.x + o.w && dino.x + dino.w > o.x && dino.y < o.y + o.h && dino.y + dino.h > o.y) {
          gameRunning = false; startBtn.textContent = 'Play Again';
          if (score > highscore) { highscore = score; localStorage.setItem('dinoHighScore', highscore); if (hiEl) hiEl.textContent = highscore; }
          return;
        }
      }
      score = Math.floor(frame / 8);
      if (scoreEl) scoreEl.textContent = score;
      if (score > highscore && hiEl) hiEl.textContent = score;
      if (score < 50) speed = 4; else if (score < 100) speed = 6; else if (score < 200) speed = 8; else speed = 10;
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(212,175,55,0.10)';
      ctx.fillRect(0, groundY + 2, W, 1);
      for (let x = groundOffset; x < W; x += 20) ctx.fillRect(x, groundY + 6, 8, 1);
      ctx.fillStyle = '#D4AF37';
      obstacles.forEach((o) => ctx.fillRect(o.x, o.y, o.w, o.h));
      ctx.fillStyle = '#1A1A1A';
      ctx.fillRect(dino.x, dino.y, dino.w, dino.h);
      ctx.fillStyle = '#D4AF37';
      ctx.fillRect(dino.x + 14, dino.y + 6, 4, 4);
      if (dino.grounded && frame % 10 < 5) { ctx.fillRect(dino.x + 4, dino.y + dino.h, 4, 6); ctx.fillRect(dino.x + 12, dino.y + dino.h, 4, 4); }
      else { ctx.fillRect(dino.x + 4, dino.y + dino.h, 4, 5); ctx.fillRect(dino.x + 12, dino.y + dino.h, 4, 5); }
      if (!gameRunning && score > 0) {
        ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#D4AF37'; ctx.font = '14px DM Mono, monospace'; ctx.textAlign = 'center';
        ctx.fillText('GAME OVER', W / 2, H / 2);
      }
    }

    function loop() { update(); draw(); raf = requestAnimationFrame(loop); }

    const api = { start, stop, jump, isRunning: () => gameRunning };
    reg.instances.push(api);

    startBtn.addEventListener('click', start);
    canvas.addEventListener('click', () => { if (gameRunning) jump(); });
    canvas.addEventListener('touchstart', (e) => { e.preventDefault(); if (gameRunning) jump(); });
    canvas.setAttribute('tabindex', '0');

    draw();
    raf = requestAnimationFrame(loop);
  }

  if (!reg.keyBound) {
    reg.keyBound = true;
    document.addEventListener('keydown', (e) => {
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === ' ') {
        const a = reg.active;
        if (a && a.isRunning()) { e.preventDefault(); a.jump(); }
      }
    });
  }

  window.DinoGame = { init, stopAll };
})();
