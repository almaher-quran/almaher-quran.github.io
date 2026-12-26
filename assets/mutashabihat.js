/* المتشابهات — منطق صفحتي الفهرس والسورة */
(function () {
  'use strict';
  const CORE = (typeof AL !== 'undefined' && AL) ? AL : {};
  const DIGITS = '٠١٢٣٤٥٦٧٨٩';
  const ar = n => String(n).replace(/\d/g, d => DIGITS[d]);
  const el = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pad3 = n => String(n).padStart(3, '0');

  const loadJSON = async url => {
    const r = await fetch(url, { cache: 'no-cache' });
    if (!r.ok) throw new Error(url + ' → ' + r.status);
    return r.json();
  };

  const CREDIT = `<div class="mts-credit">بيانات المتشابهات من موقع سورة قرآن —
    <a href="https://surahquran.com/" target="_blank" rel="noopener">surahquran.com</a><br>
    نصوص الآيات من مصحف الماهر نفسه، والمقارنة بين الكلمات محسوبة عندنا.</div>`;

  /* ================= صفحة الفهرس ================= */
  async function initIndex() {
    const data = await loadJSON('/data/mutashabihat/index.json');
    const meta = data.meta;
    const list = data.surahs.slice().sort((a, b) => a.n - b.n);

    el('stats').innerHTML = `
      <div class="mts-stat"><b>${ar(meta.surahs)}</b><span>سورة</span></div>
      <div class="mts-stat"><b>${ar(meta.groups)}</b><span>موضعًا</span></div>
      <div class="mts-stat"><b>${ar(meta.ayat)}</b><span>آية</span></div>`;

    const grid = el('grid');
    let order = 'n';

    function card(s) {
      const cross = s.cross || 0, inside = s.inside || 0, tot = Math.max(1, cross + inside);
      return `<a class="mts-card" href="/mutashabihat-surah.html?n=${s.n}" data-name="${esc(s.name)}" data-total="${s.total}" data-n="${s.n}">
        <span class="mts-card-top">
          <span class="mts-no">${ar(s.n)}</span>
          <span class="mts-name">${esc(s.name)}</span>
        </span>
        <span class="mts-count">${ar(s.total)} موضعًا</span>
        <span class="mts-split">${ar(cross)} مع سور أخرى · ${ar(inside)} داخل السورة</span>
        <span class="mts-bar" aria-hidden="true"><i class="cross" style="width:${(cross / tot * 100).toFixed(1)}%"></i><i class="inside" style="width:${(inside / tot * 100).toFixed(1)}%"></i></span>
      </a>`;
    }

    function paint() {
      const rows = list.slice().sort((a, b) => order === 'count' ? (b.total - a.total) || (a.n - b.n) : a.n - b.n);
      grid.innerHTML = rows.map(card).join('');
      filter();
    }

    /* ---------- البحث في نص الآيات ---------- */
    const q = el('q');
    const hitsBox = el('hits'), hitsHead = el('hitshead'), hitsList = el('hitslist'), hitsMore = el('hitsmore');
    let SIDX = null, sLoad = null, sTok = 0, sTimer = 0, sRes = [], sShown = 0;

    /* تطبيع عربي زي بحث المصحف: تشكيل وألف/همزة/تاء مربوطة مش بتفرق،
       و«وه» الأثمانية بتتكتب «اه» عشان «الصلوة» تتلقى بـ«الصلاة». */
    const DIAC = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u06DD\u200c-\u200f]/;
    function normText(text, withMap) {
      let out = '', map = withMap ? [] : null;
      for (let i = 0; i < text.length; i++) {
        let c = text.charAt(i);
        if (DIAC.test(c)) continue;
        if (c >= '\u0660' && c <= '\u0669') c = String.fromCharCode(c.charCodeAt(0) - 0x660);
        else if (c >= '\u06f0' && c <= '\u06f9') c = String.fromCharCode(c.charCodeAt(0) - 0x6f0);
        else if (c === 'أ' || c === 'إ' || c === 'آ' || c === 'ٱ') c = 'ا';
        else if (c === 'ى' || c === 'ئ') c = 'ي';
        else if (c === 'ة') c = 'ه';
        else if (c === 'ؤ') c = 'و';
        else if (c === 'ء') continue;
        if (!/[\u0621-\u064a ]/.test(c)) continue;
        if (c === 'ه' && out.charAt(out.length - 1) === 'و') out = out.slice(0, -1) + 'ا';
        out += c; if (map) map.push(i);
      }
      return withMap ? { out: out, map: map } : out;
    }
    const normQuery = s => normText(String(s || '')).replace(/\s+/g, ' ').trim();

    function filterSurahs(term) {
      let shown = 0;
      grid.querySelectorAll('.mts-card').forEach(a => {
        const nm = normText(a.dataset.name);
        const ok = !term || nm.indexOf(term) >= 0;
        a.style.display = ok ? '' : 'none';
        if (ok) shown++;
      });
      return shown;
    }

    function clearHits() {
      hitsBox.hidden = true; hitsList.innerHTML = ''; hitsHead.textContent = '';
      hitsMore.hidden = true; sRes = []; sShown = 0;
    }

    function filter() {
      clearTimeout(sTimer);
      sTimer = setTimeout(run, 200);
    }

    async function run() {
      const raw = (q ? q.value : '').trim();
      const term = normQuery(raw);
      const surahCount = filterSurahs(term);
      const tok = ++sTok;
      if (term.length < 2) {
        clearHits();
        el('noresult').style.display = (raw && !surahCount) ? 'block' : 'none';
        return;
      }
      if (!SIDX) {
        hitsBox.hidden = false;
        hitsHead.textContent = '';
        hitsList.innerHTML = '<p class="mts-hits-note">بيدوّر في نص الآيات…</p>';
        hitsMore.hidden = true;
        if (!sLoad) sLoad = loadJSON('/data/mutashabihat/search.json');
        try {
          const d = await sLoad;
          d.norm = d.rows.map(r => normText(r[7]));
          SIDX = d;
        } catch (e) {
          sLoad = null;
          if (tok === sTok) hitsList.innerHTML = '<p class="mts-hits-note">تعذّر تحميل فهرس البحث. جرّب تاني.</p>';
          return;
        }
        if (tok !== sTok) return;
      }
      doSearch(term, raw, surahCount);
    }

    /* الرسم العثماني بيكتب الألف الطويلة رمزًا («الكتٰب»، «الصٰبرين»)،
       فبنسمح بحرف الألف يكون اختياريًا في الكلمة اللي بتدور عليها. */
    function makeRx(term) {
      if (term.indexOf('ا') < 0) return null;
      const body = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ا/g, 'ا?');
      return new RegExp(body);
    }

    function doSearch(term, raw, surahCount) {
      const rows = SIDX.rows, norm = SIDX.norm, res = [];
      const rx = makeRx(term);
      for (let i = 0; i < rows.length; i++) {
        let p = norm[i].indexOf(term), L = term.length;
        if (p < 0 && rx) {
          const m = rx.exec(norm[i]);
          if (!m) continue;
          p = m.index; L = m[0].length;
        }
        if (p < 0) continue;
        const r = rows[i];
        res.push({ s: r[0], a: r[1], n: r[2], b: r[3], i: r[4], k: r[5], cnt: r[6], t: r[7], p: p, L: L });
      }
      res.sort((x, y) => (y.cnt - x.cnt) || (x.s - y.s) || (x.a - y.a));
      sRes = res; sShown = 0;
      if (!res.length) {
        hitsBox.hidden = !!surahCount;
        hitsHead.textContent = '';
        hitsList.innerHTML = surahCount ? '' : '<p class="mts-hits-note">مفيش آية فيها «' + esc(raw) + '» في المتشابهات.</p>';
        hitsMore.hidden = true;
        el('noresult').style.display = surahCount ? 'none' : 'block';
        return;
      }
      hitsBox.hidden = false;
      hitsHead.innerHTML = '<b>' + ar(res.length) + '</b> آية فيها «' + esc(raw) + '»' + (res.length > 1 ? ' · الأكثر متشابهات الأول' : '');
      hitsList.innerHTML = '';
      paintHits(15);
      el('noresult').style.display = 'none';
    }

    function paintHits(n) {
      const chunk = sRes.slice(sShown, sShown + n);
      hitsList.insertAdjacentHTML('beforeend', chunk.map(hitCard).join(''));
      sShown += chunk.length;
      hitsMore.hidden = sShown >= sRes.length;
      hitsMore.textContent = 'عرض المزيد (' + ar(sRes.length - sShown) + ')';
    }

    function hitCard(r) {
      const full = normText(r.t, true);
      const st = full.map[r.p], en = full.map[r.p + r.L - 1] + 1;
      let a = 0, z = r.t.length;
      if (r.t.length > 200) {
        a = Math.max(0, st - 70);
        const sp = r.t.indexOf(' ', a);
        if (sp >= 0 && sp < st) a = sp + 1;
        z = Math.min(r.t.length, a + 200);
        const sp2 = r.t.lastIndexOf(' ', z);
        if (sp2 > en) z = sp2;
      }
      const before = (a > 0 ? '… ' : '') + esc(r.t.slice(a, st));
      const mark = '<mark>' + esc(r.t.slice(st, en)) + '</mark>';
      const after = esc(r.t.slice(en, z)) + (z < r.t.length ? ' …' : '');
      const name = (SIDX.names && SIDX.names[r.s]) || ('سورة ' + r.s);
      const href = '/mutashabihat-surah.html?n=' + r.n + '&b=' + (r.b ? 'in' : 'cross') + '&i=' + r.i + (r.k >= 0 ? '&k=' + r.k : '') + '&fa=' + r.s + ':' + r.a;
      const cntTxt = r.cnt === 1 ? 'متشابهة واحدة' : ar(r.cnt) + ' متشابهات';
      return `<a class="mts-hit" href="${href}">
        <span class="mts-hit-top">
          <span class="mts-hit-name">${esc(name)}<span class="ref">· الآية ${ar(r.a)}</span></span>
          <span class="mts-hit-cnt">${cntTxt}</span>
        </span>
        <span class="mts-hit-text">${before}${mark}${after}</span>
        <span class="mts-hit-go">افتح الموضع ←</span>
      </a>`;
    }

    paint();
    if (q) q.addEventListener('input', filter);
    if (hitsMore) hitsMore.addEventListener('click', () => paintHits(15));

    const seg = el('sort');
    if (seg) seg.querySelectorAll('button').forEach(b => {
      b.setAttribute('aria-pressed', b.dataset.sort === order ? 'true' : 'false');
      b.addEventListener('click', () => {
        if (order === b.dataset.sort) return;
        order = b.dataset.sort;
        seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.dataset.sort === order ? 'true' : 'false'));
        paint();
      });
    });

    const missingNames = { 94: 'الشرح', 102: 'التكاثر', 106: 'قريش', 107: 'الماعون', 108: 'الكوثر', 109: 'الكافرون', 111: 'المسد', 112: 'الإخلاص', 113: 'الفلق', 114: 'الناس' };
    const have = new Set(list.map(s => s.n));
    const missing = [];
    for (let n = 1; n <= 114; n++) if (!have.has(n)) missing.push(missingNames[n] || String(n));
    const missBox = el('missing');
    missBox.textContent = missing.length
      ? `لم تُجمع بعد متشابهات ${ar(missing.length)} سور قصيرة: ${missing.join('، ')}.`
      : '';
    missBox.style.display = missing.length ? '' : 'none';

    el('credit').innerHTML = CREDIT;
  }

  /* ================= صفحة السورة ================= */
  const HARAKAT = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08F0-\u08FF\u0640]/g;
  const normWord = w => w.replace(HARAKAT, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');

  function lcs(a, b) {
    const n = a.length, m = b.length;
    const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--)
      for (let j = m - 1; j >= 0; j--)
        dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    const ma = new Array(n).fill(false), mb = new Array(m).fill(false);
    let i = 0, j = 0, matched = 0;
    while (i < n && j < m) {
      if (a[i] === b[j]) { ma[i] = mb[j] = true; matched++; i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
      else j++;
    }
    return { ma, mb, matched };
  }

  function passage(surah, nums) {
    const words = [];
    const parts = [];
    surah.ayahs.forEach(a => {
      if (!nums.includes(a.n)) return;
      const raw = a.text.split(/\s+/).filter(Boolean);
      const w = [];
      for (const t of raw) {
        if (normWord(t) === '' && w.length) w[w.length - 1] += ' ' + t;  // علامات الوقف تلتصق بالكلمة قبلها
        else w.push(t);
      }
      parts.push({ n: a.n, w, start: words.length });
      words.push(...w);
    });
    return { words, parts, norm: words.map(normWord) };
  }

  function renderPassage(p, marks, mode, numberFirst) {
    const segs = [];
    for (const part of p.parts) {
      const ws = part.w.map((w, k) => {
        const same = marks ? marks[part.start + k] : true;
        if (same) return `<span class="w same">${esc(w)}</span>`;
        return mode === 'test'
          ? `<span class="mts-blank" aria-label="كلمة مخفيّة"></span>`
          : `<span class="w diff">${esc(w)}</span>`;
      });
      const num = `<span class="mts-num">${ar(part.n)}</span>`;
      if (numberFirst) {
        segs.push(num + ' ' + ws.join(' '));
      } else {
        // رقم الآية يلتصق بآخر كلمة حتى لا ينزل وحده إلى سطر جديد
        if (ws.length) ws[ws.length - 1] = `<span class="mts-tail">${ws[ws.length - 1]} ${num}</span>`;
        else ws.push(num);
        segs.push(ws.join(' '));
      }
    }
    return segs.join(' ').trim();
  }

  async function initSurah() {
    const params = new URLSearchParams(location.search);
    const n = Math.max(1, Math.min(114, +(params.get('n') || 2)));
    const meta = await loadJSON('/data/mutashabihat/index.json');
    const surah = await loadJSON('/data/mutashabihat/' + pad3(n) + '.json');
    const text = await loadJSON('/data/surah-' + pad3(n) + '.json');

    const names = {};
    meta.surahs.forEach(s => { names[s.n] = s.name; });

    // نصوص السور تُجلب عند الحاجة فقط (المجموعة المعروضة)
    const cache = { [n]: text };
    const pending = {};
    const surahOf = s => cache[s];
    function ensureText(s) {
      if (cache[s]) return Promise.resolve(cache[s]);
      if (!pending[s]) {
        pending[s] = loadJSON('/data/surah-' + pad3(s) + '.json')
          .then(t => { cache[s] = t; return t; })
          .catch(() => null);
      }
      return pending[s];
    }

    const cross = surah.groups.filter(g => g.b === 'cross');
    const inside = surah.groups.filter(g => g.b === 'in');
    const wantBucket = params.get('b');
    const faRaw = (params.get('fa') || '').split(':').map(Number);
    const state = {
      bucket: wantBucket === 'in' && inside.length ? 'in' : (wantBucket === 'cross' && cross.length ? 'cross' : (cross.length ? 'cross' : 'in')),
      idx: Math.max(0, +(params.get('i') || 0)),
      mode: params.get('mode') === 'test' ? 'test' : 'show',
      sib: Math.max(0, +(params.get('k') || 0)),
      // آية جاية من البحث: لو مش هي الأصل في الموضع، بنعرضها هي الأصل ونحط الأصل مكانها
      fa: (faRaw[0] >= 1 && faRaw[0] <= 114 && faRaw[1] >= 1) ? { s: faRaw[0], a: faRaw[1] } : null,
    };
    const focused = (g) => state.fa && !(g.s === state.fa.s && g.a.indexOf(state.fa.a) >= 0)
      ? g.x.findIndex(x => x.s === state.fa.s && x.a.indexOf(state.fa.a) >= 0) : -1;

    el('sname').textContent = 'متشابهات سورة ' + surah.name;
    el('smeta').innerHTML = `<span><b>${ar(cross.length)}</b> مع سور أخرى</span><span class="dot"></span><span><b>${ar(inside.length)}</b> داخل السورة</span>`;
    el('credit').innerHTML = CREDIT;

    const tabs = el('tabs');
    tabs.innerHTML = `
      <button type="button" class="mts-chip" data-b="cross">مع سور أخرى<span class="n">${ar(cross.length)}</span></button>
      <button type="button" class="mts-chip" data-b="in">داخل السورة<span class="n">${ar(inside.length)}</span></button>`;
    tabs.querySelectorAll('.mts-chip').forEach(b => {
      b.disabled = (b.dataset.b === 'cross' ? cross : inside).length === 0;
      b.addEventListener('click', () => {
        if (b.disabled || state.bucket === b.dataset.b) return;
        state.bucket = b.dataset.b; state.idx = 0; state.sib = 0;
        render();
      });
    });

    const list = () => (state.bucket === 'cross' ? cross : inside);

    function labelOf(g, maxWords) {
      const p = passage(surahOf(g.s), g.a);
      const nWords = maxWords || 3;
      const w = p.words.slice(0, nWords).join(' ');
      return p.words.length > nWords ? w + ' …' : w;
    }

    const sideList = el('slist');

    function paintList(items) {
      if (!sideList) return;
      sideList.innerHTML = `<span class="lbl">المواضع · ${ar(items.length)}</span>` + items.map((it, k) => `
        <button type="button" data-k="${k}" class="${k === state.idx ? 'active' : ''}">
          <span class="k">${ar(it.a[0])}</span><span class="t">${esc(labelOf(it, 3))}</span>
        </button>`).join('');
      sideList.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
        state.idx = +b.dataset.k; state.sib = 0; render();
      }));
      const act = sideList.querySelector('button.active');
      if (act && sideList.scrollHeight > sideList.clientHeight) {
        const top = act.offsetTop - sideList.clientHeight / 2 + act.offsetHeight / 2;
        sideList.scrollTop = Math.max(0, top);
      }
    }

    async function render() {
      tabs.querySelectorAll('.mts-chip').forEach(b => b.classList.toggle('active', b.dataset.b === state.bucket));

      const items = list();
      const sel = el('sel');
      const box = el('groups');
      if (!items.length) {
        sel.innerHTML = '';
        el('pos').textContent = 'لا مواضع';
        el('prev').disabled = el('next').disabled = true;
        box.innerHTML = `<div class="mts-empty">لا توجد متشابهات مسجّلة في هذا القسم.</div>`;
        if (sideList) sideList.innerHTML = '';
        return;
      }
      if (state.idx >= items.length) state.idx = 0;
      let g = items[state.idx];
      const swapK = focused(g);
      if (swapK >= 0) {
        g = { s: g.x[swapK].s, a: g.x[swapK].a, b: g.b, x: [{ s: g.s, a: g.a }].concat(g.x.filter((_, j) => j !== swapK)) };
        state.sib = 0;
      }
      if (state.sib >= g.x.length) state.sib = 0;

      sel.innerHTML = items.map((it, k) =>
        `<option value="${k}"${k === state.idx ? ' selected' : ''}>${ar(it.a[0])} · ${esc(labelOf(it))}</option>`).join('');
      el('pos').textContent = 'الموضع ' + ar(state.idx + 1) + ' من ' + ar(items.length);
      el('prev').disabled = state.idx === 0;
      el('next').disabled = state.idx >= items.length - 1;
      paintList(items);

      await Promise.all([ensureText(g.s)].concat(g.x.map(s => ensureText(s.s))));
      const here = passage(surahOf(g.s), g.a);
      const sibPass = g.x.map(s => (surahOf(s.s) ? passage(surahOf(s.s), s.a) : { words: [], parts: [], norm: [] }));
      const dActive = lcs(here.norm, sibPass[state.sib].norm);

      const hereRef = here.parts.length > 1
        ? `الآيات ${ar(here.parts[0].n)}–${ar(here.parts[here.parts.length - 1].n)}`
        : `الآية ${ar(here.parts[0].n)}`;

      let html = `<div class="mts-here">
          <span class="mts-label">${esc(names[g.s] || surah.name)} · ${hereRef}</span>
          <div class="mts-text">${renderPassage(here, dActive.ma, 'show', true)}</div>
        </div>
        ${g.x.some((s, k) => {
          const p = sibPass[k];
          if (!p.norm.length) return false;
          return Math.round((lcs(here.norm, p.norm).matched / Math.max(here.norm.length, p.norm.length)) * 100) >= 60;
        }) ? `<div class="mts-legend">
          <span><i class="sw-diff"></i>كلمة مختلفة</span>
          <span><i class="sw-same"></i>كلمة مشتركة</span>
        </div>` : ''}
        <div class="mts-sibs">`;

      g.x.forEach((s, k) => {
        const p = sibPass[k];
        const d = lcs(here.norm, p.norm);
        const pct = Math.round((d.matched / Math.max(here.norm.length, p.norm.length)) * 100);
        const ref = s.a.length > 1 ? `${ar(s.a[0])}–${ar(s.a[s.a.length - 1])}` : ar(s.a[0]);
        // تلوين الفروق لا يفيد إلا عندما تكون الآيتان متقاربتين فعلاً؛
        // لو التشابه منخفض (مجموعة افتتاح مشترك) تبقى الآية كلها بحبر واحد.
        const markDiff = pct >= 60;
        html += `<div class="mts-sib${k === state.sib ? ' active' : ''}" data-k="${k}">
          <div class="mts-sibhead">
            <span class="mts-sibname">${esc(names[s.s] || s.s)}<span class="ref">· الآية ${ref}</span></span>
            <span class="mts-sim"><span class="meter"><i style="width:${pct}%"></i></span><span class="pct">${ar(pct)}٪</span></span>
          </div>
          <div class="mts-text">${renderPassage(p, markDiff ? d.mb : null, state.mode, false)}</div>
        </div>`;
      });
      html += `</div>`;
      box.innerHTML = html;

      box.querySelectorAll('.mts-sib').forEach(node => node.addEventListener('click', () => {
        state.sib = +node.dataset.k;
        render();
      }));

      const mb = el('modebtn');
      mb.textContent = state.mode === 'test' ? 'أظهر الفروق' : 'اختبرني';
      mb.className = 'btn ' + (state.mode === 'test' ? 'btn-gold' : 'btn-green') + ' btn-small';
      el('hint').textContent = state.mode === 'test'
        ? 'الموضع الأصلي ظاهر، والكلمات المختلفة في الآيات الأخرى مخفيّة — املأها من حفظك ثم اضغط «أظهر الفروق».'
        : 'الكلمات المختلفة بالنحاسي، والمشتركة بحبر النص نفسه. اضغط أي آية لمقارنتها بالأصل.';
    }

    el('sel').addEventListener('change', e => { state.idx = +e.target.value; state.sib = 0; render(); });
    el('prev').addEventListener('click', () => { if (state.idx > 0) { state.idx--; state.sib = 0; render(); } });
    el('next').addEventListener('click', () => { if (state.idx < list().length - 1) { state.idx++; state.sib = 0; render(); } });
    el('modebtn').addEventListener('click', () => { state.mode = state.mode === 'test' ? 'show' : 'test'; render(); });

    render();
  }

  /* ================= التشغيل ================= */
  document.addEventListener('DOMContentLoaded', () => {
    const page = document.body.dataset.page;
    if (CORE.renderHeader && el('hdr')) el('hdr').innerHTML = CORE.renderHeader('/mutashabihat.html');
    if (CORE.renderFooter && el('ftr')) el('ftr').innerHTML = CORE.renderFooter();
    const run = page === 'index' ? initIndex : initSurah;
    run().catch(err => {
      const box = el('groups') || el('grid');
      if (box) box.innerHTML = `<div class="mts-empty">تعذّر تحميل البيانات: ${esc(err.message)}</div>`;
      console.error(err);
    });
  });
})();
