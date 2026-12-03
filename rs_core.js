(function() {
  const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  const saved = JSON.parse(localStorage.getItem('rs_controls_v1') || '{}');
  window.RS_STATE = window.RS_STATE || {
    level: 1, hp: 20, maxHp: 20, exp: 0, expToNext: 100, facing: 1, atkCd: 0, paused: false,
    controls: { mode: saved.mode || 'auto', pcAttackKey: saved.pcAttackKey || 'Mouse0' },
    input: { left: false, right: false }
  };

  // Скрываем старые элементы управления и старые иконки в левом углу
  function hideLegacyUi() {
    document.querySelectorAll('button, div, span').forEach(el => {
      if (el.id && el.id.startsWith('rs')) return;
      const t = (el.textContent || '').trim().toUpperCase();
      if ((t === 'ПРЫЖОК' || t === 'ДЕЙСТВИЕ' || t === 'АТАКА') && el.children.length === 0) {
        el.style.display = 'none';
        el.style.pointerEvents = 'none';
      }
      // Прячем старые иконки/счетчики в левом верхнем углу вне нашего #rsHud
      const r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
      if (r && r.left < 240 && r.top < 110 && r.width > 0 && r.height > 0 && r.width < 180) {
        if (!el.closest('#rsHud') && (el.tagName === 'IMG' || el.tagName === 'SVG' || el.children.length === 0)) {
          if (t.includes('ИГРОК') || t === '' || t === '▲' || t === '💰' || t === '💵' || t === '❤' || t === '♥') {
            el.style.display = 'none';
          }
        }
      }
    });
  }

  const style = document.createElement('style');
  style.textContent = `
    #bagStats,#bagsPanel,#scoreBox,.bag-counter,[id*="bagStat"],[id*="lootStat"]{display:none!important}
    #rsHud{position:fixed;top:12px;left:12px;z-index:9500;background:rgba(14,17,26,.92);border:2px solid #fc0;border-radius:14px;padding:8px 14px;color:#fff;font-family:sans-serif;min-width:190px;display:none;pointer-events:auto}
    #rsHudTop{display:flex;justify-content:space-between;align-items:center;gap:8px;font-weight:800;font-size:13px;margin-bottom:6px;color:#fc0}
    #rsHudFsBtn{width:28px;height:28px;border-radius:8px;border:1px solid rgba(255,204,0,.6);background:rgba(255,255,255,.1);padding:4px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}
    #rsHudFsBtn img{width:100%;height:100%;object-fit:contain;display:block;pointer-events:none}
    .rs-lbl{display:flex;justify-content:space-between;font-size:11px;font-weight:700;margin:3px 0 2px}
    .rs-bg{width:100%;height:8px;background:rgba(255,255,255,.15);border-radius:6px;overflow:hidden}
    #rsHpFill{height:100%;width:100%;background:linear-gradient(90deg,#ef4444,#22c55e)}
    #rsExpFill{height:100%;width:0%;background:linear-gradient(90deg,#3b82f6,#a855f7)}
    #rsPauseBtn{position:fixed;top:12px;right:12px;z-index:9500;background:rgba(14,17,26,.9);border:2px solid #fc0;border-radius:12px;padding:8px 13px;color:#fc0;font-family:sans-serif;font-weight:800;font-size:13px;cursor:pointer;display:none;align-items:center;gap:6px;box-shadow:0 4px 14px rgba(0,0,0,.45)}
    #rsPauseBtn:active{transform:scale(.96)}
    #rsPauseModal{position:fixed;inset:0;z-index:9990;background:rgba(8,10,16,.82);display:none;align-items:center;justify-content:center;font-family:sans-serif}
    #rsPauseBox{background:#151924;border:2px solid #fc0;border-radius:18px;padding:22px 26px;min-width:260px;max-width:88vw;text-align:center;color:#fff;box-shadow:0 12px 32px rgba(0,0,0,.65)}
    #rsPauseBox h3{margin:0 0 16px;color:#fc0;font-size:20px}
    .rs-pbtn{display:block;width:100%;margin-bottom:10px;padding:11px 16px;border-radius:12px;font-weight:700;font-size:14px;cursor:pointer;border:none}
    .rs-pbtn:last-child{margin-bottom:0}
    #rsResumeBtn{background:#22c55e;color:#0b1118}
    #rsMenuBtn{background:#fc0;color:#111}
    #rsTouch{position:fixed;inset:0;z-index:9400;pointer-events:none;display:none}
    .rs-zl{position:absolute;bottom:20px;left:20px;pointer-events:auto;display:flex;gap:12px}
    .rs-zr{position:absolute;bottom:20px;right:20px;pointer-events:auto;display:flex;gap:14px;align-items:center}
    .rs-btn{width:62px;height:62px;border-radius:50%;background:rgba(20,24,36,.75);border:2px solid rgba(255,255,255,.35);color:#fff;font-size:22px;font-weight:700;display:flex;align-items:center;justify-content:center;user-select:none;touch-action:none}
    .rs-btn:active,.rs-btn.on{background:#fc0;color:#111;transform:scale(.94)}
    .rs-atk{width:72px;height:72px;background:rgba(220,38,38,.8);border-color:#fca5a5;font-size:25px}
    #rsJoy{width:112px;height:112px;border-radius:50%;background:rgba(20,24,36,.6);border:2px solid rgba(255,255,255,.32);position:relative;touch-action:none}
    #rsStick{width:46px;height:46px;border-radius:50%;background:#fc0;border:2px solid #fff;position:absolute;top:31px;left:31px;pointer-events:none}
    #rsSet{margin-top:12px;padding:10px;background:rgba(255,255,255,.06);border:1px solid rgba(255,204,0,.4);border-radius:12px;color:#fff;font-family:sans-serif;text-align:left}
    #rsSet h4{margin:0 0 8px;color:#fc0;font-size:14px}
    .rs-row{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;font-size:13px}
    .rs-sel{background:#181c28;color:#fff;border:1px solid rgba(255,255,255,.3);border-radius:8px;padding:5px 8px}
  `;
  document.head.appendChild(style);

  const hud = document.createElement('div');
  hud.id = 'rsHud';
  hud.innerHTML = '<div id="rsHudTop"><span>RUMANIASWAGGER</span><span id="rsLvl">LVL 1</span><button type="button" id="rsHudFsBtn" title="Экран"><img src="sprites/fullscreen_icon.png" alt="FS"></button></div><div class="rs-lbl"><span>HP</span><span id="rsHpT">20 / 20</span></div><div class="rs-bg"><div id="rsHpFill"></div></div><div class="rs-lbl"><span>EXP</span><span id="rsExpT">0 / 100</span></div><div class="rs-bg"><div id="rsExpFill"></div></div>';
  document.body.appendChild(hud);

  const pauseBtn = document.createElement('button');
  pauseBtn.type = 'button';
  pauseBtn.id = 'rsPauseBtn';
  pauseBtn.innerHTML = '<span>⏸ ПАУЗА</span>';
  document.body.appendChild(pauseBtn);

  const pauseModal = document.createElement('div');
  pauseModal.id = 'rsPauseModal';
  pauseModal.innerHTML = '<div id="rsPauseBox"><h3>⏸ ПАУЗА</h3><button type="button" class="rs-pbtn" id="rsResumeBtn">▶ ПРОДОЛЖИТЬ</button><button type="button" class="rs-pbtn" id="rsMenuBtn">🏠 В ГЛАВНОЕ МЕНЮ</button></div>';
  document.body.appendChild(pauseModal);

  const touch = document.createElement('div');
  touch.id = 'rsTouch';
  touch.innerHTML = '<div class="rs-zl" id="rsZl"></div><div class="rs-zr"><div class="rs-btn" id="rsJmp">▲</div><div class="rs-btn rs-atk" id="rsAtk">⚔️</div></div>';
  document.body.appendChild(touch);

  // Позиционируем кнопку ПАУЗА рядом со счётчиком очков в правом верхнем углу
  function positionPauseButton() {
    const scoreCandidate = Array.from(document.querySelectorAll('div, span, button')).find(el => {
      if (el.id && el.id.startsWith('rs')) return false;
      const t = (el.textContent || '').trim();
      if (!t.includes('Очки') && !t.includes('Заряды')) return false;
      const r = el.getBoundingClientRect();
      return r.width > 40 && r.top < 110 && r.left > window.innerWidth * 0.45;
    });
    if (scoreCandidate) {
      const r = scoreCandidate.getBoundingClientRect();
      pauseBtn.style.top = Math.max(8, Math.round(r.top)) + 'px';
      pauseBtn.style.right = Math.max(10, Math.round(window.innerWidth - r.left + 10)) + 'px';
      pauseBtn.style.left = 'auto';
    } else {
      pauseBtn.style.top = '12px';
      pauseBtn.style.right = '14px';
      pauseBtn.style.left = 'auto';
    }
  }

  function setPaused(val) {
    window.RS_STATE.paused = val;
    pauseModal.style.display = val ? 'flex' : 'none';
    if (typeof window.isPaused !== 'undefined') window.isPaused = val;
    if (typeof window.gamePaused !== 'undefined') window.gamePaused = val;
  }

  function goToMainMenu() {
    setPaused(false);
    if (typeof window.showMainMenu === 'function') {
      window.showMainMenu();
    } else if (typeof window.backToMenu === 'function') {
      window.backToMenu();
    } else {
      const menu = document.getElementById('mainMenu');
      if (menu) {
        menu.style.display = 'flex';
        menu.classList.remove('hidden');
      }
      if (typeof window.gameRunning !== 'undefined') window.gameRunning = false;
    }
  }

  pauseBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setPaused(!window.RS_STATE.paused);
  });
  document.getElementById('rsResumeBtn').addEventListener('click', () => setPaused(false));
  document.getElementById('rsMenuBtn').addEventListener('click', goToMainMenu);

  document.getElementById('rsHudFsBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    if (typeof window.toggleGameFullscreen === 'function') {
      window.toggleGameFullscreen(e);
    } else if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  });

  window.rsUpdateHud = function() {
    const s = window.RS_STATE;
    const lvl = document.getElementById('rsLvl');
    const hpT = document.getElementById('rsHpT');
    const hpF = document.getElementById('rsHpFill');
    const expT = document.getElementById('rsExpT');
    const expF = document.getElementById('rsExpFill');
    if (lvl) lvl.textContent = 'LVL ' + s.level;
    if (hpT) hpT.textContent = Math.max(0, Math.ceil(s.hp)) + ' / ' + s.maxHp;
    if (hpF) hpF.style.width = Math.max(0, Math.min(100, s.hp / s.maxHp * 100)) + '%';
    if (expT) expT.textContent = s.exp + ' / ' + s.expToNext;
    if (expF) expF.style.width = Math.max(0, Math.min(100, s.exp / s.expToNext * 100)) + '%';
  };

  window.rsAddExp = function(xp) {
    const s = window.RS_STATE;
    s.exp += xp;
    while (s.exp >= s.expToNext) {
      s.exp -= s.expToNext; s.level++; s.maxHp += 5; s.hp = s.maxHp;
      s.expToNext = Math.round(s.expToNext * 1.35);
    }
    window.rsUpdateHud();
  };

  function jump() {
    if (window.RS_STATE.paused) return;
    if (typeof window.jump === 'function') window.jump();
    else if (typeof window.doJump === 'function') window.doJump();
    else window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ' }));
  }

  function attack() {
    if (window.RS_STATE.paused) return;
    const s = window.RS_STATE;
    if (s.atkCd > 0) return;
    s.atkCd = 18;
    if (typeof window.throwMoney === 'function') window.throwMoney();
    else if (typeof window.playerAttack === 'function') window.playerAttack();
    else if (window.hero3dAnimEngine && window.hero3dAnimEngine.triggerThrow) window.hero3dAnimEngine.triggerThrow();
  }

  function renderTouch() {
    const zl = document.getElementById('rsZl');
    const mode = window.RS_STATE.controls.mode;
    zl.innerHTML = '';
    if (mode === 'arrows') {
      zl.innerHTML = '<div class="rs-btn" id="rsL">◀</div><div class="rs-btn" id="rsR">▶</div>';
      [['rsL', 'left'], ['rsR', 'right']].forEach(([id, k]) => {
        const b = document.getElementById(id);
        const on = e => { e.preventDefault(); window.RS_STATE.input[k] = true; b.classList.add('on'); };
        const off = e => { e.preventDefault(); window.RS_STATE.input[k] = false; b.classList.remove('on'); };
        b.addEventListener('touchstart', on, { passive: false }); b.addEventListener('touchend', off);
        b.addEventListener('mousedown', on); b.addEventListener('mouseup', off);
      });
    } else {
      zl.innerHTML = '<div id="rsJoy"><div id="rsStick"></div></div>';
      const joy = document.getElementById('rsJoy'), st = document.getElementById('rsStick');
      let tid = null;
      const move = (cx, cy) => {
        const r = joy.getBoundingClientRect();
        let dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
        const m = r.width * 0.36, d = Math.hypot(dx, dy);
        if (d > m) { dx = dx / d * m; dy = dy / d * m; }
        st.style.transform = `translate(${dx}px,${dy}px)`;
        window.RS_STATE.input.left = dx < -12;
        window.RS_STATE.input.right = dx > 12;
        if (dy < -28) jump();
      };
      const end = () => { tid = null; st.style.transform = 'translate(0,0)'; window.RS_STATE.input.left = window.RS_STATE.input.right = false; };
      joy.addEventListener('touchstart', e => { e.preventDefault(); tid = e.changedTouches[0].identifier; move(e.changedTouches[0].clientX, e.changedTouches[0].clientY); }, { passive: false });
      joy.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === tid) move(t.clientX, t.clientY); }, { passive: false });
      joy.addEventListener('touchend', e => { for (const t of e.changedTouches) if (t.identifier === tid) end(); });
    }
  }

  function injectSettings() {
    const sm = document.getElementById('settingsModal') || Array.from(document.querySelectorAll('div')).find(d => d.id && d.id.toLowerCase().includes('setting') && d.querySelectorAll('button,input').length > 0);
    if (!sm || document.getElementById('rsSet')) return;
    const box = document.createElement('div');
    box.id = 'rsSet';
    box.innerHTML = '<h4>🎮 Управление (RumaniaSwagger)</h4><div class="rs-row"><span>Режим:</span><select id="rsM" class="rs-sel"><option value="auto">Авто</option><option value="pc">ПК (WASD)</option><option value="joystick">Телефон: Джойстик</option><option value="arrows">Телефон: Стрелочки</option></select></div><div class="rs-row"><span>Атака (ПК):</span><select id="rsK" class="rs-sel"><option value="Mouse0">ЛКМ (Мышь)</option><option value="KeyF">Клавиша F</option><option value="KeyE">Клавиша E</option><option value="KeyJ">Клавиша J</option><option value="Enter">Enter</option></select></div>';
    (sm.querySelector('.modal-content,.settings-box,div') || sm).appendChild(box);
    const m = document.getElementById('rsM'), k = document.getElementById('rsK');
    m.value = window.RS_STATE.controls.mode; k.value = window.RS_STATE.controls.pcAttackKey;
    m.onchange = () => { window.RS_STATE.controls.mode = m.value; localStorage.setItem('rs_controls_v1', JSON.stringify(window.RS_STATE.controls)); renderTouch(); };
    k.onchange = () => { window.RS_STATE.controls.pcAttackKey = k.value; localStorage.setItem('rs_controls_v1', JSON.stringify(window.RS_STATE.controls)); };
  }

  window.addEventListener('keydown', e => {
    if (e.code === 'Escape') setPaused(!window.RS_STATE.paused);
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') window.RS_STATE.input.left = true;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') window.RS_STATE.input.right = true;
    if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') jump();
    if (e.code === window.RS_STATE.controls.pcAttackKey) attack();
  });
  window.addEventListener('keyup', e => {
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') window.RS_STATE.input.left = false;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') window.RS_STATE.input.right = false;
  });
  window.addEventListener('mousedown', e => {
    if (e.button === 0 && window.RS_STATE.controls.pcAttackKey === 'Mouse0' && e.target.tagName === 'CANVAS') attack();
  });

  document.getElementById('rsJmp').addEventListener('touchstart', e => { e.preventDefault(); jump(); }, { passive: false });
  document.getElementById('rsJmp').addEventListener('mousedown', jump);
  document.getElementById('rsAtk').addEventListener('touchstart', e => { e.preventDefault(); attack(); }, { passive: false });
  document.getElementById('rsAtk').addEventListener('mousedown', attack);

  renderTouch();
  window.rsUpdateHud();
  hideLegacyUi();
  setInterval(injectSettings, 700);

  function loop() {
    const s = window.RS_STATE;
    if (s.atkCd > 0) s.atkCd--;
    hideLegacyUi();
    positionPauseButton();

    if (!s.paused) {
      if (Array.isArray(s.pits)) s.pits.length = 0;
      if (Array.isArray(s.enemies)) {
        for (let i = s.enemies.length - 1; i >= 0; i--) {
          const en = s.enemies[i];
          const k = String(en.type || en.kind || en.name || '').toLowerCase();
          if (k && !k.includes('pigeon') && !k.includes('seagull') && !k.includes('bird')) s.enemies.splice(i, 1);
        }
      }
      const p = s.player || window.player;
      if (p && typeof p === 'object') {
        if (s.input.left) { p.vx = -5.2; p.x = (p.x || 0) - 5.2; p.facing = -1; s.facing = -1; }
        else if (s.input.right) { p.vx = 5.2; p.x = (p.x || 0) + 5.2; p.facing = 1; s.facing = 1; }
        else { p.vx = 0; }
      }
    }

    const menu = document.getElementById('mainMenu');
    const inMenu = menu && getComputedStyle(menu).display !== 'none';
    const mode = s.controls.mode;
    const showT = (mode === 'joystick' || mode === 'arrows') || (mode === 'auto' && isTouch);
    hud.style.display = inMenu ? 'none' : 'block';
    pauseBtn.style.display = inMenu ? 'none' : 'inline-flex';
    touch.style.display = (showT && !inMenu && !s.paused) ? 'block' : 'none';
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
