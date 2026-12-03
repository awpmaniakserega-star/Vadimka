(function() {
  const gifUrl = 'sprites/Castle_location.gif?v=' + Date.now();

  const layer = document.createElement('div');
  layer.id = 'rsCastleBgLayer';
  layer.style.cssText = [
    'position:fixed',
    'inset:0',
    'z-index:2',
    'pointer-events:none',
    'display:none',
    'background-color:#0b0e14',
    'background-image:url("' + gifUrl + '")',
    'background-size:cover',
    'background-position:center bottom',
    'background-repeat:no-repeat'
  ].join(';');
  document.body.insertBefore(layer, document.body.firstChild);

  function tick() {
    const menu = document.getElementById('mainMenu');
    const inMenu = menu && getComputedStyle(menu).display !== 'none';
    layer.style.display = inMenu ? 'none' : 'block';
    document.body.classList.toggle('rs-in-game', !inMenu);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
