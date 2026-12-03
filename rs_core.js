(function() {
  const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  const saved = JSON.parse(localStorage.getItem('rs_controls_v1') || '{}');
  window.RS_STATE = window.RS_STATE || {
    level: 1, hp: 20, maxHp: 20, exp: 0, expToNext: 100,
    facing: 1, atkCd: 0, paused: false, muted: false,
    controls: { mode: saved.mode || 'auto', pcAttackKey: saved.pcAttackKey || 'Mouse0' },
    input: { left: false, right: false }
  };

  // Глобальный контроль Web Audio API для полного выключения/включения звука
  const audioContexts = [];
  const OrigAudioCtx = window.AudioContext || window.webkitAudioContext;
  if (OrigAudioCtx && !OrigAudioCtx._rsPatched) {
    function PatchedAudioCtx(...args) {
      const ctx = new OrigAudioCtx(...args);
      audioContexts.push(ctx);
      if (window.RS_STATE.muted && typeof ctx.suspend === 'function') {
        ctx.suspend().catch(() => {});
      }
      return ctx;
    }
    PatchedAudioCtx.prototype = OrigAudioCtx.prototype;
    Object.setPrototypeOf(PatchedAudioCtx, OrigAudioCtx);
    PatchedAudioCtx._rsPatched = true;
    window.AudioContext = PatchedAudioCtx;
    if (window.webkitAudioContext) window.webkitAudioContext = PatchedAudioCtx;
  }

  // Заморозка requestAnimationFrame во время паузы (кроме самого цикла интерфейса паузы)
  const origRAF = window.requestAnimationFrame.bind(window);
  const queuedDuringPause = [];
  let rafPatched = false;

  function patchRAF() {
    if (rafPatched) return;
    rafPatched = true;
    window.requestAnimationFrame = function(cb) {
      if (window.RS_STATE && window.RS_STATE.paused && !cb._rsAllowInPause) {
        queuedDuringPause.push(cb);
        return 0;
      }
      return origRAF(cb);
    };
  }

  function flushPausedRAF() {
    while (queuedDuringPause.length > 0) {
      const fn = queuedDuringPause.shift();
      origRAF(fn);
    }
  }

  patchRAF();

  const style = document.createElement('style');
  style.textContent = `
    #bagStats,#bagsPanel,#scoreBox,.bag-counter,[id*="bagStat"],[id*="lootStat"],#brandsDisplay{display:none!important}
    #rsHud{position:fixed;top:12px;left:12px;z-index:9500;background:rgba(14,17,26,.92);border:2px solid #fc0;border-radius:14px;padding:8px 14px;color:#fff;font-family:sans-serif;min-width:190px;display:none;pointer-events:auto}
    #rsHudTop{display:flex;justify-content:space-between;align-items:center;gap:8px;font-weight:800;font-size:13px;margin-bottom:6px;color:#fc0}
    #rsHudFsBtn{width:28px;height:28px;border-radius:8px;border:1px solid rgba(255,204,0,.6);background:rgba(255,255,255,.1);padding:4px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}
    #rsHudFsBtn img{width:100%;height:100%;object-fit:contain;display:block;pointer-events:none}
    .rs-lbl{display:flex;justify-content:space-between;font-size:11px;font-weight:700;margin:3px 0 2px}
    .rs-bg{width:100%;height:8px;background:rgba(255,255,255,.15);border-radius:6px;overflow:hidden}
    #rsHpFill{height:100%;width:100%;background:linear-gradient(90deg,#ef4444,#22c55e)}
    #rsExpFill{height:100%;width:0%;background:linear-gradient(90deg,#3b82f6,#a855f7)}
    #rsPauseBtn{position:fixed;top:12px;right:14px;z-index:9600;background:rgba(14,17,26,.92);border:2px solid #fc0;border-radius:12px;padding:9px 14px;color:#fc0;font-family:sans-serif;font-weight:800;font-size:13px;cursor:pointer;display:none;align-items:center;gap:6px;box-shadow:0 4px 16px rgba(0,0,0,.5)}
    #rsPauseModal{position:fixed;inset:0;z-index:9990;background:rgba(8,10,16,.84);display:none;align-items:center;justify-content:center;font-family:sans-serif}
    #rsPauseBox{background:#151924;border:2px solid #fc0;border-radius:18px;padding:22px 24px;min-width:265px;max-width:88vw;text-align:center;color:#fff;box-shadow:0 12px 32px rgba(0,0,0,.7)}
    #rsPauseBox h3{margin:0 0 16px;color:#fc0;font-size:20px}
    .rs-pbtn{display:block;width:100%;margin-bottom:10px;padding:12px 16px;border-radius:12px;font-weight:800;font-size:14px;cursor:pointer;border:none}
    .rs-pbtn:last-child{margin-bottom:0}
    #rsResumeBtn{background:#22c55e;color:#0b1118}
    #rsSoundBtn{background:#334155;color:#fff;border:1px solid rgba(255,255,255,.25)}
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
  pauseBtn.textContent = '⏸ ПАУЗА';
  document.body.appendChild(pauseBtn);

  const pauseModal = document.createElement('div');
  pauseModal.id = 'rsPauseModal';
  pauseModal.innerHTML = '<div id="rsPauseBox"><h3>⏸ ПАУЗА</h3><button type="button" class="rs-pbtn" id="rsResumeBtn">▶ ПРОДОЛЖИТЬ</button><button type="button" class="rs-pbtn" id="rsSoundBtn">🔊 ЗВУК: ВКЛ</button><button type="button" class="rs-pbtn" id="rsMenuBtn">🏠 ГЛАВНОЕ МЕНЮ</button></div>';
  document.body.appendChild(pauseModal);

  const touch = document.createElement('div');
  touch.id = 'rsTouch';
  touch.innerHTML = '<div class="rs-zl" id="rsZl"></div><div class="rs-zr"><div class="rs-btn" id="rsJmp">▲</div><div class="rs-btn rs-atk" id="rsAtk">⚔️</div></div>';
  document.body.appendChild(touch);

  function syncMuteState(muted) {
    window.RS_STATE.muted = muted;
    document.querySelectorAll('audio, video').forEach(media => {
      media.muted = muted;
      if (muted) {
        try { media.pause(); } catch (_) {}
      }
    });
    audioContexts.forEach(ctx => {
      if (!ctx) return;
      if (muted && typeof ctx.suspend === 'function') ctx.suspend().catch(() => {});
      else if (!muted && typeof ctx.resume === 'function') ctx.resume().catch(() => {});
    });
    if (typeof window.isMuted !== 'undefined') window.isMuted = muted;
    if (typeof window.soundMuted !== 'undefined') window.soundMuted = muted;
    if (typeof window.audioMuted !== 'undefined') window.audioMuted = muted;
    const soundBtn = document.getElementById('rsSoundBtn');
    if (soundBtn) soundBtn.textContent = muted ? '🔇 ЗВУК: ВЫКЛ' : '🔊 ЗВУК: ВКЛ';
  }

  function setPaused(val) {
    window.RS_STATE.paused = val;
    pauseModal.style.display = val ? 'flex' : 'none';
    if (typeof window.isPaused !== 'undefined') window.isPaused = val;
    if (typeof window.gamePaused !== 'undefined') window.gamePaused = val;
    if (!val) flushPausedRAF();
  }

  function goToMainMenu() {
    setPaused(false);
    const menu = document.getElementById('mainMenu');
    if (menu) {
      menu.style.display = 'flex';
      menu.classList.remove('hidden');
    }
    if (typeof window.gameRunning !== 'undefined') window.gameRunning = false;
  }

  pauseBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setPaused(!window.RS_STATE.paused);
  });
  document.getElementById('rsResumeBtn').addEventListener('click', () => setPaused(false));
  document.getElementById('rsSoundBtn').addEventListener('click', () => syncMuteState(!window.RS_STATE.muted));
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
  setInterval(injectSettings, 700);

  function loop() {
    const s = window.RS_STATE;
    if (!s.paused && s.atkCd > 0) s.atkCd--;
    const menu = document.getElementById('mainMenu');
    const inMenu = menu && getComputedStyle(menu).display !== 'none';
    const mode = s.controls.mode;
    const showT = (mode === 'joystick' || mode === 'arrows') || (mode === 'auto' && isTouch);
    hud.style.display = inMenu ? 'none' : 'block';
    pauseBtn.style.display = inMenu ? 'none' : 'inline-flex';
    touch.style.display = (showT && !inMenu && !s.paused) ? 'block' : 'none';
    origRAF(loop);
  }
  loop._rsAllowInPause = true;
  origRAF(loop);
})();
