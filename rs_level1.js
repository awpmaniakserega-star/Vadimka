(function() {
  const gifUrl = 'sprites/Castle_location.gif?v=' + Date.now();

  const style = document.createElement('style');
  style.id = 'rsCastleBgOverride';
  style.textContent = `
    #rsCastleBgLayer {
      position: fixed;
      inset: 0;
      z-index: 2;
      pointer-events: none;
      display: none;
      background-color: #0b0e14;
      background-image: url("${gifUrl}");
      background-size: cover;
      background-position: center bottom;
      background-repeat: no-repeat;
    }
    body.rs-in-game canvas {
      position: relative;
      z-index: 3;
      background: transparent !important;
    }
    #heroTauntBtn, #tauntBtn, [id*="taunt"], [class*="taunt"] {
      display: none !important;
      pointer-events: none !important;
    }
  `;
  document.head.appendChild(style);

  const bgLayer = document.createElement('div');
  bgLayer.id = 'rsCastleBgLayer';
  document.body.appendChild(bgLayer);

  // Перехватываем заливку фона на canvas, чтобы старый фон не перекрывал Castle_location.gif
  function patchCanvasBackground() {
    const canvas = document.querySelector('canvas');
    if (!canvas || canvas._rsGifBgPatched) return;
    canvas._rsGifBgPatched = true;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const origFillRect = ctx.fillRect.bind(ctx);
    ctx.fillRect = function(x, y, w, h) {
      const menu = document.getElementById('mainMenu');
      const inMenu = menu && getComputedStyle(menu).display !== 'none';
      const cw = canvas.width || window.innerWidth;
      const ch = canvas.height || window.innerHeight;
      if (!inMenu && x <= 2 && y <= 2 && w >= cw * 0.9 && h >= ch * 0.9) {
        return; // пропускаем полноэкранную заливку старого фона, чтобы светился Castle_location.gif
      }
      return origFillRect(x, y, w, h);
    };
  }

  function hideTaunts() {
    document.querySelectorAll('button, div, span').forEach(el => {
      if (el.id && el.id.startsWith('rs')) return;
      const t = (el.textContent || '').trim().toUpperCase();
      if (t === 'НАСМЕШКА' || t.includes('НАСМЕШКА')) {
        el.style.display = 'none';
        el.style.pointerEvents = 'none';
      }
    });
  }

  function tick() {
    patchCanvasBackground();
    const menu = document.getElementById('mainMenu');
    const inMenu = menu && getComputedStyle(menu).display !== 'none';
    bgLayer.style.display = inMenu ? 'none' : 'block';
    document.body.classList.toggle('rs-in-game', !inMenu);
    hideTaunts();
    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
})();
