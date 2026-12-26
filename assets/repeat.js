/* وضع «التكرار خلف الشيخ» — طبقة تصميم فقط (نسخة معاينة).
   مفيش أي تغيير في السلوك أو الخطوات: نفس صفحة السورة ونفس الأزرار.
   اللي بتعمله: وقت التشغيل تختفي كل الآيات إلا الآية اللي الشيخ واقف عليها، وتظهر بشكل كبير ومريح للطفل،
   وأزرار الصفحة وشريط التشغيل بياخدوا شكل أنسب للصغار.
   لإزالته: امسح الملف وامسح سطر <script src="/assets/repeat.js"> من surah.html. */
(function () {
  if (!/\/surah(\.html)?$/.test(location.pathname)) return;
  var box = document.getElementById('ayahs');
  var bar = document.getElementById('playerbar');
  if (!box || !bar) return;

  var css = document.createElement('style');
  css.textContent = [
    /* ---------- stage while playing ---------- */
    'body.rp-focus{background:#F1E4CE}',
    'body.rp-focus #ayahs{position:relative;max-width:760px;margin:0 auto;padding:6px 14px 10px;min-height:0}'
    ,'body.rp-focus #finishbar{margin:14px auto 30px!important}'
    ,'body.rp-focus #sname,body.rp-focus #smeta,body.rp-focus #top .center>.row,body.rp-focus #lawhpanel,body.rp-focus #gnextbar,body.rp-focus #basmala{display:none!important}',
    'body.rp-focus #ayahs .ayah{display:none}',
    'body.rp-focus #ayahs .ayah.playing{display:block;width:100%;max-width:720px;margin:0 auto;animation:rpIn .42s cubic-bezier(.2,.9,.3,1.2)}',
    '@keyframes rpIn{from{opacity:0;transform:translateY(14px) scale(.97)}to{opacity:1;transform:none}}',

    'body.rp-focus #ayahs .ayah.playing{position:relative;background:linear-gradient(180deg,#FFFDF7,#FBF1DC);border:3px solid #D4A73A;border-radius:28px;padding:34px 26px 20px;box-shadow:0 18px 44px rgba(15,58,47,.20),0 2px 0 #E9D6A8 inset}',
    'body.rp-focus #ayahs .ayah.playing::before{content:"";position:absolute;top:-20px;inset-inline-start:50%;transform:translateX(50%);width:40px;height:40px;border-radius:50%;background:#0F3A2F url(/assets/emblem-light.png) center no-repeat;background-size:auto 62%;box-shadow:0 4px 12px rgba(15,58,47,.3)}',
    'body.rp-focus #ayahs .ayah.playing .atext{font-size:2.5rem;line-height:2.25;color:#0F3A2F;display:block;text-align:center}',
    'body.rp-focus #ayahs .ayah.playing .anum{display:block;width:38px;height:38px;line-height:38px;margin:16px auto 0;border-radius:999px;background:#E7F0E6;color:#0F3A2F;font-size:.9rem;font-weight:800;font-family:Tajawal,sans-serif;text-align:center}',
    'body.rp-focus #ayahs .ayah.playing .veil{display:none}',
    'body.rp-focus #ayahs .ayah.playing .atools{justify-content:center;gap:6px;margin:12px auto 2px;flex-wrap:wrap;max-width:100%}',
    'body.rp-focus #ayahs .ayah.playing .atools>*{padding:5px 11px;font-size:.74rem;line-height:1.6;border-radius:999px;min-height:0}',

    /* now-playing ribbon */
    '.rp-now{position:sticky;top:8px;z-index:5;display:none;align-items:center;gap:10px;max-width:720px;margin:6px auto 10px;padding:9px 14px;border-radius:999px;background:#0F3A2F;color:#F8F3E2;font-family:Tajawal,sans-serif;box-shadow:0 6px 16px rgba(15,58,47,.22)}',
    'body.rp-focus .rp-now{display:flex}',
    '.rp-now .lab{font-size:.78rem;font-weight:800;color:#D4A73A;white-space:nowrap}',
    '.rp-now .bar{flex:1;height:6px;border-radius:99px;background:rgba(248,243,226,.18);overflow:hidden}',
    '.rp-now .bar i{display:block;height:100%;background:#D4A73A;border-radius:99px;transition:width .35s}',
    '.rp-now .num{font-size:.78rem;font-weight:800;white-space:nowrap}',

    /* equalizer pulse next to the verse */
    '.rp-wave{display:none;align-items:flex-end;gap:4px;height:22px;justify-content:center;margin:2px auto 10px}',
    'body.rp-focus .rp-wave{display:flex}',
    '.rp-wave i{width:4px;border-radius:2px;background:#A4663F;height:7px;animation:rpEq 900ms ease-in-out infinite}',
    '.rp-wave i:nth-child(2){animation-delay:.12s}.rp-wave i:nth-child(3){animation-delay:.24s}.rp-wave i:nth-child(4){animation-delay:.36s}.rp-wave i:nth-child(5){animation-delay:.48s}',
    '@keyframes rpEq{0%,100%{height:7px}50%{height:22px}}',

    /* ---------- friendlier controls (look only) ---------- */
    '#playerbar{border-radius:20px 20px 0 0;box-shadow:0 -8px 24px rgba(15,58,47,.14)}',
    '#playerbar .btn,#playerbar button{border-radius:999px;font-weight:800}',
    '#playseg{border-radius:999px;padding:12px 22px;font-size:1rem;box-shadow:0 6px 14px rgba(212,167,58,.32)}',
    '#repeat{border-radius:999px}',
    '#ayahs .atools button{border-radius:999px;padding:7px 13px;font-weight:700}',
    '#ayahs .atools button[data-act="play"]{background:#E7F0E6;border-color:#9CC0A4;color:#0F3A2F}',
    '#ayahs .atools button[data-act="mem"]{background:#FBF1DC;border-color:#E3CFAB;color:#7B5333}',
    '#ayahs .atools button[data-act="mem"].on{background:#0F3A2F;border-color:#0F3A2F;color:#F8F3E2}',
    '#ayahs .atools button[data-act="dif"]{background:#F7E7DF;border-color:#E2B9A6;color:#8A4B2E}',
    '#ayahs .atools .rc-btn{border-radius:999px;padding:7px 13px;font-weight:700;background:#EFE6D4;border-color:#D9C7A4;color:#5A4A35}',

    '@media(max-width:430px){body.rp-focus #ayahs{padding:4px 12px 10px}body.rp-focus #ayahs .ayah.playing{padding:24px 12px 12px;border-radius:24px}body.rp-focus #ayahs .ayah.playing .atext{font-size:1.5rem;line-height:1.95}body.rp-focus #ayahs .ayah.playing .anum{width:32px;height:32px;line-height:32px;margin:10px auto 0;font-size:.8rem}body.rp-focus #ayahs .ayah.playing .atools{margin-top:10px;gap:5px}body.rp-focus #ayahs .ayah.playing .atools>*{padding:4px 9px;font-size:.7rem}}'
  ].join('');
  document.head.appendChild(css);

  /* ribbon + wave above the verses */
  var ribbon = document.createElement('div');
  ribbon.className = 'rp-now';
  ribbon.innerHTML = '<span class="lab">اسمع وكرّر</span><span class="bar"><i style="width:0%"></i></span><span class="num"></span>';
  var wave = document.createElement('div');
  wave.className = 'rp-wave';
  wave.innerHTML = '<i></i><i></i><i></i><i></i><i></i>';
  box.parentNode.insertBefore(ribbon, box);
  box.parentNode.insertBefore(wave, box);

  var barFill = ribbon.querySelector('.bar i');
  var barNum = ribbon.querySelector('.num');

  var total = 0;
  function rangeTotal() {
    var P = new URLSearchParams(location.search);
    var from = Math.max(1, +(P.get('from') || 1));
    var to = +(P.get('to') || 0);
    if (to > 0) return { from: from, to: to };
    return null;
  }

  function sync() {
    addDlAll();
    var playing = box.querySelector('.ayah.playing');
    document.body.classList.toggle('rp-focus', !!playing);
    if (!playing) return;
    var all = box.querySelectorAll('.ayah');
    var i = Array.prototype.indexOf.call(all, playing) + 1;
    total = all.length;
    var n = playing.dataset.ayah;
    barNum.textContent = 'الآية ' + (AL.toAr ? AL.toAr(n) : n) + ' من ' + (AL.toAr ? AL.toAr(total) : total);
    barFill.style.width = Math.round((i / total) * 100) + '%';
  }

  var obs = new MutationObserver(sync);
  obs.observe(box, { subtree: true, attributes: true, attributeFilter: ['class'], childList: true });
  sync();

  /* ================= ٢) زخرفة الآية + مكافأة إتمام اللوح ================= */
  var LAWH_ID = +(new URLSearchParams(location.search).get('lawh') || 0);

  /* --- زخرفة حول كارت الآية --- */
  var CORNER = '<svg class="rp-corner" viewBox="0 0 44 44" aria-hidden="true">'
    + '<path d="M6 38V18C6 10 10 6 18 6h20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>'
    + '<path d="M12 32c0-10 6-16 16-16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>'
    + '<circle cx="26" cy="18" r="2" fill="currentColor"/></svg>';
  var LANTERN = '<svg class="rp-side s1" viewBox="0 0 40 62" aria-hidden="true">'
    + '<path d="M20 3v7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
    + '<path d="M12 16c0-4.4 3.6-8 8-8s8 3.6 8 8" fill="none" stroke="currentColor" stroke-width="2"/>'
    + '<path d="M10 17h20l2 21a7 7 0 0 1-7 7.6H15A7 7 0 0 1 8 38z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'
    + '<path d="M15 50h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
    + '<path d="M20 24v13" stroke="currentColor" stroke-width="1.6" opacity=".5"/></svg>';
  var BOOK = '<svg class="rp-side s2" viewBox="0 0 54 42" aria-hidden="true">'
    + '<path d="M27 11C22.6 7.6 17 6 11 6v25c6 0 11.6 1.6 16 5 4.4-3.4 10-5 16-5V6c-6 0-11.6 1.6-16 5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'
    + '<path d="M27 11v25" stroke="currentColor" stroke-width="2"/></svg>';

  function decorate(el) {
    if (!el || el.querySelector('.rp-orn')) return;
    var o = document.createElement('span');
    o.className = 'rp-orn';
    o.setAttribute('aria-hidden', 'true');
    o.innerHTML = CORNER.replace('class="rp-corner"', 'class="rp-corner c1"')
      + CORNER.replace('class="rp-corner"', 'class="rp-corner c2"')
      + LANTERN + BOOK;
    el.appendChild(o);
  }
  function clearDeco() { box.querySelectorAll('.rp-orn').forEach(function (n) { n.remove(); }); }

  var deco = document.createElement('style');
  deco.textContent = [
    'body.rp-focus{background:#F3E6D0;background-image:radial-gradient(rgba(164,102,63,.11) 1.5px,transparent 1.6px);background-size:22px 22px}',
    'body.rp-focus #ayahs .ayah.playing::after{content:"";position:absolute;inset:9px;border:1.5px solid rgba(201,162,74,.5);border-radius:20px;pointer-events:none}',
    '.ayah.playing .rp-orn{position:absolute;inset:0;pointer-events:none}',
    '.rp-corner{position:absolute;width:30px;height:30px;color:#C9A24A;opacity:.95}',
    '.rp-corner.c1{top:14px;inset-inline-start:14px}',
    '.rp-corner.c2{top:14px;inset-inline-end:14px;transform:scaleX(-1)}',
    '',
    '',
    '.rp-side{position:absolute;top:50%;width:34px;height:48px;color:#A4663F;opacity:.5;transform:translateY(-50%)}',
    '.rp-side.s1{inset-inline-end:-52px}',
    '.rp-side.s2{inset-inline-start:-52px;width:40px;height:32px}',
    '@media(max-width:900px){.rp-side{display:none}}',

    /* --- كارت المكافأة --- */
    '.rp-cel{position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(8,31,26,.55);backdrop-filter:blur(3px);animation:rpFade .25s ease}',
    '@keyframes rpFade{from{opacity:0}to{opacity:1}}',
    '.rp-cel-card{position:relative;width:100%;max-width:460px;max-height:92vh;overflow:auto;background:linear-gradient(180deg,#FFFDF7,#FBF1DC);border:3px solid #D4A73A;border-radius:26px;padding:30px 22px 20px;text-align:center;box-shadow:0 26px 60px rgba(8,31,26,.35);animation:rpPop .45s cubic-bezier(.2,.9,.3,1.2)}',
    '@keyframes rpPop{from{opacity:0;transform:translateY(18px) scale(.94)}to{opacity:1;transform:none}}',
    '.rp-cel-card::before{content:"";position:absolute;inset:9px;border:1.5px solid rgba(201,162,74,.55);border-radius:18px;pointer-events:none}',
    '.rp-cel-dome{width:64px;height:64px;margin:0 auto 8px;display:block;color:#0F3A2F}',
    '.rp-cel-kicker{margin:0;font-family:Amiri,serif;font-size:1.05rem;color:#A4663F;letter-spacing:.02em}',
    '.rp-cel-title{margin:2px 0 0;font-family:Amiri,serif;font-size:1.9rem;line-height:1.5;color:#0F3A2F}',
    '.rp-cel-rule{display:flex;align-items:center;justify-content:center;gap:8px;margin:12px auto 10px;max-width:250px;color:#C9A24A}',
    '.rp-cel-rule i{flex:1;height:1.5px;background:linear-gradient(90deg,transparent,#D9C7A4)}',
    '.rp-cel-rule i:last-child{background:linear-gradient(90deg,#D9C7A4,transparent)}',
    '.rp-cel-rule b{width:8px;height:8px;background:#C9A24A;transform:rotate(45deg);border-radius:2px}',
    '.rp-cel-meta{margin:0;font-family:Tajawal,sans-serif;font-size:1rem;font-weight:800;color:#0F3A2F}',
    '.rp-cel-name{margin:8px 0 0;font-family:Amiri,serif;font-size:1.25rem;color:#7B5333}',
    '.rp-cel-date{margin:4px 0 0;font-family:Tajawal,sans-serif;font-size:.82rem;color:#8A7358}',
    '.rp-cel-note{margin:10px 0 0;font-family:Tajawal,sans-serif;font-size:.9rem;color:#7B5333;font-weight:700}',
    '.rp-cel-btns{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:16px}',
    '.rp-cel-btn{font-family:Tajawal,sans-serif;font-weight:800;font-size:.95rem;padding:11px 20px;border-radius:999px;text-decoration:none;border:2px solid transparent;cursor:pointer}',
    '.rp-cel-btn.gold{background:#D4A73A;color:#231a08;box-shadow:0 6px 14px rgba(212,167,58,.35)}',
    '.rp-cel-btn.ghost{background:#FFFDF7;border-color:#D9C7A4;color:#5A4A35}',
    '.rp-cel-close{margin-top:10px;background:none;border:0;color:#8A7358;font-family:Tajawal,sans-serif;font-size:.86rem;cursor:pointer;text-decoration:underline}',
    '@media(max-width:430px){.rp-cel-card{padding:24px 16px 16px;border-radius:22px}.rp-cel-title{font-size:1.6rem}.rp-cel-dome{width:54px;height:54px}}'
  ].join('');
  document.head.appendChild(deco);

  /* --- المكافأة --- */
  var celebrated = false;
  function lawhNow() { try { return LAWH_ID && AL.lawhById ? AL.lawhById(LAWH_ID) : null; } catch (e) { return null; } }
  function surahLabel() {
    var el = document.querySelector('#sname, .sname');
    var t = el ? el.textContent.trim() : '';
    return t || ('السورة ' + (AL.toAr ? AL.toAr(+(new URLSearchParams(location.search).get('n') || 1)) : ''));
  }
  function todayLabel() {
    try { return new Date().toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ''; }
  }
  function celebrate() {
    if (celebrated) return;
    var l = lawhNow();
    if (!l || !l.done) return;
    celebrated = true;
    var ar = function (n) { return AL.toAr ? AL.toAr(n) : String(n); };
    var name = '';
    try { name = (AL.me && AL.me.name) ? String(AL.me.name).trim() : ''; } catch (e) {}
    var testHref = '';
    try { var tb = document.getElementById('testbtn'); testHref = tb ? tb.getAttribute('href') : ''; } catch (e) {}
    var wrap = document.createElement('div');
    wrap.className = 'rp-cel';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.innerHTML = '<div class="rp-cel-card">'
      + '<svg class="rp-cel-dome" viewBox="0 0 64 64" aria-hidden="true">'
      + '<path d="M32 5v5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'
      + '<circle cx="32" cy="13" r="2.2" fill="currentColor"/>'
      + '<path d="M12 40c0-11 9-20 20-20s20 9 20 20" fill="none" stroke="currentColor" stroke-width="2.6"/>'
      + '<path d="M8 40h48" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>'
      + '<path d="M16 40v11M48 40v11" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'
      + '<path d="M26 51v-9a6 6 0 0 1 12 0v9" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>'
      + '<path d="M12 53h40" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>'
      + '<p class="rp-cel-kicker">ما شاء الله</p>'
      + '<h2 class="rp-cel-title">أتممت لوحك</h2>'
      + '<div class="rp-cel-rule"><i></i><b></b><i></i></div>'
      + '<p class="rp-cel-meta">' + surahLabel() + ' — الآيات ' + ar(l.from) + '–' + ar(l.to) + '</p>'
      + (name ? '<p class="rp-cel-name">بارك الله فيك يا ' + name.replace(/</g, '&lt;') + '</p>' : '')
      + '<p class="rp-cel-date">' + todayLabel() + '</p>'
      + '<p class="rp-cel-note">خطوة جديدة في رحلتك مع كتاب الله</p>'
      + '<div class="rp-cel-btns">'
      + '<a class="rp-cel-btn gold" href="/lawh.html">لوح جديد</a>'
      + (testHref ? '<a class="rp-cel-btn ghost" href="' + testHref + '">اختبر اللوح</a>' : '')
      + '</div>'
      + '<button type="button" class="rp-cel-close">إغلاق</button>'
      + '</div>';
    document.body.appendChild(wrap);
    function close() { wrap.remove(); document.removeEventListener('keydown', onKey); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    wrap.querySelector('.rp-cel-close').addEventListener('click', close);
    wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
    document.addEventListener('keydown', onKey);
    var gold = wrap.querySelector('.rp-cel-btn.gold');
    if (gold) gold.focus();
  }

  /* التهنئة تظهر لما اللوح يتسجّل «متمم» — مش بتغيّر أي خطوة في المسار */
  (function hook() {
    var n = 0;
    (function tick() {
      if (window.AL && AL.updateLawh && !AL.__rpCelebrate) {
        AL.__rpCelebrate = 1;
        var orig = AL.updateLawh;
        AL.updateLawh = function (id, patch) {
          var r = orig.apply(AL, arguments);
          if (patch && patch.done && LAWH_ID && +id === +LAWH_ID) setTimeout(celebrate, 90);
          return r;
        };
      } else if (n++ < 60) setTimeout(tick, 150);
    })();
  })();
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('#finishbtn');
    if (b) setTimeout(celebrate, 350);
  }, true);

  /* الزخرفة تُحدَّث مع تغيّر الآية اللي الشيخ واقف عليها */
  function paintDeco() {
    var playing = box.querySelector('.ayah.playing');
    box.querySelectorAll('.rp-orn').forEach(function (n) { if (!playing || n.parentElement !== playing) n.remove(); });
    if (playing) decorate(playing);
  }

  var wasFocus = false;

  /* ================= ٣) تنزيل الكارت + صوت الآية ================= */
  var shareCss = document.createElement('style');
  shareCss.textContent = [
    '.rp-share{display:none;justify-content:center;gap:8px;flex-wrap:wrap;margin:10px auto 0}',
    'body.rp-focus .rp-share{display:flex}',
    '.rp-share button{font-family:Tajawal,sans-serif;font-weight:800;font-size:.78rem;padding:7px 14px;border-radius:999px;border:1.5px solid #D9C7A4;background:#FFFDF7;color:#5A4A35;cursor:pointer;display:inline-flex;align-items:center;gap:6px}',
    '.rp-share button:active{transform:scale(.97)}',
    '.rp-share button[disabled]{opacity:.55}',
    '.rp-share .rp-share-note{width:100%;text-align:center;font-size:.7rem;color:#8A7358;margin-top:2px}'
  ].join('');
  document.head.appendChild(shareCss);

  var shareRow = document.createElement('div');
  shareRow.className = 'rp-share';
  shareRow.innerHTML = '';
  shareRow.style.display = 'none';

  function verseEl() { return box.querySelector('.ayah.playing'); }
  function verseText(el) {
    var c = el.querySelector('.atext').cloneNode(true);
    var an = c.querySelector('.anum'); if (an) an.remove();
    return c.textContent.replace(/\s+/g, ' ').trim();
  }
  function surahNameAr() {
    var el = document.querySelector('#sname');
    return el ? el.textContent.trim() : '';
  }
  function arNum(n) { return AL.toAr ? AL.toAr(n) : String(n); }
  function rr(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
  }
  function loadImg(src) {
    return new Promise(function (res) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = function () { res(null); }; i.src = src; });
  }
  function wrapText(g, text, maxW) {
    var words = text.split(' '), lines = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var t = cur ? cur + ' ' + words[i] : words[i];
      if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = words[i]; } else { cur = t; }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  var CARD_LOGO = null;
  async function cardLogo() {
    if (CARD_LOGO === null) { try { CARD_LOGO = await loadImg('/assets/emblem-light.png'); } catch (e) { CARD_LOGO = false; } }
    return CARD_LOGO || null;
  }

  function reciterInfo() {
    var rec = null;
    try { rec = AL.reciterById(AL.state.settings.reciter); } catch (e) {}
    if (!rec) return { name: '', host: '' };
    var host = isnEdition() ? 'alquran.cloud' : 'everyayah.com';
    return { name: rec.name || '', host: host };
  }
  function attrText() {
    var r = reciterInfo();
    return r.name ? ('تلاوة: ' + r.name) : '';
  }

  /* كارت الفيديو: ١٩٢٠×١٠٨٠، البرواز الذهبي بيما الفيديو كله */
  var VID_W = 1920, VID_H = 1080;

  function layoutCard(text, attr, probe) {
    var IN = 84;                                  // حد الإطار الداخلي
    var waveH = 32, logoD = 84, rosR = 50, attrH = 26, rosGap = 40;
    var maxW = VID_W - 2 * 170;
    var topClusterBottom = IN + 50 + 18 + logoD;
    var attrBase = VID_H - IN - 26;
    var area = attrBase - attrH - 24 - topClusterBottom;   // مساحة الآية + الوردة
    var rosBlock = rosGap + 2 * rosR;

    var fs = 156, lh = 0, lines = [], best = null;
    for (; fs >= 40; fs -= 2) {
      lh = Math.round(fs * 1.72);
      probe.font = qfFont(fs);
      lines = wrapText(probe, text, maxW);
      if (lines.length * lh + rosBlock <= area) { best = { fs: fs, lh: lh, lines: lines }; break; }
    }
    if (!best) {
      fs = 40; lh = Math.round(fs * 1.72);
      probe.font = qfFont(fs);
      lines = wrapText(probe, text, maxW);
      best = { fs: fs, lh: lh, lines: lines };
    }
    var blockH = best.lines.length * best.lh;
    var groupH = blockH + rosBlock;
    var groupTop = topClusterBottom + Math.max(24, (area - groupH) / 2);

    var g = {};
    g.inset = IN;
    g.fs = best.fs; g.lh = best.lh; g.lines = best.lines; g.blockH = blockH;
    g.waveH = waveH; g.waveBase = IN + 50;
    g.logoR = logoD / 2; g.logoCy = g.waveBase + 18 + logoD / 2;
    g.textTop = groupTop;
    g.rosR = rosR; g.rosCy = groupTop + blockH + rosGap + rosR;
    g.attr = attr; g.attrY = attrBase;
    return g;
  }

  function cornerFlourish(g2, px, py, sx, sy) {
    g2.save(); g2.translate(px, py); g2.scale(sx, sy);
    g2.fillStyle = '#D4A73A';
    g2.beginPath();
    g2.moveTo(0, 108);
    g2.lineTo(0, 34);
    g2.quadraticCurveTo(0, 0, 34, 0);
    g2.lineTo(108, 0);
    g2.lineTo(108, 16);
    g2.lineTo(40, 16);
    g2.quadraticCurveTo(16, 16, 16, 40);
    g2.lineTo(16, 108);
    g2.closePath(); g2.fill();
    g2.beginPath(); g2.arc(8, 108, 8, 0, 7); g2.fill();
    g2.beginPath(); g2.arc(108, 8, 8, 0, 7); g2.fill();
    // خط رفيع موازي جوه الزاوية
    g2.strokeStyle = 'rgba(201,162,74,.75)'; g2.lineWidth = 2; g2.lineCap = 'round';
    g2.beginPath();
    g2.moveTo(30, 92); g2.lineTo(30, 30); g2.lineTo(92, 30); g2.stroke();
    g2.restore();
  }

  function rosette(g2, cx, cy, R) {
    var petals = 8, steps = petals * 10, i, a, rr2;
    g2.beginPath();
    for (i = 0; i <= steps; i++) {
      a = (i / steps) * Math.PI * 2;
      rr2 = R * (0.86 + 0.14 * Math.cos(petals * a));
      var x = cx + Math.cos(a) * rr2, y = cy + Math.sin(a) * rr2;
      i ? g2.lineTo(x, y) : g2.moveTo(x, y);
    }
    g2.closePath();
    g2.fillStyle = '#FBF3DF'; g2.fill();
    g2.strokeStyle = '#C9A24A'; g2.lineWidth = 3; g2.stroke();
    g2.beginPath(); g2.arc(cx, cy, R * 0.60, 0, 7);
    g2.strokeStyle = 'rgba(201,162,74,.65)'; g2.lineWidth = 2; g2.stroke();
  }

  function paintCard(g2, geo, S, t, logo, n) {
    g2.setTransform(1, 0, 0, 1, 0, 0);
    g2.clearRect(0, 0, VID_W, VID_H);
    var W = VID_W, H = VID_H, IN = geo.inset;
    // الخلفية الورقية
    var grad = g2.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#FFFDF6'); grad.addColorStop(.55, '#FCF4E2'); grad.addColorStop(1, '#F7EBD4');
    g2.fillStyle = grad; g2.fillRect(0, 0, W, H);

    // الإطار الذهبي المزوّخ
    g2.strokeStyle = 'rgba(201,162,74,.75)'; g2.lineWidth = 2;
    g2.strokeRect(18, 18, W - 36, H - 36);
    g2.strokeStyle = '#D4A73A'; g2.lineWidth = 9;
    g2.strokeRect(32, 32, W - 64, H - 64);
    g2.strokeStyle = '#C9A24A'; g2.lineWidth = 2;
    g2.strokeRect(47, 47, W - 94, H - 94);
    // الخط الرفيع اللي بيفصل الإطار عن المحتوى
    g2.strokeStyle = 'rgba(201,162,74,.45)'; g2.lineWidth = 1.6;
    g2.strokeRect(IN, IN, W - 2 * IN, H - 2 * IN);
    // زخارف الأركان الأربعة
    cornerFlourish(g2, IN, IN, 1, 1);
    cornerFlourish(g2, W - IN, IN, -1, 1);
    cornerFlourish(g2, IN, H - IN, 1, -1);
    cornerFlourish(g2, W - IN, H - IN, -1, -1);

    var cx = W / 2;
    // موجات الصوت (صغيرة)
    var bw = 12, gapb = 12, cnt = 4, tot = cnt * bw + (cnt - 1) * gapb;
    var base = geo.waveBase;
    g2.fillStyle = '#A4663F';
    for (var i = 0; i < cnt; i++) {
      var ph = (t / 0.9) - i * 0.15; ph = ph - Math.floor(ph);
      var hh = 10 + 28 * (0.5 - 0.5 * Math.cos(2 * Math.PI * ph));
      rr(g2, cx - tot / 2 + i * (bw + gapb), base - hh, bw, hh, 5); g2.fill();
    }
    // اللوجو
    var cy = geo.logoCy, R = geo.logoR;
    g2.beginPath(); g2.arc(cx, cy, R, 0, 7); g2.fillStyle = '#0F3A2F'; g2.fill();
    g2.strokeStyle = '#D4A73A'; g2.lineWidth = 2; g2.stroke();
    if (logo) {
      var ih = R * 2 * 0.58, iw = logo.width * (ih / logo.height);
      g2.save(); g2.beginPath(); g2.arc(cx, cy, R - 2, 0, 7); g2.clip();
      g2.drawImage(logo, cx - iw / 2, cy - ih / 2, iw, ih); g2.restore();
    }
    // الآية
    g2.direction = 'rtl'; g2.textAlign = 'center'; g2.textBaseline = 'alphabetic';
    g2.fillStyle = '#0B2A22';
    g2.font = qfFont(geo.fs);
    for (var k = 0; k < geo.lines.length; k++) {
      g2.fillText(geo.lines[k], cx, geo.textTop + geo.lh * (k + 0.5) + geo.fs * 0.16);
    }
    // رقم الآية في وردة المصحف
    rosette(g2, cx, geo.rosCy, geo.rosR);
    g2.fillStyle = '#0F3A2F';
    g2.font = '800 34px Tajawal, sans-serif';
    g2.textBaseline = 'middle';
    g2.fillText(arNum(n), cx, geo.rosCy + 2);
    g2.textBaseline = 'alphabetic';
    // سطر القارئ
    if (geo.attr) {
      g2.fillStyle = 'rgba(138,115,88,.85)';
      g2.font = '500 26px Tajawal, sans-serif';
      g2.fillText(geo.attr, cx, geo.attrY);
    }
  }

  /* خط المصحف: نسخة محلية مضمونة عشان الرسم على الكانفس ما يقعش على خط بديل */
  var QF_FAMILY = 'MaherQuran';
  var QF_URL = '/assets/fonts/amiri-quran-ar.woff2';
  var qfCss = document.createElement('style');
  qfCss.textContent = "@font-face{font-family:'MaherQuran';src:url('" + QF_URL + "') format('woff2');font-weight:400;font-style:normal;font-display:block}";
  document.head.appendChild(qfCss);
  var qfReady = null;
  function ensureQuranFont(text) {
    if (qfReady) return qfReady;
    qfReady = (async function () {
      var probe = '400 156px ' + QF_FAMILY;
      try { await document.fonts.load(probe, text); } catch (e) {}
      try { await document.fonts.ready; } catch (e) {}
      var ok = false;
      try { ok = document.fonts.check(probe, text); } catch (e) {}
      if (!ok) {
        try {
          var ff = new FontFace(QF_FAMILY, 'url(' + QF_URL + ')');
          await ff.load(); document.fonts.add(ff);
          try { ok = document.fonts.check(probe, text); } catch (e) { ok = true; }
        } catch (e) { ok = false; }
      }
      if (!ok) qfReady = null;
      return ok;
    })();
    return qfReady;
  }
  function qfFont(size) { return '400 ' + size + 'px ' + QF_FAMILY + ', "Amiri Quran", Amiri, serif'; }

  async function makeCard(el) {
    var n = +el.dataset.ayah;
    var text = verseText(el);
    var okF = await ensureQuranFont(text);
    if (!okF) throw new Error('no-font');
    var c = document.createElement('canvas');
    c.width = VID_W; c.height = VID_H;
    var probe = c.getContext('2d');
    var geo = layoutCard(text, attrText(), probe);
    var logo = await cardLogo();
    return { canvas: c, geo: geo, S: 1, logo: logo, text: text, n: n };
  }

  async function buildCard(el) {
    var k = await makeCard(el);
    paintCard(k.canvas.getContext('2d'), k.geo, k.S, 0.45, k.logo, k.n);
    return k.canvas;
  }
  function saveBlob(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  async function downloadCard(target) {
    var el = target || verseEl(); if (!el) return null;
    var c = await buildCard(el);
    return new Promise(function (res) {
      c.toBlob(function (b) {
        if (!b) return res(null);
        saveBlob(b, 'almaher-surah-' + pad3x(surahNo()) + '-ayah-' + (+el.dataset.ayah) + '.png');
        res(b);
      }, 'image/png');
    });
  }

  async function verseAudio() {
    var el = verseEl(); if (!el) return null;
    var n = +el.dataset.ayah;
    var s = await AL.loadSurah(surahNo());
    var ay = s.ayahs.filter(function (a) { return a.n === n; })[0];
    var rec = AL.reciterById(AL.state.settings.reciter);
    var url = AL.audioUrl(rec, surahNo(), ay);
    try {
      var r = await fetch(url);
      if (!r.ok) throw 0;
      var b = await r.blob();
      saveBlob(b, 'الماهر - ' + (surahNameAr() || '') + ' - آية ' + arNum(n) + '.mp3');
      return b;
    } catch (e) {
      window.open(url, '_blank');
      return null;
    }
  }


  /* ================= أزرار تحميل صورة/فيديو الآية ================= */
  var DL_SVG = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" style="vertical-align:-2px;margin-inline-end:4px">'
    + '<path d="M12 3.6v10.1m0 0 3.9-3.9M12 13.7 8.1 9.8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'
    + '<path d="M4.7 16.3v2.3c0 .9.7 1.6 1.6 1.6h11.4c.9 0 1.6-.7 1.6-1.6v-2.3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
  var VID_SVG = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" style="vertical-align:-2px;margin-inline-end:4px">'
    + '<rect x="2.6" y="5.4" width="13.2" height="13.2" rx="3.2" fill="none" stroke="currentColor" stroke-width="2.1"/>'
    + '<path d="M15.8 11.2l4.1-2.5c.6-.4 1.3 0 1.3.7v5.2c0 .7-.7 1.1-1.3.7l-4.1-2.5z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/></svg>';
  var dlCss = document.createElement('style');
  dlCss.textContent = [
    '#ayahs .atools .rp-chip{display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;padding:0;border-radius:999px;font-family:Tajawal,sans-serif;font-weight:800;line-height:1;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background .15s,transform .1s}',
    '#ayahs .atools .rp-chip:active{transform:scale(.94)}',
    '#ayahs .atools .rp-chip.vid{background:#0F3A2F;border:1.5px solid #0F3A2F;color:#F8F3E2}',
    '#ayahs .atools .rp-chip.vid.ok{background:#1E6B4E;border-color:#1E6B4E}',
    '#ayahs .atools .rp-chip.vid.err{background:#8C2F2F;border-color:#8C2F2F}',
    '#ayahs .atools .rp-chip.busy{pointer-events:none}',
    '#ayahs .atools .rp-chip.busy svg{animation:rpspin .9s linear infinite}',
    '@keyframes rpspin{to{transform:rotate(360deg)}}',
    '.rp-toast{position:fixed;left:50%;top:32%;transform:translate(-50%,-50%);z-index:99999;max-width:88vw;background:#0F3A2F;color:#F8F3E2;font-family:Tajawal,sans-serif;font-weight:700;font-size:.86rem;line-height:1.5;padding:10px 16px;border-radius:12px;box-shadow:0 6px 22px rgba(8,31,26,.35);opacity:0;transition:opacity .18s;pointer-events:none;text-align:center}',
    '.rp-toast.on{opacity:1}'
  ].join('');
  document.head.appendChild(dlCss);

  var toastEl = null, toastT = 0;
  function toast(msg) {
    try {
      if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'rp-toast'; document.body.appendChild(toastEl); }
      toastEl.textContent = msg; toastEl.classList.add('on');
      clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 4200);
    } catch (e) {}
  }

  var ICON_DL = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">'
    + '<path d="M12 3.4v10.4m0 0 4-4m-4 4-4-4" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>'
    + '<path d="M4.6 16.4v2.2c0 1 .8 1.8 1.8 1.8h11.2c1 0 1.8-.8 1.8-1.8v-2.2" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/></svg>';
  var ICON_SPIN = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">'
    + '<path d="M12 3.6a8.4 8.4 0 1 1-6 2.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  var ICON_OK = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">'
    + '<path d="M5 12.6l4.4 4.3L19 6.8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_ERR = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">'
    + '<path d="M12 7.2v6.1" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>'
    + '<circle cx="12" cy="17.2" r="1.5" fill="currentColor"/></svg>';

  function anchorDownload(blob, name) {
    try {
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = name; a.rel = 'noopener';
      a.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { try { a.remove(); } catch (e) {} URL.revokeObjectURL(url); }, 60000);
      return 'download';
    } catch (e) { return 'failed'; }
  }

  function saveFile(blob, name) {
    var file = null;
    try { file = new File([blob], name, { type: blob.type || 'video/mp4' }); } catch (e) {}
    if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
      return navigator.share({ files: [file], title: name }).then(function () { return 'shared'; })
        .catch(function (err) {
          if (err && err.name === 'AbortError') return 'aborted';
          return anchorDownload(blob, name);
        });
    }
    return Promise.resolve(anchorDownload(blob, name));
  }

  function exportErrMsg(e) {
    var m = (e && e.message) || '';
    if (m === 'unsupported') return 'المتصفح ده مش بيدعم تصدير الفيديو';
    if (m === 'no-verse-audio') return 'الصوت مش متاح للقارئ ده، جرّب قارئ تاني';
    if (m === 'fetch-403' || m === 'fetch-404' || m === 'fetch-502' || m === 'fetch-decode') return 'الصوت مش متاح للقارئ ده، جرّب قارئ تاني';
    if (m.indexOf('fetch') === 0) return 'مش قادر أجيب صوت الآية، اتأكد من النت وجرّب تاني';
    if (m === 'empty') return 'التصدير طلع فاضي، جرّب تاني';
    if (m === 'encode') return 'التصدير مش متاح على الجهاز ده';
    if (m === 'save') return 'مش قادر أحفظ الملف على الجهاز، جرّب من متصفح تاني';
    if (m === 'no-font') return 'خط المصحف مش متحمّل، استنى ثانية وجرّب تاني';
    return 'حصلت مشكلة في التصدير، جرّب تاني';
  }

  async function runExport(el, chip, ready) {
    chip.classList.add('busy'); chip.innerHTML = ICON_SPIN;
    try {
      var out = await exportVideo(el);
      if (!out || !out.blob || out.blob.size < 2000) throw new Error('empty');
      var name = 'almaher-surah-' + pad3x(surahNo()) + '-ayah-' + (+el.dataset.ayah) + '.' + out.ext;
      var how = await saveFile(out.blob, name);
      if (how === 'failed') throw new Error('save');
      if (how === 'shared') toast('الفيديو جاهز، اختار مكان الحفظ');
      else if (how === 'download') {
        toast('تم التحميل، شوف مجلد التنزيلات');
        if (ready) { ready.blob = out.blob; ready.name = name; ready.at = Date.now(); }
      }
      chip.classList.add('ok'); chip.innerHTML = ICON_OK;
      setTimeout(function () { chip.classList.remove('ok'); chip.innerHTML = ICON_DL; }, 2200);
    } catch (e) {
      console.error('vid-export', e && e.message);
      toast(exportErrMsg(e));
      chip.classList.add('err'); chip.innerHTML = ICON_ERR;
      setTimeout(function () { chip.classList.remove('err'); chip.innerHTML = ICON_DL; }, 2600);
    }
    chip.classList.remove('busy');
    if (!chip.classList.contains('ok') && !chip.classList.contains('err')) chip.innerHTML = ICON_DL;
  }

  var ISN_MAP = {
    'ar.alafasy': 'ar.alafasy',
    'ar.muhammadayyoub': 'ar.muhammadayyoub',
    'ar.mahermuaiqly': 'ar.mahermuaiqly',
    'ar.yasseraldossari': 'ar.yasseraldossari',
    'saood-shuraim': 'ar.saudalshuraim'
  };
  function addDl(el) {
    if (!el || el.querySelector('.rp-chip')) return;
    var row = el.querySelector('.atools');
    if (!row) return;
    if (!isnEdition()) return;            // مفيش صوت آية منفردة للقارئ ده
    var vidB = document.createElement('button');
    vidB.type = 'button'; vidB.className = 'rp-chip vid';
    vidB.innerHTML = ICON_DL;
    vidB.setAttribute('aria-label', 'تحميل فيديو الآية');
    vidB.setAttribute('title', 'تحميل فيديو الآية');
    var ready = null;
    vidB.addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      if (vidB.classList.contains('busy')) return;
      if (ready && ready.blob && (Date.now() - ready.at) < 60000) {
        anchorDownload(ready.blob, ready.name);
        toast('بحفظ الفيديو تاني…');
        return;
      }
      if (!ready) ready = {};
      runExport(ev.currentTarget.closest('.ayah') || el, vidB, ready);
    }, { passive: false });
    row.insertBefore(vidB, row.firstChild);
  }
  function addDlAll() { var all = box.querySelectorAll('.ayah'); for (var i = 0; i < all.length; i++) addDl(all[i]); }

  function isnEdition() {
    var rec = AL.reciterById(AL.state.settings.reciter);
    return ISN_MAP[rec.id] || ((rec.type !== 'eya' && rec.type !== 'surah') ? rec.id : null);
  }
  function exportAudioUrl(ayahG) {
    var id = isnEdition();
    if (!id) return null;
    return '/api/audio?p=' + encodeURIComponent('/quran/audio/128/' + id + '/' + ayahG + '.mp3');
  }
  var EYA_MAP = {
    'ar.alafasy': 'Alafasy_128kbps',
    'ar.muhammadayyoub': 'Muhammad_Ayyoub_128kbps'
  };
  function pad3x(n) { return String(n).padStart(3, '0'); }
  function surahNo() { return +(new URLSearchParams(location.search).get('n') || 1); }
  function eyaUrl(n, ayahG) {
    var rec = AL.reciterById(AL.state.settings.reciter);
    if (rec.type === 'eya') return rec.base + pad3x(surahNo()) + pad3x(ayahG) + '.mp3';
    var folder = EYA_MAP[rec.id];
    return folder ? 'https://everyayah.com/data/' + folder + '/' + pad3x(surahNo()) + pad3x(ayahG) + '.mp3' : null;
  }
  async function verseMeta(n) {
    var s = await AL.loadSurah(surahNo());
    return s.ayahs.filter(function (a) { return a.n === n; })[0];
  }
  function pickVideoMime() {
    var list = ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1.64003E,mp4a.40.2', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    for (var i = 0; i < list.length; i++) { try { if (MediaRecorder.isTypeSupported(list[i])) return list[i]; } catch (e) {} }
    return '';
  }
  async function recordOnce(k, abuf, actx, mime) {
    var canvas = k.canvas, ctx2 = canvas.getContext('2d');
    var stream = canvas.captureStream(30);
    try {
      var vt = stream.getVideoTracks()[0];
      if (vt && vt.applyConstraints) await vt.applyConstraints({ width: { ideal: VID_W }, height: { ideal: VID_H }, frameRate: { ideal: 30 } });
    } catch (e) {}
    var dest = actx.createMediaStreamDestination();
    var src = actx.createBufferSource(); src.buffer = abuf; src.connect(dest);
    dest.stream.getAudioTracks().forEach(function (t) { stream.addTrack(t); });
    var rec = null;
    try {
      rec = new MediaRecorder(stream, { mimeType: mime || undefined, videoBitsPerSecond: 4000000, audioBitsPerSecond: 128000 });
    } catch (e1) {
      try { rec = new MediaRecorder(stream); mime = rec.mimeType || mime || ''; } catch (e2) { throw new Error('encode'); }
    }
    var chunks = [], failed = null;
    rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
    rec.onerror = function () { failed = new Error('encode'); };
    var stopped = new Promise(function (res, rej) {
      rec.onstop = function () { failed ? rej(failed) : res(); };
    });
    var raf = true, t0 = performance.now();
    paintCard(ctx2, k.geo, k.S, 0, k.logo, k.n);
    (function loop() {
      if (!raf) return;
      paintCard(ctx2, k.geo, k.S, (performance.now() - t0) / 1000, k.logo, k.n);
      requestAnimationFrame(loop);
    })();
    var ms = Math.max(1200, Math.round(abuf.duration * 1000));
    rec.start(200);
    src.start();
    await Promise.race([
      new Promise(function (res) { src.onended = res; }),
      new Promise(function (res) { setTimeout(res, ms + 5000); })
    ]);
    await new Promise(function (res) { setTimeout(res, 180); });
    raf = false;
    try { rec.stop(); } catch (e) {}
    try { await stopped; } catch (e) { failed = failed || e; }
    try { src.disconnect(); } catch (e) {}
    stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
    if (failed) throw failed;
    var type = (String(mime).indexOf('video/mp4') === 0) ? 'video/mp4' : 'video/webm';
    var blob = new Blob(chunks, { type: type });
    if (!blob.size) throw new Error('empty');
    return { blob: blob, mime: mime, type: type, ext: (type === 'video/mp4') ? 'mp4' : 'webm' };
  }

  async function exportVideo(target) {
    var el = target || verseEl(); if (!el) throw new Error('no-el');
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) throw new Error('unsupported');
    var n = +el.dataset.ayah;
    var meta = await verseMeta(n);
    if (!meta) throw new Error('no-meta');
    var url = exportAudioUrl(meta.g);
    if (!url) throw new Error('no-verse-audio');
    var r = await fetch(url);
    if (!r.ok) throw new Error('fetch-' + r.status);
    var buf = await r.arrayBuffer();
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) throw new Error('unsupported');
    var actx = new AC();
    if (actx.state === 'suspended') { try { await actx.resume(); } catch (e) {} }
    var abuf;
    try { abuf = await actx.decodeAudioData(buf); }
    catch (e) { try { actx.close(); } catch (e2) {} throw new Error('fetch-decode'); }
    var k = await makeCard(el);
    // في أندرويد الكانفس لازم يكون في الصفحة عشان الالتقاط يشتغل
    k.canvas.style.cssText = 'position:fixed;left:-4000px;top:0;width:' + VID_W + 'px;height:' + VID_H + 'px;opacity:.01;pointer-events:none;z-index:-1';
    document.body.appendChild(k.canvas);
    var first = pickVideoMime();
    var list = [first, 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    var seen = {}, out = null, lastErr = null;
    for (var i = 0; i < list.length && !out; i++) {
      var m = list[i];
      if (seen[m]) continue; seen[m] = 1;
      if (m && i > 0) { var okm = false; try { okm = MediaRecorder.isTypeSupported(m); } catch (e) {} if (!okm) continue; }
      try { out = await recordOnce(k, abuf, actx, m); }
      catch (e) { lastErr = e; console.error('vid-try', m || 'default', e && e.message); }
    }
    try { actx.close(); } catch (e) {}
    try { k.canvas.remove(); } catch (e) {}
    if (!out) throw lastErr || new Error('encode');
    out.seconds = abuf.duration;
    out.size = out.blob.size;
    return out;
  }

  shareRow.addEventListener('click', async function (ev) {
    var b = ev.target.closest('button[data-rp]'); if (!b) return;
    b.disabled = true;
    try {
      if (b.dataset.rp === 'img') { await downloadCard(); }
      else if (b.dataset.rp === 'vid') {
        var old = b.textContent; b.textContent = '⏳ بنجهّز الفيديو…';
        var out = await exportVideo();
        if (out) saveBlob(out.blob, 'almaher-surah-' + pad3x(surahNo()) + '-ayah-' + (+verseEl().dataset.ayah) + '.' + out.ext);
        b.textContent = old;
      }
    } catch (e) { b.textContent = 'مش متاح للقارئ ده'; setTimeout(function () { b.textContent = '🎬 حمّل فيديو الآية'; }, 2500); }
    b.disabled = false;
  });

  function fullSync() {
    sync(); paintDeco();
    var on = document.body.classList.contains('rp-focus');
    if (on && !wasFocus) {
      var el = box.querySelector('.ayah.playing');
      if (el) setTimeout(function () {
        try {
          var y = el.getBoundingClientRect().top + window.scrollY - 72;
          window.scrollTo({ top: y < 0 ? 0 : y, behavior: 'auto' });
        } catch (e) {}
      }, 420);
    }
    wasFocus = on;
  }
  try { obs.disconnect(); } catch (e) {}
  var obs2 = new MutationObserver(fullSync);
  obs2.observe(box, { subtree: true, attributes: true, attributeFilter: ['class'], childList: true });
  fullSync();

})();
