(function () {
  try { if (sessionStorage.getItem('almaher_splash')) return; sessionStorage.setItem('almaher_splash', '1'); } catch (e) { return; }
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var css = document.createElement('style');
  css.textContent =
    '#splash{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;cursor:pointer;' +
    'background:radial-gradient(800px 520px at 50% 45%,rgba(248,216,176,.10),transparent),linear-gradient(165deg,#081f1a,#0f3a2f 60%,#14503f);' +
    'transition:opacity .7s ease,visibility .7s}' +
    '#splash.out{opacity:0;visibility:hidden}' +
    '#splash img{width:min(720px,86vw);height:auto;filter:drop-shadow(0 6px 24px rgba(0,0,0,.4));' +
    (reduce ? 'opacity:1' : 'opacity:0;transform:scale(.92);animation:spl-in 1.1s cubic-bezier(.2,.7,.2,1) .15s forwards') + '}' +
    '#splash.out img{' + (reduce ? '' : 'transform:scale(1.06);transition:transform .7s ease') + '}' +
    '#splash .spl-line{position:absolute;bottom:14%;left:50%;width:140px;height:2px;margin-left:-70px;background:linear-gradient(90deg,transparent,#d4a73a,transparent);' +
    (reduce ? 'opacity:.7' : 'opacity:0;animation:spl-line 1.2s ease .6s forwards') + '}' +
    '@keyframes spl-in{to{opacity:1;transform:scale(1)}}' +
    '@keyframes spl-line{0%{opacity:0;transform:scaleX(.2)}100%{opacity:.8;transform:scaleX(1)}}' +
    'html.spl-lock,html.spl-lock body{overflow:hidden}';
  document.head.appendChild(css);
  var d = document.createElement('div');
  d.id = 'splash'; d.setAttribute('role', 'presentation');
  d.innerHTML = '<img src="/assets/logo-full.png" alt="الماهر"><div class="spl-line"></div>';
  document.documentElement.appendChild(d);
  document.documentElement.classList.add('spl-lock');
  var done = false;
  function close() {
    if (done) return; done = true;
    d.classList.add('out');
    document.documentElement.classList.remove('spl-lock');
    setTimeout(function () { d.remove(); }, 800);
  }
  d.addEventListener('click', close);
  document.addEventListener('keydown', close, { once: true });
  setTimeout(close, reduce ? 900 : 2300);
})();
