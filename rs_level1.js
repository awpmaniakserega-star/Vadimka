(function() {
  // Статичная локация 1-го уровня RumaniaSwagger (переливающийся 2D/3D стиль)
  const WORLD_WIDTH = 2800;

  // Статичные позиции чаек на 1-м уровне
  const STATIC_PIGEONS = [
    { x: 680, yOffset: 0 },
    { x: 1320, yOffset: 0 },
    { x: 2050, yOffset: 0 }
  ];

  let initializedForLevel = false;

  function ensureStaticLevel() {
    const s = window.RS_STATE;
    if (!s) return;

    const p = s.player || window.player;
    if (p && typeof p === 'object') {
      if (!initializedForLevel) {
        p.x = typeof p.x === 'number' ? p.x : 180;
        if (typeof p.groundY === 'number') p.y = p.groundY;
        initializedForLevel = true;
      }
      // Границы статичной локации слева и справа
      if (p.x < 60) p.x = 60;
      if (p.x > WORLD_WIDTH - 80) p.x = WORLD_WIDTH - 80;
    }

    // Статичный спавн чаек (если массив пуст — ставим фиксированных чаек на 1-й уровень)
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

  function draw2D3DLocation(ctx, canvas) {
    if (!ctx || !canvas) return;
    const w = canvas.width || window.innerWidth;
    const h = canvas.height || window.innerHeight;
    const groundY = Math.round(h * 0.78);

    const s = window.RS_STATE || {};
    const p = s.player || window.player || { x: 180, groundY };
    p.groundY = groundY;

    // Камера следует за положением героя в статичном мире
    const camX = Math.max(0, Math.min(WORLD_WIDTH - w, (p.x || 180) - w * 0.35));
    window.camX = camX;

    ctx.save();

    // 1. Небо с плавным переливом (2D/3D градиент)
    const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);
    skyGrad.addColorStop(0, '#0f172a');
    skyGrad.addColorStop(0.55, '#1e293b');
    skyGrad.addColorStop(1, '#334155');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, groundY);

    // 2. Дальний 3D-слой (силуэты квартала с параллаксом 0.25)
    const farShift = -(camX * 0.25) % 420;
    for (let bx = farShift - 420; bx < w + 420; bx += 210) {
      const bh = 130 + (Math.abs(Math.round(bx)) % 70);
      ctx.fillStyle = 'rgba(30, 41, 59, 0.72)';
      ctx.fillRect(bx, groundY - bh, 175, bh);
      ctx.fillStyle = 'rgba(255, 204, 0, 0.08)';
      ctx.fillRect(bx + 18, groundY - bh + 20, 24, 32);
      ctx.fillRect(bx + 65, groundY - bh + 20, 24, 32);
      ctx.fillRect(bx + 112, groundY - bh + 20, 24, 32);
    }

    // 3. Средний слой — статичные дома локации (параллакс 0.6)
    const midShift = -(camX * 0.6) % 520;
    for (let hx = midShift - 520; hx < w + 520; hx += 260) {
      const hh = 155;
      const wallGrad = ctx.createLinearGradient(hx, groundY - hh, hx + 210, groundY);
      wallGrad.addColorStop(0, '#273043');
      wallGrad.addColorStop(1, '#181e2c');
      ctx.fillStyle = wallGrad;
      ctx.fillRect(hx, groundY - hh, 210, hh);

      // Крыша с объемом
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.moveTo(hx - 10, groundY - hh);
      ctx.lineTo(hx + 105, groundY - hh - 34);
      ctx.lineTo(hx + 220, groundY - hh);
      ctx.closePath();
      ctx.fill();

      // Окна
      for (let wy = groundY - hh + 24; wy < groundY - 40; wy += 48) {
        for (let wx = hx + 24; wx < hx + 170; wx += 54) {
          ctx.fillStyle = 'rgba(255, 214, 102, 0.22)';
          ctx.fillRect(wx, wy, 26, 26);
          ctx.strokeStyle = 'rgba(255,255,255,0.18)';
          ctx.strokeRect(wx, wy, 26, 26);
        }
      }
    }

    // 4. Сплошная статичная земля (без ям) с объёмной кромкой 2D/3D
    const roadGrad = ctx.createLinearGradient(0, groundY, 0, h);
    roadGrad.addColorStop(0, '#374151');
    roadGrad.addColorStop(0.18, '#1f2937');
    roadGrad.addColorStop(1, '#090d16');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(0, groundY, w, h - groundY);

    // Верхняя кромка дороги / бордюр
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(0, groundY, w, 4);

    // Разметка дороги привязана к camX
    const markOffset = -(camX % 140);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    for (let mx = markOffset - 140; mx < w + 140; mx += 140) {
      ctx.fillRect(mx, groundY + 26, 70, 6);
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
        draw2D3DLocation(ctx, canvas);
      }
      return res;
    };
  }

  setInterval(hookCanvasDraw, 250);
  hookCanvasDraw();
})();
