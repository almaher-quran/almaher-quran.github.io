/* Trial: voice recitation check (free, in-browser speech recognition).
   Self-contained. To remove: delete this file and the <script src="/assets/recite.js"> line in surah.html. */
(function () {
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var css = document.createElement('style');
  css.textContent =
    '.rc-btn{font-family:inherit;font-size:.8rem;border:1px solid var(--field-border);background:var(--field);border-radius:8px;padding:3px 10px;cursor:pointer;color:var(--muted)}' +
    '.rc-btn.rec{background:#b3402f;color:#fff;border-color:#b3402f}' +
    '.ayah .w.rc-ok{color:#1e6b3a}.ayah .w.rc-bad{color:#b3402f;text-decoration:underline wavy #b3402f;text-underline-offset:6px}' +
    '.ayah.rc-show .atext span.w{visibility:visible!important}' +
    '.rc-res{margin-top:8px;padding:8px 12px;border-radius:10px;background:var(--green-soft);color:var(--ink);font-size:.92rem;font-family:Tajawal,sans-serif;line-height:1.7}' +
    '.rc-res small{display:block;color:var(--muted);margin-top:2px}';
  document.head.appendChild(css);

  function norm(s) {
    return String(s || '')
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064A').replace(/\u0629/g, '\u0647').replace(/\u0624/g, '\u0648').replace(/\u0626/g, '\u064A')
      .replace(/[^\u0621-\u064A\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function lev(a, b) {
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) { d[i] = [i]; }
    for (j = 1; j <= n; j++) d[0][j] = j;
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  }
  function same(a, b) {
    if (a === b) return true;
    var L = Math.max(a.length, b.length);
    return L >= 4 && lev(a, b) <= 1 || L >= 8 && lev(a, b) <= 2;
  }
  // LCS-style alignment: returns array of booleans (true = expected word was heard)
  function align(expected, heard) {
    var m = expected.length, n = heard.length, t = [], i, j;
    for (i = 0; i <= m; i++) { t[i] = []; for (j = 0; j <= n; j++) t[i][j] = 0; }
    for (i = m - 1; i >= 0; i--) for (j = n - 1; j >= 0; j--)
      t[i][j] = same(expected[i], heard[j]) ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
    var ok = expected.map(function () { return false; });
    i = 0; j = 0;
    while (i < m && j < n) {
      if (same(expected[i], heard[j]) && t[i][j] === t[i + 1][j + 1] + 1) { ok[i] = true; i++; j++; }
      else if (t[i + 1][j] >= t[i][j + 1]) i++; else j++;
    }
    return ok;
  }
  function evaluate(ayahEl, transcript) {
    var spans = ayahEl.querySelectorAll('.atext .w');
    var expected = [].map.call(spans, function (s) { return norm(s.textContent); });
    var heard = norm(transcript).split(' ').filter(Boolean);
    var ok = align(expected.filter(Boolean), heard), k = 0, good = 0, total = 0;
    spans.forEach(function (s, idx) {
      s.classList.remove('rc-ok', 'rc-bad');
      if (!expected[idx]) return;
      total++;
      if (ok[k++]) { s.classList.add('rc-ok'); good++; } else s.classList.add('rc-bad');
    });
    ayahEl.classList.add('rc-show');
    var box = ayahEl.querySelector('.rc-res');
    if (!box) { box = document.createElement('div'); box.className = 'rc-res'; ayahEl.appendChild(box); }
    var toAr = window.AL && AL.toAr ? AL.toAr : String;
    box.innerHTML = good === total
      ? '👏 ما شاء الله، الآية كلها صح (' + toAr(good) + ' من ' + toAr(total) + ' كلمة).'
      : 'صح ' + toAr(good) + ' من ' + toAr(total) + ' كلمة. الكلمات الحمراء ناقصة أو غلط، أعد المحاولة.';
    box.innerHTML += '<small>تقدير تقريبي للكلمات فقط، ولا يكشف أخطاء التشكيل أو التجويد.</small>';
    return { good: good, total: total };
  }
  window.AlmaherRecite = { evaluate: evaluate, norm: norm };

  if (!SR) return; // browser without speech recognition: nothing is added
  var current = null;
  function start(ayahEl, btn) {
    if (current) { current.stop(); return; }
    var r = new SR();
    r.lang = 'ar-SA'; r.interimResults = false; r.continuous = false; r.maxAlternatives = 1;
    var got = '';
    btn.classList.add('rec'); btn.textContent = '⏹ جاري الاستماع… اقرأ الآية';
    ayahEl.querySelectorAll('.w').forEach(function (s) { s.classList.remove('rc-ok', 'rc-bad'); });
    r.onresult = function (e) { for (var i = 0; i < e.results.length; i++) got += ' ' + e.results[i][0].transcript; };
    r.onerror = function (e) {
      var box = ayahEl.querySelector('.rc-res');
      if (!box) { box = document.createElement('div'); box.className = 'rc-res'; ayahEl.appendChild(box); }
      box.textContent = e.error === 'not-allowed' || e.error === 'service-not-allowed'
        ? 'لازم تسمح للمتصفح باستخدام الميكروفون من إعدادات الموقع.'
        : e.error === 'no-speech' ? 'ما سمعتش صوت، قرّب من الميكروفون وجرّب تاني.' : 'تعذّر التعرّف على الصوت (' + e.error + ').';
    };
    r.onend = function () {
      current = null; btn.classList.remove('rec'); btn.textContent = '🎤 سمّع بالصوت';
      if (got.trim()) evaluate(ayahEl, got);
    };
    current = r;
    try { r.start(); } catch (err) { current = null; btn.classList.remove('rec'); btn.textContent = '🎤 سمّع بالصوت'; }
  }
  function decorate() {
    document.querySelectorAll('#ayahs .ayah').forEach(function (a) {
      var tools = a.querySelector('.atools');
      if (!tools || tools.querySelector('.rc-btn')) return;
      var b = document.createElement('button');
      b.className = 'rc-btn'; b.type = 'button'; b.textContent = '🎤 سمّع بالصوت';
      b.onclick = function () { start(a, b); };
      tools.appendChild(b);
    });
  }
  function init() {
    var box = document.getElementById('ayahs');
    if (!box) return;
    new MutationObserver(decorate).observe(box, { childList: true });
    decorate();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
