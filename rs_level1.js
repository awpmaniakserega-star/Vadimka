(function() {
  const WORLD_WIDTH = 2800;
  const STATIC_PIGEONS = [
    { x: 680 },
    { x: 1320 },
    { x: 2050 }
  ];

  const castleImg = new Image();
  castleImg.src = 'sprites/Castle_location.gif?v=' + Date.now();
  let castleLoaded = false;
  castleImg.onload = () => { castleLoaded = true; };

  let initialized = false;

  function ensureStaticLevel() {
    const s = window.RS_STATE;
    if (!s) return;
    const p = s.player || window.player;
    if (p && typeof p === 'object') {
      if (!initialized) {
        p.x = typeof p.x === 'number' ? p.x : 180;
        if (typeof p.groundY === 'number') p.y = p.groundY;
        initialized = true;
      }
      if (p.x < 60) p.x = 60;
      if (p.x > WORLD_WIDTH - 80) p.x = WORLD_WIDTH - 80;
    }

    if (Array.isArray(s.enemies) && s.enemies.length === 0) {
      STATIC_PIGEONS.forEach((sp, idx) => {
        s.enemies.push({
          id: 'static_pigeon_' + idx,
          type: 'enemy_pigeon',
          x: sp.x,
          y: (p && p.groundY) ? p.groundY : 420,
          hp: 2,
          maxHp: 2,
          isFlying: true,
          vx: 0,
          vy: 0
        });
      });
    }
  }

  function drawCastleLocation(ctx, canvas) {
    if (!ctx || !canvas) return;
    const w = canvas.width || window.innerWidth;
    const h = canvas.height || window.innerHeight;
    const groundY = Math.round(h * 0.80);

    const s = window.RS_STATE || {};
    const p = s.player || window.player || { x: 180, groundY };
    p.groundY = groundY;

    const camX = Math.max(0, Math.min(WORLD_WIDTH - w, (p.x || 180) - w * 0.35));
    window.camX = camX;

    ctx.save();

    // Фон из анимированной гифки Castle_location.gif с легким параллаксом по камере
    if (castleLoaded && castleImg.naturalWidth > 0) {
      const parallaxOffset = -((camX * 0.35) % w);
      for (let x = parallaxOffset - w; x < w * 2; x += w) {
        ctx.drawImage(castleImg, x, 0, w, groundY);
      }
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, groundY);
      grad.addColorStop(0, '#111827');
      grad.addColorStop(1, '#1f2937');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, groundY);
    }

    // Сплошная статичная земля (без ям) в переливающемся 2D/3D стиле
    const groundGrad = ctx.createLinearGradient(0, groundY, 0, h);
    groundGrad.addColorStop(0, '#2d3748');
    groundGrad.addColorStop(0.25, '#1a202c');
    groundGrad.addColorStop(1, '#090c12');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, groundY, w, h - groundY);

    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(0, groundY, w, 4);

    const markOffset = -(camX % 140);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
    for (let mx = markOffset - 140; mx < w + 140; mx += 140) {
      ctx.fillRect(mx, groundY + 24, 70, 5);
    }

    ctx.restore();
  }

  function hookCanvasDraw() {
    const canvas = document.querySelector('canvas');
    if (!canvas || canvas._rsLocHooked) return;
    canvas._rsLocHooked = true;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const origClearRect = ctx.clearRect.bind(ctx);
    ctx.clearRect = function(x, y, w, h) {
      const res = origClearRect(x, y, w, h);
      const menu = document.getElementById('mainMenu');
      const inMenu = menu && getComputedStyle(menu).display !== 'none';
      if (!inMenu && w > 200 && h > 200) {
        ensureStaticLevel();
        drawCastleLocation(ctx, canvas);
      }
      return res;
    };
  }

  setInterval(hookCanvasDraw, 250);
  hookCanvasDraw();
})();
